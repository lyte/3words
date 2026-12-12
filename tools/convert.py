#!/usr/bin/env python3
"""Convert Vlad's 3WORDS XML to puzzles.json.
Run: python3 convert.py puzzles.xml puzzles.json
Applies Vlad's decisions of Dec 11, 2026 and spelling fixes. Safe to re-run."""
import json, re, sys, unicodedata
import xml.etree.ElementTree as ET

src, dst = sys.argv[1], sys.argv[2]
root = ET.parse(src).getroot()
changes = []

# One-line breakdowns are not in the XML. Keep any picture text already in the
# destination file so a re-run does not wipe lines written by hand.
PARADISE_PICTURE = "A promised, perfect park... Paradise"
existing_pictures = {}
try:
    old = json.load(open(dst, encoding="utf-8"))
    for item in old.get("puzzles", []):
        if isinstance(item.get("picture"), str):
            existing_pictures[item.get("id")] = item["picture"]
except (OSError, json.JSONDecodeError):
    pass

# Spelling and grammar fixes, keyed by (1-based quiz number, field). Each is (old, new).
FIXES = {
    (5, "hinttwo"): [("Isrealites", "Israelites")],
    (15, "hintone"): [("exsists", "exists")],
    (26, "words"): [("Pharoah", "Pharaoh")],
    (28, "hinttwo"): [("recieved", "received")],
    (32, "hintone"): [("boldy", "boldly")],
    (34, "hinttwo"): [("wner of", "Owner of")],
    (36, "words"): [("afluent", "affluent")],
    (36, "hintone"): [("who's rule", "whose rule")],
    (42, "hinttwo"): [("A part-time as", "Part-time as")],
    (48, "hinttwo"): [("for it's", "for its")],
    (50, "hinttwo"): [("He found costly garment", "He found a costly garment")],
    (51, "hinttwo"): [("Jesus first miracle", "Jesus' first miracle")],
    (53, "hintone"): [("monayral", "monaural")],
    (60, "hintone"): [("He lead Israel", "He led Israel")],
    (63, "hinttwo"): [("Luke. 10:13-15", "Luke 10:13-15")],
}

# Vlad's decisions
CATEGORY_CHANGES = {46: "place"}          # Ararat is a place
DROP_ALL_HINTS = {24}                     # watchtower: remove both hints
PLACEHOLDER = re.compile(r"^[#.\s]*$")   # hints made only of '#' (and dots)

def clean(s):
    return re.sub(r"\s+", " ", (s or "")).strip()

def fix(n, field, s):
    for old, new in FIXES.get((n, field), []):
        if old in s:
            s = s.replace(old, new)
            changes.append(f"#{n} {field}: '{old}' -> '{new}'")
    return s

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

puzzles, ids = [], set()
for n, q in enumerate(root.findall("quiz"), 1):
    words = fix(n, "words", clean(q.findtext("words"))).split(" ")
    answer = fix(n, "answer", clean(q.findtext("answer")))
    category = clean(q.findtext("category")).lower()
    if n in CATEGORY_CHANGES and category != CATEGORY_CHANGES[n]:
        changes.append(f"#{n} category: '{category}' -> '{CATEGORY_CHANGES[n]}'")
        category = CATEGORY_CHANGES[n]
    hints = []
    if n in DROP_ALL_HINTS:
        changes.append(f"#{n} hints: both removed")
    else:
        for k, field in ((1, "hintone"), (2, "hinttwo")):
            h = fix(n, field, clean(q.findtext(field)))
            if PLACEHOLDER.match(h):
                changes.append(f"#{n} hint {k}: placeholder '{h}' removed")
                continue
            hints.append(h)
    pid = slug(answer)
    if pid in ids:
        pid = pid + "-" + slug(words[0])
    ids.add(pid)
    if pid in existing_pictures:
        picture = existing_pictures[pid]
    elif pid == "paradise":
        picture = PARADISE_PICTURE
    else:
        picture = ""
    puzzles.append({
        "id": pid,
        "category": category,
        "words": words,
        "answer": answer,
        "picture": picture,
        "accept": [],
        "hints": hints,
    })

json.dump({"title": "3WORDS", "puzzles": puzzles}, open(dst, "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
open(dst, "a").write("\n")
print(len(puzzles), "puzzles written to", dst)
for c in changes:
    print("change:", c)
