# Selam voice agent (test)

A live voice call with Selam, Balagerhub's guide, in Amharic or English.

- **Ears and voice:** Microsoft Azure Speech. Real-time listening in Amharic (am-ET) or English,
  voices am-ET-MekdesNeural (Amharic) and en-US-AvaMultilingualNeural (English).
  The free tier gives 5 hours of listening and 500,000 characters of speech a month.
- **Brain:** Claude (`claude-haiku-5-5`), answering only from balagerhub.com/kb.json.
- **Call:** LiveKit Cloud hosts this agent. The members-only page `/selam-call.html` (linked from /members) gets a token from the
  Cloudflare worker (`/voice-token`), which also sends this agent (named `selam`) into the call.

Members only: the worker checks the members' pass, allows 5 calls a day per member, and stays off until
the Cloudflare variable `SELAM_VOICE` is set (`on` for every member, or a comma list of member emails to test).
The text Selam on the public site is not touched.

## Deploy

GitHub Actions does it (`.github/workflows/selam-agent.yml`): any change under `agent/` on main
redeploys. Repository secrets: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`,
`AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, `ANTHROPIC_API_KEY`. After changing a secret, run the
workflow by hand (Actions > Selam voice agent > Run workflow > deploy).

The Cloudflare worker needs `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` as secrets too.

Options (agent secrets): `SELAM_MODEL` (e.g. `claude-sonnet-5-5`), `SELAM_MAX_MINUTES` (default 5).
