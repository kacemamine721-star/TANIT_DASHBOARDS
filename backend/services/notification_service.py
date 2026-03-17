"""
TANIT -- Firebase Notification Service
========================================
Sends flood alerts via FCM. Gracefully degrades to demo mode.
"""

import os

_firebase_initialized = False


def _init_firebase():
    global _firebase_initialized
    if _firebase_initialized:
        return True
    try:
        import firebase_admin
        from firebase_admin import credentials
        key_path = os.environ.get(
            'FCM_SERVICE_ACCOUNT_PATH',
            os.path.join(os.path.dirname(os.path.dirname(__file__)), 'serviceAccountKey.json')
        )
        if not os.path.exists(key_path):
            return False
        cred = credentials.Certificate(key_path)
        firebase_admin.initialize_app(cred)
        _firebase_initialized = True
        return True
    except Exception:
        return False


def send_push_notification(zone_name: str, probability: float, onset_minutes: int, device_token: str = None) -> dict:
    if not _init_firebase():
        return {"status": "demo_mode", "message": f"Would send: {zone_name} -- {int(probability*100)}% risk"}

    from firebase_admin import messaging
    token = device_token or os.environ.get('FCM_DEVICE_TOKEN', '')
    if not token or token == 'YOUR_DEVICE_FCM_TOKEN_HERE':
        return {"status": "no_token", "message": "Set FCM_DEVICE_TOKEN in .env"}

    risk_pct = int(probability * 100)
    message = messaging.Message(
        notification=messaging.Notification(
            title="TANIT Flood Alert",
            body=f"{zone_name} -- {risk_pct}% flood risk. {onset_minutes} min to act.",
        ),
        token=token,
        data={"zone": zone_name, "probability": str(risk_pct), "onset": str(onset_minutes)},
    )
    response = messaging.send(message)
    return {"status": "sent", "message_id": response}
