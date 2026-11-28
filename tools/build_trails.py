"""Genera data/trails.js a partir de los datos de OpenStreetMap guardados en tools/osm/.

Uso (desde la carpeta madeira-album):  python tools/build_trails.py

Los JSON de tools/osm/ se descargaron de la API Overpass (servidor maps.mail.ru) el 28/11/2026
con estas consultas (bbox de Madeira y Porto Santo: 32.35,-17.35,33.15,-16.25):
  geom.json  -> rel["route"="hiking"]["network"="rwn"](bbox); out geom;
  pois.json  -> miradores, picos, fuentes, cuevas, lagos, túneles, etc. a menos de 40-120 m de esos senderos
  falls.json -> waterway=waterfall a menos de 150 m
  biz.json   -> cafés, restaurantes, bares y tiendas con nombre a menos de 700 m
Datos © colaboradores de OpenStreetMap, licencia ODbL.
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

# Clasificación PROVISIONAL de la demo: senderos que funcionan como iconos muy visitados.
# Hay que validarla con el mentor / IFCN / datos del prototipo regional de gestión de senderos.
ICONS = {"PR 1", "PR 1.2", "PR 6", "PR 6.1", "PR 8", "PR 9", "PR 11"}
SKIP = {"CR25"}  # Caminho Real 25: ruta larga São Vicente-Funchal, no es un PR

# Prioridad de tipos de parada (más alto = más interesante como cromo)
PRIORITY = {"cascada": 9, "pico": 8, "lago": 7, "mirador": 6, "fuente": 5, "cueva": 5, "cabo": 5,
            "historia": 4, "molino": 4, "tunel": 3, "refugio": 2, "picnic": 2}
MAX_DIST = {"cascada": 200, "lago": 150, "pico": 130}


def haversine(a, b):
    lon1, lat1, lon2, lat2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(h))


def simplify(points, tol):
    """Douglas-Peucker en grados (suficiente a esta escala)."""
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
    """Une las vías del sendero por sus extremos compartidos y devuelve cadenas continuas."""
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
    """Distancia mínima (m) del punto a la línea y metros recorridos hasta ese punto."""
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


def poi_kind(t):
    if t.get("waterway") == "waterfall":
        return "cascada"
    n = t.get("natural")
    if n in ("peak", "volcano"):
        return "pico"
    if n == "spring":
        return "fuente"
    if n == "cave_entrance":
        return "cueva"
    if n == "water":
        return "lago"
    if n == "cape":
        return "cabo"
    if t.get("tourism") == "viewpoint":
        return "mirador"
    if t.get("tourism") == "picnic_site":
        return "picnic"
    if t.get("tourism") in ("alpine_hut", "wilderness_hut") or t.get("amenity") == "shelter":
        return "refugio"
    if t.get("historic") in ("memorial", "wayside_shrine", "wayside_cross", "church", "monument", "ruins", "chapel"):
        return "historia"
    if t.get("man_made") == "watermill":
        return "molino"
    if "tunnel" in t:
        return "tunel"
    return None


def norm(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return set(w for w in re.findall(r"[a-z0-9]+", s) if len(w) > 3 and w not in {"pico", "levada", "vereda", "casa", "miradouro"})


def name_key(s):
    return " ".join(sorted(norm(s))) or (s or "").lower()


# En OSM los picos de Madeira suelen llevar solo el nombre propio («Ruivo», «Gato»).
# Solo se completan los que tienen un nombre conocido; el resto se muestra tal cual con la etiqueta «Pico».
PEAKS = {"Ruivo": "Pico Ruivo", "Arieiro": "Pico do Arieiro", "Gato": "Pico do Gato", "Jorge": "Pico do Jorge",
         "Castelo": "Pico do Castelo", "Branco": "Pico Branco", "Torrinhas": "Pico das Torrinhas",
         "Fernandes": "Pico Fernandes", "Alto": "Pico Alto"}
OVERRIDES = {"Ribeira do u": "Final del sendero", "PR 6.6 (Tunel)": "Cruce con el PR 6.6"}


def display_name(name, kind):
    name = OVERRIDES.get(name, name)
    if re.fullmatch(r"ER ?\d+", name):
        return "Acceso por la " + name.replace("ER", "ER ").replace("  ", " ")
    name = re.sub(r"\s*\(ER ?\d+\)", "", name).strip()
    if kind == "pico":
        return PEAKS.get(name, name)
    if kind == "tunel" and not name.lower().startswith("túnel"):
        return ("Túnel da " if re.match(r"(Levada|Ribeira)\b", name) else "Túnel ") + name
    return name


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def clean_name(ref, name):
    name = re.sub(r"^PR\s?[\d.]+\s*(VE|VO)?\s*[-–]?\s*", "", name).strip()
    return name or ref


BIZ_KIND = {"cafe": "Café", "restaurant": "Restaurante", "bar": "Bar", "pub": "Bar", "bakery": "Panadería",
            "wine": "Vinos", "farm": "Productos locales", "craft": "Artesanía", "convenience": "Tienda"}


def main():
    rels = json.loads((OSM / "geom.json").read_text(encoding="utf-8"))["elements"]
    pois = json.loads((OSM / "pois.json").read_text(encoding="utf-8"))["elements"]
    pois += json.loads((OSM / "falls.json").read_text(encoding="utf-8"))["elements"]
    biz = json.loads((OSM / "biz.json").read_text(encoding="utf-8"))["elements"]

    def coords(e):
        if "lat" in e:
            return (e["lon"], e["lat"])
        if "center" in e:
            return (e["center"]["lon"], e["center"]["lat"])
        return None

    candidates = []
    for e in pois:
        t = e.get("tags", {})
        kind, c = poi_kind(t), coords(e)
        name = t.get("name:pt") or t.get("name")
        if name and re.fullmatch(r"[A-Z]{2,5}", name):  # siglas sin interés (p. ej. depósitos de agua)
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
        ref = re.sub(r"\s+V[EO]$", "", ref)  # PR 2 VE / VO de Porto Santo: un mismo álbum
        key = (island, ref)
        g = grouped.setdefault(key, {"rels": [], "ways": []})
        g["rels"].append(rel)
        g["ways"] += ways

    for (island, ref), g in grouped.items():
        t = g["rels"][0]["tags"]
        name = clean_name(ref, t.get("name", ref))
        if len(g["rels"]) > 1:
            name = re.sub(r"\s*\((Este|Oeste)\)", "", name)
        if name == ref and t.get("from") and t.get("to"):  # PR 13.1 no tiene nombre propio en OSM
            name = f"{t['from']} – {t['to']}"
        chains = chains_from_ways(g["ways"])
        main_line = max(chains, key=length)
        # Orientar: el inicio es el extremo más próximo a la primera vía de la relación
        first = g["ways"][0][len(g["ways"][0]) // 2]
        first = (first["lon"], first["lat"])
        if haversine(main_line[-1], first) < haversine(main_line[0], first):
            main_line = main_line[::-1]
        total = length(main_line)

        start_name = t.get("from") or name
        end_name = t.get("to") or "Final del sendero"
        stops = [
            {"name": start_name, "kind": "inicio", "c": main_line[0], "m": 0},
            {"name": end_name, "kind": "final", "c": main_line[-1], "m": total},
        ]
        if t.get("roundtrip") == "yes":
            stops.pop()

        near = []
        seen_names = {name_key(s["name"]) for s in stops}
        # Primero los tipos más interesantes: si un lago y un túnel comparten nombre, gana el lago
        for p in sorted(candidates, key=lambda p: -PRIORITY.get(p["kind"], 0)):
            d, along = project(main_line, p["c"])
            if d > MAX_DIST.get(p["kind"], 90):
                continue
            # Si coincide con un extremo, el extremo hereda el tipo (p. ej. final «25 Fontes» = cascada)
            merged = False
            for s in stops:
                close = haversine(s["c"], p["c"]) < 600
                if close and name_key(s["name"]) == name_key(p["name"]):
                    merged = True
                if close and haversine(s["c"], p["c"]) < 250 and (norm(s["name"]) & norm(p["name"])):
                    merged = True
                if merged and (s["kind"] == "final" or name_key(s["name"]) == name_key(p["name"])) \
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
            if p["kind"] == "tunel":
                if tunnels:
                    continue
            if any(abs(p["m"] - s["m"]) < 350 for s in stops + chosen):
                continue
            if PRIORITY.get(p["kind"], 0) < 2:
                continue
            tunnels += p["kind"] == "tunel"
            chosen.append(p)

        stops = sorted(stops + chosen, key=lambda s: s["m"])
        icon = ref in ICONS and island == "Madeira"
        tid = slug(("ps-" if island == "Porto Santo" else "") + ref)
        out_stops = []
        for i, s in enumerate(stops, 1):
            if island == "Porto Santo":
                tier = "secreto"
            elif icon:
                tier = "concurrido"
            elif s["kind"] in ("inicio", "final"):
                tier = "tranquilo"
            else:
                tier = "escondido"
            kind = s.get("type_hint") or s["kind"]
            out_stops.append({
                "id": f"{tid}-{i:02d}",
                "n": f"{'PS-' if island == 'Porto Santo' else ''}{ref.replace(' ', '')}-{i:02d}",
                "name": display_name(s["name"], kind),
                "kind": kind,
                "role": s["kind"] if s["kind"] in ("inicio", "final") else "parada",
                "lat": round(s["c"][1], 6),
                "lon": round(s["c"][0], 6),
                "km": round(s["m"] / 1000, 1),
                "tier": tier,
                **({"ele": s["ele"]} if s.get("ele") else {}),
            })

        # Negocios cerca del inicio o del final (máx. 4, los más próximos)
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
            "kmSource": "osm" if km_osm and len(g["rels"]) == 1 else "calculado",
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
        })

    # Una parada de otro sendero a menos de 300 m de un icono comparte su presión: también es «concurrida»
    hot = [(st["lon"], st["lat"]) for tr in trails if tr["icon"] for st in tr["stops"]]
    for tr in trails:
        if tr["icon"] or tr["island"] != "Madeira":
            continue
        for st in tr["stops"]:
            if any(haversine((st["lon"], st["lat"]), h) < 300 for h in hot):
                st["tier"] = "concurrido"
                st["hot"] = True

    def sort_key(tr):
        nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", tr["ref"])] or [999]
        major, minor = (tr["ref"].replace("PR", "").strip().split(".") + ["0"])[:2]
        return (tr["island"] != "Madeira", int(major) if major.isdigit() else 999, int(minor) if minor.isdigit() else 0)

    trails.sort(key=sort_key)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(trails, ensure_ascii=False, separators=(",", ":"))
    OUT.write_text("// Generado por tools/build_trails.py. Datos © colaboradores de OpenStreetMap (ODbL).\n"
                   f"window.TRAILS={payload};\n", encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    print(f"{len(trails)} senderos, {sum(len(t['stops']) for t in trails)} cromos, {OUT.stat().st_size // 1024} KB")
    for tr in trails:
        print(f"{tr['ref']:8} {tr['island'][:2]} {tr['km']:>5} km {'ICONO' if tr['icon'] else '     '} "
              f"{tr['name'][:38]:38} | " + " · ".join(f"{s['name']}({s['kind']},{s['km']}{',CONCURRIDO' if s.get('hot') else ''})" for s in tr["stops"]))


if __name__ == "__main__":
    main()
