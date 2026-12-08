"""Fetch a page from an Ethiopian bank whose server doesn't send its intermediate certificate.

Browsers fill the gap by downloading the intermediate from the address in the certificate
(the "CA Issuers" / AIA field). Python doesn't, so fetch() does the same when verification fails.
"""
import re, ssl, subprocess, tempfile, urllib.error, urllib.parse, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"}

def _get(url, ctx=None, headers=None):
    with urllib.request.urlopen(urllib.request.Request(url, headers={**UA, **(headers or {})}), timeout=40, context=ctx) as r:
        return r.read()

def _aia_context(host):
    """System CAs plus the intermediates named in the server certificate's AIA field."""
    cert, extra = ssl.get_server_certificate((host, 443)), []
    for _ in range(3):
        txt = subprocess.run(["openssl", "x509", "-noout", "-text"], input=cert, capture_output=True, text=True).stdout
        m = re.search(r"CA Issuers - URI:(\S+)", txt)
        if not m:
            break
        der = _get(m.group(1))
        cert = subprocess.run(["openssl", "x509", "-inform", "PEM" if der.startswith(b"-----") else "DER"],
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

def fetch(url, headers=None):
    try:
        return _get(url, headers=headers)
    except (ssl.SSLError, urllib.error.URLError) as e:
        if "CERTIFICATE_VERIFY_FAILED" not in str(e):
            raise
        print("certificate chain incomplete, completing it from the certificate's AIA address")
        return _get(url, _aia_context(urllib.parse.urlparse(url).hostname), headers)
