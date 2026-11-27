import base64, hashlib, hmac, uuid
import httpx
from .base import TelephonyProvider


class SimulationProvider(TelephonyProvider):
    """Local simulation. Calls created through it are ALWAYS flagged is_simulation=True."""
    name = "simulation"
    is_simulation = True

    def place_call(self, to_number, from_number, webhook_url):
        return f"sim-{uuid.uuid4().hex[:12]}"

    def hangup(self, provider_call_id):
        return None

    def transfer(self, provider_call_id, to_number):
        return None

    def verify_webhook(self, url, params, signature):
        return True  # no network involved


class TwilioProvider(TelephonyProvider):
    """Real adapter (REST + webhook signature). Activates only when credentials are configured.
    NOTE: not exercised against live Twilio in this build; see docs/TELEPHONY.md for the go-live checklist."""
    name = "twilio"

    def __init__(self, account_sid: str, auth_token: str):
        self.sid, self.token = account_sid, auth_token
        self.base = f"https://api.twilio.com/2010-04-01/Accounts/{account_sid}"

    def _post(self, path, data):
        r = httpx.post(f"{self.base}/{path}", data=data, auth=(self.sid, self.token), timeout=20)
        r.raise_for_status()
        return r.json()

    def place_call(self, to_number, from_number, webhook_url):
        return self._post("Calls.json", {"To": to_number, "From": from_number, "Url": webhook_url})["sid"]

    def hangup(self, provider_call_id):
        self._post(f"Calls/{provider_call_id}.json", {"Status": "completed"})

    def transfer(self, provider_call_id, to_number):
        twiml = f"<Response><Dial>{to_number}</Dial></Response>"
        self._post(f"Calls/{provider_call_id}.json", {"Twiml": twiml})

    def verify_webhook(self, url, params, signature):
        payload = url + "".join(f"{k}{params[k]}" for k in sorted(params))
        digest = hmac.new(self.token.encode(), payload.encode(), hashlib.sha1).digest()
        return hmac.compare_digest(base64.b64encode(digest).decode(), signature or "")
