#!/usr/bin/env python3
"""
生成 Life · Travel 地图用的数据：
  public/geo/world.json   世界（国家级）
  public/geo/china.json   中国（省级行政区）
  public/geo/us.json      美国（州）
  lib/life/travel/regions.ts  地区代码与中英文名

数据来源：Natural Earth（公有领域），https://www.naturalearthdata.com/
需要下载（geojson 版本，放在同一个目录里）：
  ne_50m_admin_0_countries_lakes.geojson
  ne_10m_admin_1_states_provinces_lakes.geojson
  ne_10m_admin_0_disputed_areas.geojson
用法：python3 scripts/travel-geo.py <上面文件所在的目录>
依赖：numpy、Pillow

地图不画国界线：世界层只画海岸线，国家之间靠字符纹理区分。
存在主权争议、且是从某个国家里划出来的地区（例如克什米尔、阿克赛钦、藏南、克里米亚、
南海诸岛），一律作为「中性陆地」：有纹理，但不归属任何国家，也不能点选。
本身就是一个完整地区的（例如台湾、科索沃、西撒哈拉、北塞浦路斯），按地名单独显示，
不附加任何主权说明。
"""

import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

SRC = sys.argv[1] if len(sys.argv) > 1 else "."
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_GEO = os.path.join(ROOT, "public", "geo")
OUT_TS = os.path.join(ROOT, "lib", "life", "travel", "regions.ts")

SEA, NEUTRAL, BASE = 0, 1, 2  # 网格取值：0 海，1 中性/其他陆地，2+k 第 k 个地区

WORLD_STEP = 0.6     # 世界网格间距（度）
DETAIL_STEP = 0.25   # 中国、美国网格间距（度）


def load(name):
    with open(os.path.join(SRC, name), encoding="utf-8") as f:
        return json.load(f)["features"]


def polygons(geom):
    if geom is None:
        return []
    return geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]


def ring_area(r):
    a = 0.0
    for (x1, y1), (x2, y2) in zip(r, r[1:]):
        a += x1 * y2 - x2 * y1
    return abs(a) / 2


def bbox(geom):
    xs, ys = [], []
    for poly in polygons(geom):
        for x, y in poly[0]:
            xs.append(x)
            ys.append(y)
    return (min(xs), max(xs), min(ys), max(ys)) if xs else None


def hits(b, box, pad=0.5):
    return b is not None and b[0] <= box[1] + pad and b[1] >= box[0] - pad and b[2] <= box[3] + pad and b[3] >= box[2] - pad


def rnd(x):  # 与 JS 的 Math.floor(x + 0.5) 一致
    return int(math.floor(x + 0.5))


# ---------------------------------------------------------------- 栅格化

class Raster:
    """经纬度范围内的整数栅格，用来判断网格点属于哪个地区。"""

    def __init__(self, lon0, lon1, lat0, lat1, res):
        self.lon0, self.lat1, self.res = lon0, lat1, res
        self.w = int(math.ceil((lon1 - lon0) / res))
        self.h = int(math.ceil((lat1 - lat0) / res))
        self.img = Image.new("I", (self.w, self.h), SEA)
        self.draw = ImageDraw.Draw(self.img)

    def xy(self, ring):
        return [((x - self.lon0) / self.res, (self.lat1 - y) / self.res) for x, y in ring]

    def fill(self, polys, value, hole_value=SEA):
        # 先画大的再画小的，湖中岛不会被湖的「洞」盖掉
        for poly in sorted(polys, key=lambda p: -ring_area(p[0])):
            if len(poly[0]) >= 3:
                self.draw.polygon(self.xy(poly[0]), fill=value)
            for hole in poly[1:]:
                if len(hole) >= 3:
                    self.draw.polygon(self.xy(hole), fill=hole_value)

    def array(self):
        return np.array(self.img, dtype=np.int32)

    def mask(self, polys):
        m = Image.new("L", (self.w, self.h), 0)
        d = ImageDraw.Draw(m)
        for poly in polys:
            if len(poly[0]) >= 3:
                d.polygon(self.xy(poly[0]), fill=1)
            for hole in poly[1:]:
                if len(hole) >= 3:
                    d.polygon(self.xy(hole), fill=0)
        return np.array(m, dtype=bool)

    def sample(self, arr, lon, lat):
        x = np.clip(((lon - self.lon0) / self.res).astype(int), 0, self.w - 1)
        y = np.clip(((self.lat1 - lat) / self.res).astype(int), 0, self.h - 1)
        return arr[y, x]


# ---------------------------------------------------------------- 网格
# 等面积网格：每一行纬度带的点数与 cos(纬度) 成正比。前端用同样的公式还原位置。

def grid_cells(lon0, lon1, lat0, lat1, step):
    rows = rnd((lat1 - lat0) / step)
    lons, lats = [], []
    for r in range(rows):
        lat = lat0 + (r + 0.5) * step
        n = max(1, rnd((lon1 - lon0) * math.cos(math.radians(lat)) / step))
        for c in range(n):
            lons.append(lon0 + (c + 0.5) * (lon1 - lon0) / n)
            lats.append(lat)
    return np.array(lons), np.array(lats)


def rle(values):
    out = []
    prev, run = None, 0
    for v in values.tolist():
        if v == prev:
            run += 1
        else:
            if prev is not None:
                out += [prev, run]
            prev, run = v, 1
    out += [prev, run]
    return out


# ---------------------------------------------------------------- 线条

def edge_key(a, b):
    A = (round(a[0], 6), round(a[1], 6))
    B = (round(b[0], 6), round(b[1], 6))
    return (A, B) if A < B else (B, A)


def is_cut(a, b):
    # Natural Earth 在 ±180° 经线和南极点处切开多边形，这些切口不是真正的海岸线
    if abs(a[0]) > 179.999 and abs(b[0]) > 179.999:
        return True
    if a[1] < -89.9 and b[1] < -89.9:
        return True
    return False


def chain(edges):
    """把一组无向边连成尽量长的折线。"""
    adj = {}
    for a, b in edges:
        adj.setdefault(a, []).append(b)
        adj.setdefault(b, []).append(a)
    used = set()
    lines = []

    def walk(start, nxt):
        line = [start, nxt]
        used.add(edge_key(start, nxt))
        cur, prev = nxt, start
        while True:
            cand = [p for p in adj[cur] if edge_key(cur, p) not in used]
            if len(cand) != 1 and len(adj[cur]) != 2:
                break
            if not cand:
                break
            p = cand[0]
            used.add(edge_key(cur, p))
            line.append(p)
            prev, cur = cur, p
        return line

    # 先从端点（度数不为 2）出发，再处理闭合环
    for node, ns in adj.items():
        if len(ns) != 2:
            for n in ns:
                if edge_key(node, n) not in used:
                    lines.append(walk(node, n))
    for node, ns in adj.items():
        for n in ns:
            if edge_key(node, n) not in used:
                lines.append(walk(node, n))
    return lines


def simplify(line, tol):
    """Douglas–Peucker。"""
    pts = np.array(line, dtype=float)
    if len(pts) < 3:
        return line
    keep = np.zeros(len(pts), dtype=bool)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        if j <= i + 1:
            continue
        a, b = pts[i], pts[j]
        seg = pts[i + 1:j]
        ab = b - a
        L = np.hypot(*ab)
        if L == 0:
            d = np.hypot(*(seg - a).T)
        else:
            d = np.abs(ab[0] * (seg[:, 1] - a[1]) - ab[1] * (seg[:, 0] - a[0])) / L
        k = int(np.argmax(d))
        if d[k] > tol:
            m = i + 1 + k
            keep[m] = True
            stack += [(i, m), (m, j)]
    return [tuple(p) for p in pts[keep]]


def encode_line(line, scale):
    q = [(rnd(x * scale), rnd(y * scale)) for x, y in line]
    out = [q[0][0], q[0][1]]
    for (x0, y0), (x1, y1) in zip(q, q[1:]):
        if (x1, y1) != (x0, y0):
            out += [x1 - x0, y1 - y0]
    return out


def extent(line):
    xs = [p[0] for p in line]
    ys = [p[1] for p in line]
    return max(max(xs) - min(xs), max(ys) - min(ys))


# ---------------------------------------------------------------- 名字

COUNTRY_NAMES = {  # 统一用简洁、中性的地名
    "CHN": ("中国", "China"),
    "USA": ("美国", "United States"),
    "TWN": ("台湾", "Taiwan"),
    "CYN": ("北塞浦路斯", "Northern Cyprus"),
    "PSE": ("巴勒斯坦", "Palestine"),
    "ESH": ("西撒哈拉", "Western Sahara"),
    "GBR": ("英国", "United Kingdom"),
    "RUS": ("俄罗斯", "Russia"),
    "KOR": ("韩国", "South Korea"),
    "PRK": ("朝鲜", "North Korea"),
    "COD": ("刚果（金）", "DR Congo"),
    "COG": ("刚果（布）", "Republic of the Congo"),
    "CZE": ("捷克", "Czechia"),
    "LAO": ("老挝", "Laos"),
    "VNM": ("越南", "Vietnam"),
    "IRN": ("伊朗", "Iran"),
    "SYR": ("叙利亚", "Syria"),
    "BOL": ("玻利维亚", "Bolivia"),
    "VEN": ("委内瑞拉", "Venezuela"),
    "TZA": ("坦桑尼亚", "Tanzania"),
    "MDA": ("摩尔多瓦", "Moldova"),
    "BRN": ("文莱", "Brunei"),
    "MKD": ("北马其顿", "North Macedonia"),
    "SWZ": ("斯威士兰", "Eswatini"),
    "FSM": ("密克罗尼西亚", "Micronesia"),
    "ATA": ("南极洲", "Antarctica"),
    "FLK": ("福克兰群岛（马尔维纳斯）", "Falkland Islands (Malvinas)"),
    "IOT": ("查戈斯群岛", "Chagos Archipelago"),
    "TLS": ("东帝汶", "Timor-Leste"),
    "CIV": ("科特迪瓦", "Côte d'Ivoire"),
    "ARE": ("阿联酋", "United Arab Emirates"),
}
FORCE_NEUTRAL = {"KAS"}  # 锡亚琴冰川：印巴争议，按中性陆地处理

CHINA_SHORT = ["维吾尔自治区", "壮族自治区", "回族自治区", "特别行政区", "自治区", "省", "市"]
CHINA_EN = {"XZ": "Tibet", "NM": "Inner Mongolia", "HK": "Hong Kong", "MO": "Macau"}
US_FIX = {"DC": ("华盛顿特区", "Washington, D.C."), "NE": ("内布拉斯加", None), "WV": ("西弗吉尼亚", None)}


def china_short(zh):
    for s in CHINA_SHORT:
        if zh.endswith(s) and len(zh) > len(s) + 1:
            return zh[: -len(s)]
    return zh


# ---------------------------------------------------------------- 主流程

def main():
    os.makedirs(OUT_GEO, exist_ok=True)
    adm0 = load("ne_50m_admin_0_countries_lakes.geojson")
    adm1 = load("ne_10m_admin_1_states_provinces_lakes.geojson")
    disputed = load("ne_10m_admin_0_disputed_areas.geojson")

    # ---------- 世界层的地区
    merge_into_china = {"HKG", "MAC"}
    countries = {}  # id -> dict
    feats0 = []
    def feat_area(f):
        return sum(ring_area(p[0]) for p in polygons(f["geometry"]))

    for f in sorted(adm0, key=lambda f: -feat_area(f)):
        p = f["properties"]
        a3 = p["ADM0_A3"]
        if a3 in FORCE_NEUTRAL:
            feats0.append((None, f))
            continue
        cid = "CHN" if a3 in merge_into_china else (p["ISO_A3_EH"] if p["ISO_A3_EH"] not in ("-99", None) else a3)
        feats0.append((cid, f))
        # 同一个代码可能对应多块（例如澳大利亚的海外小岛），名字取面积最大的那块
        if a3 in merge_into_china or cid in countries:
            continue
        zh, en = COUNTRY_NAMES.get(cid, (p.get("NAME_ZH") or p["NAME"], p.get("NAME_EN") or p["NAME"]))
        countries[cid] = {"zh": zh, "en": en, "at": [round(p["LABEL_X"], 2), round(p["LABEL_Y"], 2)]}
    ids = sorted(countries)
    index = {cid: BASE + i for i, cid in enumerate(ids)}
    index[None] = NEUTRAL

    world = Raster(-180, 180, -90, 90, 0.05)
    for cid, f in feats0:  # 已按面积从大到小排好
        world.fill(polygons(f["geometry"]), index[cid])
    W = world.array()

    # ---------- 争议地区：从某国划出、且被他国主张的部分 → 中性陆地
    neutral_mask = np.zeros_like(W, dtype=bool)
    counts = np.bincount(W.ravel(), minlength=BASE + len(ids))
    keep_whole = {"PSX"}  # 加沙、约旦河西岸属于巴勒斯坦这个地区本身，不再拆开
    print("争议地区处理：")
    for f in disputed:
        p = f["properties"]
        note = p.get("NOTE_BRK") or ""
        if p.get("ADM0_A3") in keep_whole:
            continue
        claimed = "Claimed by" in note or "Between" in note or "Claimed" in note
        if not claimed:
            continue
        m = world.mask(polygons(f["geometry"]))
        vals = W[m]
        vals = vals[vals >= BASE]
        if vals.size == 0:
            continue
        dom = int(np.bincount(vals).argmax())
        if dom < BASE:
            continue
        frac = vals.size / counts[dom]
        name = p.get("BRK_NAME")
        if frac >= 0.6:
            print(f"  保留为独立地区  {name}（{ids[dom - BASE]}）")
            continue
        neutral_mask |= m & (W >= BASE)
        print(f"  中性陆地        {name}（原属 {ids[dom - BASE]}，占比 {frac:.2f}）")
    W[neutral_mask] = NEUTRAL

    lon, lat = grid_cells(-180, 180, -90, 90, WORLD_STEP)
    cells = world.sample(W, lon, lat)
    present = set(np.unique(cells).tolist())
    extra = []
    for cid in ids:
        if index[cid] not in present:
            x, y = countries[cid]["at"]
            extra.append([round(x, 2), round(y, 2), index[cid] - BASE])

    # 海岸线：只被一个国家使用的边（相邻国家共用的边就是国界，不画）
    edge_count, edge_owner = {}, {}
    for cid, f in feats0:
        for poly in polygons(f["geometry"]):
            for r in poly:
                for a, b in zip(r, r[1:]):
                    k = edge_key(a, b)
                    if k[0] == k[1]:
                        continue
                    edge_count[k] = edge_count.get(k, 0) + 1
                    edge_owner[k] = cid
    by_owner = {}
    for k, n in edge_count.items():
        if n == 1 and not is_cut(*k):
            by_owner.setdefault(edge_owner[k], []).append(k)
    coast = []
    for cid, edges in by_owner.items():
        for line in chain(edges):
            if extent(line) < 0.25:
                continue
            s = simplify(line, 0.06)
            if len(s) >= 2:
                coast.append([index[cid] - BASE if cid else -1] + encode_line(s, 100))

    world_json = {
        "v": 1, "step": WORLD_STEP, "regions": ids,
        "cells": rle(cells), "extra": extra, "coast": coast,
    }
    write_json("world.json", world_json)

    # ---------- 中国、美国
    focus_sets = {
        "china": {
            "parts": [(73.0, 135.5, 17.5, 54.0)],
            "pick": lambda p: (
                None if p["iso_3166_2"] == "CN-X01~" else
                p["iso_3166_2"].split("-")[1] if p["adm0_a3"] == "CHN" else
                "HK" if p["adm0_a3"] == "HKG" else
                "MO" if p["adm0_a3"] == "MAC" else
                "TWN" if p["adm0_a3"] == "TWN" else None),
        },
        "us": {
            "parts": [(-125.0, -66.5, 24.0, 49.5), (-180.0, -129.5, 51.0, 71.5), (172.0, 180.0, 51.0, 53.5), (-160.5, -154.5, 18.5, 22.5)],
            "pick": lambda p: p["iso_3166_2"].split("-")[1] if p["adm0_a3"] == "USA" else None,
        },
    }
    names = {"china": {}, "us": {}}
    neutral_src = [f for f in disputed
                   if ("Claimed" in (f["properties"].get("NOTE_BRK") or "") or "Between" in (f["properties"].get("NOTE_BRK") or ""))
                   and f["properties"].get("ADM0_A3") not in keep_whole and f["properties"].get("ADM0_A3") != "TWN"]
    adm1_boxes = [bbox(f["geometry"]) for f in adm1]
    for key, cfg in focus_sets.items():
        feats = []
        for f in adm1:
            rid = cfg["pick"](f["properties"])
            if rid:
                feats.append((rid, f))
        rids = sorted({r for r, _ in feats})
        if key == "china":
            rids = [r for r in rids if r != "TWN"] + ["TWN"]  # 台湾放最后，地图上引用世界层的记录
        ridx = {r: BASE + i for i, r in enumerate(rids)}
        for rid, f in feats:
            p = f["properties"]
            if rid == "TWN" or rid in names[key]:
                continue
            if key == "china":
                zh = {"HK": "香港", "MO": "澳门"}.get(rid, china_short(p["name_zh"]))
                en = CHINA_EN.get(rid, p["name_en"])
            else:
                zh = p["name_zh"].removesuffix("州") if p["name_zh"].endswith("州") else p["name_zh"]
                en = p["name_en"]
                if rid in US_FIX:
                    zh = US_FIX[rid][0]
                    en = US_FIX[rid][1] or en
            if rid not in names[key]:
                names[key][rid] = {"zh": zh, "en": en, "at": [round(p["longitude"], 2), round(p["latitude"], 2)]}
        if key == "china":
            names["china"]["HK"]["at"] = [114.17, 22.32]
            names["china"]["MO"]["at"] = [113.55, 22.17]

        parts_out = []
        extra = []
        seen = set()
        dmasks = []
        for box in cfg["parts"]:
            lo0, lo1, la0, la1 = box
            R = Raster(lo0, lo1, la0, la1, 0.02)
            # 其他国家的陆地也画上，作为「其他陆地」
            for f, b in zip(adm1, adm1_boxes):
                if hits(b, box):
                    R.fill(polygons(f["geometry"]), NEUTRAL)
            for rid, f in feats:
                if hits(bbox(f["geometry"]), box):
                    R.fill(polygons(f["geometry"]), ridx[rid], hole_value=SEA)
            A = R.array()
            dm = np.zeros_like(A, dtype=bool)
            for f in neutral_src:
                if hits(bbox(f["geometry"]), box):
                    dm |= R.mask(polygons(f["geometry"]))
            dmasks.append((box, R, dm))
            A[dm & (A >= BASE)] = NEUTRAL
            lon, lat = grid_cells(lo0, lo1, la0, la1, DETAIL_STEP)
            cells = R.sample(A, lon, lat)
            seen |= set(np.unique(cells).tolist())
            parts_out.append({"box": [lo0, lo1, la0, la1], "cells": rle(cells)})
        for r in rids:
            if ridx[r] not in seen:
                at = names[key][r]["at"] if r in names[key] else countries[r]["at"]
                extra.append([at[0], at[1], ridx[r] - BASE])

        # 边界：两个不同地区共用的边；海岸：在全球 admin-1 里只出现一次的边
        global_count = {}
        for f, b in zip(adm1, adm1_boxes):
            if not any(hits(b, box) for box in cfg["parts"]):
                continue
            for poly in polygons(f["geometry"]):
                for r in poly:
                    for a, b in zip(r, r[1:]):
                        k = edge_key(a, b)
                        if k[0] != k[1]:
                            global_count[k] = global_count.get(k, 0) + 1
        edge_regions = {}
        for rid, f in feats:
            for poly in polygons(f["geometry"]):
                for r in poly:
                    for a, b in zip(r, r[1:]):
                        k = edge_key(a, b)
                        if k[0] != k[1]:
                            edge_regions.setdefault(k, set()).add(rid)
        def disputed_at(x, y):
            for (lo0, lo1, la0, la1), R, dm in dmasks:
                if lo0 <= x <= lo1 and la0 <= y <= la1:
                    return bool(R.sample(dm, np.array([x]), np.array([y]))[0])
            return False

        border_edges, coast_edges = [], []
        for k, rs in edge_regions.items():
            if is_cut(*k):
                continue
            if len(rs) >= 2:
                if not disputed_at((k[0][0] + k[1][0]) / 2, (k[0][1] + k[1][1]) / 2):
                    border_edges.append(k)
            elif global_count.get(k, 0) == 1:
                coast_edges.append(k)
        borders = [encode_line(simplify(l, 0.012), 500) for l in chain(border_edges) if len(l) >= 2]
        coasts = [encode_line(simplify(l, 0.012), 500) for l in chain(coast_edges) if extent(l) >= 0.04]
        out = {"v": 1, "step": DETAIL_STEP, "regions": rids, "parts": parts_out,
               "extra": extra, "coast": coasts, "borders": borders}
        write_json(f"{key}.json", out)

    write_ts(countries, names)


def write_json(name, obj):
    path = os.path.join(OUT_GEO, name)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    print(f"写出 {path}（{os.path.getsize(path) // 1024} KB）")


def ts_str(s):
    return json.dumps(s, ensure_ascii=False)


def write_ts(countries, names):
    lines = [
        "// 由 scripts/travel-geo.py 生成，不要手动修改。",
        "// 地区代码和中英文名，数据来源：Natural Earth（公有领域）。",
        "",
        "export type Place = { zh: string; en: string; at: [number, number] };",
        "",
    ]

    def block(type_name, const_name, table, comment):
        keys = sorted(table)
        lines.append(f"// {comment}")
        lines.append(f"export type {type_name} =")
        for i, k in enumerate(keys):
            lines.append(f'  | "{k}"{";" if i == len(keys) - 1 else ""} // {table[k]["zh"]} {table[k]["en"]}')
        lines.append("")
        lines.append(f"export const {const_name}: Record<{type_name}, Place> = {{")
        for k in keys:
            v = table[k]
            lines.append(f'  {k}: {{ zh: {ts_str(v["zh"])}, en: {ts_str(v["en"])}, at: [{v["at"][0]}, {v["at"][1]}] }},')
        lines.append("};")
        lines.append("")

    block("CountryId", "COUNTRIES", countries, "国家和地区：ISO 3166-1 三位字母代码（没有 ISO 代码的用 Natural Earth 的代码）")
    block("USStateId", "US_STATES", names["us"], "美国的州：两位字母缩写")
    block("ChinaRegionId", "CHINA_REGIONS", names["china"], "中国的省级行政区：ISO 3166-2:CN 代码")
    os.makedirs(os.path.dirname(OUT_TS), exist_ok=True)
    with open(OUT_TS, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"写出 {OUT_TS}")


if __name__ == "__main__":
    main()
