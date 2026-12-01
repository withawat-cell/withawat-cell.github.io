"""Look up the institutions of each journal paper's co-authors and keep them in content-raw/collaborators-cache.json.

    python scripts/fetch_collaborators.py            look up papers that are not in the cache yet
    python scripts/fetch_collaborators.py --all      look every paper up again
    python scripts/fetch_collaborators.py --dry-run  only list what would be looked up

Run it after adding journal articles (they need a DOI link). The answers come from OpenAlex
(https://openalex.org, free, no key): the institutions printed on each paper, with their city and
position. Only the DOIs are sent. The result is committed, so the normal build never needs the
network; a paper OpenAlex does not know yet is remembered as "not found" and tried again next run.
Needs network.
"""
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import pubdata  # noqa: E402

ROOT = os.path.dirname(HERE)
CACHE = os.path.join(ROOT, "content-raw", "collaborators-cache.json")
UA = {"User-Agent": "thz-el-build/1.0 (research group website)"}
API = "https://api.openalex.org"


def doi_of(link):
    m = re.search(r"(10\.\d{4,9}/\S+)", link or "")
    return m.group(1).rstrip(").,;").lower() if m else None


def journal_dois():
    return [d for d in (doi_of(r["doi"]) for _y, rows in pubdata.read_tables("publications-journal-articles.md") for r in rows) if d]


def get(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as resp:
                return json.load(resp)
        except Exception as e:                                   # network hiccup: wait and try again
            print(f"  retry {attempt + 1}: {e}")
            time.sleep(2 + 2 * attempt)
    raise SystemExit(f"could not reach {url}")


def chunks(items, n):
    for i in range(0, len(items), n):
        yield items[i:i + n]


def load_cache():
    if os.path.exists(CACHE):
        with open(CACHE, encoding="utf-8") as f:
            return json.load(f)
    return {"_about": "", "papers": {}}


def main():
    cache = load_cache()
    papers = cache["papers"]
    dois = journal_dois()
    todo = dois if "--all" in sys.argv else [d for d in dois if papers.get(d) is None]
    print(f"{len(dois)} journal articles with a DOI; {len(todo)} to look up")
    if "--dry-run" in sys.argv or not todo:
        for d in todo:
            print("  ", d)
        return

    found = {}
    for chunk in chunks(todo, 40):
        flt = "|".join("https://doi.org/" + d for d in chunk)
        url = f"{API}/works?" + urllib.parse.urlencode(
            {"filter": "doi:" + flt, "per-page": 100, "select": "doi,authorships"}, safe=":/|")
        for w in get(url)["results"]:
            found[w["doi"].replace("https://doi.org/", "").lower()] = w
        time.sleep(0.4)

    inst_ids = sorted({i["id"].rsplit("/", 1)[-1] for w in found.values() for a in w["authorships"] for i in a["institutions"]})
    insts = {}
    for chunk in chunks(inst_ids, 50):
        url = f"{API}/institutions?" + urllib.parse.urlencode(
            {"filter": "openalex:" + "|".join(chunk), "per-page": 100, "select": "id,display_name,country_code,geo"}, safe=":/|")
        for it in get(url)["results"]:
            insts[it["id"].rsplit("/", 1)[-1]] = it
        time.sleep(0.4)

    missing = []
    for d in todo:
        w = found.get(d)
        if w is None:
            papers[d] = None                                      # OpenAlex does not know this paper (yet)
            missing.append(d)
            continue
        seen = {}
        for a in w["authorships"]:
            for i in a["institutions"]:
                it = insts.get(i["id"].rsplit("/", 1)[-1])
                geo = (it or {}).get("geo") or {}
                if not it or geo.get("latitude") is None:
                    print(f"  no position for {i['display_name']!r} ({d})")
                    continue
                seen[it["display_name"]] = {"name": it["display_name"], "cc": it["country_code"], "city": geo.get("city") or "",
                                            "lat": round(geo["latitude"], 4), "lon": round(geo["longitude"], 4)}
        papers[d] = sorted(seen.values(), key=lambda x: x["name"])

    cache["_about"] = ("Institutions of the co-authors of each journal article, from OpenAlex, written by "
                       "scripts/fetch_collaborators.py. Keyed by DOI; null = OpenAlex did not know the paper yet. Do not edit by hand.")
    cache["papers"] = {k: papers[k] for k in sorted(papers)}
    with open(CACHE, "w", encoding="utf-8", newline="\n") as f:
        json.dump(cache, f, ensure_ascii=False, indent=0)
        f.write("\n")
    print(f"Wrote content-raw/collaborators-cache.json: {len(todo) - len(missing)} looked up, {len(missing)} not found")
    for d in missing:
        print("  not found:", d)


if __name__ == "__main__":
    main()
