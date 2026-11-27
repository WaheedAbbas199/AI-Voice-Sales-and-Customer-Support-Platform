import httpx
from .base import LLMProvider


class RuleBasedLLM(LLMProvider):
    """No model: the conversation engine uses its deterministic, DB-grounded templates.
    This keeps the whole product functional without paid keys or a loaded model (8 GB laptop)."""
    name = "rule_based"

    def generate(self, system, messages, max_tokens=220):
        return None


class OllamaLLM(LLMProvider):
    name = "ollama"

    def __init__(self, url: str, model: str, timeout: float = 45.0):
        self.url, self.model, self.timeout = url.rstrip("/"), model, timeout

    def generate(self, system, messages, max_tokens=220):
        payload = {
            "model": self.model, "stream": False,
            "messages": [{"role": "system", "content": system}, *messages],
            "options": {"num_predict": max_tokens, "temperature": 0.3, "num_ctx": 2048},
        }
        try:
            r = httpx.post(f"{self.url}/api/chat", json=payload, timeout=self.timeout)
            r.raise_for_status()
            text = (r.json().get("message") or {}).get("content", "").strip()
            # Qwen3 may emit <think> blocks; strip them.
            if "</think>" in text:
                text = text.split("</think>", 1)[1].strip()
            return text or None
        except Exception:
            return None  # engine falls back to grounded template reply

    def healthy(self):
        try:
            return httpx.get(f"{self.url}/api/tags", timeout=3).status_code == 200
        except Exception:
            return False
