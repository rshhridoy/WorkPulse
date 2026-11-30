import logging
from typing import Any
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from apps.accounts.models import User
from apps.notifications.models import Notification

logger = logging.getLogger(__name__)


def push_notification(
    *,
    recipient: User,
    title: str,
    message: str,
    event_type: str = "notification",
    payload: dict[str, Any] | None = None,
) -> Notification:
    """
    Persists a Notification row and broadcasts it over Django Channels
    to the recipient's personal WebSocket group.
    """
    notification = Notification.objects.create(
        recipient=recipient,
        title=title,
        message=message,
    )

    event_data = {
        "type": event_type,
        "id": str(notification.id),
        "title": notification.title,
        "message": notification.message,
        "is_read": notification.is_read,
        "created_at": notification.created_at.isoformat(),
        "payload": payload or {},
    }

    try:
        channel_layer = get_channel_layer()
        if channel_layer is not None:
            async_to_sync(channel_layer.group_send)(
                f"user_{recipient.id}",
                {
                    "type": "notification.event",
                    "data": event_data,
                },
            )
    except Exception as exc:
        logger.warning("Failed to push WebSocket notification to %s: %s", recipient.id, exc)

    return notification
