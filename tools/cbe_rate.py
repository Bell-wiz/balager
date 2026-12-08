#!/usr/bin/env python3
"""Read CBE's daily USD selling rate and write cbe.json for the site.

CBE pays a bonus on top of its daily FX selling rate for money received through its own apps
(CBE EthioDirect, CBE Connect) and fintech partners: 7.875% as of 18 Nov 2026
(https://x.com/combankethiopia/status/2122929675307823438). CBE changes the bonus every few
months and publishes it only in notices, so update BONUS and BONUS_SOURCE when it changes.
Runs from .github/workflows/boa-rate.yml. Leaves cbe.json unchanged if anything fails.
"""
import datetime, json, pathlib, sys, urllib.request

BONUS = 7.875
BONUS_SOURCE = "2026-11-18"
API = "https://combanketh.et/cbeapi/daily-exchange-rates/?_limit=1&_sort=Date%3ADESC"
OUT = pathlib.Path(__file__).resolve().parent.parent / "cbe.json"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      "Accept": "application/json"}

with urllib.request.urlopen(urllib.request.Request(API, headers=UA), timeout=40) as r:
    day = json.load(r)[0]
usd = next(x for x in day["ExchangeRate"] if x["currency"]["CurrencyCode"] == "USD")
sell = float(usd["transactionalSelling"])
if not 100 < sell < 1000:
    sys.exit(f"implausible selling rate {sell}")
new = {"rate": round(sell * (1 + BONUS / 100), 2), "fee": 0, "bonus": BONUS, "bonusSource": BONUS_SOURCE,
       "sell": sell, "board": day["Date"][:10]}
old = json.loads(OUT.read_text()) if OUT.exists() else {}
if {k: old.get(k) for k in new} == new:
    print("unchanged", new)
    sys.exit(0)
new["at"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
OUT.write_text(json.dumps(new, indent=1) + "\n")
print("wrote", new)
