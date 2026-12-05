"""Verify the exact public Pages build and its primary app routes."""
import argparse
import time
from html.parser import HTMLParser
from urllib.parse import urljoin
from urllib.request import urlopen


class Scripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sources = []

    def handle_starttag(self, tag, attrs):
        source = dict(attrs).get("src", "")
        if tag == "script" and "/_next/static/" in source:
            self.sources.append(source)


def check(base, revision):
    def read(path):
        url = urljoin(base, path) + "?release=" + revision
        with urlopen(url, timeout=15) as response:
            return response.read()

    if read("release.txt").decode().strip() != revision:
        raise ValueError("The previous Pages build is still being served")
    scripts = set()
    for path in ["", "account/", "wardrobe/", "outfits/", "import/"]:
        page = read(path).decode()
        parser = Scripts()
        parser.feed(page)
        if "Static Threads" not in page or not parser.sources:
            raise ValueError("Missing application at " + path)
        scripts.update(parser.sources)
    for path in scripts:
        content = read(path).lstrip()
        if not content or content.startswith(b"<"):
            raise ValueError("Missing JavaScript asset at " + path)


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("base")
    args.add_argument("revision")
    options = args.parse_args()
    for attempt in range(5):
        try:
            check(options.base.rstrip("/") + "/", options.revision)
            print("Verified deployed revision, five routes and their JavaScript assets.")
            break
        except (OSError, ValueError):
            if attempt == 4:
                raise
            time.sleep(10)
