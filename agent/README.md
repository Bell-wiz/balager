# Selam voice agent (test)

A live voice call with Selam, Balagerhub's guide, in Amharic or English.

- **Ears and voice:** Hasab AI (Amharic speech to text, and the speaker named "Selam").
- **Brain:** Claude (`claude-haiku-5-5`), answering only from balagerhub.com/kb.json.
- **Call:** LiveKit Cloud hosts this agent. The test page `/lab/selam-call.html` gets a token from the
  Cloudflare worker (`/voice-token`), which also sends this agent (named `selam`) into the call.

The live site's Selam is not touched.

## One-time setup

1. Make a free account at https://cloud.livekit.io and create a project.
2. In the project's **Settings → API keys**, copy the WebSocket URL, API key and API secret.
   Add them to the Cloudflare worker `balager-counter` as secrets
   `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, and paste the new `counter/worker.js`.
3. Get a Claude API key at https://console.anthropic.com (Settings → API keys).
4. Install the LiveKit CLI (`brew install livekit-cli` on a Mac, `winget install LiveKit.LiveKitCLI` on Windows).
5. In this `agent` folder:

   ```
   cp secrets.env.example secrets.env      # then fill in HASAB_API_KEY and ANTHROPIC_API_KEY
   lk cloud auth
   lk agent create --secrets-file=secrets.env
   ```

   Don't commit `secrets.env`.

## Later

- Update the code: `lk agent deploy` in this folder.
- See what happened in a call: `lk agent logs`.
- Options (as secrets): `SELAM_MODEL` (e.g. `claude-sonnet-5-5`), `SELAM_MAX_MINUTES` (default 5).
