import io
from .base import STTProvider


class NullSTT(STTProvider):
    name = "null"

    def transcribe(self, audio, language=None):
        raise RuntimeError("No STT provider configured. Set STT_PROVIDER=faster_whisper (see docs/LOCAL_SETUP.md).")

    def available(self):
        return False


class FasterWhisperSTT(STTProvider):
    """Local CPU/INT8 transcription. Model is lazy-loaded on first use to protect RAM."""
    name = "faster_whisper"
    _model = None

    def __init__(self, model_size: str = "base"):
        self.model_size = model_size

    def _load(self):
        if FasterWhisperSTT._model is None:
            from faster_whisper import WhisperModel  # optional dependency
            FasterWhisperSTT._model = WhisperModel(self.model_size, device="cpu", compute_type="int8")
        return FasterWhisperSTT._model

    def transcribe(self, audio, language=None):
        model = self._load()
        segments, info = model.transcribe(io.BytesIO(audio), language=language, vad_filter=True, beam_size=1)
        return {"text": " ".join(s.text.strip() for s in segments).strip(), "language": info.language}

    def available(self):
        try:
            import faster_whisper  # noqa: F401
            return True
        except ImportError:
            return False
