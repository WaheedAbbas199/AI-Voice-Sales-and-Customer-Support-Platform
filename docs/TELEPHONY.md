# Telephony

The conversation engine never imports a telephony vendor. Providers implement `TelephonyProvider` (`place_call`, `hangup`, `transfer`, `verify_webhook`) in `app/providers/telephony.py` and are selected by `TELEPHONY_PROVIDER`.

## Modes
* **simulation (default):** console-driven calls. `calls.is_simulation = true`, shown as "Simulated" everywhere. Webhook routes return 404.
* **twilio:** set `TELEPHONY_PROVIDER=twilio`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `PUBLIC_BASE_URL` (public HTTPS). Calls created through webhooks have `is_simulation=false`, `provider=twilio`.

## Twilio webhook flow (implemented)
`POST /api/v1/telephony/twilio/voice` verifies `X-Twilio-Signature`, finds the organization by the dialled number, starts an inbound call and answers with `<Say>` + `<Gather input="speech">`. `/gather` feeds `SpeechResult` into the shared engine and replies with `<Say>`, `<Dial>` (handoff) or `<Hangup>`. `/status` ends the call when Twilio reports completion.

## What is and is not verified
Verified by automated tests with a mocked provider: signature check, inbound flow, price answer, handoff `<Dial>`, call record flags. **Not verified:** a live call to Twilio, Urdu speech recognition quality through Twilio, media streaming, outbound dialling through Twilio (the adapter's `place_call` is written; the campaign dispatcher currently runs simulated calls only).

## Go-live checklist
1. Buy a number; add it on **Inbound numbers** (international format). 2. Point the voice webhook to `/api/v1/telephony/twilio/voice`, status callback to `/status`. 3. Confirm signature verification with the provider console. 4. Confirm legal basis: consent, caller ID, AI disclosure, opt-out, calling hours, recording consent in your jurisdiction. 5. Run a supervised pilot with a few staff numbers before any customer traffic.
