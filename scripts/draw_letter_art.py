"""Draws the Alphabet Animals pictures. Run: python3 scripts/draw_art.py (then npm run build)."""
import math
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'public' / 'art' / 'letters'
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
A['fish'] = p('M34 52L6 28Q12 52 6 76Z', '#f2711c') + p('M44 30Q56 10 70 30Z', '#f2711c') + e(58, 52, 34, 26, '#fb9a3c') + clip(e(58, 52, 34, 26, ''), ln('M44 24Q54 52 44 80M58 24Q68 52 58 80', 6, '#fff')) + e(58, 52, 34, 26, 'none') + p('M50 58Q40 66 46 74Q56 72 58 62Z', '#f2711c') + eye(78, 45, 4.5) + ln('M82 62Q86 62 89 59', 2.5)
HORSE = 'M28 96Q26 62 38 38L36 12L50 24Q62 26 68 36L90 64Q95 74 86 80Q78 84 70 76L58 70Q60 84 70 96Z'
A['horse'] = p('M44 22Q32 8 22 20Q10 40 12 66Q10 84 8 96H32Q30 62 42 36Z', '#4a2c14') + p(HORSE, '#b87333') + p('M44 24Q58 20 62 34Q52 36 46 34Z', '#4a2c14') + eye(62, 44, 4.5) + dot(84, 69, 2.5) + ln('M72 74Q78 76 83 75', 2.5)
A['bear'] = mirror(c(22, 24, 13, '#8a5a2b') + c(22, 24, 6, '#d9a873')) + c(50, 54, 37, '#8a5a2b') + eyes(46, 15, 4.5) + e(50, 66, 18, 15, '#e6c39a') + e(50, 59, 7, 5, INK) + smile(64)
A['lion'] = join(*[c(round(50 + 31 * math.cos(i * math.pi / 6), 1), round(50 + 31 * math.sin(i * math.pi / 6), 1), 14, '#c8651b') for i in range(12)]) + mirror(c(29, 28, 8, '#f8c14f')) + c(50, 52, 28, '#f8c14f') + eyes(47, 11, 4) + e(50, 64, 13, 9, '#fdeac0') + p('M44 56h12l-6 7z', '#7a3b12') + smile(63, 7)
A['rabbit'] = mirror(e(35, 26, 10, 24, '#f4f4f6', -8) + flat(e(35, 27, 4.5, 16, '#f9b7c0', -8))) + e(50, 66, 31, 28, '#f4f4f6') + eyes(60, 13, 4.5) + p('M45 69h10l-5 6z', '#f07c8c') + p('M45 79h10v9h-10z', '#fff') + ln('M50 80v8', 2) + ln('M40 77Q45 83 50 76Q55 83 60 77', 2.5) + whiskers(72)

A['elephant'] = mirror(e(19, 42, 17, 28, '#9aa3ad', 8) + flat(e(20, 43, 10, 19, '#f3b7bf', 8))) + mirror(p('M36 62Q30 78 24 80Q36 84 42 68Z', '#fff')) + join(e(50, 38, 27, 30, '#aab3bd'), p('M38 52Q42 74 38 88Q38 97 50 97Q60 96 58 88Q58 72 62 52Z', '#aab3bd')) + ln('M43 66H57M43 74H57M43 82H56', 2) + eyes(40, 14, 4)
K = '#c98546'
A['kangaroo'] = join(p('M38 60Q30 80 4 84Q2 92 10 93Q34 94 52 78Z', K), e(48, 62, 17, 24, K, 14), p('M46 46L58 18L72 28L62 56Z', K), e(70, 25, 15, 9, K, 14), e(48, 79, 14, 12, K), p('M44 86H72Q80 88 78 94H46Z', K)) + e(57, 9, 4.5, 11, K, -14) + e(66, 8, 4.5, 11, K, 6) + tube('M62 46L76 52L78 48', 5, K) + e(63, 55, 3, 8, K, -20) + c(65, 59, 7, '#dba268') + eye(67, 58, 2) + p('M50 62Q62 70 72 62Q74 80 60 82Q50 80 50 62Z', '#e8bd8c') + eye(70, 22, 3) + dot(84, 27, 2.5)
A['kangaroo'] = f'<g transform="translate(4 7) scale(.92)">{A["kangaroo"]}</g>'  # room for the ears
O = '#a764c9'
A['octopus'] = ''.join(tube(d, 7, O) for d in ('M36 54Q24 58 14 50Q6 44 10 36', 'M64 54Q76 58 86 50Q94 44 90 36', 'M36 58Q26 74 12 70Q6 68 6 62', 'M64 58Q74 74 88 70Q94 68 94 62', 'M42 60Q40 84 26 88Q18 90 16 84', 'M58 60Q60 84 74 88Q82 90 84 84', 'M47 60Q50 82 42 94', 'M53 60Q50 82 58 94')) + e(50, 36, 26, 29, O) + flat(e(50, 57, 17, 8, O)) + eyes(38, 10, 5) + ln('M42 50Q50 57 58 50', 2.5) + ''.join(flat(c(x, y, 3, '#c795e0')) for x, y in ((38, 18), (47, 14), (60, 19)))
A['zebra'] = p('M44 22Q32 8 22 20Q12 40 14 66Q12 84 10 96H32Q30 62 42 36Z', INK) + ln('M22 28l10 5M17 44l14 4M15 60l14 3M13 76l15 2', 4, '#fff') + p(HORSE, '#fff') + clip(p(HORSE, ''), ln('M30 58Q42 54 50 60M27 70Q42 66 56 74M27 83Q42 78 60 86M34 46Q42 42 46 48M48 22Q50 32 44 38M56 22Q58 28 54 34M66 56L78 44M72 64L84 52', 5)) + f'<path d="M76 72L92 60L100 80L80 90Z" fill="{INK}" clip-path="url(#k)"/>' + p(HORSE, 'none') + eye(61, 44, 4.5)
B = '#a4502c'
A['ant'] = ln('M46 62L30 74L24 92M52 64L48 80L44 94M56 62L68 76L74 92M48 54L40 40M54 52L58 38', 4) + ln('M76 40Q78 22 90 20M68 40Q66 20 74 12', 3.5) + e(22, 54, 19, 15, B) + ln('M16 42Q22 54 16 66M27 41Q33 54 27 67', 2.5) + e(50, 56, 12, 10, B) + c(74, 50, 15, B) + eye(79, 47, 4) + ln('M76 58Q81 59 84 55', 2.5)
A['goat'] = p('M41 74L50 98L59 74Z', '#d6cbb6') + mirror(p('M42 24Q36 2 12 6Q8 16 12 24Q18 14 30 32Z', '#b89b72') + e(16, 44, 14, 7, '#f1ede4', 18)) + p('M27 38Q26 18 50 18Q74 18 73 38Q72 60 63 76Q50 86 37 76Q28 60 27 38Z', '#f1ede4') + eyes(44, 13, 4.5) + p('M43 66h14l-7 7z', '#f2a3ad') + smile(72, 7) + p('M42 19Q50 34 58 19Q54 14 50 18Q46 14 42 19Z', '#d6cbb6')
I = '#7ab648'
A['iguana'] = ''.join(p(f'M{x} {y}l5 -11l5 9z', '#4c8a2c') for x, y in ((24, 53), (33, 49), (42, 47), (51, 45), (60, 40))) + tube('M26 62Q4 62 6 80Q10 96 28 90', 8, I) + p('M70 60Q74 78 84 64L86 56Z', '#f0b84a') + join(e(44, 60, 25, 14, I), p('M56 48Q66 34 82 38Q98 44 95 54Q90 62 70 62L58 66Z', I), p('M28 66h12l-4 20h-13z', I), p('M54 66h12l4 20h-13z', I)) + ln('M34 54L38 68M44 52L48 68', 3, '#4c8a2c') + eye(80, 46, 4) + ln('M82 56Q90 56 95 52', 2.5)
J = '#c9a2ec'
A['jellyfish'] = ''.join(tube(f'M{x} 50q-7 10 0 20t0 {d}', 5, f) for x, d, f in ((24, 18, '#f3a7cf'), (37, 24, J), (50, 26, '#f3a7cf'), (63, 24, J), (76, 18, '#f3a7cf'))) + p('M12 50Q12 6 50 6Q88 6 88 50Q81 59 75 51Q69 59 62 51Q56 59 50 51Q44 59 38 51Q31 59 25 51Q19 59 12 50Z', J) + eyes(34, 13, 5) + ln('M43 42Q50 48 57 42', 2.5) + flat(e(30, 18, 7, 4, '#e6d2f9', -30))
N = '#8a5a2b'
A['monkey'] = mirror(c(14, 50, 12, N) + c(14, 50, 6, '#eec79a')) + p('M42 16Q46 4 50 12Q56 2 58 16Z', N) + c(50, 52, 37, N) + p('M50 38Q40 24 27 34Q19 46 28 56Q20 82 50 84Q80 82 72 56Q81 46 73 34Q60 24 50 38Z', '#eec79a') + eyes(46, 12, 5) + dot(47, 60) + dot(53, 60) + ln('M36 68Q50 80 64 68', 3)
V = '#93a9bd'
A['narwhal'] = p('M76 44L98 2L86 50Z', '#f7ecd0') + ln('M82 38l7 3M87 28l5 3M91 19l4 2', 2) + p('M18 56Q8 48 8 34Q16 36 20 42Q24 32 34 32Q36 46 26 58Z', V) + join(p('M14 54Q18 60 28 46Q42 34 62 34Q92 36 92 60Q90 84 58 84Q24 84 14 54Z', V)) + clip(p('M14 54Q18 60 28 46Q42 34 62 34Q92 36 92 60Q90 84 58 84Q24 84 14 54Z', ''), flat(e(62, 90, 40, 20, '#eef4f8')) + ''.join(flat(c(x, y, 2.5, '#6b8299')) for x, y in ((40, 48), (50, 42), (52, 54), (38, 58), (62, 44)))) + p('M14 54Q18 60 28 46Q42 34 62 34Q92 36 92 60Q90 84 58 84Q24 84 14 54Z', 'none') + p('M52 72Q46 90 58 92Q66 84 64 72Z', V) + eye(76, 56, 4) + ln('M80 67Q86 68 90 64', 2.5)
U = '#a9774a'
A['quail'] = ln('M42 80V95M36 96H48M56 80V95M50 96H62', 3.5, '#d98a2b') + p('M22 54Q4 50 4 66Q14 72 28 70Z', '#7a5230') + ln('M70 20Q70 8 80 8', 3.5) + p('M78 4Q92 2 90 14Q82 18 77 11Z', INK) + join(e(46, 60, 31, 24, U), c(70, 34, 16, U)) + p('M84 32L97 38L84 42Z', '#5a4a3a') + ln('M60 27Q70 22 80 27', 4, '#fff') + eye(74, 34, 4) + p('M24 56Q38 46 56 56Q50 74 36 72Q26 70 24 56Z', '#7a5230') + ''.join(flat(c(x, y, 2.4, '#fbe9cf')) for x, y in ((62, 58), (68, 64), (60, 68), (66, 72), (58, 76), (50, 79)))
A['snake'] = ln('M84 33L94 33L99 28M94 33L99 38', 3, '#d9363e') + tube('M8 90H66Q88 90 88 76Q88 62 66 62H34Q14 62 14 48Q14 33 34 33H62', 13, '#5fb346') + ln('M24 84V96M42 84V96M60 84V96M74 57V69M56 56V68M38 56V68M26 28V39M42 27V39', 4, '#f6c337') + e(70, 32, 17, 12, '#5fb346') + eye(74, 28, 4) + ln('M72 38Q78 39 83 36', 2.5)
A['tiger'] = mirror(c(23, 23, 12, '#f28c28') + c(23, 23, 6, '#fff')) + e(50, 54, 38, 34, '#f28c28') + mirror(p('M46 58Q30 58 26 72Q34 88 50 88V58Z', '#fff').replace(S, '')) + p('M46 21h8l-4 17z', INK) + mirror(p('M32 25l7 -3l1 14z', INK) + p('M13 48l14 4l-15 4z', INK) + p('M13 62l13 1l-10 7z', INK)) + e(50, 54, 38, 34, 'none') + eyes(50, 15, 5) + p('M44 62h12l-6 7z', '#f07c8c') + smile(69) + ln('M32 72l-3 1M34 77l-3 2M68 72l3 1M66 77l3 2', 2)
K2 = '#34384a'
A['umbrella bird'] = tube('M4 93H96', 6, '#8a5a2b') + ln('M44 82V91M55 82V91', 5, '#e0a92e') + p('M22 70L6 90L30 86Z', '#23262f') + tube('M66 50Q74 60 70 76', 6, '#4a5068') + c(70, 78, 5, '#4a5068') + join(e(42, 64, 24, 22, K2, -20), c(62, 40, 15, K2)) + p('M26 58Q42 50 52 62Q48 80 32 80Q22 72 26 58Z', '#23262f') + ln('M34 64V74M41 62V72', 2.5, '#6b7390') + p('M74 38L92 43L75 48Z', '#8d93a5') + p('M34 30Q38 4 66 4Q94 6 95 32Q89 26 83 32Q77 25 70 31Q63 24 56 31Q50 25 45 31Q39 26 34 30Z', '#4f5a86') + ln('M65 5Q54 14 56 30M65 5Q70 16 70 30M65 5Q80 14 83 31', 2.5) + eye(67, 40, 4.5)
A['vulture'] = tube('M4 92H96', 6, '#8a5a2b') + ln('M42 80V90M54 80V90', 5, '#e0a92e') + p('M22 74L12 94L34 84Z', '#34373f') + p('M20 80Q8 46 30 32Q56 24 68 46Q74 72 58 82Q38 88 20 80Z', '#4b4f57') + p('M26 48Q44 42 50 58Q46 76 28 78Q20 62 26 48Z', '#34373f') + ln('M34 60V72M42 58V70', 2.5, '#6b707a') + tube('M60 42Q76 38 72 24', 9, '#f2a08c') + join(*[c(x, y, 7, '#f4f4f6') for x, y in ((48, 35), (56, 40), (63, 47), (68, 54))]) + c(72, 20, 12, '#f2a08c') + p('M81 14Q98 14 95 34Q88 26 79 26Z', '#e0a92e') + eye(74, 17, 3.5) + ln('M67 11L77 12', 3)
F = 'M5 58Q5 30 42 30Q70 30 76 54Q86 52 84 38Q74 38 72 26Q84 24 90 32Q94 22 100 22Q102 34 95 40Q100 58 88 72Q76 86 44 86Q5 86 5 58Z'
A['whale'] = ln('M36 26V16M36 16Q34 6 24 10M36 16Q38 6 48 10', 5, '#5ba7dd') + p(F, '#3d7fc0') + clip(p(F, ''), flat(e(34, 90, 46, 20, '#e6f3fb')) + ln('M18 74V88M28 74V88M38 74V88M48 75V88', 2, '#9dbfd8')) + p(F, 'none') + p('M48 64Q48 80 62 82Q66 72 60 62Z', '#2f679f') + eye(24, 54, 4.5) + ln('M7 64Q18 72 30 66', 2.5)
X = '#d3eefa'
A['x-ray-fish'] = p('M30 52L6 28Q14 52 6 76Z', '#f3c94f') + p('M42 32Q50 8 70 28Z', '#f3c94f') + p('M44 72Q50 92 66 78Z', '#f3c94f') + e(58, 52, 35, 26, X) + ln('M16 52H74', 4, '#5d7f95') + ln('M34 43V61M42 38V66M50 35V69M58 34V70M66 37V67', 3.5, '#5d7f95') + p('M74 34Q92 40 92 52Q92 64 74 70Q66 52 74 34Z', '#a9d8ee') + eye(82, 47, 5) + ln('M84 60Q88 60 91 57', 2.5)
Y = '#6d4526'
A['yak'] = mirror(p('M30 38Q4 38 4 6Q12 24 36 22Z', '#efe3c4') + p('M22 40Q8 42 4 54Q16 58 26 50Z', Y)) + p('M24 40Q22 14 50 14Q78 14 76 40L82 74L74 70L72 86L63 78L58 94L50 82L42 94L37 78L28 86L26 70L18 74Z', Y) + eyes(50, 14, 4.5) + e(50, 68, 18, 13, '#d9b48f') + e(44, 65, 2.5, 3.5, INK) + e(56, 65, 2.5, 3.5, INK) + ln('M43 75Q50 79 57 75', 2.5) + p('M28 38Q28 12 50 12Q72 12 72 38L65 34L62 46L55 36L50 48L45 36L38 46L35 34Z', '#8f5f38')

TROPHY = mirror(ln('M28 20H12Q10 46 34 48', 12) + ln('M28 20H12Q10 46 34 48', 6, '#f6c337')) + p('M44 60h12v20h-12z', '#e0a92e') + p('M24 10H76Q78 62 50 64Q22 62 24 10Z', '#f6c337') + p('M28 80h44v14H28z', '#e0a92e') + ''

for name, body in {**A, 'trophy': TROPHY}.items():
    (OUT / f'{name.replace(" ", "-")}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 104 104">{body}</svg>\n')
