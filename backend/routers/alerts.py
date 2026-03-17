"""
TANIT -- Alerts Router
========================
POST /api/alert — Fire push notification to demo device
"""

from fastapi import APIRouter
from backend.models.schemas import AlertRequest

router = APIRouter()


@router.post("/alert")
async def fire_alert(req: AlertRequest):
    """Fire a push notification to the registered demo device."""
    try:
        from backend.services.notification_service import send_push_notification
        result = send_push_notification(
            zone_name=req.zone_name,
            probability=req.probability,
            onset_minutes=req.onset_minutes,
        )
        return {"status": "sent", "result": result}
    except Exception as e:
        return {
            "status": "demo_mode",
            "message": (
                f"Notification would fire: {req.zone_name} "
                f"-- {int(req.probability * 100)}% risk, "
                f"{req.onset_minutes}min onset"
            ),
            "error": str(e),
        }
