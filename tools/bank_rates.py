#!/usr/bin/env python3
"""Read bank and bureau rates and hand them to our Cloudflare worker (POST /rates/feed).

The named rates are for members only, so they are never written to this public repository or its logs.
- Bank of Abyssinia: Abyssinia Remit pays the bank's cash buying rate plus a bonus "on every transfer";
  both are on its exchange-rate page. The bank's server doesn't send its intermediate certificate, see aia_fetch.py.
- CBE pays a bonus on its daily FX selling rate for money received through its own apps: 7.875% as of 18 Nov 2026
  (https://x.com/combankethiopia/status/2122929675307823438). It publishes the bonus only in notices,
  so update CBE_BONUS when it changes.
- Addis Forex Board: each bureau's cash rates and the National Bank rate.
Runs from .github/workflows/boa-rate.yml. The worker accepts only a run on the main branch of this repository,
proved by the identity token GitHub gives it; on any other branch this only checks that the sources can be read.
"""
import datetime, html, json, os, re, sys, urllib.request
from aia_fetch import fetch

WORKER = "https://balager-counter.felleke.workers.dev/rates/feed"
CURS = ["USD", "GBP", "EUR", "CAD", "AED", "SAR"]  # the senders' currencies balagerhub.com offers under "Sending from"
CBE_BONUS = 7.875


def abyssinia():
    raw = fetch("https://www.bankofabyssinia.com/exchange-rate-2/")
    txt = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", raw.decode("utf-8", "replace"))))
    bonus = float(re.search(r"(\d+(?:\.\d+)?)\s*%\s*BONUS", txt, re.I).group(1))
    day = re.search(r"([A-Z][a-z]+ \d{1,2}, 20\d\d)\s+Cash Rates", txt).group(1)
    part = txt[txt.index("Cash Buying Rate"):txt.index("Transaction Rates")]
    cash = {c: float(m.group(1)) for c in CURS if (m := re.search(r"\b" + c + r"\s+(\d+\.\d+)", part)) and float(m.group(1)) > 1}
    if not (0 < bonus < 50 and 100 < cash["USD"] < 1000):
        raise ValueError("implausible numbers")
    return {"board": datetime.datetime.strptime(day, "%B %d, %Y").date().isoformat(), "bonus": bonus,
            "rates": {c: {"rate": round(v * (1 + bonus / 100), 2)} for c, v in cash.items()}}


def cbe():
    day = json.loads(fetch("https://combanketh.et/cbeapi/daily-exchange-rates/?_limit=1&_sort=Date%3ADESC", {"Accept": "application/json"}))[0]
    sell = {x["currency"]["CurrencyCode"]: float(x["transactionalSelling"] or 0) for x in day["ExchangeRate"]}
    if not 100 < sell["USD"] < 1000:
        raise ValueError("implausible selling rate")
    return {"board": day["Date"][:10], "bonus": CBE_BONUS,
            "rates": {c: {"rate": round(sell[c] * (1 + CBE_BONUS / 100), 2)} for c in CURS if sell.get(c, 0) > 1}}


def bureaus():
    days = json.loads(fetch("https://forex.mabellesystems.com/rates.json"))["days"][:5]
    if not days or not any((d.get("nbe") or {}).get("USD") for d in days):
        raise ValueError("no National Bank rate")
    return days


def send(body):
    req = urllib.request.Request(os.environ["ACTIONS_ID_TOKEN_REQUEST_URL"] + "&audience=balager-rates",
                                 headers={"Authorization": "Bearer " + os.environ["ACTIONS_ID_TOKEN_REQUEST_TOKEN"]})
    token = json.load(urllib.request.urlopen(req, timeout=30))["value"]
    req = urllib.request.Request(WORKER, json.dumps(body).encode(), {
        "Authorization": "Bearer " + token, "Content-Type": "application/json", "User-Agent": "balager-rates"})
    return json.load(urllib.request.urlopen(req, timeout=30))


body = {}
for key, read in {"abyssinia": abyssinia, "cbe": cbe, "days": bureaus}.items():
    try:
        try:
            body[key] = read()
        except OSError:  # these servers are often slow: one more try
            body[key] = read()
        print("read", key)
    except Exception as e:  # one source being down must not hold back the others
        print("could not read", key, "-", type(e).__name__, e)
if os.environ.get("GITHUB_REF") != "refs/heads/main":
    print("not the main branch: nothing sent")
elif body:
    answer = send(body)
    if not answer.get("ok"):
        sys.exit("the worker did not accept the rates: is the newest counter/worker.js in Cloudflare?")
    print("sent", ", ".join(answer["got"]))
# a bank site being down for a few hours is normal: the worker keeps its last rates, with their date
sys.exit("nothing could be read" if not body else 0)
