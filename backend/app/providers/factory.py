"""Configuration-driven provider selection. Add a vendor = add an adapter + one line here."""
from ..core.config import get_settings
from .base import LLMProvider, STTProvider, TTSProvider, TelephonyProvider
from .llm import OllamaLLM, RuleBasedLLM
from .stt import FasterWhisperSTT, NullSTT
from .tts import NullTTS, PiperTTS
from .telephony import SimulationProvider, TwilioProvider


def get_llm() -> LLMProvider:
    s = get_settings()
    if s.llm_provider == "ollama":
        return OllamaLLM(s.ollama_url, s.ollama_model)
    return RuleBasedLLM()


def get_stt() -> STTProvider:
    s = get_settings()
    return FasterWhisperSTT(s.whisper_model) if s.stt_provider == "faster_whisper" else NullSTT()


def get_tts() -> TTSProvider:
    s = get_settings()
    return PiperTTS(s.piper_binary, s.piper_voice) if s.tts_provider == "piper" else NullTTS()


def get_telephony() -> TelephonyProvider:
    s = get_settings()
    if s.telephony_provider == "twilio" and s.twilio_account_sid and s.twilio_auth_token:
        return TwilioProvider(s.twilio_account_sid, s.twilio_auth_token)
    return SimulationProvider()
