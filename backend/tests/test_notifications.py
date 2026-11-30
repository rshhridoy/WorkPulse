import pytest
from channels.testing import WebsocketCommunicator
from rest_framework_simplejwt.tokens import RefreshToken

from apps.notifications.models import Notification
from config.asgi import application


@pytest.mark.django_db
def test_notification_rest_endpoints(employee_client, employee_user):
    n = Notification.objects.create(
        recipient=employee_user,
        title="Test Alert",
        message="Hello WorkPulse",
    )
    list_resp = employee_client.get("/api/notifications/")
    assert list_resp.status_code == 200
    assert list_resp.data["unread_count"] == 1

    read_resp = employee_client.patch(f"/api/notifications/{n.id}/read/")
    assert read_resp.status_code == 200
    assert read_resp.data["is_read"] is True


@pytest.mark.asyncio
@pytest.mark.django_db(transaction=True)
async def test_websocket_jwt_auth_connect_and_reject(employee_user):
    # Reject without token
    bad_comm = WebsocketCommunicator(application, "/ws/notifications/")
    try:
        connected, _close_code = await bad_comm.connect()
        assert connected is False
    finally:
        await bad_comm.disconnect()

    # Accept with valid JWT token
    token = str(RefreshToken.for_user(employee_user).access_token)
    good_comm = WebsocketCommunicator(application, f"/ws/notifications/?token={token}")
    try:
        connected, _ = await good_comm.connect()
        assert connected is True

        welcome = await good_comm.receive_json_from()
        assert welcome["type"] == "connection.established"
        assert welcome["user_id"] == str(employee_user.id)
    finally:
        await good_comm.disconnect()
