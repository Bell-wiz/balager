"""Checks a whole question-and-answer turn with the real services, without a call:
Mekdes speaks a question -> Azure listens -> Claude answers with Selam's prompt -> Mekdes speaks the answer.
Run by .github/workflows/selam-check.yml with the agent's secrets. Prints the texts and timings."""
import asyncio, os, sys, time, urllib.request

import selam_agent as s
from livekit.agents import llm as L

KEY, REGION = os.environ["AZURE_SPEECH_KEY"], os.environ["AZURE_SPEECH_REGION"].strip().lower()


def post(url, body, headers):
    req = urllib.request.Request(url, data=body, headers={"Ocp-Apim-Subscription-Key": KEY, "User-Agent": "balager-check", **headers})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def speak(text, lang, voice):
    ssml = f'<speak version="1.0" xml:lang="{lang}"><voice name="{voice}">{text}</voice></speak>'.encode()
    return post(f"https://{REGION}.tts.speech.microsoft.com/cognitiveservices/v1", ssml,
                {"Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "riff-16khz-16bit-mono-pcm"})


def listen(wav, lang):
    import json
    return json.loads(post(f"https://{REGION}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language={lang}&format=simple",
                           wav, {"Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000"}))["DisplayText"]


async def answer(kb, question, calendar=""):
    ctx = L.ChatContext()
    ctx.add_message(role="system", content=f"{s.RULES}\n\nBALAGERHUB PAGES:\n\n{kb}\n\nETHIOPIAN CALENDAR:\n\n{calendar}")
    ctx.add_message(role="user", content=question)
    out, t0, first = "", time.time(), None
    async with s.brain().chat(chat_ctx=ctx) as stream:
        async for chunk in stream:
            if chunk.delta and chunk.delta.content:
                first = first or time.time() - t0
                out += chunk.delta.content
    return out, first or 0


async def main():
    kb, calendar = s.load_kb(), s.load_calendar()
    print("calendar:", calendar[:120].replace("\n", " / "))
    print("kb.json characters:", len(kb))
    bad = 0
    for lang, voice, q in [("am-ET", "am-ET-MekdesNeural", "ዶላር ወደ ብር ለመላክ ምን ማወቅ አለብኝ?"),
                           ("am-ET", "am-ET-MekdesNeural", "ፋይዳ መታወቂያ ከውጭ ሀገር እንዴት አገኛለሁ?"),
                           ("am-ET", "am-ET-MekdesNeural", "ዛሬ ጾም ነው?"),
                           ("en-US", "en-US-AvaMultilingualNeural", "How do I check a real estate developer before I pay?")]:
        heard = listen(speak(q, lang, voice), lang)
        reply, first = await answer(kb, heard, calendar)
        audio = speak(reply, lang, voice) if reply.strip() else b""
        ok = bool(reply.strip()) and len(audio) > 20000
        bad += not ok
        print(f"\n[{'PASS' if ok else 'FAIL'}] {lang}\n  asked:  {q}\n  heard:  {heard}\n  answer ({first:.1f}s to first words): {reply}\n  answer audio: {len(audio)} bytes")
    sys.exit(1 if bad else 0)

asyncio.run(main())
