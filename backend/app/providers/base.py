"""Provider interfaces. Business logic depends ONLY on these, never on a vendor SDK."""
from abc import ABC, abstractmethod
from dataclasses import dataclass, field


class LLMProvider(ABC):
    name = "base"

    @abstractmethod
    def generate(self, system: str, messages: list[dict], max_tokens: int = 220) -> str | None:
        """Return text, or None to tell the engine to use its deterministic grounded reply."""

    def healthy(self) -> bool:
        return True


class STTProvider(ABC):
    name = "base"

    @abstractmethod
    def transcribe(self, audio: bytes, language: str | None = None) -> dict:
        """-> {"text": str, "language": str}"""

    def available(self) -> bool:
        return True


class TTSProvider(ABC):
    name = "base"

    @abstractmethod
    def synthesize(self, text: str, language: str = "en", voice: str = "default") -> bytes | None:
        """-> WAV bytes, or None if unsupported (frontend falls back to browser speech)."""

    def available(self) -> bool:
        return True


@dataclass
class TelephonyEvent:
    kind: str  # incoming|status|speech|dtmf
    provider_call_id: str = ""
    from_number: str = ""
    to_number: str = ""
    status: str = ""
    speech: str = ""
    raw: dict = field(default_factory=dict)


class TelephonyProvider(ABC):
    name = "base"
    is_simulation = False

    @abstractmethod
    def place_call(self, to_number: str, from_number: str, webhook_url: str) -> str:
        """Start an outgoing call; return provider call id."""

    @abstractmethod
    def hangup(self, provider_call_id: str) -> None: ...

    @abstractmethod
    def transfer(self, provider_call_id: str, to_number: str) -> None: ...

    @abstractmethod
    def verify_webhook(self, url: str, params: dict, signature: str) -> bool: ...
