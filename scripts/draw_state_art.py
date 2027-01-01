"""Draws the 50 states: the shape of each, and below it where it is in the country. The outlines are from the US
Census Bureau (public domain), simplified by us-atlas (ISC license), https://github.com/topojson/us-atlas
Run: python3 scripts/draw_state_art.py states-albers-10m.json"""
import json
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'public' / 'art' / 'states'
COLORS = ['#f58a1f', '#3fa34d', '#4ba3d4', '#e0453a', '#a764c9', '#fbb516', '#2aa7a0', '#e0558a']
NOT_STATES = {'District of Columbia', 'Puerto Rico', 'Guam', 'American Samoa', 'United States Virgin Islands', 'Commonwealth of the Northern Mariana Islands'}
topo = json.load(open(sys.argv[1]))
(kx, ky), (tx, ty) = topo['transform']['scale'], topo['transform']['translate']

def arc(i):
    x = y = 0
    out = []
    for dx, dy in topo['arcs'][i if i >= 0 else ~i]:
        x, y = x + dx, y + dy
        out.append((x * kx + tx, y * ky + ty))
    return out if i >= 0 else out[::-1]
def rings(shape):
    polygons = [shape['arcs']] if shape['type'] == 'Polygon' else shape['arcs']
    for polygon in polygons:
        for ring in polygon[:1]:
            points = []
            for i in ring: points += arc(i)[1 if points else 0:]
            yield points
def area(ps): return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ps, ps[1:] + ps[:1]))) / 2
def thin(ps, gap):
    """Simplifies a closed line: leaves out what moves it by less than gap (Douglas-Peucker)."""
    def half(part):
        (ax, ay), (bx, by) = part[0], part[-1]
        long = ((bx - ax) ** 2 + (by - ay) ** 2) ** .5 or 1e-9
        far, at = max((abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / long, i) for i, (x, y) in enumerate(part))
        return half(part[:at + 1])[:-1] + half(part[at:]) if far > gap and 0 < at < len(part) - 1 else [part[0], part[-1]]
    far = max(range(len(ps)), key=lambda i: (ps[i][0] - ps[0][0]) ** 2 + (ps[i][1] - ps[0][1]) ** 2)
    return half(ps[:far + 1])[:-1] + half(ps[far:])
def path(shapes, k, dx, dy, gap, least):
    parts = [thin(ps, gap / k) for ps in shapes if area(ps) * k * k > least]
    return ''.join('M' + 'L'.join(f'{x * k + dx:.1f} {y * k + dy:.1f}' for x, y in ps[:-1]) + 'Z' for ps in parts if len(ps) > 3)

states = {s['properties']['name']: list(rings(s)) for s in topo['objects']['states']['geometries'] if s['properties']['name'] not in NOT_STATES}
assert len(states) == 50
MAP = .058
country = ''.join(path(shape, MAP, 22, 64, .25, .15) for shape in states.values())
OUT.mkdir(exist_ok=True)
for i, (name, shape) in enumerate(sorted(states.items())):
    big = [ps for ps in shape if area(ps) > max(map(area, shape)) * .004]
    xs, ys = [x for ps in big for x, _ in ps], [y for ps in big for _, y in ps]
    w, h = max(xs) - min(xs), max(ys) - min(ys)
    k = min(96 / w, 58 / h)
    d = path(big, k, 50 - (min(xs) + w / 2) * k, 31 - (min(ys) + h / 2) * k, .35, .6)
    small = path(shape, MAP, 22, 64, .2, .05)
    cx, cy = (min(xs) + w / 2) * MAP + 22, (min(ys) + h / 2) * MAP + 64
    mark = f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="4" fill="none" stroke="#e02424" stroke-width="1.6"/>' if max(w, h) * MAP < 5 else ''
    (OUT / f'{name.lower().replace(" ", "-")}.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 102 102"><path d="{d}" fill="{COLORS[i * 3 % 8]}" stroke="#222" stroke-width="2.5" stroke-linejoin="round"/>'
        f'<path d="{country}" fill="#d5dee6" stroke="#8d99a5" stroke-width=".5"/><path d="{small}" fill="#e02424" stroke="#e02424" stroke-width="1"/>{mark}</svg>\n')
