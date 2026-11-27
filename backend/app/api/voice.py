from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from pydantic import BaseModel
from ..core.config import get_settings
from ..core.deps import require
from ..models import User
from ..providers.factory import get_llm, get_stt, get_telephony, get_tts

router = APIRouter(prefix="/voice", tags=["Voice"])


@router.get("/status")
def status(user: User = Depends(require("viewer"))):
    s, llm, stt, tts, tel = get_settings(), get_llm(), get_stt(), get_tts(), get_telephony()
    return {
        "llm": {"provider": llm.name, "model": s.ollama_model if llm.name == "ollama" else None, "healthy": llm.healthy()},
        "stt": {"provider": stt.name, "available": stt.available(), "model": s.whisper_model if stt.name != "null" else None},
        "tts": {"provider": tts.name, "available": tts.available(), "fallback": "browser speech synthesis"},
        "telephony": {"provider": tel.name, "simulation": tel.is_simulation,
                      "real_calls_enabled": not tel.is_simulation},
        "notes": ["Calls through the simulation provider are always labelled as simulations and never reach a phone network."],
    }


@router.post("/transcribe")
async def transcribe(file: UploadFile = File(...), language: str | None = Form(None), user: User = Depends(require("agent"))):
    stt = get_stt()
    if not stt.available():
        raise HTTPException(501, {"mode": "browser", "message": "No local speech-to-text is installed. The console can use your browser's speech recognition instead."})
    data = await file.read()
    if len(data) > get_settings().max_upload_mb * 1024 * 1024:
        raise HTTPException(413, "Audio file is too large.")
    try:
        return stt.transcribe(data, language)
    except Exception as e:
        raise HTTPException(500, f"Transcription failed: {e}")


class SynthIn(BaseModel):
    text: str
    language: str = "en"
    voice: str = "default"


@router.post("/synthesize")
def synthesize(body: SynthIn, user: User = Depends(require("agent"))):
    tts = get_tts()
    if not tts.available():
        raise HTTPException(501, {"mode": "browser", "message": "No local text-to-speech is installed. The console will speak using your browser."})
    audio = tts.synthesize(body.text[:600], body.language, body.voice)
    if audio is None:
        raise HTTPException(501, {"mode": "browser"})
    return Response(content=audio, media_type="audio/wav")
