from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from apps.accounts.models import Department, User
from apps.leaves.models import LeaveBalance


class DepartmentSerializer(serializers.ModelSerializer):
    head_name = serializers.CharField(source="head.full_name", read_only=True, default=None)
    member_count = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = ["id", "name", "head", "head_name", "member_count"]

    def get_member_count(self, obj: Department) -> int:
        return obj.members.filter(is_active=True).count()


class UserSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source="department.name", read_only=True, default=None)
    manager_name = serializers.CharField(source="manager.full_name", read_only=True, default=None)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "full_name",
            "role",
            "department",
            "department_name",
            "manager",
            "manager_name",
            "base_salary",
            "joined_at",
            "is_active",
        ]
        read_only_fields = ["id"]

    def to_representation(self, instance: User):
        data = super().to_representation(instance)
        request = self.context.get("request")
        # Hide other employees' salaries from non-admin users
        if request and request.user.is_authenticated:
            if request.user.role != User.Role.ADMIN and request.user.id != instance.id:
                data["base_salary"] = None
        return data


class UserAdminWriteSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, min_length=6)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "password",
            "full_name",
            "role",
            "department",
            "manager",
            "base_salary",
            "joined_at",
            "is_active",
        ]
        read_only_fields = ["id"]

    def create(self, validated_data):
        password = validated_data.pop("password", "workpulse123")
        user = User.objects.create_user(password=password, **validated_data)
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    role = serializers.ChoiceField(
        choices=User.Role.choices,
        required=False,
        default=User.Role.EMPLOYEE,
    )
    base_salary = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        default=Decimal("5000.00"),
    )

    class Meta:
        model = User
        fields = ["id", "full_name", "email", "password", "role", "base_salary"]
        read_only_fields = ["id"]

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return normalized

    @transaction.atomic
    def create(self, validated_data):
        password = validated_data.pop("password")
        role = validated_data.get("role", User.Role.EMPLOYEE)
        user = User.objects.create_user(
            password=password,
            is_staff=(role == User.Role.ADMIN),
            **validated_data,
        )
        LeaveBalance.objects.get_or_create(
            employee=user,
            year=timezone.localdate().year,
            defaults={"annual_remaining": 18, "sick_remaining": 10, "casual_remaining": 7},
        )
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user: User):
        token = super().get_token(user)
        token["email"] = user.email
        token["full_name"] = user.full_name
        token["role"] = user.role
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data
