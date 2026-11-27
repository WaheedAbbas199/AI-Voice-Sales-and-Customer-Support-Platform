
import os
import subprocess
import tempfile
import sys

from .base import TTSProvider


class NullTTS(TTSProvider):
    name = "null"

    def synthesize(self, text, language="en", voice="default"):
        return None

    def available(self):
        return False


class PiperTTS(TTSProvider):
    name = "piper"

    def __init__(self, binary: str, voice_model: str):
        self.binary = binary
        self.voice_model = voice_model

    def synthesize(self, text, language="en", voice="default"):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "out.wav")

            subprocess.run(
                [
                    sys.executable,
                    "-m", "piper",
                    "-m", self.voice_model,
                    "-f", out,
                ],
                input=text,
                text=True,
                capture_output=True,
                check=True,
                timeout=60,
            )

            with open(out, "rb") as f:
                return f.read()

    def available(self):
        return bool(
            self.voice_model
            and os.path.isfile(self.voice_model)
        )
