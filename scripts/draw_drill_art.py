"""Draws the pictures for the words of the drill pages (words/drill-pages.txt) that had none yet, into public/art/drill/:
our own drawings, and OpenMoji pictures (scripts/openmoji/drill/, CC BY-SA 4.0), some with an arrow to the part that is meant.
Run: python3 scripts/draw_drill_art.py (then npm run build)."""
import math
import re
from pathlib import Path

from draw_category_art import A as THINGS, CHOC, DARK, DEEP, GRAY, LEAF, PALE, PINE, RED, STEEL, WOOD, at, bow, c, clip, cloud, dots, drops, e, face, flat, fname, inside, join, leaf, ln, mirror, p, r, ring, shine, star, tube, turn

HERE = Path(__file__).resolve().parent
ART = HERE.parent / 'public' / 'art'
SKIN = '#fbd0a8'
A = {}
def om(name, x=-3, y=-3, size=106):
    """An OpenMoji picture as a part of ours. Skin is never emoji yellow."""
    text = (HERE / 'openmoji' / 'drill' / f'{name}.svg').read_text()
    body = re.sub(r'>\s+<', '><', re.search(r'<svg[^>]*>(.*)</svg>', text, re.S)[1].strip())
    if name in BODIES: body = re.sub('(<(?:path|polyline|polygon)[^>]*fill=")#fcea2b', r'\1#4ba3d4', body, flags=re.I)  # the small figures get clothes
    if name in PEOPLE: body = re.sub('#fcea2b', SKIN, body, flags=re.I)
    return f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="2 2 68 68">{body}</svg>'
def ours(name, x=0, y=0, size=100):
    text = (ART / f'{name}.svg').read_text()
    box, body = re.search(r'viewBox="([^"]+)"', text)[1], re.search(r'<svg[^>]*>(.*)</svg>', text, re.S)[1].strip()
    return f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="{box}">{body}</svg>'
def arrow(x, y, t=0):
    """Points at x, y. t: 0 from the left, 90 from above, 180 from the right."""
    return f'<g transform="translate({x} {y}) rotate({t})"><path d="M0 0L-14 -11V-5H-32V5H-14V11Z" fill="#e02424" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></g>'
def paint(f): return p('M14 46Q4 22 28 22Q34 4 54 12Q78 2 82 26Q102 36 90 56Q96 80 72 80Q62 98 44 86Q16 94 18 68Q4 60 14 46Z', f) + shine(36, 32, 5, 11, 60) + c(92, 88, 6, f) + c(8, 84, 5, f)
def number(n, f): 
    spots = {3: [(26, 84), (50, 84), (74, 84)], 5: [(14, 86), (32, 86), (50, 86), (68, 86), (86, 86)], 8: [(20 + i * 20, y) for y in (80, 93) for i in range(4)]}[n]
    return f'<text x="50" y="68" font-size="82" font-weight="bold" font-family="Arial, sans-serif" text-anchor="middle" fill="{f}" stroke="#222" stroke-width="3">{n}</text>' + ''.join(c(x, y, 5.5, '#fbb516') for x, y in spots)
def coin(f, text, size=34): return c(50, 50, 44, f) + '<circle cx="50" cy="50" r="36" fill="none" stroke="#222" stroke-width="2"/>' + f'<text x="50" y="{50 + size * .36:.0f}" font-size="{size}" font-weight="bold" font-family="Arial, sans-serif" text-anchor="middle" fill="#222">{text}</text>'
def head(x, y, k, hair='#6b3d1c', skin=SKIN): return at(c(50, 50, 40, skin) + p('M8 48Q6 6 50 6Q94 6 92 48Q80 24 50 28Q20 24 8 48Z', hair) + dots([(36, 52), (64, 52)], 4, '#222') + ln('M38 68Q50 79 62 68', 3.5), x, y, k)
def body(x, y, shirt, legs='#3f6fa8', arms='M-12 6L-26 24M12 6L26 24', stand='M-6 32V58M6 32V58'):
    """A standing child with its neck at x, y."""
    return f'<g transform="translate({x} {y})">' + tube(stand, 7, legs) + tube(arms, 6, SKIN) + p('M-13 0Q0 -5 13 0L15 34H-15Z', shirt) + '</g>'
GROUND = '<path d="M0 90Q50 82 100 90V100H0Z" fill="#7cc35a"/>'
SKY = '<rect width="100" height="100" rx="10" fill="#bfe6f9"/>'

BODIES = set('golfer juggler climb kneel walk surf biker'.split())
PEOPLE = set('cowboy bride girl boy child farmer golfer juggler king princess prince witch baby climb kneel cook detective yawn laugh point write thumb kiss dentist doctor surf walk clown biker foot ear tall leg push police shave run frown wrist hiker sleepy'.split())
OPENMOJI = {
    'pill': '1F48A', 'clip': '1F4CE', 'skate': '26F8', 'ape': '1F9A7', 'pine': '1F332', 'bride': '1F470-200D-2640-FE0F', 'bike': '1F6B2', 'bee': '1F41D', 'cube': '1F9CA', 'mule': '1FACF',
    'seed': '1F331', 'wheat': '1F33E', 'seal': '1F9AD', 'snail': '1F40C', 'chain': '26D3', 'mail': '1F4EC', 'shark': '1F988', 'cart': '1F6D2', 'tent': '26FA', 'bulb': '1F4A1', 'church': '26EA', 'girl': '1F467',
    'witch': '1F9D9-200D-2640-FE0F', 'king': '1FAC5', 'ring': '1F48D', 'wing': '1FABD', 'chicken': '1F414', 'lipstick': '1F484', 'boat': '1F6F6', 'road': '1F6E3', 'scroll': '1F4DC', 'soap': '1F9FC',
    'crow': '1F426-200D-2B1B', 'goal': '1F945', 'boy': '1F466', 'point': '1F449', 'owl': '1F989', 'howl': '1F43A', 'clown': '1F921', 'yawn': '1F971', 'paw': '1F43E', 'walk': '1F6B6', 'straw': '1F964', 'hook': '1FA9D',
    'cook': '1F9D1-200D-1F373', 'juggler': '1F939', 'farmer': '1F9D1-200D-1F33E', 'golfer': '1F3CC', 'baby': '1F476', 'lantern': '1F3EE', 'butter': '1F9C8', 'deer': '1F98C', 'mouse': '1F401', 'princess': '1F478', 'prince': '1F934',
    'circus': '1F3AA', 'city': '1F3D9', 'biker': '1F6B4', 'package': '1F4E6', 'pigeon': 'E009', 'suitcase': '1F9F3', 'rose': '1F339', 'house': '1F3E1', 'castle': '1F3F0', 'thumb': '1F44D', 'kneel': '1F9CE', 'write': '270D',
    'climb': '1F9D7', 'knot': '1FAA2', 'telephone': '260E', 'phone': '1F4F1', 'laugh': '1F606', 'earth': '1F30E', 'feather': '1FAB6', 'bull': '1F402', 'shield': '1F6E1', 'watch': '231A', 'detective': '1F575', 'elevator': '1F6D7',
    'camel': '1F42A', 'flashlight': '1F526', 'treasure': '1FA8E', 'newspaper': '1F4F0', 'razor': '1FA92', 'fries': '1F35F', 'oyster': '1F9AA', 'cowboy': '1F920', 'note': '1F3B5', 'bread': '1F35E', 'worm': '1FAB1', 'surf': '1F3C4', 'party': '1F382', 'hatch': '1F423', 'yolk': '1F373', 'paints': '1F3A8', 'numbers': '1F522', 'leg': '1F9B5', 'pearls': '1F4FF', 'frown': '2639',
    'tape': '1F4FC', 'police': '1F693', 'suit': '1F454', 'dentist': '1F9B7', 'stage': '1F3AD', 'flowers': '1F490', 'candies': '1F36C', 'whistle': '1F4E2', 'juice': '1F9C3', 'berries': '1FAD0', 'loaf': '1F35E', 'penguin': '1F427', 'bouquet': '1F490', 'lobster': '1F99E', 'moai': '1F5FF',
}
for unused in ('tape', 'suit', 'whistle', 'penguin', 'moai', 'numbers', 'lobster', 'candies', 'stage', 'loaf', 'berries', 'party', 'pearls', 'juice'): del OPENMOJI[unused]
PLAIN = 'pill clip skate ape pine bride bike cube mule seed wheat seal snail chain mail shark cart tent bulb church girl witch king ring wing chicken lipstick boat road scroll soap crow boy point owl clown yawn paw walk straw hook cook juggler farmer golfer baby lantern butter deer princess prince circus city package pigeon rose house castle write climb knot kneel telephone phone laugh earth feather bull shield watch detective elevator worm surf hatch frown paints treasure newspaper razor fries oyster cowboy flashlight'.split()

for name in PLAIN: A[name] = om(name)
A['king'] += p('M31 60Q36 88 50 88Q64 88 69 60Q62 68 50 66Q38 68 31 60Z', '#b5651d') + ln('M43 72Q50 76 57 72', 2.5)
A['straw'] += arrow(48, 12)
A['exit'] = r(2, 22, 96, 56, '#1f9d4d', 6) + '<text x="50" y="64" font-size="40" font-weight="bold" font-family="Arial, sans-serif" text-anchor="middle" fill="#fff">EXIT</text>'
A['bank'] = tube('M34 76V90M66 76V90', 9, '#f280ab') + p('M10 52Q12 24 50 24Q72 24 82 38L94 34L90 50L98 54V66L86 68Q76 84 50 84Q12 84 10 52Z', '#f9a8d4') + r(38, 25, 24, 5, '#222', 2) + c(50, 11, 10, '#fbc926') + dots([(80, 50)], 3.4, '#222') + ln('M11 50Q0 46 6 36', 3)
A['jump'] = SKY + GROUND + e(50, 90, 30, 6, '#4ba3d4') + tube('M40 50L18 58M56 50L82 46', 7, '#3f6fa8') + p('M36 26L58 26L60 54H38Z', RED) + tube('M38 30L18 20M57 30L78 18', 6, SKIN) + head(33, 0, .3) + ln('M30 72Q50 60 70 72', 3, '#fff')
A['chips'] = ''.join(turn(p(f'M{x - 15} {y}Q{x} {y - 16} {x + 15} {y}Q{x} {y + 12} {x - 15} {y}Z', '#fbc94a'), t, x, y) + dots([(x - 4, y - 2), (x + 5, y + 1)], 1.4, '#b97d06') for x, y, t in ((28, 38, -30), (52, 28, 10), (74, 38, 40), (38, 50, 20), (62, 50, -20), (20, 52, 50), (82, 54, -40))) + p('M4 54H96Q92 92 50 92Q8 92 4 54Z', RED) + ln('M12 68Q50 82 88 68', 4, '#fff')
A['seeds'] = r(6, 6, 52, 74, '#fff6e0') + ours('flower', 12, 18, 40) + r(6, 6, 52, 12, '#3fa34d') + ''.join(turn(p(f'M{x} {y - 9}Q{x + 8} {y + 2} {x} {y + 7}Q{x - 8} {y + 2} {x} {y - 9}Z', '#8a5a2b'), t, x, y) for x, y, t in ((72, 50, 20), (88, 62, -30), (70, 74, 60), (86, 84, 10), (66, 92, -50), (44, 91, 30)))
def sign(text): return r(3, 14, 94, 72, '#2f6b4a', 4) + f'<text x="50" y="66" font-size="44" font-weight="bold" font-family="Arial, sans-serif" text-anchor="middle" fill="#fff">{text}</text>'
A['addition'] = sign('2+1'); A['subtraction'] = sign('3−1'); A['multiplication'] = sign('2×3'); A['division'] = sign('6÷2')
A['question'] = '<text x="50" y="86" font-size="100" font-weight="bold" font-family="Arial, sans-serif" text-anchor="middle" fill="#e0453a" stroke="#222" stroke-width="3">?</text>'
A['fraction'] = p('M50 50V6A44 44 0 0 1 50 94Z', '#fbb516') + p('M50 50V94A44 44 0 0 1 50 6Z', '#fff') + '<text x="28" y="61" font-size="32" font-weight="bold" font-family="Arial, sans-serif" text-anchor="middle" fill="#222">½</text>'
A['tune'] = om('note')
A['valentine'] = r(8, 12, 84, 76, '#fff') + p('M50 78C18 54 24 32 38 32Q48 34 50 44Q52 34 62 32C76 32 82 54 50 78Z', RED) + ln('M14 20H30M14 20V34M86 80H70M86 80V66', 3, '#f280ab')
A['victory'] = ours('letters/trophy', 14, -4, 72) + ''.join(r(x, 66, 28, 28, col, 5) + f'<text x="{x + 14}" y="88" font-size="24" font-weight="bold" font-family="Arial, sans-serif" text-anchor="middle" fill="#fff">{ch}</text>' for x, col, ch in ((4, '#d2453c', 'A'), (36, '#2f7de1', 'B'), (68, '#1f9d4d', 'C')))
A['cyclist'] = om('biker')
A['police'] = om('police')
A['flowers'] = om('bouquet')
A['toast'] = p('M18 92V46Q4 34 12 20Q20 8 50 8Q80 8 88 20Q96 34 82 46V92Z', '#b87333') + p('M26 84V42Q14 32 20 23Q28 16 50 16Q72 16 80 23Q86 32 74 42V84Z', '#f0c078') + p('M36 40L58 34L66 54L44 60Z', '#fff2a0')
A['loaf'] = om('bread')
# a part of something, with an arrow
A['stem'] = ours('flower') + arrow(44, 78)
A['mane'] = ours('letters/lion') + arrow(30, 26, 35)
A['tail'] = ours('reading/cat') + arrow(76, 50, 135)
A['hump'] = om('camel') + arrow(52, 20, 90)
A['wings'] = ours('animal-butterfly') + arrow(20, 30, 40) + arrow(80, 30, 140)
A['wing'] = om('wing')
A['cheek'] = c(50, 50, 42, SKIN) + p('M8 46Q6 4 50 4Q94 4 92 46Q78 22 50 26Q22 22 8 46Z', '#6b3d1c') + dots([(36, 48), (64, 48)], 4, '#222') + ln('M40 72Q50 80 60 72', 3) + dots([(26, 62), (74, 62)], 8, '#f58a8a') + arrow(22, 64, -20)
A['yolk'] = p('M14 50Q2 20 34 18Q58 2 78 24Q102 36 90 64Q84 92 56 86Q24 98 14 50Z', '#fff') + c(52, 52, 18, '#fbb516') + shine(45, 44, 3, 6) + arrow(36, 52)
A['thumb'] = om('thumb') + arrow(50, 16)
A['ankle'] = om('leg') + arrow(42, 62)
A['claw'] = ours('crab') + arrow(16, 22, 60)
A['thorn'] = tube('M50 98Q46 60 52 30', 5, LEAF) + p('M52 30Q34 26 36 10Q44 14 52 4Q60 14 70 10Q70 26 52 30Z', RED) + p('M49 70L32 62L50 58Z', DEEP) + p('M52 52L70 44L52 40Z', DEEP) + leaf(52, 84, 10) + arrow(30, 62)
A['beak'] = p('M20 96Q10 50 30 34Q48 20 58 38Q66 70 52 96Z', '#222') + p('M36 50Q52 40 56 56Q56 76 42 78Q32 66 36 50Z', '#fff') + c(42, 38, 6, '#4ba3d4') + c(42, 38, 2.2, '#222') + p('M52 30Q88 18 97 50Q96 62 90 56Q80 44 56 50Z', '#f58a1f') + p('M90 56Q96 62 97 50L92 36Q86 44 90 56Z', '#222') + arrow(74, 24, 90)
A['pouch'] = ours('animal-kangaroo') + arrow(54, 66)
A['spout'] = ours('teapot') + arrow(14, 30, 60)
A['roof'] = r(18, 48, 64, 46, '#fbe3c0', 1) + r(42, 66, 16, 28, '#2f7fd1', 1) + p('M6 50L50 10L94 50Z', RED) + r(24, 58, 12, 12, '#9ad7f5', 1) + r(64, 58, 12, 12, '#9ad7f5', 1) + arrow(28, 28, 30)
A['knob'] = r(20, 2, 60, 96, WOOD, 2) + r(28, 10, 44, 34, PALE, 2) + r(28, 62, 44, 28, PALE, 2) + c(68, 53, 7, '#fbd434') + arrow(60, 53)
A['wrist'] = tube('M2 78L50 52', 20, SKIN) + join(c(62, 44, 17, SKIN), *[r(60 + i * 2, 20 + i * 9, 34 - i * 2, 9, SKIN, 4) for i in range(4)], turn(r(48, 14, 10, 26, SKIN, 5), -10, 52, 30)) + arrow(38, 55, 90)
A['tall'] = body(66, 32, '#2f7fd1') + head(52, 4, .28) + body(24, 62, RED, stand='M-6 32V34M6 32V34') + head(12, 38, .24, '#fbb516') + ln('M92 94V8M86 14L92 6L98 14', 4, '#e02424')
# same picture, more of them
def three(name, size=54): return om(name, 23, -4, size) + om(name, -3, 46, size) + om(name, 50, 46, size)
A['bees'] = three('bee'); A['mice'] = three('mouse'); A['cubes'] = three('cube'); A['babies'] = three('baby')
A['trees'] = ''.join(ours('tree', x, y, 52) for x, y in ((24, -2), (-2, 46), (50, 46)))
A['chicks'] = ''.join(ours('reading/chick', x, y, 52) for x, y in ((24, -2), (-2, 46), (50, 46)))
A['puppies'] = ''.join(ours('reading/pup', x, y, 54) for x, y in ((23, -3), (-3, 46), (49, 46)))
A['gifts'] = ''.join(ours('things/present', x, y, 50) for x, y in ((25, 0), (0, 48), (50, 48)))
A['gift'] = ours('things/present')
A['luggage'] = om('suitcase', -6, 12, 66) + om('suitcase', 44, 30, 60)
def tire(x, y, k): return c(x, y, k, '#333a42') + ''.join(turn(f'<path d="M{x} {y - k + 1}v{k * .2:.0f}" stroke="#889" stroke-width="3"/>', a, x, y) for a in range(0, 360, 30)) + c(x, y, k * .58, '#c9d2da') + c(x, y, k * .18, '#5b6670') + dots(ring(5, k * .36, x, y), k * .07, '#5b6670')
A['tire'] = tire(50, 50, 46)
A['tires'] = tire(50, 26, 24) + tire(26, 72, 24) + tire(74, 72, 24)
A['wheel'] = f'<circle cx="50" cy="50" r="42" fill="none" stroke="#222" stroke-width="14"/><circle cx="50" cy="50" r="42" fill="none" stroke="{WOOD}" stroke-width="8"/>' + ''.join(turn(tube('M50 50V14', 4, WOOD), a) for a in range(0, 360, 45)) + c(50, 50, 9, DARK)
A['coin'] = c(50, 50, 44, '#fbc926') + '<circle cx="50" cy="50" r="35" fill="none" stroke="#b97d06" stroke-width="3"/>' + star(50, 50, 24, '#ffe27a')
A['coins'] = ''.join(e(x, y, 24, 9, '#fbc926') for x, n in ((28, 5), (72, 8)) for y in range(88, 88 - n * 8, -8)) + at(A['coin'], 32, 0, .34)
A['dime'] = coin('#d5dde4', '10¢'); A['penny'] = coin('#cf7c3c', '1¢', 40); A['quarter'] = coin('#c3ccd4', '25¢', 32)
A['gold'] = ''.join(p(f'M{x} {y}L{x + 6} {y - 14}H{x + 30}L{x + 38} {y}Z', '#fbc926') + ln(f'M{x + 10} {y - 9}H{x + 24}', 2.5, '#fff2a0') for x, y in ((4, 62), (46, 62), (26, 46))) + ''.join(e(x, y, 13, 6, '#ffd84d') for x, y in ((18, 82), (42, 86), (66, 82), (84, 88), (54, 74), (30, 74)))
# colors
A['black'] = paint('#1b1b1b'); A['gray'] = paint('#9097a0'); A['pink'] = paint('#f9a8d4'); A['blue'] = paint('#2563eb'); A['yellow'] = paint('#facc15')
A['three'] = number(3, '#2f7fd1'); A['five'] = number(5, '#e0453a'); A['eight'] = number(8, '#3fa34d')
A['numbers'] = ''.join(f'<text x="{x}" y="{y}" font-size="62" font-weight="bold" font-family="Arial, sans-serif" text-anchor="middle" fill="{f}" stroke="#222" stroke-width="3">{n}</text>' for n, x, y, f in ((1, 20, 56, RED), (2, 52, 88, '#2f7fd1'), (3, 82, 60, '#3fa34d')))
# things
A['moss'] = p('M6 86Q4 44 34 34Q66 22 86 48Q98 66 94 86Z', GRAY) + p('M8 62Q10 38 34 32Q66 20 86 46Q92 56 90 62Q80 56 74 66Q64 54 56 66Q46 54 38 68Q30 58 22 68Q14 58 8 62Z', '#6fb043') + dots([(24, 48), (38, 42), (52, 38), (66, 44), (76, 52), (44, 52), (60, 52), (30, 56)], 2.6, '#3f7a22')
A['mill'] = GROUND + p('M36 92L42 40H58L64 92Z', '#fff6e0') + p('M38 42Q50 22 62 42Z', RED) + r(45, 74, 10, 18, DARK, 2) + ''.join(turn(r(47, -2, 12, 32, '#fff', 1) + ln('M50 38V0M50 8h8M50 16h8M50 24h8', 2.5), a, 50, 38) for a in (20, 110, 200, 290)) + c(50, 38, 4, DARK)
A['gull'] = ours('seagull')
A['rack'] = tube('M50 8V92M32 94L50 84L68 94M50 16L30 8M50 16L70 8', 5, WOOD) + p('M28 12L12 30L16 72H40L44 26Z', '#4ba3d4') + ln('M28 16V70', 2.5) + p('M62 22Q64 6 78 8Q90 8 90 22Z', DARK) + e(76, 22, 20, 5, DARK) + tube('M66 30Q74 50 66 74', 6, RED)
A['buck'] = om('deer')
A['shack'] = GROUND + turn(r(20, 40, 60, 50, WOOD, 1) + ln('M32 40V90M44 40V90M68 40V90M56 40V60', 2.5, DARK) + r(48, 58, 17, 32, '#5d3a1a', 1) + r(25, 54, 15, 14, '#9ad7f5', 1) + ln('M25 54L40 68M40 54L25 68', 3, DARK) + p('M8 44L22 20H82L94 38Z', GRAY) + ln('M24 30L38 28M50 34L66 30', 2.5), -4)
A['flock'] = SKY + ''.join(f'<g transform="translate({x} {y}) scale({k})">' + ln('M-14 -6Q-6 -12 0 0Q6 -12 14 -6', 5) + '</g>' for x, y, k in ((50, 20, 1), (34, 34, .9), (66, 34, .9), (20, 50, .9), (80, 50, .9), (50, 48, .8), (36, 66, .8), (64, 66, .8), (50, 82, .8)))
A['lake'] = SKY + p('M0 50L24 18L44 46L66 12L100 50Z', '#8d99a5') + p('M0 50Q50 40 100 50V100H0Z', '#7cc35a') + e(50, 74, 42, 19, '#4ba3d4') + ln('M28 70Q34 66 40 70M52 80Q58 76 64 80M58 66Q64 62 70 66', 3, '#dff1fb') + ''.join(p(f'M{x} {y}L{x - 9} {y + 20}H{x + 9}Z', PINE) for x, y in ((10, 38), (90, 38), (78, 34)))
A['cape'] = p('M34 12Q50 24 66 12L90 88Q78 80 70 92Q60 82 50 94Q40 82 30 92Q22 80 10 88Z', RED) + ln('M40 20Q34 54 32 88M60 20Q66 54 68 88M50 22V90', 2.5, '#8f1f1a') + p('M32 8Q50 24 68 8L70 18Q50 34 30 18Z', '#fbd434') + c(50, 22, 5, '#fff')
A['cane'] = tube('M60 94V30Q60 8 42 8Q24 8 24 26', 8, WOOD) + r(54, 88, 12, 9, '#222', 2)
A['tape'] = c(44, 48, 40, '#f2c56b') + c(44, 48, 28, '#e6ecf1') + c(44, 48, 20, '#fff') + p('M44 88H92L88 82L94 78L88 74L92 70H78Z', '#f2c56b')
A['shave'] = c(50, 42, 34, SKIN) + p('M16 38Q16 4 50 6Q84 4 84 38Q70 22 50 24Q30 22 16 38Z', '#6b3d1c') + dots([(38, 40), (62, 40)], 3.5, '#222') + join(*[c(x, y, k, '#fff') for x, y, k in ((22, 58, 9), (32, 70, 11), (50, 76, 13), (68, 70, 11), (78, 58, 9), (50, 64, 8))]) + ln('M43 60Q50 64 57 60', 3) + turn(r(74, 62, 24, 8, STEEL, 2) + r(83, 70, 6, 26, '#2f7fd1', 2), 24, 84, 70)
A['gate'] = GROUND + ''.join(r(x, 42, 8, 50, '#fff', 1) + p(f'M{x} 43L{x + 4} 34L{x + 8} 43Z', '#fff') for x in (-2, 10, 82, 94)) + ln('M0 54H22M0 74H22M82 54H100M82 74H100', 5, '#fff') + r(20, 26, 9, 66, DARK, 1) + r(71, 26, 9, 66, DARK, 1) + r(31, 34, 38, 8, WOOD, 1) + r(31, 74, 38, 8, WOOD, 1) + ''.join(r(x, 30, 7, 56, WOOD, 1) for x in (32, 41, 51, 61)) + ln('M34 78L66 40', 5, DARK) + c(65, 58, 3, '#fbd434')
A['plate'] = ours('reading/dish')
A['cave'] = SKY + p('M0 96L8 46Q22 14 50 14Q82 14 92 46L100 96Z', GRAY) + p('M24 96Q20 46 50 44Q80 46 76 96Z', '#23272c') + ln('M20 48L30 40M74 30L82 40M14 72L20 64M84 66L90 76', 3, '#5b6670') + p('M40 47l4 11l4 -12M54 46l4 12l5 -10', GRAY)
A['crate'] = r(8, 14, 84, 76, PALE, 1) + ''.join(r(8, y, 84, 15, WOOD, 1) for y in (14, 34, 55, 75)) + turn(r(2, 46, 96, 11, PALE, 1), 40) + r(8, 14, 12, 76, WOOD, 1) + r(80, 14, 12, 76, WOOD, 1) + dots([(14, 22), (86, 22), (14, 82), (86, 82)], 2, '#222')
A['hike'] = SKY + p('M0 96L100 50V100H0Z', '#7cc35a') + p('M62 50L84 14L100 40V60L62 66Z', GRAY) + p('M76 27L84 14L91 25L84 30Z', '#fff') + f'<g transform="translate(-2 8)">' + tube('M40 52L30 72M42 52L54 62V70', 6, '#3f6fa8') + r(22, 26, 14, 24, '#f58a1f', 4) + p('M34 24H48V52H34Z', RED) + tube('M44 32L58 42', 5, SKIN) + tube('M58 30V70', 2, DARK) + '</g>' + head(24, 8, .28)
A['dive'] = '<path d="M0 64Q12 58 25 64T50 64T75 64T100 64V100H0Z" fill="#4ba3d4"/>' + r(0, 28, 34, 7, STEEL, 2) + r(2, 35, 7, 34, GRAY, 1) + turn(tube('M44 32L20 22M44 38L18 34', 6, SKIN) + p('M38 26H62V44H38Z', RED) + tube('M62 32L86 40M62 38L86 42', 5, SKIN) + head(58, 20, .26), 42, 50, 34) + drops([(84, 54), (72, 56), (92, 62)], '#9ad7f5', .6)
A['vine'] = r(40, -2, 16, 104, WOOD, 0) + tube('M30 100Q66 84 36 66T56 36T40 0', 4, DEEP) + leaf(54, 84, 0, LEAF, .9) + leaf(34, 66, 190, LEAF, .9) + leaf(58, 50, -10, LEAF, .9) + leaf(40, 30, 200, LEAF, .9) + leaf(56, 18, 0, LEAF, .9) + leaf(30, 94, 200, LEAF, .8) + ln('M62 62q12 -4 10 6q-4 6 -8 0', 2.5, DEEP)
A['hive'] = tube('M0 10Q50 2 100 12', 5, DARK) + ''.join(r(50 - w, y, 2 * w, 17, '#fbb516', 8) for y, w in ((12, 20), (26, 29), (41, 34), (56, 33), (70, 26), (83, 16))) + e(50, 64, 9, 8, '#3a2a10') + om('bee', 66, 62, 36) + om('bee', -4, 22, 32)
A['pipe'] = tube('M4 24H56Q74 24 74 42V98', 24, STEEL) + r(40, 6, 10, 36, GRAY, 2) + r(56, 62, 36, 10, GRAY, 2) + ln('M8 18H36', 4, '#fff')
A['rope'] = ''.join(f'<ellipse cx="46" cy="{y}" rx="38" ry="14" fill="none" stroke="#222" stroke-width="15"/><ellipse cx="46" cy="{y}" rx="38" ry="14" fill="none" stroke="#d9a45a" stroke-width="9"/><ellipse cx="46" cy="{y}" rx="38" ry="14" fill="none" stroke="#8a5a2b" stroke-width="9" stroke-dasharray="2 7"/>' for y in (72, 58, 44, 30)) + tube('M82 74Q92 84 84 94', 9, '#d9a45a')
A['robe'] = p('M36 6Q50 18 64 6L88 30L96 66L80 70L74 48V96H26V48L20 70L4 66L12 30Z', '#9ad7f5') + p('M36 6L50 52L64 6L54 2H46Z', '#fff') + ln('M50 52V96M8 58L22 62M92 58L78 62', 4, '#fff') + r(25, 50, 50, 8, '#2f7fd1', 2) + tube('M48 56L40 78M52 56L60 78', 3, '#2f7fd1') + r(58, 68, 13, 13, '#7ec8ee', 2)
A['cone'] = r(6, 82, 88, 12, '#f58a1f') + inside(p('M44 8H56L78 84H22Z', '#f5711c'), '<path d="M0 30H100V46H0ZM0 60H100V74H0Z" fill="#fff"/>')
A['mole'] = p('M2 92Q10 62 50 60Q90 62 98 92Z', '#8a5a2b') + join(p('M24 78Q20 24 50 22Q80 24 76 78Z', '#4d4250')) + dots([(38, 42), (62, 42)], 3.5, '#fff') + dots([(38, 42), (62, 42)], 2, '#222') + e(50, 52, 9, 7, '#f9a8b8') + ln('M28 52L10 48M28 58L12 60M72 52L90 48M72 58L88 60', 2) + ''.join(e(x, 76, 11, 7, '#f9c3b0') + ln(f'M{x - 5} 72v-5M{x} 71v-6M{x + 5} 72v-5', 2.5, '#fff') for x in (26, 74)) + p('M0 96Q20 78 38 90Q50 80 64 90Q84 78 100 96Z', '#a9713a')
A['dome'] = r(14, 56, 72, 38, '#fff6e0', 1) + ''.join(r(x, 60, 8, 34, '#fff', 2) for x in (20, 36, 56, 72)) + p('M16 56Q16 16 50 16Q84 16 84 56Z', '#4ba3d4') + ln('M50 18V54M34 54Q34 28 48 18M66 54Q66 28 52 18', 2.5) + r(46, 4, 8, 13, '#fbd434', 2) + r(10, 52, 80, 8, PALE, 2) + r(6, 92, 88, 6, GRAY, 1)
A['tube'] = turn(p('M8 24H18L78 34V60L18 70H8Z', '#fff') + clip(p('M8 24H18L78 34V60L18 70H8Z', ''), '<path d="M30 20H52V76H30Z" fill="#4ba3d4"/>') + p('M8 24H18L78 34V60L18 70H8Z', 'none') + r(78, 38, 13, 18, RED, 2) + p('M91 42Q104 40 100 50Q106 60 92 54Z', '#9ad7f5'), 18)
A['bean'] = turn(p('M4 46Q20 30 50 34Q80 36 96 26Q98 44 80 54Q50 66 22 62Q6 60 4 46Z', '#5fb548') + ln('M18 50Q50 52 80 42', 2.5, '#2f7d2c') + tube('M6 46L0 38', 2, '#2f7d2c'), 16)
def foot(x): return f'<g transform="translate({x} 0)">' + join(p('M12 34Q24 26 36 36Q42 56 34 66Q40 90 24 94Q8 94 10 70Q4 50 12 34Z', SKIN), c(34, 24, 7.5, SKIN), c(24, 20, 5.5, SKIN), c(15, 21, 5, SKIN), c(8, 26, 4.5, SKIN), c(3, 33, 4, SKIN)) + '</g>'
A['feet'] = f'<g transform="translate(100 0) scale(-1 1)">{foot(54)}</g>' + foot(54)
A['tea'] = ln('M34 22Q28 14 34 6M50 22Q44 14 50 6', 3, '#9fb4c4') + f'<circle cx="80" cy="52" r="13" fill="none" stroke="#222" stroke-width="10"/><circle cx="80" cy="52" r="13" fill="none" stroke="#fff" stroke-width="5"/>' + p('M10 30H78Q80 80 58 84H30Q8 80 10 30Z', '#fff') + e(44, 31, 34, 8, '#b5651d') + ln('M58 32L64 56', 2) + r(57, 54, 15, 17, RED, 2) + e(44, 90, 42, 7, '#fff')
A['steam'] = ours('kettle', 0, 34, 66) + ''.join(ln(f'M{x} {y}q-9 -8 0 -16t0 -16', 6, '#8fb4cc') for x, y in ((66, 44), (80, 38), (92, 46))) + arrow(64, 14, 30)
A['meat'] = ours('things/steak')
A['beets'] = ours('things/beet', -2, 20, 56) + ours('things/beet', 44, 20, 56) + ours('things/beet', 21, -2, 58)
A['hay'] = r(6, 24, 88, 60, '#f2c53d', 5) + ''.join(ln(f'M{10 + (i * 29) % 76} {30 + (i * 17) % 48}l{9 - i % 5} {(-1) ** i * 4}', 2.5, '#b98a14') for i in range(34)) + r(26, 23, 6, 62, RED, 1) + r(68, 23, 6, 62, RED, 1) + ln('M4 84l-4 8M20 86l2 8M50 86l-2 9M84 86l4 8M12 22l-4 -8M54 22l4 -9M88 22l4 -6', 2.5, '#d9a91e')
A['pail'] = f'<path d="M14 34Q20 -6 50 4Q82 -4 86 34" fill="none" stroke="#222" stroke-width="4"/>' + p('M12 34H88L76 94H24Z', STEEL) + e(50, 34, 38, 9, '#8d99a5') + ln('M18 56H82M20 64H80', 2.5, '#8d99a5') + shine(30, 74, 3, 9, -5)
A['braid'] = c(46, 30, 24, SKIN) + p('M20 34Q16 2 48 4Q78 4 74 40Q66 18 46 20Q28 20 20 34Z', '#b5651d') + dots([(38, 34), (54, 34)], 3, '#222') + ln('M40 43Q46 48 52 43', 2.5) + ''.join(turn(e(72 + (-1) ** i * 2, 44 + i * 10, 10, 7, '#b5651d'), (-1) ** i * 24, 72, 44 + i * 10) for i in range(5)) + bow(72, 90, .5) + p('M26 56Q46 50 62 56L66 96H22Z', '#8d52c4')
A['arch'] = ''.join(turn(p('M43 12H57L54 32H46Z', f), a, 50, 54) for a, f in zip(range(-90, 91, 22), ('#c9d2da', '#aab4be') * 5)) + ''.join(r(x, y, 21, 12, f, 1) for x in (7, 72) for y, f in ((60, '#aab4be'), (72, '#c9d2da'), (84, '#aab4be')))
A['barn'] = p('M10 94V46L22 24L50 8L78 24L90 46V94Z', '#d6332b') + ln('M8 47L22 24L50 8L78 24L92 47', 5, '#fff') + r(32, 54, 36, 40, '#fff', 1) + r(36, 58, 28, 36, '#b5241d', 0) + ln('M36 58L64 94M64 58L36 94', 4, '#fff') + r(42, 26, 16, 15, '#3a2a26', 1)
A['farm'] = SKY + GROUND.replace('90Q50 82 100 90', '74Q50 62 100 74') + at(A['barn'], 30, 24, .58) + r(8, 30, 18, 46, STEEL, 2) + p('M8 31Q17 14 26 31Z', RED) + ''.join(r(x, 78, 5, 18, '#fff', 1) for x in range(4, 100, 15)) + ln('M0 84H100M0 91H100', 3.5, '#fff')
A['stork'] = ln('M50 62V94M54 60L66 72L54 76', 4, RED) + ln('M44 95H58', 4, RED) + join(e(54, 48, 26, 15, '#fff', -12), p('M34 48Q22 34 32 18L42 20Q38 36 48 42Z', '#fff'), c(36, 16, 10, '#fff')) + p('M56 42Q78 34 92 44Q78 62 58 58Z', '#222') + p('M28 14L0 28L30 22Z', RED) + c(35, 14, 2.4, '#222')
A['cork'] = p('M28 14H72L66 90H34Z', '#d9a45a') + e(50, 14, 22, 7, '#ecc07c') + e(50, 90, 16, 5, '#c08a42') + dots([(38, 34), (54, 30), (62, 46), (42, 52), (56, 64), (42, 74), (60, 80), (48, 42)], 2.6, '#8a5a2b')
A['torch'] = p('M40 46H60L54 98H46Z', WOOD) + r(36, 40, 28, 11, GRAY) + p('M50 0Q76 20 68 38Q62 46 50 46Q34 46 32 34Q30 24 40 18Q44 12 50 0Z', '#f5711c') + p('M52 20Q62 30 58 38Q50 44 43 38Q42 30 52 20Z', '#fbd434')
A['storm'] = cloud(0, -4, 1, '#6d7984') + p('M54 46L36 70H48L40 94L66 62H54L62 46Z', '#fbd434') + ln('M20 56L14 72M32 56L24 78M78 54L70 74M88 54L80 78', 5, '#4ba3d4')
A['herd'] = SKY + GROUND.replace('90Q50 82 100 90', '50Q50 42 100 50') + ''.join(at(join(r(20, 30, 54, 28, '#fff', 10), r(24, 54, 7, 20, '#fff', 1), r(62, 54, 7, 20, '#fff', 1), c(80, 30, 11, '#fff')) + dots([(36, 40), (56, 46)], 7, '#222') + dots([(79, 27)], 2, '#222') + e(85, 35, 6, 4.5, '#fbb4c8'), x, y, .48) for x, y in ((0, 22), (44, 20), (20, 40), (54, 46), (-4, 58), (34, 64)))
A['fern'] = ''.join(turn(ln('M50 92Q48 50 50 12', 4, DEEP) + ''.join(ln(f'M50 {y}l-{w} -7M50 {y}l{w} -7', 5, LEAF) for y, w in ((80, 7), (70, 11), (60, 13), (50, 12), (40, 10), (30, 8), (20, 5))), a, 50, 92) for a in (-52, 52, -26, 26, 0)) + p('M32 84H68L62 99H38Z', '#c9643a')
A['sword'] = turn(p('M45 62V12L50 2L55 12V62Z', '#e6ecf1') + ln('M50 10V60', 2, '#8d99a5') + r(30, 62, 40, 8, '#fbd434', 3) + r(45, 70, 10, 18, DARK, 1) + c(50, 93, 6, '#fbd434'), 32)
A['chipmunk'] = ours('things/squirrel')
A['locket'] = ln('M30 30Q20 6 50 4Q80 6 70 30', 3, '#b97d06') + ''.join(f'<g transform="{t}">' + p('M0 10Q-4 -8 -22 -4Q-44 4 -36 30Q-28 48 0 62Z', '#fbc926') + p('M-4 18Q-8 4 -20 6Q-34 12 -28 28Q-22 40 -4 50Z', '#fff') + '</g>' for t in ('translate(49 32)', 'translate(51 32) scale(-1 1)')) + head(25, 42, .18) + head(58, 42, .18, '#fbb516')
A['laptop'] = r(16, 12, 68, 52, '#3d4650', 5) + r(22, 18, 56, 40, '#9ad7f5', 1) + p('M16 66H84L98 88H2Z', STEEL) + ln('M20 72H80M16 78H84', 3, '#5b6670') + r(38, 82, 24, 4, '#9fb4c4', 1) + star(50, 38, 11, '#fbd434')
A['dentist'] = body(26, 42, '#fff', arms='M12 8L36 6') + head(10, 8, .34) + r(13, 28, 26, 13, '#9ad7f5', 4) + p('M52 62L92 54L96 70L56 80Z', '#4ba3d4') + r(70, 76, 8, 20, GRAY, 1) + head(60, 24, .34, '#fbb516') + e(74, 50, 6, 5, '#8f1f1a') + r(70, 46, 8, 3.5, '#fff', 1) + ln('M62 48L72 49', 3, '#5b6670')
A['kitchen'] = '<rect width="100" height="100" rx="8" fill="#fff3d6"/>' + r(4, 6, 26, 26, WOOD, 1) + r(70, 6, 26, 26, WOOD, 1) + r(37, 6, 26, 24, '#9ad7f5', 1) + ln('M50 6V30M37 18H63M17 6V32M83 6V32', 2) + r(2, 54, 96, 7, GRAY, 1) + r(4, 61, 28, 35, WOOD, 1) + r(68, 61, 28, 35, WOOD, 1) + r(34, 54, 32, 42, '#fff', 1) + r(39, 68, 22, 20, '#3d4650', 2) + ln('M40 62h4M48 62h4M56 62h4', 3) + tube('M80 54V44H88', 3, STEEL) + p('M40 52V44H56V52Z', RED)
A['dustpan'] = p('M4 56L24 44H62L70 88H4Z', '#4ba3d4') + p('M4 76L70 76V90H4Z', '#7ec8ee') + tube('M44 46V16', 7, '#2f7fd1') + turn(r(68, 30, 14, 34, RED, 4) + p('M62 60H88L92 84H58Z', '#fbd434') + ln('M66 66L64 82M75 66V82M84 66L86 82', 2, '#b98a14'), 14, 76, 60) + dots([(20, 84), (30, 82), (40, 85), (52, 83)], 2, '#6b3d1c')
A['robin'] = p('M14 62L-2 76L22 74Z', '#6b5340') + e(46, 54, 34, 27, '#7d624c') + c(70, 32, 19, '#7d624c') + clip(e(46, 54, 34, 27, '') + c(70, 32, 19, ''), '<ellipse cx="72" cy="58" rx="24" ry="28" fill="#e0532c"/>') + p('M87 28L100 34L87 38Z', '#fbb516') + c(74, 27, 3.4, '#222') + p('M22 46Q40 40 52 52Q44 70 26 64Z', '#5d4736') + ln('M42 80V94M54 80V94M36 95H48M50 95H62', 3)
A['zigzag'] = ln('M6 72L24 26L42 72L60 26L78 72L94 30', 15) + ln('M6 72L24 26L42 72L60 26L78 72L94 30', 9, '#8d52c4')
A['twig'] = tube('M8 88Q40 66 90 14M44 62L40 30M60 46L86 48', 5, DARK) + leaf(88, 16, -30, LEAF, 1) + c(40, 28, 4, LEAF)
A['throne'] = p('M26 60V22L30 6L40 18L50 2L60 18L70 6L74 22V60Z', '#fbc926') + r(33, 24, 34, 36, '#c9182b', 4) + r(14, 48, 14, 34, '#fbc926') + r(72, 48, 14, 34, '#fbc926') + r(26, 58, 48, 16, '#c9182b', 5) + r(24, 72, 52, 12, '#fbc926', 1) + r(18, 82, 9, 14, '#fbc926', 1) + r(73, 82, 9, 14, '#fbc926', 1) + c(50, 14, 4, '#4ba3d4')
A['goal'] = ln('M8 88V16H92V50', 8) + ln('M8 88V16H92V50', 4, '#fff') + ''.join(ln(f'M{x} 18V74', 1.5, '#9fb4c4') for x in range(18, 92, 10)) + ''.join(ln(f'M10 {y}H90', 1.5, '#9fb4c4') for y in range(26, 72, 10)) + ours('things/ball', 42, 48, 46)
A['toad'] = ours('animal-frog').replace('#6cc04a', '#9a7444') + dots([(24, 56), (76, 56), (34, 76), (66, 76), (18, 66), (82, 66), (50, 48)], 3.6, '#6b4c28')
A['child'] = body(50, 44, '#fbb516', arms='M-12 6L-26 24M12 4L30 -14') + head(33, 6, .36) + c(81, 28, 4, SKIN)
A['toys'] = ours('things/teddy-bear', 6, -2, 50) + ours('things/ball', 54, 10, 38) + ours('things/robot', 34, 18, 34) + r(6, 50, 88, 44, '#2f7fd1') + star(50, 72, 14, '#fbd434') + r(2, 46, 96, 9, '#4ba3d4')
A['howl'] = '<rect width="100" height="100" rx="10" fill="#27406b"/>' + c(74, 24, 16, '#fff2b8') + p('M10 100Q12 70 30 54L26 42L40 40Q46 24 62 14Q66 20 60 26Q56 40 54 52Q62 76 60 100Z', '#9aa3ad') + p('M28 46L20 30L38 40Z', '#9aa3ad') + ln('M42 34l6 2', 3) + c(62, 15, 3, '#222') + ln('M68 46Q74 42 72 36M76 52Q86 46 84 36', 2.5, '#fff')
A['flour'] = p('M18 20Q14 8 26 10H74Q86 8 82 20L86 92H14Z', '#fff6e0') + ln('M18 22H82', 3, '#b98a14') + om('wheat', 24, 30, 52) + dots([(10, 94), (92, 90), (4, 88), (96, 96)], 3, '#dfe6ec')
A['gown'] = p('M36 6L42 16H58L64 6L70 24L62 42L90 94Q50 104 10 94L38 42L30 24Z', '#b07be0') + r(37, 38, 26, 8, '#fbd434', 2) + ln('M44 48L30 94M50 48V97M56 48L70 94', 2.5, '#7a45ab') + dots([(30, 80), (44, 72), (58, 84), (72, 78), (50, 60)], 2.4, '#fff')
A['wall'] = '<rect x="2" y="10" width="96" height="80" fill="#e6d6c6" stroke="#222" stroke-width="3"/>' + ''.join(r(x, y, 20, 12, '#c9543a', 1) for j, y in enumerate((14, 29, 44, 59, 74)) for x in ((5, 28, 51, 74) if j % 2 == 0 else (16, 39, 62))) + ''.join(r(x, y, 9, 12, '#c9543a', 1) for y in (29, 59) for x in (5, 85))
A['chalk'] = ''.join(turn(r(x, y, 16, 54, f, 4) + e(x + 8, y + 4, 8, 4, '#fff'), t, x + 8, y + 27) for x, y, t, f in ((12, 28, -24, '#f9a8d4'), (34, 20, -6, '#fff'), (56, 24, 14, '#9ad7f5'), (74, 36, 32, '#fbe27a')))
A['salt'] = p('M28 36H72L78 94H22Z', '#dff1fb') + clip(p('M28 36H72L78 94H22Z', ''), '<path d="M0 54H100V100H0Z" fill="#fff"/>') + p('M28 36H72L78 94H22Z', 'none') + p('M28 36Q28 10 50 10Q72 10 72 36Z', STEEL) + dots([(42, 22), (50, 18), (58, 22), (50, 26)], 2.2, '#222') + '<text x="50" y="82" font-size="30" font-weight="bold" font-family="Arial, sans-serif" text-anchor="middle" fill="#222">S</text>'
A['crawl'] = join(e(52, 58, 28, 16, '#fff', -8), e(76, 68, 12, 14, '#fff')) + tube('M36 64L30 86M60 68L64 88H76', 9, SKIN) + r(20, 84, 15, 8, SKIN, 4) + head(4, 18, .46, '#e0a050') + dots([(60, 54), (72, 58)], 3, '#9ad7f5')
A['spool'] = ours('things/thread')
A['scoop'] = c(40, 34, 24, '#f9a8d4') + dots([(30, 28), (44, 22), (50, 38), (36, 42)], 2.2, '#d1578c') + p('M12 38Q14 64 40 64Q66 64 68 38Q60 46 40 46Q20 46 12 38Z', STEEL) + tube('M58 58L90 94', 9, '#2f7fd1')
A['pool'] = p('M2 40H98V92H2Z', '#e6ecf1') + r(8, 46, 84, 40, '#4ba3d4', 6) + ln('M18 62Q24 57 30 62T42 62M50 74Q56 69 62 74T74 74', 3, '#dff1fb') + tube('M66 70V26Q66 16 74 16M84 70V26Q84 16 92 16', 3, STEEL) + ln('M66 52H84M66 62H84M66 40H84', 4) + f'<circle cx="32" cy="74" r="8" fill="none" stroke="#222" stroke-width="9"/><circle cx="32" cy="74" r="8" fill="none" stroke="{RED}" stroke-width="5"/>'
A['cracker'] = r(12, 12, 76, 76, '#e8b866', 6) + ''.join(c(x, y, 2.2, DARK) for x in (30, 50, 70) for y in (30, 50, 70)) + dots([(12 + i * 9.5, y) for i in range(1, 8) for y in (13, 87)] + [(x, 12 + i * 9.5) for i in range(1, 8) for x in (13, 87)], 2.4, '#b97d2a')
A['letter'] = r(4, 20, 92, 62, '#fff6e0') + ln('M5 22L50 56L95 22', 3) + r(72, 26, 18, 20, '#4ba3d4', 1) + star(81, 36, 6, '#fbd434') + ln('M14 64H44M14 72H36', 3, '#8d99a5')
A['saddle'] = p('M8 34Q18 20 30 36Q48 46 64 30Q66 14 78 16Q84 18 82 32Q96 44 88 56Q70 64 62 62L60 82H36L32 60Q8 60 8 34Z', '#9a5a2b') + p('M14 38Q24 32 32 44Q50 52 70 36Q82 40 80 50Q56 58 26 52Q16 48 14 38Z', '#c9864a') + tube('M48 62V84', 3, DARK) + p('M38 84H58L62 97H34Z', STEEL) + r(42, 88, 12, 5, '#fff', 1)
A['slipper'] = p('M4 70Q4 54 26 50Q50 24 80 34Q98 42 96 66Q94 78 82 78H16Q4 78 4 70Z', '#f280ab') + p('M8 62Q22 54 40 58Q46 62 40 68H10Z', '#fff') + join(*[c(x, y, 7, '#fff') for x, y in ((38, 48), (46, 41), (55, 37), (44, 56), (64, 35))]) + r(6, 74, 88, 9, '#c0507c') 
A['berries'] = ours('strawberry', -4, 2, 58) + ours('things/blackberry', 46, 0, 54) + ours('blueberry', 22, 46, 56)
A['candies'] = ''.join(turn(p(f'M{x - 9} {y}L{x - 21} {y - 9}V{y + 9}ZM{x + 9} {y}L{x + 21} {y - 9}V{y + 9}Z', f) + c(x, y, 11, f) + ln(f'M{x - 6} {y - 6}L{x + 6} {y + 6}', 3, '#fff'), t, x, y) for x, y, t, f in ((28, 22, 20, RED), (72, 22, -20, '#4ba3d4'), (50, 48, 0, '#fbb516'), (24, 74, -15, '#3fa34d'), (74, 76, 15, '#e0558a')))
A['party'] = ''.join(ln(f'M{x} {y + 14}L50 62', 2) + e(x, y, 12, 14, f) + shine(x - 4, y - 5, 2, 4) for x, y, f in ((14, 20, RED), (86, 20, '#4ba3d4'))) + ours('cake', 22, 42, 56) + p('M50 4L64 42H36Z', '#8d52c4') + c(50, 5, 5, '#fbd434') + ln('M44 22L56 26M40 32L60 37', 3, '#fbd434') + dots([(30, 12), (68, 10), (8, 54), (92, 56), (34, 50), (16, 84), (86, 84)], 3, '#e0558a')
A['snowball'] = p('M20 94V66Q4 60 8 50Q14 44 26 52Q24 34 40 34H66Q84 36 82 58L78 94Z', RED) + r(18, 84, 62, 13, '#fff', 4) + c(52, 32, 26, '#fff') + dots([(42, 26), (58, 20), (62, 38), (48, 42)], 2.6, '#b9d3e6') + ln('M30 56Q52 66 78 54', 3, '#8f1f1a')
A['hamburger'] = ours('burger')
A['classroom'] = '<rect width="100" height="100" rx="8" fill="#fff3d6"/>' + r(14, 8, 72, 36, '#2f6b4a', 1) + '<text x="50" y="34" font-size="22" font-weight="bold" font-family="Arial, sans-serif" text-anchor="middle" fill="#fff">1+2=3</text>' + ''.join(r(x, y, 24, 7, WOOD, 1) + ln(f'M{x + 3} {y + 7}v13M{x + 21} {y + 7}v13', 3) + r(x + 7, y - 6, 10, 6, f, 1) for x, y, f in ((6, 56, RED), (38, 56, '#4ba3d4'), (70, 56, '#fbb516'), (6, 78, '#3fa34d'), (38, 78, '#8d52c4'), (70, 78, RED)))
A['shadow'] = '<rect width="100" height="100" rx="10" fill="#e8f3d0"/>' + c(14, 14, 11, '#fbb516') + '<g transform="translate(50 90) rotate(66) scale(.9 .8)"><rect x="-9" y="-30" width="20" height="30" rx="6" fill="#4d5a66"/><circle cx="1" cy="-40" r="12" fill="#4d5a66"/></g>' + body(46, 42, RED, stand='M-6 32V46M6 32V46') + head(31, 8, .32) + arrow(80, 66, 90)
A['tower'] = p('M26 94L32 30H68L74 94Z', '#c9d2da') + ''.join(r(x, 14, 11, 12, '#c9d2da', 1) for x in (24, 38, 51, 65)) + r(24, 24, 52, 10, '#aab4be', 1) + r(44, 42, 12, 16, '#3a4a5a', 6) + p('M40 94V78Q50 66 60 78V94Z', DARK) + ln('M36 64h9M58 66h9M34 82h6M62 84h7M38 50h4', 2.5, '#6d7984') + ln('M50 14V-2', 3) + p('M50 -2L68 4L50 10Z', RED)
A['groceries'] = ours('bread', 8, -4, 46) + ours('milk', 46, -6, 46) + ours('carrot', 30, 2, 44) + p('M16 40L24 34L32 40L41 34L50 40L59 34L68 40L77 34L84 40L80 97H20Z', '#c98a4b') + ln('M34 48V90', 2, DARK) + ours('apple', 40, 54, 34)
A['ace'] = r(18, 2, 64, 94, '#fff', 7) + p('M50 74C18 50 24 28 38 30Q48 32 50 42Q52 32 62 30C76 28 82 50 50 74Z', RED) + '<text x="29" y="24" font-size="21" font-weight="bold" font-family="Arial, sans-serif" text-anchor="middle" fill="#e0332c">A</text><text x="71" y="92" font-size="21" font-weight="bold" font-family="Arial, sans-serif" text-anchor="middle" fill="#e0332c">A</text>'
A['braces'] = p('M4 36Q50 16 96 36Q92 80 50 84Q8 80 4 36Z', '#d9545f') + p('M14 40Q50 28 86 40Q80 70 50 72Q20 70 14 40Z', '#fff') + ln('M32 36V66M50 34V72M68 36V66M14 54H86', 2) + ''.join(r(x - 4, 42, 8, 8, '#8d99a5', 1) for x in (24, 41, 59, 76)) + ln('M18 46H82', 2.5, '#5b6670')
A['cage'] = '<circle cx="50" cy="6" r="5" fill="none" stroke="#222" stroke-width="3"/>' + p('M14 86V46Q14 12 50 12Q86 12 86 46V86Z', '#eef8ff') + ours('bird', 28, 36, 42) + ''.join(ln(d, 3, '#b97d06') for d in ('M26 86V28', 'M38 86V16', 'M50 86V12', 'M62 86V16', 'M74 86V28', 'M14 52H86')) + p('M14 86V46Q14 12 50 12Q86 12 86 46V86Z', 'none') + r(8, 84, 84, 11, '#fbb516')
A['stage'] = '<rect width="100" height="100" rx="8" fill="#3a2a4a"/>' + e(50, 78, 30, 8, '#fff2b8') + p('M0 74H100V98H0Z', WOOD) + e(50, 82, 26, 6, '#fff2b8') + p('M0 0H34Q32 40 10 54V76H0Z', RED) + p('M100 0H66Q68 40 90 54V76H100Z', RED) + ln('M10 4Q12 30 4 50M22 4Q22 30 8 50M90 4Q88 30 96 50M78 4Q78 30 92 50', 2.5, '#8f1f1a') + p('M0 0H100V12Q88 22 75 12Q62 22 50 12Q38 22 25 12Q12 22 0 12Z', RED) + ln('M0 86H100', 2, DARK)
A['badge'] = star(50, 52, 48, '#fbc926') + c(50, 52, 17, '#fff2a0') + star(50, 52, 11, '#2f7fd1') + ''.join(c(x, y, 4, '#fbc926') for x, y in ring(5, 47, 50, 52, -1.5708))
A['daisy'] = tube('M50 50Q54 78 48 99', 4, LEAF) + leaf(51, 84, 0) + ''.join(turn(e(50, 16, 8, 17, '#fff'), a, 50, 40) for a in range(0, 360, 36)) + c(50, 40, 12, '#fbb516')
A['hose'] = ''.join(f'<ellipse cx="40" cy="{y}" rx="32" ry="12" fill="none" stroke="#222" stroke-width="13"/><ellipse cx="40" cy="{y}" rx="32" ry="12" fill="none" stroke="#3fa34d" stroke-width="7"/>' for y in (82, 72, 62)) + tube('M70 58Q84 44 66 32', 7, '#3fa34d') + turn(p('M48 20H66V36H48Z', '#fbb516'), 30, 58, 28) + drops([(38, 20), (28, 12), (24, 26), (14, 20), (12, 34)], '#4ba3d4', .7)
A['knitting'] = ours('things/knitting-needles', 0, 0, 72) + ours('things/yarn', 50, 50, 52)
A['lamb'] = ours('sheep')
A['whistle'] = tube('M70 24Q90 10 84 0', 2, '#222') + join(c(34, 58, 28, RED), p('M34 30H96V52H56Z', RED)) + c(34, 58, 13, '#8f1f1a') + c(34, 58, 6, '#fbd434') + r(54, 28, 12, 11, '#222', 1) + c(74, 27, 4, STEEL) + ln('M8 20L2 12M20 14L18 4M4 34L-4 32', 3, '#4ba3d4')
A['comb'] = r(4, 26, 92, 20, '#2aa7a0', 6) + ''.join(r(x, 44, 5, 34, '#2aa7a0', 2) for x in range(8, 92, 9)) + '<rect x="6" y="38" width="88" height="8" fill="#2aa7a0"/>'
A['half'] = p('M50 18Q20 4 10 36Q6 80 38 94Q46 96 50 92Z', RED) + p('M50 24Q28 14 19 38Q16 76 40 86Q46 88 50 84Z', '#fff6dc') + e(43, 54, 4, 8, '#6b3d1c') + ln('M50 18V92', 3) + ln('M50 18Q50 8 56 4', 4, '#6b4a1f') + f'<path d="M50 18Q80 4 90 36Q94 80 62 94Q54 96 50 92" fill="none" stroke="#9fb4c4" stroke-width="3" stroke-dasharray="6 6"/>'
A['photo'] = r(4, 12, 92, 76, '#fbc926', 2) + r(13, 21, 74, 58, '#bfe6f9', 1) + clip(r(13, 21, 74, 58, '', 1), '<path d="M0 66Q50 56 100 66V90H0Z" fill="#7cc35a"/>' + body(34, 56, RED) + body(66, 56, '#2f7fd1') + body(50, 66, '#fbb516') + head(23, 30, .24) + head(54, 30, .24, '#3a2a26') + head(41, 46, .19, '#fbb516'))
A['pearls'] = ''.join(c(x, y, 7.5, '#fdf8ee') + shine(x - 2.5, y - 2.5, 1.6, 2.6) for x, y in [(round(50 + 38 * math.cos(a / 100), 1), round(28 + 56 * math.sin(a / 100), 1)) for a in range(-20, 340, 30)])
A['bush'] = join(*[c(x, y, k, '#4ca63a') for x, y, k in ((24, 66, 20), (76, 66, 20), (38, 44, 22), (62, 44, 22), (50, 66, 26))]) + ln('M30 56q6 -6 12 0M56 46q6 -6 12 0M44 74q6 -6 12 0M68 72q6 -6 12 0M34 38q6 -6 12 0', 3, '#2f7d2c') + ln('M0 90H100', 4, '#8a5a2b')
A['fruit'] = ours('pineapple', 30, -6, 50) + ours('apple', 8, 18, 40) + ours('orange', 52, 18, 38) + ours('grapes', 32, 24, 36) + p('M4 54H96Q92 94 50 94Q8 94 4 54Z', '#4ba3d4') + ln('M12 68Q50 82 88 68', 4, '#fff')
A['push'] = r(54, 36, 42, 56, WOOD, 1) + ln('M54 54H96M75 36V54', 3, DARK) + tube('M28 64L10 92M30 64L40 78L32 94', 8, '#3f6fa8') + p('M20 34L40 30L42 66H22Z', RED) + tube('M38 38L54 46M38 46L54 56', 6, SKIN) + head(18, 2, .34) + arrow(92, 18)
A['pull'] = p('M2 56H48L44 78H6Z', RED) + c(14, 86, 8, '#222') + c(38, 86, 8, '#222') + tube('M48 60L66 52', 3, '#222') + ours('things/teddy-bear', 10, 24, 34) + tube('M82 66L74 94M84 66L96 92', 8, '#3f6fa8') + p('M72 34L92 36L90 68H74Z', '#3fa34d') + tube('M76 42L64 52', 6, SKIN) + head(66, 4, .34) + arrow(64, 16)
A['suit'] = p('M34 6L50 22L66 6L92 20L98 84L84 86L80 50V96H20V50L16 86L2 84L8 20Z', '#3d4a66') + p('M36 8L50 54L64 8L50 20Z', '#fff') + p('M46 20H54L57 46L50 54L43 46Z', RED) + ln('M34 8L30 28L50 58L70 28L66 8M50 58V96', 3) + dots([(54, 70), (54, 82)], 2.4, '#fbd434')
A['juice'] = tube('M56 26L68 -2', 4, RED) + p('M22 20H78L70 94H30Z', '#eef8ff') + clip(p('M22 20H78L70 94H30Z', ''), '<path d="M0 34H100V96H0Z" fill="#fb9a1f"/>') + p('M22 20H78L70 94H30Z', 'none') + ours('orange', 52, 52, 46) + shine(36, 56, 3, 14, -4)
A['washing'] = tube('M10 10H42Q52 10 52 22', 9, STEEL) + ln('M50 30V44M56 30V46', 5, '#4ba3d4') + tube('M0 70L36 62M100 70L64 62', 15, SKIN) + join(e(42, 60, 18, 11, SKIN, 10), e(60, 60, 18, 11, SKIN, -10)) + ln('M34 56L50 64M68 56L52 64', 2.5) + ''.join(c(x, y, k, '#fff') for x, y, k in ((40, 50, 6), (60, 50, 7), (50, 72, 7), (34, 72, 5), (68, 74, 5))) + drops([(44, 90), (58, 92)], '#4ba3d4', .7)
A['water'] = p('M4 4L36 0L40 30L14 36Z', '#9ad7f5') + ln('M38 24Q54 26 54 48', 7, '#4ba3d4') + p('M30 42H80L74 96H36Z', '#eef8ff') + clip(p('M30 42H80L74 96H36Z', ''), '<path d="M0 60Q50 54 100 62V100H0Z" fill="#4ba3d4"/>') + p('M30 42H80L74 96H36Z', 'none') + shine(42, 76, 2.5, 9, -4)
A['waterfall'] = SKY + p('M0 24H36V100H0Z', GRAY) + p('M64 24H100V100H64Z', GRAY) + '<path d="M0 24Q18 14 36 24M64 24Q82 14 100 24" stroke="#4ca63a" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M34 20H66V84H34Z" fill="#4ba3d4"/>' + ln('M40 24V78M48 24V82M56 24V76M62 24V82', 3.5, '#dff1fb') + e(50, 90, 44, 12, '#4ba3d4') + join(*[c(x, 84, 7, '#fff') for x in (34, 44, 55, 66)])
A['sailor'] = p('M14 98Q16 70 36 68H64Q84 70 86 98Z', '#fff') + p('M30 68L50 92L70 68Z', '#2f5f9e') + ln('M26 72L48 97M74 72L52 97', 3, '#2f5f9e') + c(50, 46, 26, SKIN) + dots([(41, 46), (59, 46)], 3.4, '#222') + ln('M41 56Q50 64 59 56', 3) + p('M26 26Q28 4 50 4Q72 4 74 26Z', '#fff') + r(20, 22, 60, 11, '#fff', 5) + ln('M24 30H76', 2.5, '#2f5f9e')
A['doctor'] = p('M12 98Q14 70 36 66H64Q86 70 88 98Z', '#fff') + p('M38 66L50 84L62 66Z', '#4ba3d4') + tube('M36 68Q34 88 46 88M64 68V84', 2.5, '#222') + c(64, 88, 6, STEEL) + head(24, 8, .54) + r(70, 82, 12, 12, RED, 1) + ln('M76 84v8M72 88h8', 2.5, '#fff')
A['medicine'] = r(14, 30, 42, 66, '#a8571f', 6) + r(18, 12, 34, 18, '#fff') + r(14, 46, 42, 32, '#fff', 1) + ln('M35 52V72M25 62H45', 7, RED) + tube('M72 42V94', 4, STEEL) + e(72, 30, 13, 17, STEEL) + e(72, 30, 8, 11, '#e0558a')

def write():
    out = ART / 'drill'
    out.mkdir(exist_ok=True)
    for name, body_ in A.items():
        (out / f'{fname(name)}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 104 104">{body_}</svg>\n')
if __name__ == '__main__': write()
