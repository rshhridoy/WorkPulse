from rest_framework.permissions import BasePermission
from apps.accounts.models import User


class IsAdmin(BasePermission):
    """Allows access only to users with the ADMIN role."""

    message = "Admin privileges are required to perform this action."

    def has_permission(self, request, view) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.ADMIN
        )


class IsManagerOrAdmin(BasePermission):
    """Allows access only to MANAGER or ADMIN users."""

    message = "Manager or Admin privileges are required to perform this action."

    def has_permission(self, request, view) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in (User.Role.ADMIN, User.Role.MANAGER)
        )


class IsOwnerOrManager(BasePermission):
    """
    Object-level permission allowing:
    - Admins to access any record.
    - The owning employee to access their own record.
    - A manager to access records belonging to their direct reports.
    """

    message = "You do not have permission to access this resource."

    def has_object_permission(self, request, view, obj) -> bool:
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.role == User.Role.ADMIN:
            return True

        owner = getattr(obj, "employee", obj)
        if getattr(owner, "id", None) == user.id:
            return True
        if user.role == User.Role.MANAGER and getattr(owner, "manager_id", None) == user.id:
            return True
        return False


class IsOwnerOrAdmin(BasePermission):
    """Object-level permission for sensitive resources like payslip downloads."""

    message = "Only the payslip owner or an Admin can access this resource."

    def has_object_permission(self, request, view, obj) -> bool:
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.role == User.Role.ADMIN:
            return True
        owner_id = getattr(obj, "employee_id", getattr(obj, "id", None))
        return owner_id == user.id
