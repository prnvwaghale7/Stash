"""Nearest-neighbor text classification using word-frequency vectors."""

import re, math
from collections import Counter
from urllib.parse import unquote

examples = {
    "Fitness": "gym workout workouts running exercise exercises yoga strength training cardio pushups fitness pilates stretching",
    "Entertainment": "entertainment movies film films trailer music album songs song playlist comedy funny memes episode series netflix spotify",
    "Technology": "technology laptop gadgets smartphone tablet review review phones iphone android headphones camera comparison tech",
    "Inspiration": "inspiration moodboard design illustration colors typography branding graphic poster logo creativity artwork",

    "Travel": "tourism flights itinerary hotel trip backpacking vacation japan travel beach pune mountains holiday trekking train sightseeing",
    "Wishlist": "amazon flipkart purchase shop shopping buy price headphones shoes phone laptop gadget jacket fashion myntra wishlist",
    "Interiors": "home house room architecture furniture design decor interiors sofa bedroom",
    "Recipes": "cooking pasta food recipe recipes kitchen dinner breakfast cake chicken pizza baking",
    "Photography": "photos lens photo camera cameras portrait photography lightroom canon nikon",
    "Learning": "tutorial course learn python flask java sql github programming code database html css javascript github education coding exam notes",
}


def words(text):
    return Counter(
        w
        for w in re.findall(r"[^\W_]{3,}", unquote(text).lower())
        if w
        not in "www https http com net the org and for with from watch html index you youtube youtu shorts instagram pinterest spotify reel reels www facebook tiktok share pin video videos channel app shorts embed live link example".split()
    )


def cosine(a, b):
    return sum(a[k] * b[k] for k in a.keys() & b.keys()) / (
        math.hypot(*a.values()) * math.hypot(*b.values()) or 1
    )


def suggest(text, groups, items):
    # Never suggest a shared destination automatically.
    private = {f["id"]: f["name"] for f in groups if f["mine"] and not f["members"] and f["name"].lower() != "inbox"}
    samples = [
        (i, words(name + " " + examples.get(name, ""))) for i, name in private.items()
    ]
    samples.extend(
        (x["folder"], words(x["title"] + " " + x["tags"] + " " + x["url"]))
        for x in items
        if x["folder"] in private
    )
    query = words(text)
    # Avoid treating a platform name alone as a topic.
    for token in ("vimeo", "reddit", "linkedin", "twitter", "youtu", "youtu.be"):
        query.pop(token, None)
    score, group = max(((cosine(query, v), i) for i, v in samples), default=(0, None))
    return dict(
        folder=group if score >= 0.095 else None,
        tags=", ".join(k for k, n in query.most_common(4) if len(k) < 25),
    )
