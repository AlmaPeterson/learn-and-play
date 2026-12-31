"""Draws our own pictures. Run: python3 scripts/draw_art.py (then npm run build)."""
import math
from pathlib import Path

from body_art import B, face as kind_face, skin

OUT = Path(__file__).resolve().parent.parent / 'public' / 'art'
INK = '#222'
S = f'stroke="{INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"'

def c(x, y, r, f): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" {S}/>'
def e(x, y, a, b, f, t=0): return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}" transform="rotate({t} {x} {y})" {S}/>'
def p(d, f): return f'<path d="{d}" fill="{f}" {S}/>'
def ln(d, w=3, col=INK): return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def flat(s): return s.replace(S, '')  # the same shape with no outline
def join(*parts): return ''.join(parts) + ''.join(flat(x) for x in parts)  # one outline around all
def tube(d, w, f): return ln(d, w + 6) + ln(d, w, f)
def eye(x, y, r=4): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK}"/><circle cx="{x + r * .35:.1f}" cy="{y - r * .35:.1f}" r="{r * .35:.1f}" fill="#fff"/>'
def eyes(y, gap, r=4): return eye(50 - gap, y, r) + eye(50 + gap, y, r)
def dot(x, y, r=2): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK}"/>'
def smile(y, w=8): return ln(f'M50 {y}v5M{50 - w} {y + 4}Q{50 - w / 2} {y + 11} 50 {y + 5}Q{50 + w / 2} {y + 11} {50 + w} {y + 4}', 2.5)
def whiskers(y): return ln(f'M24 {y}L6 {y - 4}M24 {y + 6}L7 {y + 9}M76 {y}L94 {y - 4}M76 {y + 6}L93 {y + 9}', 2)
def mirror(s): return s + f'<g transform="translate(100 0) scale(-1 1)">{s}</g>'
def clip(shape, inside): return f'<clipPath id="k">{flat(shape)}</clipPath><g clip-path="url(#k)">{inside}</g>'

A = {}
A['cat'] = mirror(p('M20 48L18 10L46 28Z', '#f59e42') + p('M26 34L25 21L36 29Z', '#f9b7c0')) + e(50, 56, 36, 32, '#f59e42') + ln('M50 26v11M40 28v8M60 28v8', 3.5, '#b9621a') + eyes(52, 15, 5) + p('M45 62h10l-5 6z', '#f07c8c') + smile(68) + whiskers(63)
A['dog'] = e(50, 50, 30, 34, '#e3b272') + mirror(e(19, 46, 11, 26, '#8a5a2b', 14)) + eyes(44, 12, 4.5) + p('M44 74Q44 92 50 92Q56 92 56 74Z', '#f07c8c') + e(50, 66, 18, 13, '#fff') + e(50, 58, 7, 5, INK) + smile(63)
A['pig'] = mirror(p('M22 38Q14 20 20 12Q36 14 44 26Z', '#f58fae')) + c(50, 54, 36, '#fbb4c8') + eyes(44, 16, 4.5) + e(50, 61, 16, 12, '#f58fae') + e(44, 61, 2.5, 4, INK) + e(56, 61, 2.5, 4, INK) + ln('M40 80Q50 87 60 80', 2.5)
A['cow'] = mirror(p('M34 24Q18 22 20 6Q30 14 42 16Z', '#f3e3bd') + e(14, 36, 13, 7, '#fff', 18)) + e(50, 46, 28, 34, '#fff') + clip(e(50, 46, 28, 34, ''), f'<ellipse cx="68" cy="36" rx="16" ry="20" fill="{INK}"/><ellipse cx="28" cy="18" rx="12" ry="12" fill="{INK}"/>') + '<circle cx="62" cy="42" r="7" fill="#fff"/>' + eyes(42, 12, 4.5) + e(50, 74, 25, 17, '#fbb4c8') + e(41, 71, 3, 4, INK) + e(59, 71, 3, 4, INK) + ln('M42 82Q50 87 58 82', 2.5)
A['duck'] = p('M80 32Q98 32 97 40Q88 46 78 42Z', '#f58a1f') + join(p('M12 48Q20 58 36 54Q56 50 60 40L78 50Q86 88 46 88Q10 86 12 48Z', '#fbd434'), c(68, 32, 18, '#fbd434')) + p('M30 64Q44 58 60 64Q56 80 42 78Q32 76 30 64Z', '#f2b91d') + eye(73, 28, 4)
A['fish'] = p('M34 52L6 28Q12 52 6 76Z', '#f2711c') + p('M44 30Q56 10 70 30Z', '#f2711c') + e(58, 52, 34, 26, '#fb9a3c') + clip(e(58, 52, 34, 26, ''), ln('M44 24Q54 52 44 80M58 24Q68 52 58 80', 6, '#fff')) + e(58, 52, 34, 26, 'none') + p('M50 58Q40 66 46 74Q56 72 58 62Z', '#f2711c') + eye(78, 45, 4.5) + ln('M82 62Q86 62 89 59', 2.5)
HORSE = 'M28 96Q26 62 38 38L36 12L50 24Q62 26 68 36L90 64Q95 74 86 80Q78 84 70 76L58 70Q60 84 70 96Z'
A['horse'] = p('M44 22Q32 8 22 20Q10 40 12 66Q10 84 8 96H32Q30 62 42 36Z', '#4a2c14') + p(HORSE, '#b87333') + p('M44 24Q58 20 62 34Q52 36 46 34Z', '#4a2c14') + eye(62, 44, 4.5) + dot(84, 69, 2.5) + ln('M72 74Q78 76 83 75', 2.5)
A['bear'] = mirror(c(22, 24, 13, '#8a5a2b') + c(22, 24, 6, '#d9a873')) + c(50, 54, 37, '#8a5a2b') + eyes(46, 15, 4.5) + e(50, 66, 18, 15, '#e6c39a') + e(50, 59, 7, 5, INK) + smile(64)
A['frog'] = join(e(50, 62, 42, 28, '#6cc04a'), c(27, 34, 15, '#6cc04a'), c(73, 34, 15, '#6cc04a')) + mirror(c(27, 33, 9, '#fff') + eye(28, 33, 5)) + dot(45, 56) + dot(55, 56) + ln('M20 66Q50 90 80 66', 3)
A['lion'] = join(*[c(round(50 + 31 * math.cos(i * math.pi / 6), 1), round(50 + 31 * math.sin(i * math.pi / 6), 1), 14, '#c8651b') for i in range(12)]) + mirror(c(29, 28, 8, '#f8c14f')) + c(50, 52, 28, '#f8c14f') + eyes(47, 11, 4) + e(50, 64, 13, 9, '#fdeac0') + p('M44 56h12l-6 7z', '#7a3b12') + smile(63, 7)
A['mouse'] = mirror(c(23, 30, 19, '#b9bec6') + c(23, 30, 11, '#f9b7c0')) + p('M18 56Q20 30 50 30Q80 30 82 56Q78 84 50 92Q22 84 18 56Z', '#b9bec6') + eyes(54, 14, 4.5) + c(50, 74, 5, '#f07c8c') + ln('M50 79v4', 2.5) + whiskers(70)
A['rabbit'] = mirror(e(35, 26, 10, 24, '#f4f4f6', -8) + flat(e(35, 27, 4.5, 16, '#f9b7c0', -8))) + e(50, 66, 31, 28, '#f4f4f6') + eyes(60, 13, 4.5) + p('M45 69h10l-5 6z', '#f07c8c') + p('M45 79h10v9h-10z', '#fff') + ln('M50 80v8', 2) + ln('M40 77Q45 83 50 76Q55 83 60 77', 2.5) + whiskers(72)

A['elephant'] = mirror(e(19, 42, 17, 28, '#9aa3ad', 8) + flat(e(20, 43, 10, 19, '#f3b7bf', 8))) + mirror(p('M36 62Q30 78 24 80Q36 84 42 68Z', '#fff')) + join(e(50, 38, 27, 30, '#aab3bd'), p('M38 52Q42 74 38 88Q38 97 50 97Q60 96 58 88Q58 72 62 52Z', '#aab3bd')) + ln('M43 66H57M43 74H57M43 82H56', 2) + eyes(40, 14, 4)
SPOT = '#b5651d'
A['giraffe'] = mirror(ln('M42 20L38 8', 4) + c(38, 7, 4, '#7a4a1c') + e(24, 28, 11, 5.5, '#f7cf5b', 18)) + p('M40 48L34 98H68L60 48Z', '#f7cf5b') + clip(p('M40 48L34 98H68L60 48Z', ''), ''.join(flat(e(x, y, a, b, SPOT, t)) for x, y, a, b, t in [(42, 72, 5, 6, 10), (57, 70, 5, 6, -15), (49, 82, 5, 5, 0), (39, 91, 5, 6, 0), (61, 88, 6, 7, 10), (50, 97, 5, 5, 0)])) + e(50, 34, 18, 20, '#f7cf5b') + flat(e(41, 21, 4, 3.5, SPOT)) + flat(e(58, 20, 4.5, 3.5, SPOT)) + e(50, 50, 15, 11, '#fdeac0') + eyes(33, 10, 4) + dot(45, 47) + dot(55, 47) + ln('M43 54Q50 59 57 54', 2.5)
K = '#c98546'
A['kangaroo'] = join(p('M38 60Q30 80 4 84Q2 92 10 93Q34 94 52 78Z', K), e(48, 62, 17, 24, K, 14), p('M46 46L58 18L72 28L62 56Z', K), e(70, 25, 15, 9, K, 14), e(48, 79, 14, 12, K), p('M44 86H72Q80 88 78 94H46Z', K)) + e(57, 9, 4.5, 11, K, -14) + e(66, 8, 4.5, 11, K, 6) + tube('M62 46L76 52L78 48', 5, K) + e(63, 55, 3, 8, K, -20) + c(65, 59, 7, '#dba268') + eye(67, 58, 2) + p('M50 62Q62 70 72 62Q74 80 60 82Q50 80 50 62Z', '#e8bd8c') + eye(70, 22, 3) + dot(84, 27, 2.5)
A['kangaroo'] = f'<g transform="translate(4 7) scale(.92)">{A["kangaroo"]}</g>'  # room for the ears
G = '#55a63a'
A['crocodile'] = ''.join(p(f'M{x} 46l5 -9l5 9z', '#3c7d28') for x in (16, 26, 36, 46)) + p('M56 62L94 72Q96 78 88 78H56Z', G) + ''.join(p(f'M{x} {y}l3 -7l4 8z', '#fff') for x, y in ((66, 67), (75, 69), (84, 71))) + join(p('M22 46Q4 48 2 80Q12 74 24 72Z', G), e(38, 59, 27, 15, G), p('M50 46Q66 42 74 48L95 52Q99 58 94 62L58 62Z', G), c(62, 43, 7, G), p('M22 66h12v18h-14z', G), p('M46 66h12v18h-14z', G)) + ''.join(p(f'M{x} {y}l4 7l4 -7z', '#fff') for x, y in ((70, 62), (79, 62), (88, 62))) + eye(63, 42, 3.5) + dot(92, 55, 2)
O = '#a764c9'
A['octopus'] = ''.join(tube(d, 7, O) for d in ('M36 54Q24 58 14 50Q6 44 10 36', 'M64 54Q76 58 86 50Q94 44 90 36', 'M36 58Q26 74 12 70Q6 68 6 62', 'M64 58Q74 74 88 70Q94 68 94 62', 'M42 60Q40 84 26 88Q18 90 16 84', 'M58 60Q60 84 74 88Q82 90 84 84', 'M47 60Q50 82 42 94', 'M53 60Q50 82 58 94')) + e(50, 36, 26, 29, O) + flat(e(50, 57, 17, 8, O)) + eyes(38, 10, 5) + ln('M42 50Q50 57 58 50', 2.5) + ''.join(flat(c(x, y, 3, '#c795e0')) for x, y in ((38, 18), (47, 14), (60, 19)))
A['dolphin'] = p('M44 32Q44 16 34 10Q58 10 66 30Z', '#4c8fc4') + p('M20 66Q4 62 2 72Q8 80 18 78Q20 92 32 92Q36 78 26 68Z', '#4c8fc4') + p('M16 74Q20 28 60 26Q80 26 86 42Q94 43 98 49Q92 56 80 55Q60 68 40 62Q30 64 26 76Z', '#5ba7dd') + p('M86 48Q92 49 97 49Q91 55 80 55Q60 68 40 62Q62 60 72 50Z', '#e6f3fb') + p('M54 58Q52 76 42 80Q42 66 44 58Z', '#4c8fc4') + eye(76, 40, 3.5)
def spikes():
    pts = []
    for i in range(25):
        a = math.radians(176 + i * 7.6)
        r = 45 if i % 2 else 35
        pts.append(f'{46 + r * math.cos(a):.0f} {66 + r * math.sin(a) * 1.15:.0f}')
    return 'M' + 'L'.join(pts) + 'L78 82H14Z'
A['hedgehog'] = p(spikes(), '#7a5230') + ln('M26 58l4 -9M40 46l3 -9M42 64l4 -9M56 50l3 -9M28 74l4 -8', 2.5) + e(34, 86, 8, 5, '#f0cfa0') + e(64, 86, 8, 5, '#f0cfa0') + p('M62 48Q82 50 95 68Q94 78 76 82H58Q52 64 62 48Z', '#f0cfa0') + c(62, 52, 6, '#f0cfa0') + eye(77, 62, 4) + c(94, 68, 4, INK) + ln('M80 75Q86 75 88 72', 2.5)
Q = '#c4672a'
A['squirrel'] = p('M46 90Q4 92 8 48Q10 12 36 10Q56 12 50 30Q38 28 38 46Q40 62 50 72Z', '#d98343') + p('M58 26L56 8L68 20Z', Q) + p('M70 22L76 8L80 26Z', Q) + join(e(58, 70, 18, 23, Q), c(68, 36, 17, Q)) + flat(e(66, 70, 9, 16, '#fbe3c3')) + e(56, 93, 14, 5, Q) + e(82, 65, 7, 9, '#b98142') + p('M73 60Q82 50 91 60Z', '#6d4320') + tube('M62 60L74 66', 6, Q) + eye(72, 33, 4) + c(85, 39, 3, INK) + ln('M76 45Q80 46 83 43', 2.5)
D = '#4b4f57'
A['gorilla'] = p('M4 98Q4 66 34 62H66Q96 66 96 98Z', D) + mirror(e(21, 42, 6, 9, '#8b8f97')) + p('M24 46Q22 6 50 5Q78 6 76 46Q76 78 50 80Q24 78 24 46Z', D) + p('M50 34Q40 24 31 32Q26 40 33 50Q26 72 50 74Q74 72 67 50Q74 40 69 32Q60 24 50 34Z', '#a5a9b1') + eyes(42, 10, 4) + ln('M31 33Q40 28 48 35M69 33Q60 28 52 35', 4) + e(45, 54, 3, 2.5, INK) + e(55, 54, 3, 2.5, INK) + ln('M38 64Q50 70 62 64', 2.5)
A['zebra'] = p('M44 22Q32 8 22 20Q12 40 14 66Q12 84 10 96H32Q30 62 42 36Z', INK) + ln('M22 28l10 5M17 44l14 4M15 60l14 3M13 76l15 2', 4, '#fff') + p(HORSE, '#fff') + clip(p(HORSE, ''), ln('M30 58Q42 54 50 60M27 70Q42 66 56 74M27 83Q42 78 60 86M34 46Q42 42 46 48M48 22Q50 32 44 38M56 22Q58 28 54 34M66 56L78 44M72 64L84 52', 5)) + f'<path d="M76 72L92 60L100 80L80 90Z" fill="{INK}" clip-path="url(#k)"/>' + p(HORSE, 'none') + eye(61, 44, 4.5)
P = '#fa8fb1'
A['flamingo'] = ln('M46 62V96H54M56 62L68 74L50 80', 3.5, '#d9567f') + p('M20 44Q8 48 4 58Q18 62 30 58Z', '#e8658f') + e(46, 50, 27, 16, P, -8) + p('M26 50Q42 40 58 50Q48 62 34 60Z', '#e8658f') + tube('M66 46Q84 40 76 28Q66 20 70 12', 7, P) + p('M80 10Q94 12 92 28Q86 30 84 22L76 20Z', '#fdeac0') + p('M92 20Q93 27 90 31Q85 28 85 23Z', INK) + c(74, 13, 9, P) + eye(76, 11, 2.5)
R = '#9aa3ad'
A['rhinoceros'] = p('M94 58Q99 44 95 28Q84 38 80 52Z', '#f3ead3') + p('M80 52Q82 44 78 38Q72 44 72 50Z', '#f3ead3') + ln('M8 46Q2 54 5 64', 4) + join(e(38, 50, 32, 22, R), p('M56 34Q72 38 82 48Q96 54 95 66Q92 76 78 74Q64 72 56 64Z', R), p('M14 60h15v28H14z', R), p('M46 62h15v26H46z', R)) + ln('M54 36Q48 50 56 64M22 34Q16 48 22 62', 2.5) + p('M60 38Q56 22 66 24Q72 30 70 40Z', R) + eye(75, 54, 3.5) + dot(90, 62, 2) + ln('M80 69Q86 70 90 68', 2.5)
A['butterfly'] = ln('M50 26Q46 12 36 8M50 26Q54 12 64 8', 3) + mirror(p('M48 46Q36 12 14 14Q0 22 8 44Q16 58 48 52Z', '#f58a1f') + p('M48 52Q20 56 18 74Q22 92 36 88Q48 78 48 52Z', '#fbd434') + c(22, 32, 7, '#fbd434') + c(33, 72, 5, '#f58a1f')) + e(50, 52, 5, 26, INK) + c(50, 26, 6, INK)
T = '#7cc04f'
A['turtle'] = p('M16 70L2 76L16 80Z', T) + e(28, 80, 9, 9, T) + e(64, 80, 9, 9, T) + p('M70 68Q78 40 90 42Q100 46 96 58Q90 64 84 76Z', T) + p('M12 72Q14 26 46 26Q78 28 80 72Z', '#8a6a35') + p('M36 40H56L62 54L46 64L30 54Z', '#b8934f') + ln('M36 40L30 29M56 40L62 30M62 54L78 58M30 54L14 58M46 64V72', 2.5) + p('M8 70H84Q86 78 78 78H14Q6 78 8 70Z', '#b8934f') + eye(90, 50, 3.5) + ln('M88 58Q92 59 95 56', 2.5)


# ---- superheroes: our own simple cartoons, not copied from any picture ----
SK, BL = '#f3c9a0', '#25262c'
H = {}
def shoulders(f): return p('M8 98Q10 76 38 73H62Q90 76 92 98Z', f)
def star(x, y, r, f, outline=True):
    pts = ' '.join(f'{x + (r if i % 2 == 0 else r * .42) * math.sin(math.pi * i / 5):.1f},{y - (r if i % 2 == 0 else r * .42) * math.cos(math.pi * i / 5):.1f}' for i in range(10))
    return f'<polygon points="{pts}" fill="{f}" {S if outline else ""}/>'
def grin(y, w=7): return ln(f'M{50 - w} {y}Q50 {y + 5} {50 + w} {y}', 2.5)
MASK = 'M23 40Q38 33 50 40Q62 33 77 40Q76 55 61 54Q54 54 50 48Q46 54 39 54Q24 55 23 40Z'
RED, GOLD = '#d32f2f', '#f6c337'
H['iron-man'] = mirror(c(24, 50, 7, '#a61f1f')) + p('M25 30Q28 7 50 7Q72 7 75 30L77 62Q71 91 50 93Q29 91 23 62Z', RED) + p('M34 36Q42 32 44 21H56Q58 32 66 36L69 62L61 84H39L31 62Z', GOLD) + mirror(p('M35 50L47 53V59H37Z', '#d8fbff')) + ln('M42 74H58M39 84L42 74M61 84L58 74', 2.5)
W = e(50, 50, 34, 43, RED)
H['spider-man'] = W + clip(W, ln(''.join(f'M50 54L{50 + 70 * math.cos(a * math.pi / 6):.0f} {54 + 70 * math.sin(a * math.pi / 6):.0f}' for a in range(12)) + ''.join('M' + 'L'.join(f'{50 + r * math.cos(a * math.pi / 6):.0f} {54 + r * math.sin(a * math.pi / 6):.0f}' for a in range(13)) for r in (10, 21, 32, 43)), 1.6)) + e(50, 50, 34, 43, 'none') + mirror(ln('M46 57Q41 36 20 36Q19 57 36 64Q46 65 46 57Z', 7) + p('M46 57Q41 36 20 36Q19 57 36 64Q46 65 46 57Z', '#fff'))
H['batman'] = p('M23 50L19 4L36 20Q50 14 64 20L81 4L77 50L78 72Q70 92 50 95Q30 92 22 72Z', '#434957') + p('M31 66Q40 60 45 63L50 56L55 63Q60 60 69 66Q68 89 50 91Q32 89 31 66Z', SK) + mirror(p('M29 45L46 52Q40 59 32 55Z', '#fff')) + ln('M42 79H58', 3)
H['superman'] = p('M2 98Q4 68 34 68H66Q96 68 98 98Z', RED) + p('M18 98Q22 76 40 73H60Q78 76 82 98Z', '#2f6fd0') + e(50, 43, 22, 28, SK) + p('M27 44Q18 8 50 8Q82 8 73 44Q72 30 62 25Q46 31 36 25Q28 32 27 44Z', BL) + ln('M52 26Q43 34 51 37Q57 36 53 31', 3) + eyes(45, 9, 3.5) + grin(57) + p('M37 78H63L68 84L50 99L32 84Z', GOLD) + ln('M56 82Q47 79 46 84Q54 86 54 89Q50 93 45 90', 3, RED)
GR = '#5fb346'
H['hulk'] = shoulders(GR) + p('M23 26Q50 10 77 26L79 58Q76 86 50 88Q24 86 21 58Z', GR) + p('M21 40Q14 7 50 5Q86 7 79 40L70 26L62 35L54 25L46 35L38 26L30 36Z', BL) + ln('M29 43L46 49M71 43L54 49', 5) + eyes(54, 12, 4) + ln('M46 62Q50 65 54 62', 2.5) + p('M35 70Q50 66 65 70V79Q50 83 35 79Z', '#fff') + ln('M43 69V81M50 68V81M57 69V81', 2)
CB = '#2f62b5'
H['captain-america'] = shoulders(CB) + e(50, 38, 24, 31, SK) + p('M25 48Q18 5 50 5Q82 5 75 48Q70 53 62 51L50 47L38 51Q30 53 25 48Z', CB) + ln('M43 27L50 11L57 27M46 21H54', 4, '#fff') + mirror(e(39, 41, 7, 5, '#fff') + dot(40, 41, 3)) + grin(57, 6) + c(50, 81, 18, RED) + c(50, 81, 13, '#fff') + c(50, 81, 9, CB) + star(50, 81.5, 7, '#fff', False)
H['thor'] = p('M22 40Q22 14 50 14Q78 14 78 40L84 86H16Z', '#f3cf57') + shoulders('#5d6b7e') + e(50, 47, 21, 27, SK) + p('M29 52Q36 64 50 58Q64 64 71 52Q72 80 50 83Q28 80 29 52Z', '#d9a62e') + ln('M44 66Q50 70 56 66', 3) + p('M27 38Q26 8 50 8Q74 8 73 38Q50 27 27 38Z', '#c3cad3') + mirror(p('M28 34Q8 30 5 2Q18 14 31 18Z', '#fff')) + eyes(45, 9, 3.5) + p('M79 70h7v28h-7z', '#8a5a2b') + p('M67 54h31v19H67z', '#9aa3ad')
H['wonder-woman'] = p('M14 94Q12 8 50 7Q88 8 86 94Q68 86 50 86Q32 86 14 94Z', BL) + p('M22 98Q24 80 42 76H58Q76 80 78 98Z', SK) + p('M30 98L33 84Q42 91 50 85Q58 91 67 84L70 98Z', RED) + ln('M34 86Q42 92 50 86Q58 92 66 86', 3.5, GOLD) + e(50, 47, 22, 29, SK) + p('M28 44Q28 16 50 16Q72 16 72 44Q64 26 50 26Q36 26 28 44Z', BL) + p('M28 34Q50 24 72 34L71 41Q58 37 50 46Q42 37 29 41Z', GOLD) + star(50, 35.5, 5, RED, False) + eyes(52, 9, 3.5) + mirror(ln('M37 50L33 47', 2)) + p('M44 64Q50 61 56 64Q50 69 44 64Z', '#d9363e')
BOLT = 'M52 84L45 93H50L48 99L56 90H51Z'
H['flash'] = shoulders(RED) + p('M24 48Q18 6 50 6Q82 6 76 48Q76 84 50 86Q24 84 24 48Z', RED) + p('M33 58Q42 62 46 53L50 57L54 53Q58 62 67 58Q66 80 50 82Q34 80 33 58Z', SK) + mirror(e(38, 43, 8, 5.5, '#fff') + dot(39, 43, 3) + p('M28 50L10 42L15 38L2 20L25 33L20 37L31 43Z', GOLD)) + grin(70) + c(50, 91, 9, '#fff') + flat(p(BOLT, '#e8a800'))
H['black-panther'] = p('M8 98Q10 80 38 77H62Q90 80 92 98Z', '#33353f') + p('M24 40L21 8L38 18Q50 14 62 18L79 8L76 40Q82 68 50 90Q18 68 24 40Z', '#33353f') + mirror(p('M29 42L46 51Q38 57 31 51Z', '#fff') + ln('M44 22L47 40M32 26L41 40M30 60L44 64M34 68L45 69', 2.5, '#b9bfca')) + p('M45 61h10l-5 6z', '#b9bfca') + ''.join(p(f'M{x} {y}h9l-4.5 9z', '#d5dae2') for x, y in ((22, 83), (34, 86), (46, 87), (58, 86), (70, 83)))
H['robin'] = p('M4 98Q6 72 36 70H64Q94 72 96 98Z', GOLD) + p('M24 98L34 74H66L76 98Z', RED) + e(50, 45, 23, 29, SK) + p('M26 42Q14 16 32 12L36 5L46 9L56 3L62 10L74 10Q86 20 74 42Q72 30 64 25L56 31L50 24L42 31L36 25Q28 32 26 42Z', BL) + p(MASK, BL) + mirror(p('M33 43Q40 41 45 46Q38 51 33 43Z', '#fff')) + grin(61) + c(60, 88, 7, BL) + ln('M58 92V84.500H61Q63 86 61 88H58M60 88L63 92', 1.8, GOLD)
LG = '#2fa84f'
H['green-lantern'] = shoulders(BL) + p('M30 98L36 74H64L70 98Z', LG) + e(50, 45, 23, 29, SK) + p('M26 42Q18 8 50 8Q82 8 74 42Q72 28 64 24Q50 22 38 26Q28 30 26 42Z', '#7a4a1c') + p(MASK, LG) + mirror(p('M33 43Q40 41 45 46Q38 51 33 43Z', '#fff')) + grin(61) + c(50, 88, 9, '#fff') + ln('M44 82.500H56M44 93.500H56', 2.5, LG) + f'<circle cx="50" cy="88" r="3.6" fill="none" stroke="{LG}" stroke-width="2.5"/>'

# ---- Bible stories, opposites and counting ----
M = {}
def small(name, x, y, k): return f'<g transform="translate({x} {y}) scale({k})">{A[name]}</g>'
M['ark'] = small('giraffe', 2, 14, .5) + small('elephant', 58, 26, .4) + p('M36 40h28v26H36z', '#e3b272') + p('M30 42L50 24L70 42Z', '#a4442f') + p('M45 50h10v10h-10z', '#7a4a1c') + p('M3 60H97Q92 90 72 90H28Q8 90 3 60Z', '#a86a32') + ln('M8 70H92M14 80H86', 2) + tube('M4 92Q12 84 20 92T36 92T52 92T68 92T84 92T96 90', 4, '#5ba7dd')
M['manger'] = star(50, 14, 12, GOLD) + ln('M24 62L14 96M76 62L86 96M22 96L34 78M78 96L66 78', 6, '#7a4a1c') + ''.join(ln(f'M{x} 58L{x + d} 42', 3.5, '#e5b93c') for x, d in ((18, -6), (26, -2), (36, -4), (62, 4), (72, 2), (82, 6))) + p('M34 58Q36 42 56 42Q78 44 80 58Z', '#fff') + ln('M54 43L50 57M66 45L62 57', 2) + c(34, 48, 11, SK) + ln('M29 48Q31 50 33 48M37 48Q39 50 41 48M32 53Q35 55 38 53', 2) + p('M10 57H90L80 82H20Z', '#a86a32') + ln('M16 70H84', 2)
COAT = p('M36 10Q50 20 64 10L96 42L82 58L74 50V94H26V50L18 58L4 42Z', '#fff')
M['coat'] = COAT + clip(COAT, ''.join(f'<rect x="{i * 10}" y="0" width="10" height="100" fill="{f}"/>' for i, f in enumerate(['#e0453a', '#f58a1f', '#fbd434', '#55a63a', '#3a8fd6', '#a764c9', '#e0453a', '#f58a1f', '#fbd434', '#55a63a'])) + ln('M26 72H74', 5, '#7a4a1c')) + COAT.replace('#fff', 'none') + ln('M50 17V94', 2.5)
def scene(sky, hill, inside): 
    r = p('M8 10h84v80H8z', sky)
    return r + clip(r, inside + f'<ellipse cx="50" cy="98" rx="62" ry="28" fill="{hill}"/>') + p('M8 10h84v80H8z', 'none')
M['day'] = scene('#a9defa', '#6cc04a', ''.join(ln(f'M{50 + 20 * math.cos(a * math.pi / 5):.0f} {40 + 20 * math.sin(a * math.pi / 5):.0f}L{50 + 27 * math.cos(a * math.pi / 5):.0f} {40 + 27 * math.sin(a * math.pi / 5):.0f}', 4, '#f2a91d') for a in range(10)) + c(50, 40, 15, '#fbd434'))
M['night'] = scene('#25346b', '#1f5138', p('M58 20A20 20 0 1 0 70 50A17 17 0 0 1 58 20Z', '#fdf0b0') + ''.join(star(x, y, r, '#fff', False) for x, y, r in ((22, 24, 5), (80, 26, 6), (24, 54, 4), (82, 58, 4))))
M['closed'] = p('M18 4h64v92H18z', '#7a4a1c') + p('M24 10h52v86H24z', '#c98546') + p('M32 18h36v28H32z', '#b0713a') + p('M32 56h36v28H32z', '#b0713a') + c(70, 52, 4, GOLD)
M['open'] = p('M30 4h64v92H30z', '#7a4a1c') + p('M36 10h52v86H36z', '#bfe6fb') + flat(p('M36 74h52v22H36z', '#6cc04a')) + c(74, 28, 8, '#fbd434') + p('M36 10L6 18V100L36 96Z', '#c98546') + c(12, 58, 3.5, GOLD)
GL = p('M20 6H80L70 94H30Z', '#eef8fd')
M['empty'] = GL + ln('M30 18L35 70', 3, '#c4dbe6')
M['full'] = GL + flat(p('M23 16H77L68.500 92H31.500Z', '#4aa3e0')) + ln('M22 16H78', 3) + p('M20 6H80L70 94H30Z', 'none')

# The same tree in every season, so only the season changes.
def tree(leaves):
    trunk = p('M45 84Q47 66 44 54L30 42L33 39L47 48L49 30H53L54 47L67 37L70 41L56 56Q54 68 57 84Z', '#7a4a1c')
    return trunk + (join(c(34, 40, 14, leaves), c(50, 29, 16, leaves), c(66, 40, 14, leaves), c(50, 44, 13, leaves)) + p('M46 84Q48 68 47 54H55Q54 68 56 84Z', '#7a4a1c') if leaves else '')
def specks(points, r, f): return ''.join(flat(c(x, y, r, f)) for x, y in points)
M['spring'] = scene('#c5ebfb', '#8fd46a', tree('#f9b3cf') + specks(((32, 36), (44, 24), (56, 32), (66, 42), (48, 44)), 2.5, '#fff')) + ''.join(ln(f'M{x} 86V78', 2.5, '#3c7d28') + flat(c(x, 76, 4, f)) for x, f in ((20, '#e0453a'), (32, '#fbd434'), (70, '#a764c9'), (82, '#f58a1f')))
M['summer'] = scene('#8fd3f7', '#4fa83a', c(80, 24, 8, '#fbd434') + tree('#3f9a3a') + specks(((34, 42), (48, 26), (64, 38), (54, 46)), 3.5, '#e0453a'))
M['fall'] = scene('#fbe6c2', '#c9a04a', tree('#ee7d22') + specks(((34, 36), (54, 24), (66, 44)), 4, '#fbd434') + ''.join(flat(e(x, y, 4.5, 2.8, f, t)) for x, y, f, t in ((18, 48, '#d9402f', 30), (24, 68, '#ee7d22', -20), (80, 58, '#d9402f', 40), (76, 74, '#fbd434', 10), (34, 82, '#d9402f', 0), (66, 84, '#ee7d22', 20))))
M['winter'] = scene('#b9cfe6', '#fff', tree(None) + ln('M31 40L46 48M51 29V38M68 38L56 47', 4, '#fff') + specks(((18, 22), (32, 18), (66, 20), (82, 30), (20, 44), (80, 52), (28, 62), (74, 66), (16, 66)), 3, '#fff'))
M['harp'] = ''.join(ln(f'M{x} {y}V{z}', 2, '#6b707a') for x, y, z in ((36, 30, 78), (44, 30, 72), (52, 28, 66), (60, 24, 58), (68, 20, 50))) + tube('M24 88V22Q26 8 36 16Q54 32 66 14Q74 4 84 14', 7, GOLD) + tube('M26 88Q66 70 82 16', 7, GOLD) + p('M14 86h30v10H14z', '#e0a92e')
M['xylophone'] = ln('M6 30L94 44M6 78L94 64', 6, '#7a4a1c') + ''.join(p(f'M{8 + i * 15} {18 + i * 4}h11v{70 - i * 8}h-11z', f) for i, f in enumerate(('#e0453a', '#f58a1f', '#fbd434', '#55a63a', '#3a8fd6', '#a764c9'))) + ln('M34 96L70 58', 4) + c(72, 56, 6, '#fff')
M['tambourine'] = c(50, 50, 42, '#c98546') + c(50, 50, 32, '#fbf3df') + ''.join(e(round(50 + 37 * math.cos(a * math.pi / 3), 1), round(50 + 37 * math.sin(a * math.pi / 3), 1), 8, 4.5, GOLD, a * 60 + 90) for a in range(6))

PK = '#f58a1f'
M['pumpkin'] = p('M46 28Q44 14 54 6L62 10Q55 18 56 28Z', '#55a63a') + e(24, 60, 18, 28, PK) + e(76, 60, 18, 28, PK) + e(36, 60, 18, 32, PK) + e(64, 60, 18, 32, PK) + e(50, 60, 16, 34, '#fb9a3c')
M['truck'] = p('M4 24H62V72H4Z', '#5ba7dd') + p('M62 38H80L95 54V72H62Z', '#e0453a') + p('M68 44H78L86 54H68Z', '#d8f1fb') + ln('M4 62H62', 2.5) + p('M90 60h5v6h-5z', '#fbd434') + ''.join(c(x, 74, 10, '#434957') + c(x, 74, 4, '#d5dae2') for x in (20, 44, 78))
# The same school bus and open box as in Level Reading (draw_reading_art.py).
M['bus'] = p('M4 22Q4 16 10 16H74Q80 16 80 22V44H92Q97 45 97 52V76H4Z', '#fbb516') + ''.join(p(f'M{x} 26h14v16h-14z', '#cfeaf8') for x in (10, 28, 46)) + p('M64 26H76V72H64Z', '#cfeaf8') + ln('M4 52H64M4 60H64', 3) + c(24, 78, 10, '#4b4f57') + c(24, 78, 3.5, '#fff') + c(80, 78, 10, '#4b4f57') + c(80, 78, 3.5, '#fff') + c(94, 60, 2.5, '#fff')
M['box'] = p('M14 42L50 30L86 42L50 56Z', '#8a5a2b') + p('M14 42L50 56V96L14 80Z', '#d9a05a') + p('M86 42L50 56V96L86 80Z', '#c08c4c') + p('M14 42L50 56L36 66L2 52Z', '#eec48a') + p('M86 42L50 56L64 66L98 52Z', '#eec48a') + p('M14 42L50 30L40 14L6 26Z', '#eec48a') + p('M86 42L50 30L60 14L94 26Z', '#eec48a')

# Fruits to At home (decision 030). The other pictures of these levels are OpenMoji's, unchanged.
M['bowl'] = p('M6 40H94Q92 82 62 86H38Q8 82 6 40Z', '#58b4e5') + p('M36 86H64V93H36Z', '#3a7fd0') + ln('M13 54Q50 62 87 54', 4, '#fff')
M['fork'] = p('M30 6Q34 2 38 6V32H46V6Q50 2 54 6V32H62V6Q66 2 70 6V38Q70 52 56 55V92Q50 99 44 92V55Q30 52 30 38Z', '#d0cfce')
M['lamp'] = p('M46 48H54V84H46Z', '#a57939') + p('M28 84H72V94H28Z', '#a57939') + p('M32 8H68L84 50H16Z', '#fcea2b') + ln('M72 50V64', 2.5) + c(72, 67, 3, '#d22f27')
M['table'] = p('M14 42H24L20 92H12ZM76 42H86L88 92H80Z', '#a57939') + p('M20 42H80V54H20Z', '#8a5a2b') + p('M3 30H97V42H3Z', '#c98546')
M['globe'] = ln('M66 8Q96 22 88 52Q80 78 50 80', 5) + p('M46 78H54V88H46Z', '#a57939') + p('M28 88H72V96H28Z', '#a57939') + c(48, 42, 32, '#92d3f5') + clip(c(48, 42, 32, ''), p('M22 20Q36 8 50 16Q54 26 42 32Q40 42 30 38Q20 32 22 20Z', '#5c9e31') + p('M40 46Q54 42 58 54Q54 68 46 74Q40 60 40 46Z', '#5c9e31') + p('M66 24Q78 20 84 34Q80 50 70 48Q62 36 66 24Z', '#5c9e31')) + c(48, 42, 32, 'none')
M['shovel'] = '<g transform="rotate(35 50 50)">' + p('M45 16H55V60H45Z', '#fbd434') + p('M32 4H68V16H32Z', '#fbd434') + p('M30 54H70V76Q66 94 50 100Q34 94 30 76Z', '#e0453a') + ln('M50 64V86', 3) + '</g>'
M['sandcastle'] = p('M50 26V4L66 10L50 16', '#e0453a') + p('M36 60V26H43V32H47V26H53V32H57V26H64V60Z', '#f3c873') + mirror(p('M10 90V46H16V52H21V46H27V52H32V46H38V90Z', '#f3c873') + p('M20 62H28V72H20Z', '#8a5a2b')) + p('M38 56H62V90H38Z', '#f3c873') + p('M43 90V76Q50 64 57 76V90Z', '#8a5a2b') + p('M2 96Q8 86 24 88H76Q92 86 98 96Z', '#e0a94a')
M['starfish'] = f'<path d="{" ".join(("M" if i == 0 else "L") + f"{50 + (38 if i % 2 == 0 else 17) * math.sin(i * math.pi / 5):.1f} {53 - (38 if i % 2 == 0 else 17) * math.cos(i * math.pi / 5):.1f}" for i in range(10))}Z" fill="#f58a1f" stroke="{INK}" stroke-width="17" stroke-linejoin="round"/>' + f'<path d="{" ".join(("M" if i == 0 else "L") + f"{50 + (38 if i % 2 == 0 else 17) * math.sin(i * math.pi / 5):.1f} {53 - (38 if i % 2 == 0 else 17) * math.cos(i * math.pi / 5):.1f}" for i in range(10))}Z" fill="#f58a1f" stroke="#f58a1f" stroke-width="11" stroke-linejoin="round"/>' + ''.join(flat(c(round(50 + r * math.sin(a * math.pi / 2.5), 1), round(53 - r * math.cos(a * math.pi / 2.5), 1), 2.6, '#fde0b0')) for a in range(5) for r in (16, 26, 36)) + eyes(50, 7, 3) + ln('M45 58Q50 63 55 58', 2.5)
M['beach-ball'] = c(50, 50, 44, '#fff') + clip(c(50, 50, 44, ''), p('M42 30Q10 30 -4 60L-4 0H40Z', '#e0453a') + p('M42 30Q36 70 50 104H-4V60Q10 30 42 30Z', '#fff') + p('M42 30Q36 70 50 104H104V80Q74 40 42 30Z', '#3a8fd6') + p('M42 30Q74 40 104 80V30Q70 18 42 30Z', '#fff') + p('M42 30Q70 18 104 30V-4H40Z', '#fbd434')) + c(50, 50, 44, 'none') + c(42, 30, 6, '#fff')
M['towel'] = ln('M4 14H96', 7) + ln('M4 14H96', 3, '#c98546') + p('M20 10H80V88H20Z', '#58b4e5') + ''.join(flat(p(f'M21.5 {y}H78.5V{y + 9}H21.5Z', '#fff')) for y in (26, 46, 66)) + ln('M26 88V96M36 88V96M46 88V96M56 88V96M66 88V96M75 88V96', 3)
FLIP = p('M12 26Q14 6 28 6Q43 8 43 28Q43 40 39 52Q38 62 41 74Q42 94 27 95Q12 94 14 74Q18 58 14 46Q11 36 12 26Z', '#fbd434') + ln('M27 20Q18 30 16 46M27 20Q38 30 39 46', 6, '#e0453a')
M['flip-flops'] = mirror(FLIP)

for medal, rim, face in (('bronze', '#a8622a', '#d98f4e'), ('silver', '#9aa3ad', '#dde2e8'), ('gold', '#e0a21b', '#fbd434')):
    M[f'medal-{medal}'] = p('M20 2H42L58 40L42 48Z', '#d9402f') + p('M80 2H58L42 40L58 48Z', '#3a7fd0') + c(50, 66, 31, rim) + c(50, 66, 23, face) + star(50, 67, 15, '#fff')

def apples(n):
    cols = min(n, 5)
    out = ''
    for i in range(n):
        row = i // 5
        in_row = min(5, n - row * 5)
        x = 100 - in_row * 20 + (i % 5) * 40 + 20
        y = (44 if n <= 5 else 24) + row * 44
        out += c(x, y + 3, 14, '#e0453a') + ln(f'M{x} {y - 10}q0 -5 3 -8', 3)
    return out

def shorts():
    """Bright beach shorts with yellow flowers, white side stripes and an orange waistband."""
    shape = 'M16 22H84L92 82Q74 88 56 84L50 54L44 84Q26 88 8 82Z'
    flower = lambda x, y: ''.join(flat(c(round(x + 5 * math.cos(math.radians(a)), 1), round(y + 5 * math.sin(math.radians(a)), 1), 3.8, '#ffd83d')) for a in range(-90, 270, 72)) + flat(c(x, y, 3, '#f2602b'))
    stripe = ln('M17 24L9 86', 11, '#fff')
    inside = mirror(stripe) + ''.join(flower(x, y) for x, y in ((31, 45), (67, 42), (28, 70), (73, 68)))
    return p(shape, '#19a7c9') + clip(p(shape, ''), inside) + p(shape, 'none') + ln('M50 54V34', 2.5) + p('M15 14H85V28H15Z', '#ff8a2a') + ln('M50 23Q40 18 40 25Q42 29 50 23Q60 18 60 25Q58 29 50 23M50 23L45 35M50 23L55 35', 2.5, '#fff')
M['shorts'] = shorts()

# ---- more animals, food and things at home ----
A['sheep'] = join(*[c(round(50 + 29 * math.cos(i * math.pi / 5), 1), round(44 + 28 * math.sin(i * math.pi / 5), 1), 14, '#fff') for i in range(10)], c(50, 44, 28, '#fff')) + mirror(e(18, 52, 13, 7, '#e8bd94', -20)) + p('M30 44Q32 34 50 34Q68 34 70 44Q72 78 50 90Q28 78 30 44Z', '#f3d3b0') + join(c(38, 32, 9, '#fff'), c(50, 28, 10, '#fff'), c(62, 32, 9, '#fff')) + eyes(54, 10, 4.5) + p('M45 70h10l-5 5z', '#f07c8c') + smile(75, 6)
A['penguin'] = mirror(p('M32 86Q18 88 20 97H46V88Z', '#f58a1f') + p('M22 44Q4 58 6 80Q18 78 28 64Z', '#27466b')) + p('M50 4Q80 4 80 50Q84 92 50 93Q16 92 20 50Q20 4 50 4Z', '#34587f') + p('M50 32Q58 18 68 26Q74 36 68 46Q76 84 50 86Q24 84 32 46Q26 36 32 26Q42 18 50 32Z', '#fff') + eyes(34, 11, 4.5) + p('M40 42Q50 36 60 42Q56 52 50 54Q44 52 40 42Z', '#fbb516') + mirror(flat(e(31, 47, 4, 3, '#f9b7c0')))
BOWL = 'M6 48H94Q92 82 68 90H32Q8 82 6 48Z'
def bowl(color, stripe, inside): return p('M34 88H66V96H34Z', color) + p(BOWL, color) + clip(p(BOWL, ''), ln('M4 66H96', 7, stripe)) + p(BOWL, 'none') + e(50, 48, 44, 13, '#fff') + inside
SPOON = ln('M66 46L92 8', 9) + ln('M66 46L92 8', 4, '#c9d2da')
def steam(*xs): return ''.join(ln(f'M{x} 28Q{x - 7} 21 {x} 15Q{x + 7} 9 {x} 3', 3.5, '#9fb4c4') for x in xs)
M['rice'] = bowl('#3a7fd0', '#bfe0fa', p('M12 50Q14 14 50 12Q86 14 88 50Q50 62 12 50Z', '#fff') + ln(''.join(f'M{x} {y}l{dx} {dy}' for x, y, dx, dy in ((28, 34, 5, -3), (40, 24, 5, 2), (54, 22, 5, -2), (68, 32, 4, 4), (24, 46, 5, 2), (38, 40, 5, -3), (52, 34, 3, 5), (62, 44, 5, -2), (76, 44, 3, 4), (46, 50, 5, 1))), 3, '#a9b8c6'))
M['soup'] = steam(28, 46) + bowl('#e0453a', '#fbd434', e(50, 48, 37, 9, '#f58a1f') + flat(e(30, 47, 5, 3, '#fbd434')) + flat(e(44, 52, 5, 2.5, '#5c9e31')) + flat(e(42, 43, 4, 2.2, '#e0453a')) + flat(e(57, 50, 4, 2.4, '#fbd434')) + flat(e(78, 48, 4, 2.4, '#5c9e31')) + SPOON)
M['cereal'] = bowl('#7b3f98', '#f9b7c0', SPOON + ''.join(ln(f'M{x - 4} {y}a4 3 0 1 0 8 0a4 3 0 1 0 -8 0', 6.5) + ln(f'M{x - 4} {y}a4 3 0 1 0 8 0a4 3 0 1 0 -8 0', 3, col) for x, y, col in ((22, 46, '#e0453a'), (36, 41, '#fbd434'), (37, 53, '#5cb531'), (51, 47, '#f58a1f'), (53, 38, '#3a8fd6'), (66, 54, '#e0453a'), (80, 47, '#fbd434'))))
def pasta():
    heap = 'M16 70Q12 48 30 42Q36 26 52 28Q72 26 74 44Q90 50 84 70Q50 84 16 70Z'
    strands = 'M10 60Q30 40 44 56T80 52M14 72Q34 58 50 70T90 64M30 44Q44 32 56 44T78 44M24 54Q36 66 52 54T84 60'
    return e(50, 72, 47, 20, '#fff') + e(50, 70, 37, 13, '#bfe0fa') + p(heap, '#fbd96b') + clip(p(heap, ''), ln(strands, 3, '#d99a2b')) + p('M30 42Q34 24 52 25Q70 24 74 42Q78 52 68 50Q62 58 56 50Q48 58 42 50Q32 54 30 42Z', '#e0352b') + c(42, 32, 9, '#8a4a22') + c(60, 30, 9, '#8a4a22') + c(52, 20, 9, '#8a4a22') + ln('M39 30l3 -2M57 28l3 -2M49 18l3 -2', 2.5, '#c98a5a') + p('M46 42Q50 34 58 38Q54 46 46 42Z', '#5cb531')
M['pasta'] = pasta()
M['pancakes'] = e(50, 84, 47, 12, '#bfe0fa') + ''.join(p(f'M14 {y}Q14 {y - 10} 50 {y - 10}Q86 {y - 10} 86 {y}V{y + 5}Q84 {y + 15} 50 {y + 15}Q16 {y + 15} 14 {y + 5}Z', '#d98a3a') + flat(e(50, y - 1, 34, 8, '#f3bd6c')) for y in (74, 60, 46)) + e(50, 44, 36, 11, '#f3bd6c') + p('M24 42Q34 34 54 35Q76 36 78 44Q80 50 74 50V64Q70 70 66 64V53Q56 55 46 54V70Q41 77 36 70V52Q22 50 24 42Z', '#a3501c') + ln('M32 43Q38 39 48 39', 3, '#e09a5a') + p('M40 32L56 27L66 34V41L50 46L40 39Z', '#fde36b') + ln('M40 32L50 38L66 34M50 38V46', 2.5)
M['ice-cream'] = p('M27 52H73L50 98Z', '#e8a850') + clip(p('M27 52H73L50 98Z', ''), ln('M30 40L64 90M44 40L78 90M58 40L92 90M70 40L36 90M56 40L22 90M42 40L8 90', 2.5, '#a8622a')) + p('M27 52H73L50 98Z', 'none') + c(50, 24, 18, '#fff3c9') + p('M22 50Q20 26 50 26Q80 26 78 50Q76 60 68 54Q62 64 55 55Q48 64 41 55Q34 62 30 55Q22 58 22 50Z', '#f58fb5') + ln('M32 42Q35 34 44 33', 4, '#ffd0e0') + flat(''.join(ln(f'M{x} {y}l{a} {b}', 3.5, col) for x, y, a, b, col in ((56, 38, 4, 2, '#3a8fd6'), (66, 44, 2, 4, '#fbd434'), (48, 45, 4, -2, '#5cb531'), (42, 18, 3, 3, '#e0453a'), (57, 17, 3, -3, '#3a8fd6')))) + c(50, 7, 6, '#e0352b')
M['trash-can'] = p('M20 28H80L73 96H27Z', '#5cb531') + ln('M37 40L40 86M50 40V86M63 40L60 86', 5, '#3a7d1f') + ln('M28 40L31 80', 3, '#b7e69a') + p('M12 18H88V30H12Z', '#7cc94f') + p('M38 18V8H62V18H56V13H44V18Z', '#7cc94f')
M['pillow'] = p('M10 24Q6 12 18 16Q50 24 82 16Q94 12 90 24Q82 50 90 76Q94 88 82 84Q50 76 18 84Q6 88 10 76Q18 50 10 24Z', '#58b4e5') + ln('M24 26Q50 32 76 26M24 74Q50 68 76 74', 3, '#d3effc') + ln('M22 30Q27 50 22 70M78 30Q73 50 78 70', 3, '#d3effc') + ln('M46 50Q50 56 54 50', 3, '#2b7fb0') + ln('M16 20l7 6M84 20l-7 6M16 80l7 -6M84 80l-7 -6', 3)
def blanket():  # spread out, with one corner turned over
    shape = 'M8 14Q30 8 50 13Q72 18 92 12V62L70 86Q50 90 34 85Q20 82 8 86Z'
    plaid = ln('M24 4V96M50 4V96M76 4V96M0 32H100M0 58H100', 9, '#b32c24') + ln('M37 4V96M63 4V96M89 4V96M0 20H100M0 45H100M0 71H100', 3, '#fbd434')
    return ln('M12 84v10M20 82v10M28 82v10M36 84v10M44 86v10M52 87v10M60 86v10', 3.5, '#b32c24') + p(shape, '#f0685c') + clip(p(shape, ''), plaid) + p(shape, 'none') + p('M92 62Q78 58 68 62Q74 72 70 86Z', '#fde3a7')
M['blanket'] = blanket()
M['stairs'] = p('M4 96V78H27V60H50V42H73V24H96V96Z', '#d99a4e') + ln('M4 78H27M27 60H50M50 42H73M73 24H96', 6, '#e0453a') + ln('M27 78V96M50 60V96M73 42V96', 2.5, '#8a5a2b') + ln('M15 76V46M38 58V28M61 40V10', 4.5) + ln('M8 52L70 4', 8) + ln('M8 52L70 4', 3, '#fbd434')
M['sink'] = p('M40 66H60L64 97H36Z', '#dbeaf3') + ln('M50 40V16Q50 6 62 6Q74 6 74 20', 11) + ln('M50 40V16Q50 6 62 6Q74 6 74 20', 5, '#b4c0ca') + p('M28 30H40V40H28Z', '#e0453a') + p('M60 30H72V40H60Z', '#3a8fd6') + p('M4 40H96V50Q92 74 66 76H34Q8 74 4 50Z', '#fff') + ln('M14 54Q20 67 38 68', 4, '#bcd8e8') + ln('M5 49H95', 2.5) + p('M74 23Q69 31 74 34Q79 31 74 23Z', '#58b4e5').replace('stroke-width="3"', 'stroke-width="2"')

# ---- more for school, clothes, vegetables and dishes ----
def turned(s, t): return f'<g transform="rotate({t} 50 50)">{s}</g>'
M['glue'] = p('M4 94Q2 84 14 86H34V96H12Q6 98 4 94Z', '#fff') + p('M46 24L48 4H56L58 24Z', '#f58a1f') + p('M38 22H66V34H38Z', '#f58a1f') + p('M28 46Q28 34 40 34H64Q76 34 76 46V90Q76 96 70 96H34Q28 96 28 90Z', '#fff') + flat(p('M29.5 52H74.5V82H29.5Z', '#3a8fd6')) + p('M52 55Q41 68 45 74Q52 81 59 74Q63 68 52 55Z', '#fff') + ln('M43 24V32M52 24V32M61 24V32', 2.5, '#b85f0c')
M['eraser'] = p('M34 26L88 40Q94 42 92 48L88 66Q86 72 80 70L26 56Z', '#3a8fd6') + p('M34 26L18 22Q12 20 10 26L5 44Q4 50 10 52L26 56Z', '#f58fb5') + ln('M56 32L48 62M66 34.500L58 64.500', 4, '#fff') + ln('M17 28L12 44', 4, '#ffd0e0') + ln('M10 84Q30 76 46 84T86 82', 4, '#b4c0ca') + ''.join(e(x, y, 4, 2.5, '#f58fb5', t) for x, y, t in ((24, 68, 20), (38, 74, -20), (14, 72, 0)))
M['marker'] = ln('M6 90Q14 74 22 86T38 88T56 90', 6, '#5cb531') + turned(p('M42 82H58L54 96H48Z', '#5cb531') + p('M38 66H62L58 84H42Z', '#dbe4ea') + p('M34 6Q34 0 40 0H60Q66 0 66 6V68H34Z', '#fff') + flat(p('M35.5 14H64.5V54H35.5Z', '#5cb531')) + ln('M42 20V48', 4, '#b7e69a'), 38)
M['lunch-box'] = ln('M34 32V20Q34 12 42 12H58Q66 12 66 20V32', 11) + ln('M34 32V20Q34 12 42 12H58Q66 12 66 20V32', 5, '#fbd434') + p('M6 38Q6 30 14 30H86Q94 30 94 38V82Q94 90 86 90H14Q6 90 6 82Z', '#3a8fd6') + ln('M7 48H93', 3) + p('M24 42H34V56H24ZM66 42H76V56H66Z', '#fbd434') + p('M50 60Q40 53 34 62Q31 76 42 84Q46 86 50 83Q54 86 58 84Q69 76 66 62Q60 53 50 60Z', '#e0453a') + ln('M50 60V52', 3) + flat(p('M51 56Q56 47 64 50Q60 58 51 56Z', '#5cb531')) + ln('M14 58V78', 4, '#a9d8f5')
M['teacher'] = (p('M4 4H96V66H4Z', '#3f8f5a') + p('M4 4H96V66H4Z', 'none').replace('#222', '#8a5a2b').replace('stroke-width="3"', 'stroke-width="6"') + ln('M11 26L16 14L21 26M13 22H19M11 34V46H18Q21 43 17 40H11H16Q20 37 16 34ZM22 57Q12 60 12 54Q13 49 21 51', 2.5, '#fff')
                + ln('M80 78L88 24', 5) + ln('M80 78L88 24', 2.5, '#e8b46a') + p('M30 98Q30 74 48 73H60Q80 74 80 98Z', '#7b3f98') + p('M48 66H60V76Q54 82 48 76Z', skin) + c(54, 13, 8, '#5a3014') + p('M33 42Q31 16 54 16Q77 16 75 42Q74 68 54 69Q34 68 33 42Z', skin) + kind_face(54, 44)
                + p('M32 46Q26 14 54 14Q82 14 76 46Q72 36 68 27Q50 34 42 28Q36 36 32 46Z', '#5a3014') + ''.join(f'<circle cx="{x}" cy="44" r="8" fill="none" stroke="#e0352b" stroke-width="2.5"/>' for x in (44, 64)) + ln('M52 44H56', 2.5, '#e0352b') + c(80, 80, 6, skin))
M['calculator'] = p('M16 8Q16 2 22 2H78Q84 2 84 8V92Q84 98 78 98H22Q16 98 16 92Z', '#3a7fd0') + p('M25 11H75V31H25Z', '#cdeec0') + ln('M54 17V26M60 17H67L62 26', 3) + ''.join(p(f'M{x} {y}h12v10h-12z', '#f58a1f' if x == 63 else '#fff').replace('stroke-width="3"', 'stroke-width="2.5"') for y in (40, 54, 68, 82) for x in (25, 44, 63))
GLOVE = tube('M17 52V26', 8, '#5cb531') + tube('M26 50V17', 8, '#5cb531') + tube('M35 52V24', 8, '#5cb531') + tube('M9 58V38', 7, '#5cb531') + tube('M38 66L46 50', 8, '#5cb531')
M['gloves'] = mirror(p('M6 54Q22 46 39 54V78H12Q6 66 6 54Z', '#5cb531') + GLOVE + flat(p('M7.5 54Q22 47 37.500 54V76H13Q7.500 66 7.500 54Z', '#5cb531')) + p('M10 76H40V92H10Z', '#fbd434') + ln('M17 80V88M25 80V88M33 80V88', 2.5, '#b98a12') + ln('M17 58V68M27 58V68', 3, '#b7e69a'))
M['belt'] = ln('M50 26Q92 26 92 46Q92 70 50 70Q8 70 8 46Q8 26 50 26Z', 17) + ln('M50 26Q92 26 92 46Q92 70 50 70Q8 70 8 46Q8 26 50 26Z', 11, '#a5622f') + ln('M16 60Q26 69 36 70M66 70Q76 69 84 60', 2.5, '#f3cf9a').replace('/>', ' stroke-dasharray="5 5"/>') + p('M36 56H66V84H36Z', '#fbd434') + p('M43 63H59V77H43Z', '#a5622f') + ln('M40 70H56', 4, '#fff3b0') + dot(72, 69, 2.5) + dot(80, 65, 2.5)
def moon(x, y): return flat(p(f'M{x} {y - 5}a5.500 5.500 0 1 0 5 8a5 5 0 0 1 -5 -8z', '#fbd434'))
M['pajamas'] = p('M30 48H70L76 97H54L50 66L46 97H24Z', '#6a8fe0') + p('M36 4L12 14L4 40L18 44L24 32V56H76V32L82 44L96 40L88 14L64 4Q50 14 36 4Z', '#6a8fe0') + p('M36 4L50 18L64 4L70 8L54 24H46L30 8Z', '#fff') + ln('M50 24V56', 2.5) + dot(54, 33, 2) + dot(54, 45, 2) + ''.join(moon(x, y) for x, y in ((34, 30), (66, 46), (14, 32), (37, 74), (65, 86))) + ''.join(star(x, y, 4, '#fff').replace('stroke-width="3"', 'stroke-width="0"') for x, y in ((36, 47), (67, 28), (85, 28), (33, 90), (62, 68)))
M['skirt'] = p('M30 20H70L94 82Q84 92 74 84Q64 94 50 86Q36 94 26 84Q16 92 6 82Z', '#f0567f') + ln('M38 30L27 82M50 30V84M62 30L73 82', 3, '#a82850') + ln('M30 34L16 74', 4, '#ffb3c6') + p('M28 10H72V24H28Z', '#7b3f98') + c(50, 17, 4, '#fbd434')
KNIT = 'M34 10Q50 20 66 10L84 18L98 72L82 78L74 48V90H26V48L18 78L2 72L16 18Z'
M['sweater'] = p(KNIT, '#e0453a') + clip(p(KNIT, ''), ln('M0 44L10 36L20 44L30 36L40 44L50 36L60 44L70 36L80 44L90 36L100 44', 5, '#fff') + ln('M22 62L30 55L40 63L50 55L60 63L70 55L80 63', 4, '#fbd434') + ln('M0 72L24 82M76 82L100 72M24 86H76', 9, '#a82a22')) + p(KNIT, 'none') + ln('M26 48V34M74 48V34', 3) + p('M34 10Q50 20 66 10L68 18Q50 32 32 18Z', '#a82a22')
M['raincoat'] = p('M30 30Q26 2 50 2Q74 2 70 30Q50 44 30 30Z', '#fbd434') + e(50, 23, 12, 13, '#b98a12') + p('M32 30Q50 44 68 30L84 38L97 74L82 80L76 62V95H24V62L18 80L3 74L16 38Z', '#fbd434') + ln('M50 38V94M24 62V52M76 62V52', 3) + ''.join(c(57, y, 3, '#e0453a').replace('stroke-width="3"', 'stroke-width="2"') for y in (50, 64, 78)) + ln('M30 76H42M62 86H70', 3) + ln('M10 6L7 14M22 14L19 22M90 6L87 14M80 16L77 24M8 28L5 36M94 28L91 36', 4, '#3a8fd6')
TIE = 'M42 26H58L68 76L50 97L32 76Z'
M['tie'] = p(TIE, '#3a7fd0') + clip(p(TIE, ''), ln('M20 60L70 30M20 78L80 42M24 94L84 58M40 100L90 70', 6, '#fbd434')) + p(TIE, 'none') + p('M36 4H64L58 27H42Z', '#2b62a8')

def pod(d): return tube(d, 9, '#5cb531') + ln(d, 3, '#a8df7c')
M['green-beans'] = pod('M12 30Q34 4 88 18') + pod('M8 62Q36 28 92 46') + pod('M14 88Q50 52 90 78') + ln('M88 18L96 14M92 46L98 44M90 78L97 83', 4, '#3a7d1f')
LEAFY = lambda x, y: ''.join(p(f'M{x} {y}Q{x + a - 9} {y - 8} {x + a} {y - b}Q{x + a + 9} {y - 8} {x} {y}Z', '#3f9a2c') for a, b in ((-12, 14), (12, 14), (0, 21)))
M['celery'] = LEAFY(24, 27) + LEAFY(76, 27) + LEAFY(50, 23) + p('M18 24H30L42 92H30Q18 62 18 24Z', '#a8d977') + p('M82 24H70L58 92H70Q82 62 82 24Z', '#a8d977') + p('M43 20H57L62 94Q50 99 38 94Z', '#c0e893') + ln('M24 32L34 82M76 32L66 82M47 30L45 86M53 30L55 86', 2.5, '#6fae3c')
M['cabbage'] = p('M50 8Q88 6 94 46Q98 88 50 94Q2 88 6 46Q12 6 50 8Z', '#7cc25a') + p('M8 60Q4 22 40 24Q66 30 62 92Q18 96 8 60Z', '#a6dd80') + p('M92 60Q96 20 62 22Q36 34 44 92Q84 96 92 60Z', '#bde89a') + ln('M56 90Q58 56 76 32M58 68Q70 66 84 70M62 54Q66 44 62 34M66 48Q78 48 88 50M60 80Q70 82 78 84', 3.5, '#fff') + ln('M36 88Q34 60 22 40M32 66Q22 66 14 70', 3, '#e6f8d6')
RADISH = 'M50 34Q82 32 80 56Q76 76 58 84Q52 88 50 99Q48 88 42 84Q24 76 20 56Q18 32 50 34Z'
M['radish'] = p('M46 38Q22 30 20 6Q40 4 50 30Z', '#5cb531') + p('M54 38Q78 30 80 6Q60 4 50 30Z', '#5cb531') + p('M50 38Q38 18 50 2Q62 18 50 38Z', '#7cc94f') + ln('M50 34V14M44 30Q32 22 27 12M56 30Q68 22 73 12', 2.5, '#2f6b1c') + p(RADISH, '#e0265a') + clip(p(RADISH, ''), flat(p('M10 78Q50 66 90 78V104H10Z', '#fff'))) + p(RADISH, 'none') + ln('M30 52Q32 44 40 42', 5, '#ff9ab5')
M['sweet-potato'] = p('M4 62Q8 40 34 28Q62 12 84 16Q96 20 90 36Q82 60 56 70Q24 84 8 74Q3 70 4 62Z', '#b8523a') + ln('M22 46L30 42M40 58L50 54M56 30L64 27M70 46L76 42M24 66L32 64', 3, '#7d3020') + ln('M20 40Q34 28 50 24', 4, '#e58a6e') + e(74, 76, 21, 16, '#b8523a', -10) + flat(e(74, 76, 16.5, 11.5, '#fb9a3c', -10)) + flat(e(74, 76, 8, 5, '#ffc27a', -10))
M['cauliflower'] = p('M50 92Q8 92 4 46Q22 44 34 66Z', '#5cb531') + p('M50 92Q92 92 96 46Q78 44 66 66Z', '#5cb531') + join(*[c(x, y, r, '#fff8e4') for x, y, r in ((26, 46, 14), (74, 46, 14), (38, 28, 15), (62, 28, 15), (50, 48, 20), (36, 58, 13), (64, 58, 13))]) + ln('M34 26Q38 20 44 23M58 25Q63 20 68 26M22 45Q26 39 32 42M44 44Q49 37 56 42M68 42Q74 39 78 45M38 58Q42 52 47 56M55 57Q60 52 64 58', 2.5, '#c9b98a') + p('M50 94Q18 92 16 62Q36 60 50 82Q64 60 84 62Q82 92 50 94Z', '#7cc94f') + ln('M50 90Q38 74 24 68M50 90Q62 74 76 68', 2.5, '#fff')
def spear(x, y): return p(f'M{x - 6} {y + 18}L{x - 5} 96H{x + 5}L{x + 6} {y + 18}Z', '#7cc94f') + p(f'M{x} {y - 6}Q{x + 11} {y + 8} {x + 7} {y + 24}H{x - 7}Q{x - 11} {y + 8} {x} {y - 6}Z', '#4f9a35') + ln(f'M{x - 4} {y + 12}L{x} {y + 6}L{x + 4} {y + 12}M{x - 4} {y + 20}L{x} {y + 14}L{x + 4} {y + 20}', 2, '#2f6b1c')
M['asparagus'] = ''.join(spear(x, y) for x, y in ((35, 12), (65, 12), (50, 8), (24, 24), (76, 24), (42, 26), (59, 26))) + p('M15 62H85V76H15Z', '#e0453a') + ln('M20 69H80', 2.5, '#ff9a90')

M['tray'] = p('M14 28H86L98 78Q98 84 92 84H8Q2 84 2 78Z', '#c98546') + p('M22 36H78L87 72H13Z', '#e8b46a') + ln('M26 48H50M60 58H78M22 62H44', 2.5, '#c98546') + p('M38 28Q38 16 50 16Q62 16 62 28H55Q55 23 50 23Q45 23 45 28Z', '#8a5a2b') + ln('M40 78H60', 5)
M['kettle'] = steam(8).replace('stroke-width="3.5"', 'stroke-width="4"') + ln('M30 34Q30 6 54 6Q78 6 78 34', 11) + ln('M30 34Q30 6 54 6Q78 6 78 34', 5, '#4b4f57') + p('M28 66L6 42L14 34L36 48Z', '#c9d2da') + p('M24 84Q18 34 54 32Q90 34 84 84Q82 92 74 92H34Q26 92 24 84Z', '#e0453a') + p('M40 34Q42 26 54 26Q66 26 68 34Z', '#4b4f57') + c(54, 22, 5, '#fbd434') + ln('M34 74Q32 54 42 46', 5, '#ff9a90') + ln('M26 82H82', 3)
M['ladle'] = tube('M58 60L82 12Q88 2 94 10', 6, '#b4c0ca') + p('M4 56H70Q70 92 38 94Q6 92 4 56Z', '#c9d2da') + e(37, 56, 33, 10, '#f58a1f') + flat(e(26, 55, 5, 3, '#fbd434')) + flat(e(44, 58, 5, 2.5, '#5c9e31')) + ln('M14 70Q18 82 30 86', 4, '#fff')
M['spatula'] = '<g transform="translate(5 7) scale(.9)">' + turned(p('M44 52H56V98Q50 102 44 98Z', '#e0453a') + p('M46 38H54V54H46Z', '#b4c0ca') + p('M28 -2H72L68 34Q66 40 60 40H40Q34 40 32 34Z', '#c9d2da') + ln('M42 8V28M50 8V28M58 8V28', 5) + ln('M50 62V88', 3, '#ff9a90'), 40) + '</g>'
M['chopsticks'] = p('M12 88L78 4L86 10L18 93Z', '#e0453a') + p('M34 94L90 20L97 27L40 98Z', '#e0453a') + ln('M64 23L71 29M59 29L66 35M78 37L85 43M73 43L80 49', 4, '#fbd434') + ln('M24 76L48 46', 2.5, '#ff9a90')

# ---- more for fruits, vehicles, seasons and the beach ----
def wheel(x, y=80, r=11): return c(x, y, r, '#4b4f57') + c(x, y, r * .42, '#dbe4ea')
BERRY = 'M50 28Q84 26 82 52Q78 82 50 97Q22 82 18 52Q16 26 50 28Z'
M['raspberry'] = ''.join(c(x, y, 9.5, '#e8447a') + flat(e(x - 2.5, y - 3, 2.8, 2, '#ffc0d4')) for y, xs in ((86, (50,)), (76, (39, 61)), (64, (29, 50, 71)), (51, (24, 41, 59, 76)), (39, (31, 50, 69))) for x in xs) + p('M50 34Q36 40 22 30Q32 24 40 24Q32 16 34 10Q44 12 50 20Q56 12 66 10Q68 16 60 24Q68 24 78 30Q64 40 50 34Z', '#5cb531') + ln('M50 22V6', 5) + ln('M50 22V7', 2, '#5cb531')
M['lime'] = p('M4 42Q4 14 38 12Q62 12 70 30Q74 32 74 40Q72 50 66 52Q54 70 34 68Q6 66 4 42Z', '#5cb531') + ln('M14 40Q16 24 32 21', 5, '#b7e69a') + c(66, 68, 28, '#4f9a35') + flat(c(66, 68, 23, '#f2fbdc')) + ''.join(flat(p(f'M66 68L{66 + 20 * math.cos(math.radians(a - 18)):.1f} {68 + 20 * math.sin(math.radians(a - 18)):.1f}A20 20 0 0 1 {66 + 20 * math.cos(math.radians(a + 18)):.1f} {68 + 20 * math.sin(math.radians(a + 18)):.1f}Z', '#a4da5e')) for a in range(0, 360, 45))
def pomegranate():
    seeds = ''.join(c(x, y, 5.2, '#e0265a').replace('stroke-width="3"', 'stroke-width="1.5"') + flat(c(x - 1.5, y - 1.8, 1.4, '#ffc0d0')) for x, y in ((52, 52), (63, 49), (74, 52), (47, 62), (58, 60), (69, 60), (80, 62), (52, 72), (63, 71), (75, 72), (58, 82), (69, 82)))
    return p('M30 22L24 4L36 12L43 2L50 12L62 4L56 22Z', '#c2303f') + c(43, 54, 36, '#d63649') + ln('M16 50Q18 34 32 28', 5, '#ff97a2') + e(63, 66, 32, 30, '#c2303f') + flat(e(63, 66, 26.5, 24.5, '#fdeac0')) + seeds
M['pomegranate'] = pomegranate()

M['van'] = p('M4 74V34Q4 22 16 22H62Q72 22 78 32L86 46Q97 48 97 58V74Q97 80 91 80H10Q4 80 4 74Z', '#2aa7a0') + flat(p('M5.500 56H95.500V64H5.500Z', '#fff')) + p('M12 30H30V48H12ZM36 30H54V48H36Z', '#cdeaf9') + p('M60 30H66Q70 30 73 35L80 48H60Z', '#cdeaf9') + ln('M57 24V79M33 52V79', 2.5) + ln('M61 56H66M37 56H42', 3) + p('M90 54H97V62H90Z', '#fbd434') + wheel(24) + wheel(76)
M['garbage-truck'] = '<g transform="translate(3 3) scale(.95)">' + p('M2 30Q2 16 16 16H64V76H8Q2 76 2 70Z', '#5cb531') + ln('M18 26V66M32 26V66M46 26V66', 4, '#3a7d1f') + p('M64 34H82Q88 34 90 40L97 56V76H64Z', '#fbd434') + p('M71 41H81Q84 41 85 44L89 55H71Z', '#cdeaf9') + p('M2 40H-1V76H10V58Z', '#4b4f57') + p('M91 62H98V70H91Z', '#fff') + p('M10 16L16 4H34L40 16Z', '#4b4f57') + p('M44 16V8Q50 2 58 8V16Z', '#e8447a') + wheel(20, 82) + wheel(42, 82) + wheel(80, 82) + '</g>'
M['skateboard'] = '<g transform="translate(7 7) scale(.86) rotate(-14 50 50)">' + p('M24 58H36V66H24ZM64 58H76V66H64Z', '#b4c0ca') + p('M-2 38Q0 34 5 37L16 45H84L95 37Q100 34 102 38Q104 42 100 45L88 56Q86 58 82 58H18Q14 58 12 56L0 45Q-4 42 -2 38Z', '#7b3f98') + ln('M20 51H80', 4, '#fbd434') + c(30, 71, 9, '#e0453a') + c(30, 71, 3, '#fff') + c(70, 71, 9, '#e0453a') + c(70, 71, 3, '#fff') + '</g>'

M['rain'] = join(c(28, 34, 18, '#b8cbd9'), c(52, 24, 21, '#b8cbd9'), c(74, 36, 17, '#b8cbd9'), p('M26 30H76V52H26Z', '#b8cbd9')) + ''.join(p(f'M{x} {y}Q{x - 8} {y + 12} {x - 6} {y + 16}Q{x} {y + 22} {x + 6} {y + 16}Q{x + 8} {y + 12} {x} {y}Z', '#3a8fd6') for x, y in ((22, 58), (50, 58), (78, 58), (36, 76), (64, 76)))
M['acorn'] = ln('M50 18Q50 8 60 4', 8) + ln('M50 18Q50 8 60 4', 3, '#8a5a2b') + p('M20 42H80Q82 76 50 97Q18 76 20 42Z', '#d99a4e') + ln('M30 52Q32 68 42 78', 5, '#f6cf94') + p('M12 44Q8 18 50 16Q92 18 88 44Q86 50 80 49H20Q14 50 12 44Z', '#8a5a2b') + clip(p('M12 44Q8 18 50 16Q92 18 88 44Q86 50 80 49H20Q14 50 12 44Z', ''), ln('M10 30L34 54M24 18L60 54M44 12L86 54M66 12L96 42M90 30L66 54M76 18L40 54M56 12L14 54M34 12L4 42', 2.5, '#5a3614'))
M['scarecrow'] = (p('M46 60H54V99H46Z', '#a5622f') + ln('M4 52H96', 9) + ln('M4 52H96', 4, '#a5622f') + ln('M8 46L2 42M8 52H0M8 58L2 62M92 46L98 42M92 52H100M92 58L98 62M38 84L34 94M44 84L42 95M56 84L58 95M62 84L66 94', 3.5, '#e0a21b')
                  + p('M14 44H86V60L66 62L68 86H32L34 62L14 60Z', '#e0453a') + ln('M44 48V84M56 48V84M20 52H80M34 68H66M34 78H66', 2.5, '#fbd434') + p('M58 66H68V76H58Z', '#3a8fd6') + e(50, 32, 18, 16, '#f3d79c')
                  + eye(43, 30, 3.5) + eye(57, 30, 3.5) + flat(e(38, 38, 4, 3, '#f59a7a')) + flat(e(62, 38, 4, 3, '#f59a7a')) + p('M47 34H53L50 39Z', '#f58a1f') + ln('M41 40Q50 49 59 40', 2.5) + p('M24 22Q50 14 76 22Q74 26 50 24Q26 26 24 22Z', '#8a5a2b') + p('M34 20L46 0Q54 -2 58 4L66 20Q50 15 34 20Z', '#8a5a2b') + ln('M36 17Q50 12 64 17', 3.5, '#e0453a'))
def skate(): return p('M10 6H34V34Q48 38 56 46Q60 52 58 60H10Z', '#fff') + p('M8 2H36V14H8Z', '#3a8fd6') + ln('M26 22L36 20M26 30L37 28M29 38L40 35M35 45L45 40', 3, '#e0453a') + p('M10 54H58V62H10Z', '#3a8fd6') + ln('M20 62V72M48 62V72', 5) + ln('M4 72H60Q66 72 66 65', 5, '#8b98a5')
M['ice-skates'] = f'<g transform="translate(30 0)">{skate()}</g><g transform="translate(2 24)">{skate()}</g>'
M['rake'] = '<g transform="translate(7 6) scale(.88) rotate(28 50 50)">' + p('M46 -6H54V66H46Z', '#d99a4e') + ln('M50 64L18 88M50 64L31 92M50 64L44 95M50 64L56 95M50 64L69 92M50 64L82 88', 7) + ln('M50 64L18 88M50 64L31 92M50 64L44 95M50 64L56 95M50 64L69 92M50 64L82 88', 3, '#5cb531') + ln('M30 80Q50 88 70 80', 6) + ln('M30 80Q50 88 70 80', 2.5, '#5cb531') + p('M43 56H57V68H43Z', '#e0453a') + '</g>'

M['seagull'] = ln('M44 78V94H52M56 78V94H64', 6) + ln('M44 78V94H52M56 78V94H64', 2.5, '#f58a1f') + p('M2 62L22 54L20 72Z', '#4b4f57') + p('M88 30L99 35L87 40Z', '#fbb516') + p('M16 62Q36 40 58 42Q58 16 74 16Q90 18 89 34Q88 44 82 50Q84 80 50 82Q26 80 16 62Z', '#fff') + p('M8 60Q26 40 56 46Q66 52 60 62Q44 74 8 60Z', '#a9b8c6') + p('M8 60Q14 54 24 50L30 66Q18 64 8 60Z', '#4b4f57') + eye(77, 29, 4)
BOARD = 'M50 -4Q76 24 72 66Q70 94 50 103Q30 94 28 66Q24 24 50 -4Z'
M['surfboard'] = '<g transform="translate(7 7) scale(.86) rotate(24 50 50)">' + p(BOARD, '#fbd434') + clip(p(BOARD, ''), ln('M50 -10V110', 13, '#fff') + ln('M50 -10V110', 6, '#e0453a') + ln('M20 74L50 60L80 74M20 88L50 74L80 88', 6, '#2aa7a0')) + p(BOARD, 'none') + ln('M36 34Q38 20 44 12', 4, '#fff3b0') + '</g>'
M['sunscreen'] = p('M36 4H64V24H36Z', '#fff') + ln('M44 9V19M50 9V19M56 9V19', 2.5, '#b4c0ca') + p('M24 36Q24 22 38 22H62Q76 22 76 36V90Q76 98 68 98H32Q24 98 24 90Z', '#f58a1f') + ln('M32 36V88', 4, '#ffc98a') + ln(''.join(f'M{53 + 15 * math.cos(math.radians(a)):.1f} {60 + 15 * math.sin(math.radians(a)):.1f}L{53 + 19 * math.cos(math.radians(a)):.1f} {60 + 19 * math.sin(math.radians(a)):.1f}' for a in range(0, 360, 45)), 4.5, '#fbe434') + c(53, 60, 10, '#fbe434')
M['lighthouse'] = p('M2 97Q10 80 28 84Q50 74 72 84Q92 80 98 97Z', '#9aa3ad') + p('M36 32H64L72 86H28Z', '#fff') + clip(p('M36 32H64L72 86H28Z', ''), flat(p('M20 42H80V55H20ZM20 68H80V80H20Z', '#e0453a'))) + p('M36 32H64L72 86H28Z', 'none') + p('M44 86V76Q50 68 56 76V86Z', '#8a5a2b') + flat(p('M36 16L4 6V32L36 26ZM64 16L96 6V32L64 26Z', '#fde36b')) + p('M40 12H60V30H40Z', '#fbe434') + p('M34 13L50 0L66 13Z', '#e0453a') + p('M32 29H68V35H32Z', '#4b4f57')

def write(name, body, box='-2 -2 104 104'):
    (OUT / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}">{body}</svg>\n')

for name, body in A.items(): write(f'animal-{name}', body)
for name, body in H.items(): write(f'hero-{name}', body)
for name, body in M.items(): write(name, body)
for name in 'hand ear foot muscle eye nose tooth bone brain mouth neck hair tongue arm elbow knee finger toe'.split(): write(name, B[name])
for n in range(1, 11): write(f'count-{n}', apples(n), '0 0 200 90')
