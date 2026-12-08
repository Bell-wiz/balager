#!/usr/bin/env python3
"""Read Bank of Abyssinia's exchange-rate page and write boa.json for the site.

The Abyssinia Remit app pays the bank's USD cash buying rate plus a bonus (12% in Dec 2026);
both are on https://www.bankofabyssinia.com/exchange-rate-2/. The bank's server doesn't send its
intermediate certificate, so when normal verification fails we download that intermediate from
the address named in the bank's certificate (as browsers do) and verify again with it.
Runs from .github/workflows/boa-rate.yml. Leaves boa.json unchanged if anything fails.
"""
import datetime, html, json, pathlib, re, sys
from aia_fetch import fetch

PAGE = "https://www.bankofabyssinia.com/exchange-rate-2/"
OUT = pathlib.Path(__file__).resolve().parent.parent / "boa.json"

def main():
    raw = fetch(PAGE)
    txt = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", raw.decode("utf-8", "replace"))))
    bonus = re.search(r"(\d+(?:\.\d+)?)\s*%\s*BONUS", txt, re.I)
    cash = re.search(r"Cash Buying Rate.*?\bUSD\s+(\d+\.\d+)", txt, re.I)
    tx = re.search(r"Transaction Buying Rate.*?\bUSD\s+(\d+\.\d+)", txt, re.I)
    day = re.search(r"([A-Z][a-z]+ \d{1,2}, 20\d\d)\s+Cash Rates", txt)
    if not (bonus and cash):
        sys.exit(f"could not read the page: bonus={bool(bonus)} cash={bool(cash)}")
    b, c = float(bonus.group(1)), float(cash.group(1))
    if not (0 < b < 50 and 100 < c < 1000):
        sys.exit(f"implausible numbers: bonus {b}, cash {c}")
    board = datetime.datetime.strptime(day.group(1), "%B %d, %Y").date().isoformat() if day else None
    new = {"rate": round(c * (1 + b / 100), 2), "fee": 0, "bonus": b, "cashBuy": c,
           "txBuy": float(tx.group(1)) if tx else None, "board": board}
    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    if {k: old.get(k) for k in new} == new:
        print("unchanged", new)
        return
    new["at"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    OUT.write_text(json.dumps(new, indent=1) + "\n")
    print("wrote", new)

main()
