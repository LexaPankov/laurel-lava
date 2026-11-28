"""Builds data/trails.js from the OpenStreetMap data saved in tools/osm/.

Usage (from the repo root):  PYTHONIOENCODING=utf-8 python -I tools/build_trails.py

The JSON files in tools/osm/ were downloaded from the Overpass API (maps.mail.ru server) on 28/11/2026
with these queries (bbox of Madeira and Porto Santo: 32.35,-17.35,33.15,-16.25):
  geom.json  -> rel["route"="hiking"]["network"="rwn"](bbox); out geom;
  pois.json  -> viewpoints, peaks, springs, caves, lakes, tunnels, etc. within 40-120 m of those trails
  falls.json -> waterway=waterfall within 150 m
  biz.json   -> named cafés, restaurants, bars and shops within 700 m
Data © OpenStreetMap contributors, ODbL licence.

The output is language-neutral: real place names are kept as they are in OSM, and everything else is an
English key that the app translates (see i18n.js):
  trail.kmSource  "osm" (distance tag of the relation) | "computed" (measured on the line)
  stop.kind       start, end, peak, viewpoint, waterfall, lake, spring, cave, cape, heritage, watermill,
                  tunnel, shelter, picnic
  stop.role       start | end | stop
  stop.tier       busy (1 pt) | quiet (3) | hidden (5) | secret (8, Porto Santo)
  stop.hot        true when a stop is busy because of a nearby icon or a busy namesake on another trail
  biz.kind        restaurant, cafe, bar, shop, bakery, wine, farm, craft
Stops without a real name have no "name" key; they carry "auto": [key] or [key, arg] instead, and the app
writes the label in the visitor's language:
  ["access", "ER 105"]     access from a road (the OSM from/to tag is only a road number)
  ["end"]                  end of the trail (OSM has no usable name for it)
  ["junction", "PR 6.6"]   point where the trail meets another PR

Orientation: the start of each trail is decided by comparing the relation's from/to tags with named features
near each end of the main line (POIs, peaks, waterfalls, localities, businesses and their addr:city) and with
the ends of other trails that share a from/to name. Only when there is no evidence at all does it fall back to
the order of the relation's members.
"""
import json
import math
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OSM = ROOT / "tools" / "osm"
OUT = ROOT / "data" / "trails.js"

# PROVISIONAL classification for the demo: trails that work as very busy icons.
# To be validated with the mentor / IFCN / data from the regional trail management prototype.
ICONS = {"PR 1", "PR 1.2", "PR 6", "PR 6.1", "PR 8", "PR 9", "PR 11"}
SKIP = {"CR25"}  # Caminho Real 25: long São Vicente-Funchal route, not a PR

# Stop type priority (higher = more interesting as a sticker)
PRIORITY = {"waterfall": 9, "peak": 8, "lake": 7, "viewpoint": 6, "spring": 5, "cave": 5, "cape": 5,
            "heritage": 4, "watermill": 4, "tunnel": 3, "shelter": 2, "picnic": 2}
MAX_DIST = {"waterfall": 200, "lake": 150, "peak": 130}


def haversine(a, b):
    lon1, lat1, lon2, lat2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(h))


def simplify(points, tol):
    """Douglas-Peucker in degrees (good enough at this scale)."""
    if len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        s, e = stack.pop()
        ax, ay = points[s]
        bx, by = points[e]
        dx, dy = bx - ax, by - ay
        norm = dx * dx + dy * dy
        best, idx = 0, None
        for i in range(s + 1, e):
            px, py = points[i]
            if norm == 0:
                d = math.hypot(px - ax, py - ay)
            else:
                t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / norm))
                d = math.hypot(px - (ax + t * dx), py - (ay + t * dy))
            if d > best:
                best, idx = d, i
        if idx is not None and best > tol:
            keep[idx] = True
            stack += [(s, idx), (idx, e)]
    return [p for p, k in zip(points, keep) if k]


def chains_from_ways(ways):
    """Joins the trail's ways by their shared ends and returns continuous chains."""
    segs = [[(round(p["lon"], 7), round(p["lat"], 7)) for p in w] for w in ways if len(w) > 1]
    chains = []
    while segs:
        chain = segs.pop(0)
        grown = True
        while grown:
            grown = False
            for i, s in enumerate(segs):
                if s[0] == chain[-1]:
                    chain += s[1:]
                elif s[-1] == chain[-1]:
                    chain += s[::-1][1:]
                elif s[-1] == chain[0]:
                    chain = s[:-1] + chain
                elif s[0] == chain[0]:
                    chain = s[::-1][:-1] + chain
                else:
                    continue
                segs.pop(i)
                grown = True
                break
        chains.append(chain)
    return chains


def length(line):
    return sum(haversine(line[i], line[i + 1]) for i in range(len(line) - 1))


def project(line, pt):
    """Minimum distance (m) from the point to the line, and metres walked up to that point."""
    lat0 = math.radians(pt[1])
    kx, ky = 111320 * math.cos(lat0), 110540
    best = (float("inf"), 0)
    along = 0
    for i in range(len(line) - 1):
        a, b = line[i], line[i + 1]
        ax, ay = (a[0] - pt[0]) * kx, (a[1] - pt[1]) * ky
        bx, by = (b[0] - pt[0]) * kx, (b[1] - pt[1]) * ky
        dx, dy = bx - ax, by - ay
        seg = math.hypot(dx, dy)
        t = 0 if seg == 0 else max(0, min(1, -(ax * dx + ay * dy) / (seg * seg)))
        d = math.hypot(ax + t * dx, ay + t * dy)
        if d < best[0]:
            best = (d, along + t * seg)
        along += seg
    return best


def coords(e):
    if "lat" in e:
        return (e["lon"], e["lat"])
    if "center" in e:
        return (e["center"]["lon"], e["center"]["lat"])
    return None


def poi_kind(t):
    if t.get("waterway") == "waterfall":
        return "waterfall"
    n = t.get("natural")
    if n in ("peak", "volcano"):
        return "peak"
    if n == "spring":
        return "spring"
    if n == "cave_entrance":
        return "cave"
    if n == "water":
        return "lake"
    if n == "cape":
        return "cape"
    if t.get("tourism") == "viewpoint":
        return "viewpoint"
    if t.get("tourism") == "picnic_site":
        return "picnic"
    if t.get("tourism") in ("alpine_hut", "wilderness_hut") or t.get("amenity") == "shelter":
        return "shelter"
    if t.get("historic") in ("memorial", "wayside_shrine", "wayside_cross", "church", "monument", "ruins", "chapel"):
        return "heritage"
    if t.get("man_made") == "watermill":
        return "watermill"
    if "tunnel" in t:
        return "tunnel"
    return None


def norm(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return set(w for w in re.findall(r"[a-z0-9]+", s) if len(w) > 3 and w not in {"pico", "levada", "vereda", "casa", "miradouro"})


def name_key(s):
    return " ".join(sorted(norm(s))) or (s or "").lower()


def plain(s):
    """Name for exact comparisons: no accents, lower case, single spaces."""
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return " ".join(s.split())


# In OSM, Madeira's peaks usually carry only the proper name ("Ruivo", "Gato").
# Only the well-known ones are completed; the rest are shown as they are, under the "Peak" label.
PEAKS = {"Ruivo": "Pico Ruivo", "Arieiro": "Pico do Arieiro", "Gato": "Pico do Gato", "Jorge": "Pico do Jorge",
         "Castelo": "Pico do Castelo", "Branco": "Pico Branco", "Torrinhas": "Pico das Torrinhas",
         "Fernandes": "Pico Fernandes", "Alto": "Pico Alto"}
# OSM from/to values that are not usable as a name: the app writes a generic label instead (see "auto")
OVERRIDES = {"Ribeira do u": ["end"], "PR 6.6 (Tunel)": ["junction", "PR 6.6"]}


def stop_label(name, kind):
    """Returns {"name": ...} for real place names or {"auto": [...]} for labels the app must write."""
    if not name:
        return {"auto": ["end"]}
    if name in OVERRIDES:
        return {"auto": OVERRIDES[name]}
    if re.fullmatch(r"ER ?\d+", name):
        return {"auto": ["access", re.sub(r"ER ?", "ER ", name)]}
    name = re.sub(r"\s*\(ER ?\d+\)", "", name).strip()
    if kind == "peak":
        return {"name": PEAKS.get(name, name)}
    if kind == "tunnel" and not name.lower().startswith("túnel"):
        # Portuguese naming, as on the local signs: "Túnel da Levada do Norte"
        return {"name": ("Túnel da " if re.match(r"(Levada|Ribeira)\b", name) else "Túnel ") + name}
    return {"name": name}


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def clean_name(ref, name):
    name = re.sub(r"^PR\s?[\d.]+\s*(VE|VO)?\s*[-–]?\s*", "", name).strip()
    return name or ref


BIZ_KIND = {"cafe": "cafe", "restaurant": "restaurant", "bar": "bar", "pub": "bar", "bakery": "bakery",
            "wine": "wine", "farm": "farm", "craft": "craft", "convenience": "shop"}

# ---------- Orientation ----------
ALIASES = {"areeiro": "arieiro"}  # spelling variants of the same place in OSM
GENERIC = {"ribeira", "ribeiro", "lombo", "caminho", "achada", "lagoa"}  # too common to locate a place
# Trails with no named feature near either end in tools/osm/: start checked by hand against the official
# trail sheets on visitmadeira.com (28/11/2026). Value: approximate (lat, lon) of the start.
KNOWN_STARTS = {
    "PR 2": (32.743, -16.966),  # Fajã dos Cardos, Curral das Freiras; ends north, at Lombo do Urzal (Boaventura)
    "PR 7": (32.818, -17.202),  # ER 101 at Ribeira da Cruz, Porto Moniz/Calheta border; ends at Junqueira
}


def tokens(s):
    """Significant words of a name, for matching from/to tags with nearby features."""
    words = norm(re.sub(r"\s*\([^)]*\)", "", s or ""))
    return frozenset(ALIASES.get(w, w) for w in words if w not in GENERIC)


def gazetteer(pois, biz):
    """Named points (tokens, coords, weight). Long linear features (levadas, roads, streams) are left out:
    their centre says little about where a name is. So are points named after a levada, a path or a PR
    ("Madre da Levada do Barreiro" is the source of the levada, not the "Casa do Barreiro" at its far end)."""
    out = []
    for e in pois:
        t, c = e.get("tags", {}), coords(e)
        if not c or t.get("waterway", "waterfall") != "waterfall" or "highway" in t:
            continue
        for name in {t.get("name"), t.get("name:pt")} - {None}:
            if not re.search(r"\b(levada|vereda|PR ?\d)", name, re.I):
                out.append((tokens(name), c, 1.0))
    for e in biz:
        t, c = e.get("tags", {}), coords(e)
        if not c:
            continue
        if t.get("name"):
            out.append((tokens(t["name"]), c, 0.6))
        for k in ("addr:city", "addr:place"):
            if t.get(k):
                out.append((tokens(t[k]), c, 0.4))
    return [g for g in out if g[0]]


def junctions(groups):
    """If two trails share an end (< 400 m) and a from/to name, that name is located at the shared point."""
    out = []
    for i, a in enumerate(groups):
        for b in groups[i + 1:]:
            shared = {tokens(n) for n in (a["tags"].get("from"), a["tags"].get("to"))} \
                & {tokens(n) for n in (b["tags"].get("from"), b["tags"].get("to"))}
            shared.discard(frozenset())
            if not shared:
                continue
            for p in (a["line"][0], a["line"][-1]):
                for q in (b["line"][0], b["line"][-1]):
                    if haversine(p, q) < 400:
                        mid = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
                        out += [(tok, mid, 1.0) for tok in shared]
    return out


def name_score(name, pt, gaz):
    """0-1: how well `name` is supported by features near `pt` (word overlap × weight × distance decay)."""
    want = tokens(name)
    best = 0
    for toks, c, w in gaz if want else []:
        common = want & toks
        if common:
            d = haversine(pt, c)
            if d < 3000:
                best = max(best, w * len(common) / len(want) * math.exp(-d / 700))
    return best


def orient(g, gaz):
    """Returns the main line running from the `from` end to the `to` end, plus a note on the evidence."""
    line, t = g["line"], g["tags"]
    a, b = line[0], line[-1]
    if t.get("roundtrip") == "yes" or haversine(a, b) < 200:
        return line, "loop"
    fwd = name_score(t.get("from"), a, gaz) + name_score(t.get("to"), b, gaz)
    rev = name_score(t.get("from"), b, gaz) + name_score(t.get("to"), a, gaz)
    if max(fwd, rev) >= 0.05:
        note = f"names {fwd:.2f}/{rev:.2f}" + (" weak" if abs(fwd - rev) < 0.25 else "")
        return (line[::-1] if rev > fwd else line), note
    if g["ref"] in KNOWN_STARTS:
        start = KNOWN_STARTS[g["ref"]][::-1]
        return (line[::-1] if haversine(b, start) < haversine(a, start) else line), "checked by hand"
    # No evidence: the start is the end closest to the relation's first way (relations are usually
    # ordered from start to finish, but not always)
    first = g["ways"][0][len(g["ways"][0]) // 2]
    first = (first["lon"], first["lat"])
    if haversine(b, first) < haversine(a, first):
        return line[::-1], "member order"
    return line, "member order"


def label(s):
    return s.get("name") or "[" + " ".join(s["auto"]) + "]"


def main():
    rels = json.loads((OSM / "geom.json").read_text(encoding="utf-8"))["elements"]
    pois = json.loads((OSM / "pois.json").read_text(encoding="utf-8"))["elements"]
    pois += json.loads((OSM / "falls.json").read_text(encoding="utf-8"))["elements"]
    biz = json.loads((OSM / "biz.json").read_text(encoding="utf-8"))["elements"]

    candidates = []
    for e in pois:
        t = e.get("tags", {})
        kind, c = poi_kind(t), coords(e)
        name = t.get("name:pt") or t.get("name")
        if name and re.fullmatch(r"[A-Z]{2,5}", name):  # meaningless acronyms (e.g. water tanks)
            continue
        if kind and c and name:
            candidates.append({"name": name, "kind": kind, "c": c, "ele": t.get("ele")})

    businesses = []
    for e in biz:
        t = e.get("tags", {})
        c = coords(e)
        kind = BIZ_KIND.get(t.get("amenity") or t.get("shop"))
        if c and kind and t.get("name"):
            businesses.append({"name": t["name"], "kind": kind, "c": c})

    trails = []
    grouped = {}
    for rel in rels:
        t = rel["tags"]
        if t.get("ref") in SKIP:
            continue
        ways = [m["geometry"] for m in rel.get("members", []) if m["type"] == "way" and m.get("geometry")]
        if not ways:
            continue
        island = "Porto Santo" if rel["bounds"]["minlat"] > 33 else "Madeira"
        ref = t["ref"].replace("PR1", "PR 1") if t["ref"] == "PR1" else t["ref"]
        ref = re.sub(r"\s+V[EO]$", "", ref)  # PR 2 VE / VO in Porto Santo: one single album
        key = (island, ref)
        g = grouped.setdefault(key, {"island": island, "ref": ref, "rels": [], "ways": []})
        g["rels"].append(rel)
        g["ways"] += ways

    groups = list(grouped.values())
    for g in groups:
        g["tags"] = g["rels"][0]["tags"]
        g["chains"] = chains_from_ways(g["ways"])
        g["line"] = max(g["chains"], key=length)
    gaz = gazetteer(pois, biz) + junctions(groups)

    for g in groups:
        island, ref, t, chains = g["island"], g["ref"], g["tags"], g["chains"]
        name = clean_name(ref, t.get("name", ref))
        if len(g["rels"]) > 1:
            name = re.sub(r"\s*\((Este|Oeste)\)", "", name)
        if name == ref and t.get("from") and t.get("to"):  # PR 13.1 has no proper name in OSM
            name = f"{t['from']} – {t['to']}"
        main_line, how = orient(g, gaz)
        total = length(main_line)

        start_name = t.get("from") or name
        end_name = t.get("to")
        stops = [
            {"name": start_name, "kind": "start", "c": main_line[0], "m": 0},
            {"name": end_name, "kind": "end", "c": main_line[-1], "m": total},
        ]
        if t.get("roundtrip") == "yes":
            stops.pop()

        near = []
        seen_names = {name_key(s["name"]) for s in stops}
        # Most interesting types first: if a lake and a tunnel share a name, the lake wins
        for p in sorted(candidates, key=lambda p: -PRIORITY.get(p["kind"], 0)):
            d, along = project(main_line, p["c"])
            if d > MAX_DIST.get(p["kind"], 90):
                continue
            # If it matches an end, the end inherits its type (e.g. the "25 Fontes" end = waterfall)
            merged = False
            for s in stops:
                close = haversine(s["c"], p["c"]) < 600
                if close and name_key(s["name"]) == name_key(p["name"]):
                    merged = True
                if close and haversine(s["c"], p["c"]) < 250 and (norm(s["name"]) & norm(p["name"])):
                    merged = True
                if merged and (s["kind"] == "end" or name_key(s["name"]) == name_key(p["name"])) \
                        and PRIORITY.get(p["kind"], 0) >= 5 and "type_hint" not in s:
                    s["type_hint"] = p["kind"]
                if merged:
                    break
            if merged or name_key(p["name"]) in seen_names:
                continue
            seen_names.add(name_key(p["name"]))
            near.append({**p, "m": along})

        near.sort(key=lambda p: -PRIORITY.get(p["kind"], 0))
        chosen = []
        tunnels = 0
        for p in near:
            if len(chosen) >= 3:
                break
            if p["kind"] == "tunnel":
                if tunnels:
                    continue
            if any(abs(p["m"] - s["m"]) < 350 for s in stops + chosen):
                continue
            if PRIORITY.get(p["kind"], 0) < 2:
                continue
            tunnels += p["kind"] == "tunnel"
            chosen.append(p)

        stops = sorted(stops + chosen, key=lambda s: s["m"])
        icon = ref in ICONS and island == "Madeira"
        tid = slug(("ps-" if island == "Porto Santo" else "") + ref)
        out_stops = []
        for i, s in enumerate(stops, 1):
            if island == "Porto Santo":
                tier = "secret"
            elif icon:
                tier = "busy"
            elif s["kind"] in ("start", "end"):
                tier = "quiet"
            else:
                tier = "hidden"
            kind = s.get("type_hint") or s["kind"]
            out_stops.append({
                "id": f"{tid}-{i:02d}",
                "n": f"{'PS-' if island == 'Porto Santo' else ''}{ref.replace(' ', '')}-{i:02d}",
                **stop_label(s["name"], kind),
                "kind": kind,
                "role": s["kind"] if s["kind"] in ("start", "end") else "stop",
                "lat": round(s["c"][1], 6),
                "lon": round(s["c"][0], 6),
                "km": round(s["m"] / 1000, 1),
                "tier": tier,
                **({"ele": s["ele"]} if s.get("ele") else {}),
            })

        # Businesses near the start or the end (max. 4, the closest ones)
        ends = [main_line[0], main_line[-1]]
        near_biz = []
        for b in businesses:
            d = min(haversine(b["c"], e) for e in ends)
            if d < 800:
                near_biz.append((d, b))
        near_biz.sort(key=lambda x: x[0])
        biz_out, names = [], set()
        for d, b in near_biz:
            if b["name"] in names:
                continue
            names.add(b["name"])
            biz_out.append({"name": b["name"], "kind": b["kind"], "m": round(d / 10) * 10,
                            "lat": round(b["c"][1], 6), "lon": round(b["c"][0], 6)})
            if len(biz_out) == 4:
                break

        lines = [[[round(x, 5), round(y, 5)] for x, y in simplify(c, 0.00004)] for c in chains if length(c) > 60]
        km_osm = t.get("distance")
        trails.append({
            "id": tid,
            "ref": ref,
            "name": name,
            "island": island,
            "from": start_name,
            "to": t.get("to") or "",
            "km": float(km_osm) if km_osm and re.match(r"^[\d.]+$", km_osm) and len(g["rels"]) == 1 else round(total / 1000, 1),
            "kmSource": "osm" if km_osm and len(g["rels"]) == 1 else "computed",
            "roundtrip": t.get("roundtrip") == "yes",
            "icon": icon,
            "fee": t.get("fee") == "yes",
            "tickets": t.get("contact:website:tickets"),
            "web": t.get("website:en") or t.get("website") or t.get("website:pt"),
            "accessNo": t.get("access") == "no",
            "wheelchair": t.get("wheelchair") == "yes",
            "osm": [r["id"] for r in g["rels"]],
            "lines": lines,
            "stops": out_stops,
            "biz": biz_out,
            "_how": how,  # orientation evidence, printed below and not written to trails.js
        })

    # A stop on another trail less than 300 m from an icon shares its pressure: it is also busy
    hot = [(st["lon"], st["lat"]) for tr in trails if tr["icon"] for st in tr["stops"]]
    for tr in trails:
        if tr["icon"] or tr["island"] != "Madeira":
            continue
        for st in tr["stops"]:
            if any(haversine((st["lon"], st["lat"]), h) < 300 for h in hot):
                st["tier"] = "busy"
                st["hot"] = True
    # Second pass: a stop with the same name as a busy stop on another trail is busy too, even when OSM puts
    # it a bit further away (e.g. "Casa de Abrigo do Pico Ruivo" on PR 1.1 and PR 1.3, "25 Fontes" on PR 6,
    # PR 6.5 and PR 13.1). Limited to 3 km so that two different places called "Lagoa" stay apart.
    busy = [(plain(st["name"]), (st["lon"], st["lat"])) for tr in trails if tr["island"] == "Madeira"
            for st in tr["stops"] if st["tier"] == "busy" and st.get("name")]
    for tr in trails:
        if tr["icon"] or tr["island"] != "Madeira":
            continue
        for st in tr["stops"]:
            if st["tier"] != "busy" and st.get("name") and any(
                    n == plain(st["name"]) and haversine(c, (st["lon"], st["lat"])) < 3000 for n, c in busy):
                st["tier"] = "busy"
                st["hot"] = True

    def sort_key(tr):
        major, minor = (tr["ref"].replace("PR", "").strip().split(".") + ["0"])[:2]
        return (tr["island"] != "Madeira", int(major) if major.isdigit() else 999, int(minor) if minor.isdigit() else 0)

    trails.sort(key=sort_key)
    how = {tr["id"]: tr.pop("_how") for tr in trails}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(trails, ensure_ascii=False, separators=(",", ":"))
    OUT.write_text("// Generated by tools/build_trails.py. Data © OpenStreetMap contributors (ODbL).\n"
                   f"window.TRAILS={payload};\n", encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    print(f"{len(trails)} trails, {sum(len(t['stops']) for t in trails)} stickers, {OUT.stat().st_size // 1024} KB")
    for tr in trails:
        print(f"{tr['ref']:8} {tr['island'][:2]} {tr['km']:>5} km {'ICON' if tr['icon'] else '    '} "
              f"{tr['name'][:38]:38} [{how[tr['id']]}] | "
              + " · ".join(f"{label(s)}({s['kind']},{s['km']}{',BUSY' if s.get('hot') else ''})" for s in tr["stops"]))


if __name__ == "__main__":
    main()
