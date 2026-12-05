"""Replace offers atomically from a permitted full snapshot. Run with psql via stdin."""
import datetime as dt
import json
import os
import subprocess
from urllib.parse import urlsplit
from urllib.request import urlopen


HOSTS = {
    "Zara": "zara.com", "H&M": "hm.com", "NEXT": "next.ie", "MANGO": "mango.com",
    "DIESEL": "diesel.com", "Pull&Bear": "pullandbear.com", "Adidas": "adidas.ie",
    "Puma": "puma.com", "Nike": "nike.com", "New Balance": "newbalance.ie",
    "JD Sports": "jdsports.ie", "Sports Direct": "sportsdirect.com",
}
FIELDS = "retailer product_key name brand category colour sizes pairs_with_categories price_eur original_eur product_url checked_at".split()


def validate(row):
    if not isinstance(row, dict) or set(row) != set(FIELDS):
        raise ValueError("Invalid offer fields")
    host = HOSTS.get(row["retailer"])
    url = urlsplit(row["product_url"])
    if not host or url.scheme != "https" or url.username or url.password or url.port or not (
        url.hostname == host or (url.hostname or "").endswith("." + host)
    ):
        raise ValueError("Invalid product destination")
    for field in ("sizes", "pairs_with_categories"):
        if not isinstance(row[field], list) or not all(isinstance(s, str) and s.strip() for s in row[field]):
            raise ValueError("Invalid size or pairing list")
    for field in set(FIELDS) - {"sizes", "pairs_with_categories", "price_eur", "original_eur"}:
        if not isinstance(row[field], str) or not row[field].strip() or len(row[field]) > 2000:
            raise ValueError("Invalid offer text")
    if not 0 < row["price_eur"] < row["original_eur"] < 10000000:
        raise ValueError("Invalid EUR prices")
    checked = dt.datetime.fromisoformat(row["checked_at"].replace("Z", "+00:00"))
    if checked.tzinfo is None or checked > dt.datetime.now(dt.timezone.utc):
        raise ValueError("Invalid observation time")


def main():
    source = os.environ["SALE_FEED_URL"]
    if not source.startswith("https://"):
        raise ValueError("Configure an approved HTTPS feed")
    with urlopen(source, timeout=30) as response:
        if urlsplit(response.geturl()).scheme != "https":
            raise ValueError("Invalid feed destination")
        raw = response.read(8_000_001)
    if len(raw) > 8_000_000:
        raise ValueError("Feed too large")
    rows = json.loads(raw)
    if not isinstance(rows, list):
        raise ValueError("Expected complete offer snapshot")
    for row in rows:
        validate(row)
    # COPY CSV supplies data only, independently of SQL syntax.
    import csv
    import io
    buf = io.StringIO()
    csv.writer(buf, lineterminator="\n", quoting=csv.QUOTE_ALL).writerow([json.dumps(rows, allow_nan=False)])
    sql = ("begin; create temp table incoming(payload jsonb);\n"
           "copy incoming from stdin with (format csv);\n" + buf.getvalue() + "\\.\n"
           "lock table public.sale_offers in exclusive mode; delete from public.sale_offers;\n"
           "insert into public.sale_offers select o.* from incoming, lateral "
           "jsonb_populate_recordset(null::public.sale_offers,payload) o; commit;\n")
    subprocess.run(["psql", "-X", "-v", "ON_ERROR_STOP=1"], input=sql, text=True, check=True)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        raise SystemExit("Sale feed refresh failed. Check source, schema and database configuration.")
