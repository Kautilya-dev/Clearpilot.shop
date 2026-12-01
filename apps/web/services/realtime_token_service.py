import hashlib

import httpx

from config import settings

REALTIME_MODEL = "gpt-realtime-2.1"
_CLIENT_SECRET_TTL_SECONDS = 10 * 60  # default is 1 minute - too short for a full WS handshake under load

SPEAKER_INSTRUCTIONS = (
    "You are a silent transcription assistant listening to an interviewer's spoken questions. "
    "Your ONLY job is to transcribe the audio you hear into English text. Do NOT respond, do NOT generate answers."
)
MIC_INSTRUCTIONS = (
    "You are a silent transcription assistant listening to a candidate's spoken voice. "
    "Your ONLY job is to transcribe the audio you hear into English text. Do NOT respond, do NOT generate answers."
)


async def mint_ephemeral_token(instructions: str, safety_identifier: str | None = None) -> dict:
    """Mints a short-lived client secret the desktop app can use to connect directly to
    OpenAI's Realtime API without ever holding the real server-side API key. See
    https://platform.openai.com/docs/api-reference/realtime-sessions/create-realtime-client-secret.
    """
    headers = {"Authorization": f"Bearer {settings.openai_api_key}", "Content-Type": "application/json"}
    if safety_identifier:
        headers["OpenAI-Safety-Identifier"] = hashlib.sha256(safety_identifier.encode("utf-8")).hexdigest()

    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.post(
            "https://api.openai.com/v1/realtime/client_secrets",
            headers=headers,
            json={
                "expires_after": {"anchor": "created_at", "seconds": _CLIENT_SECRET_TTL_SECONDS},
                "session": {
                    "type": "realtime",
                    "model": REALTIME_MODEL,
                    "instructions": instructions,
                },
            },
        )
        response.raise_for_status()
        # Response shape: { "value": "ek_...", "expires_at": <unix_ts>, "session": {...} }
        return response.json()
