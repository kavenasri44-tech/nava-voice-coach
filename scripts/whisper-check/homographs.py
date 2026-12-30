#!/usr/bin/env python3
"""Fail when a homograph reaches the narrator without a fixed reading.

Usage: homographs.py manifest.json   (same manifest as verify.py; uses "tts" = text sent to
the voice, and "poem": true for poem lines). Exit 1 and list every unresolved word.
A word is resolved when it carries harakat in the text sent to the voice.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
HARAKAT = re.compile("[\u064B-\u065F\u0670]")
SUFFIX = re.compile("^(?:\u200c?(?:هایتان|هایشان|هایمان|هایت|هایش|هایم|های|ها|یتان|یشان|یمان|یت|یش|یم|ی|تان|شان|مان|ای|اش|ام|ات|ت|ش|م|تر|ترین))?$")
data = json.load(open(os.path.join(HERE, "homographs.json"), encoding="utf8"))
WORDS = {k: v for k, v in data["words"].items() if not k.startswith("_") and v}
POEM_ONLY = set(data.get("poemOnly", {}).get("words", []))
NOT_HOMOGRAPH = set(data.get("notHomographs", {}).get("words", []))


def hits(text, poem):
    out = []
    for tok in re.findall(r"[\w\u064B-\u065F\u0670\u200c]+", text):
        if HARAKAT.search(tok):
            continue
        for part in tok.split("\u200c") if "\u200c" in tok else [tok]:
            if part in NOT_HOMOGRAPH:
                continue
            for w in sorted(WORDS, key=len, reverse=True):
                if part.startswith(w) and SUFFIX.match(part[len(w):]):
                    if w in POEM_ONLY and not poem:
                        break
                    out.append((part, w))
                    break
    return out


def main():
    items = json.load(open(sys.argv[1], encoding="utf8"))
    bad = 0
    for it in items:
        for part, w in hits(it.get("tts", it["text"]), bool(it.get("poem"))):
            bad += 1
            print(f"HOMOGRAPH {it.get('id','')}: «{part}» in «{it['text']}» — write the reading inline: {' / '.join(WORDS[w])}")
    print(f"homographs: {bad} unresolved")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
