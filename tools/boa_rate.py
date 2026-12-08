#!/usr/bin/env python3
"""Read Bank of Abyssinia's exchange-rate page and write boa.json for the site.

The Abyssinia Remit app pays the bank's USD cash buying rate plus a bonus (12% in Dec 2026);
both are on https://www.bankofabyssinia.com/exchange-rate-2/. The bank's server doesn't send its
intermediate certificate, so when normal verification fails we download that intermediate from
the address named in the bank's certificate (as browsers do) and verify again with it.
Runs from .github/workflows/boa-rate.yml. Leaves boa.json unchanged if anything fails.
"""
import datetime, html, json, pathlib, re, ssl, subprocess, sys, tempfile, urllib.request

PAGE = "https://www.bankofabyssinia.com/exchange-rate-2/"
HOST = "www.bankofabyssinia.com"
OUT = pathlib.Path(__file__).resolve().parent.parent / "boa.json"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"}

def get(url, ctx=None):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40, context=ctx) as r:
        return r.read()

def aia_bundle():
    """System CAs plus the intermediates named in the server certificate's AIA field."""
    pem = ssl.get_server_certificate((HOST, 443))
    extra, cert = [], pem
    for _ in range(3):
        txt = subprocess.run(["openssl", "x509", "-noout", "-text"], input=cert, capture_output=True, text=True).stdout
        m = re.search(r"CA Issuers - URI:(\S+)", txt)
        if not m:
            break
        der = get(m.group(1))
        cert = subprocess.run(["openssl", "x509", "-inform", "DER" if not der.startswith(b"-----") else "PEM"],
                              input=der, capture_output=True).stdout.decode()
        if not cert:
            break
        extra.append(cert)
    f = tempfile.NamedTemporaryFile("w", suffix=".pem", delete=False)
    f.write("".join(extra))
    f.close()
    ctx = ssl.create_default_context()
    ctx.load_verify_locations(f.name)
    return ctx

def main():
    try:
        raw = get(PAGE)
    except (ssl.SSLError, urllib.error.URLError) as e:
        print("normal fetch failed:", e, "- retrying with the certificate's intermediate")
        raw = get(PAGE, aia_bundle())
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
