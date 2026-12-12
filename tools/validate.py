#!/usr/bin/env python3
"""Validate puzzles.json against the original XML."""
import json, re, sys
import xml.etree.ElementTree as ET
from collections import Counter

d = json.load(open(sys.argv[2], encoding="utf-8"))
xs = ET.parse(sys.argv[1]).getroot().findall("quiz")
ps = d["puzzles"]
errs = []
if len(ps) != len(xs): errs.append(f"count {len(ps)} vs xml {len(xs)}")
ids = [p["id"] for p in ps]
if len(set(ids)) != len(ids): errs.append("duplicate ids")
norm = lambda s: re.sub(r"\s+", " ", s or "").strip()
for i, (p, x) in enumerate(zip(ps, xs), 1):
    for k in ("id", "category", "words", "answer", "accept", "hints"):
        if k not in p: errs.append(f"#{i} missing {k}")
    if "picture" in p and not isinstance(p["picture"], str):
        errs.append(f"#{i} picture must be a string")
    if p["category"] not in ("person", "place", "event", "thing"): errs.append(f"#{i} bad category {p['category']}")
    if len(p["words"]) != 3: errs.append(f"#{i} words {p['words']}")
    # same puzzle as XML (apart from the Pharaoh/affluent spelling fixes)
    xw = norm(x.findtext("words")).replace("Pharoah", "Pharaoh").replace("afluent", "affluent").split(" ")
    if p["words"] != xw: errs.append(f"#{i} words differ from XML: {p['words']} vs {xw}")
    if p["answer"] != norm(x.findtext("answer")): errs.append(f"#{i} answer differs")
    L = p["answer"][0].lower()
    if not all(w.lstrip(",").strip()[0].lower() == L for w in p["words"]): errs.append(f"#{i} first letters differ")
    if len(p["hints"]) > 2 or any(not h.strip() or re.fullmatch(r"[#.\s]*", h) for h in p["hints"]): errs.append(f"#{i} bad hints {p['hints']}")
    if any(v != v.strip() or "  " in v for v in p["words"] + p["hints"] + [p["answer"]]): errs.append(f"#{i} stray spaces")
print("puzzles:", len(ps), Counter(p["category"] for p in ps))
print("hint counts:", Counter(len(p["hints"]) for p in ps))
print("ids with suffix:", [i for i in ids if "-" in i])
if errs:
    print("ERRORS:\n" + "\n".join(errs))
    sys.exit(1)
print("OK")
