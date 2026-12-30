"""Makes the word pictures from OpenMoji parts (scripts/openmoji/reading/) and our own drawings.
Run: python3 scripts/draw_reading_art.py (then npm run build)."""
import math
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'public' / 'art' / 'reading'
S = 'stroke="#222" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"'

def ln(d, w=3, col='#222'): return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def p(d, f): return f'<path d="{d}" fill="{f}" {S}/>'
def c(x, y, r, f): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" {S}/>'
def e(x, y, a, b, f, t=0): return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}" transform="rotate({t} {x} {y})" {S}/>'
def turn(s, t, x=50, y=50): return f'<g transform="rotate({t} {x} {y})">{s}</g>'
# x, y and size are on a 100 by 100 picture. OpenMoji pictures have a small margin.
def om(name, x=-2, y=-2, size=104, t=0):
    text = (HERE / 'openmoji' / 'reading' / f'{name}.svg').read_text()
    box = re.search(r'viewBox="([^"]+)"', text)[1]
    body = re.sub(r'\s+id="[^"]*"', '', re.search(r'<svg[^>]*>(.*)</svg>', text, re.S)[1])
    return turn(f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="{box}">{body}</svg>', t, x + size / 2, y + size / 2)

blade = lambda t: turn(p('M50 40Q38 34 40 20Q44 11 56 13Q66 18 50 40Z', '#7cc4ee'), t, 50, 40)
SKIN, HAIR = '#fcea2b', '#7a4a1c'
P = {name: om(name) for name in ('cat', 'rat', 'can', 'pan', 'van', 'man', 'cap', 'sad', 'mad', 'dad', 'pad', 'ram', 'gas', 'hat')}
P |= {
    'bat': turn(p('M45 94H55L54 66Q62 40 61 18Q60 5 50 5Q40 5 39 18Q38 40 46 66Z', '#d99a4e') + p('M46 68H54L55 90H45Z', '#4b4f57') + e(50, 93, 8, 4, '#d99a4e') + ln('M46 20Q45 34 48 48', 2.5, '#f3c98a'), 38) + c(20, 24, 13, '#fff') + ln('M12 17Q18 24 13 32M28 16Q22 24 27 32', 2, '#d22f27'),
    'mat': om('door', 6, -8, 88) + p('M14 74H86L97 95H3Z', '#c98546') + ln('M22 80H78M17 88H83', 3, '#7a4a1c') + ln('M10 95v4M22 95v4M34 95v4M46 95v4M58 95v4M70 95v4M82 95v4M92 95v4', 2.5),
    'fan': p('M45 66H55V88H45Z', '#9aa3ad') + p('M26 88Q50 78 74 88V94H26Z', '#4b4f57') + c(50, 40, 35, '#eef6fb') + ''.join(blade(t) for t in (0, 120, 240)) + ''.join(ln(f'M50 40L{50 + 35 * math.cos(a):.1f} {40 + 35 * math.sin(a):.1f}', 1, '#8b98a5') for a in [i * math.pi / 6 for i in range(12)]) + c(50, 40, 7, '#d22f27'),
    'map': p('M6 22L35 12L65 22L94 12V80L65 90L35 80L6 90Z', '#f7e3b0') + p('M35 12L65 22V90L35 80Z', '#ecd08c') + ln('M16 74Q22 52 38 58T58 44', 3.5, '#8a5a2b').replace('/>', ' stroke-dasharray="5 7"/>') + ln('M66 30L82 46M82 28L66 48', 6, '#d22f27') + p('M14 40l7 -12l7 12z', '#5c9e31'),
    'nap': p('M4 62Q2 42 18 44H82Q98 42 96 62Q99 88 82 86H18Q1 88 4 62Z', '#a9d8f5') + om('sleep', 12, -2, 78, -14),
    'tap': p('M12 58V84Q12 97 50 97Q88 97 88 84V58Z', '#d22f27') + ln('M12 62L26 92L40 70L54 95L68 69L82 90L88 66', 3, '#fbd434') + e(50, 58, 38, 12, '#f7ecd2') + om('tap', 18, -14, 78, 180) + ln('M34 50L22 42M31 58L18 55M68 50L80 42M71 58L84 55', 4, '#1d4ed8'),
    # Someone in a chair, seen from the side, with a kitten on their legs.
    'lap': p('M6 28Q6 22 12 22Q18 22 18 28V68H60V96H52V78H14V96H6Z', '#b98142') + p('M66 70H80L80 88H92V96H66Z', '#3a5fa8') + p('M20 40Q22 32 32 34Q40 36 40 52V58H72Q82 60 80 78H26Q18 76 20 60Z', '#3a8fd6') + c(33, 20, 13, SKIN) + p('M20 22Q17 4 35 6Q47 7 45 16Q33 12 29 22Q25 30 20 22Z', HAIR) + c(40, 21, 1.6, '#222') + ln('M37 27Q40 29 43 26', 2.5) + om('cat', 37, 19, 56) + p('M28 42Q36 40 44 48L42 55Q34 50 26 50Z', '#5ba7dd') + c(45, 52, 4, SKIN),
    'bag': ln('M36 30Q36 8 50 8Q64 8 64 30', 4) + p('M20 28H80L84 94H16Z', '#d9a869') + p('M20 28L30 38H70L80 28Z', '#c08c4c') + ln('M38 36Q38 14 50 14Q62 14 62 36', 4) + p('M50 78Q34 66 38 57Q43 50 50 58Q57 50 62 57Q66 66 50 78Z', '#d22f27'),
    'tag': turn(om('tag', 2, 4, 100), 20) + ln('M22 38Q2 22 16 10Q32 0 40 14', 3) + ln('M62 50Q50 46 50 54T57 62T64 70T50 74M57 44V80', 3.5),
    'wag': om('dog', -10, 4, 98) + ln('M80 8Q91 13 92 26M68 6Q61 9 59 17', 4, '#d22f27') + ln('M94 42Q96 36 95 33', 4, '#d22f27'),
    'ham': p('M76 60L88 66Q96 62 97 70Q98 76 92 77Q92 86 85 84Q80 82 82 76L70 70Z', '#fff') + p('M8 46Q8 18 40 16Q74 16 82 52Q86 74 70 78Q30 88 14 70Q8 60 8 46Z', '#c9653a') + e(34, 48, 22, 27, '#f59aa8', 8) + e(34, 48, 6, 7, '#fff', 8) + ln('M62 28L74 44M72 26L58 40M66 50L78 64M76 48L64 62', 2.5, '#8a3d1c'),
    'jam': p('M24 26H76Q84 34 84 46V82Q84 94 72 94H28Q16 94 16 82V46Q16 34 24 26Z', '#d22f27') + p('M22 10H78V27H22Z', '#fff') + ln('M34 11V26M46 11V26M58 11V26M70 11V26', 3, '#e98b93') + p('M24 44H76V82H24Z', '#fff') + om('strawberry', 27, 40, 46),
    'ax': p('M18 58Q18 48 50 48Q82 48 82 58V88Q82 97 50 97Q18 97 18 88Z', '#8a5a2b') + e(50, 58, 32, 10, '#f0cfa0') + e(50, 58, 18, 5, '#e0b57c') + turn(p('M46 -2H54V62H46Z', '#d99a4e') + p('M42 40H62V60H42Q30 68 24 64Q30 50 24 36Q30 32 42 40Z', '#b9c3cc'), 28, 50, 58),
    'cab': p('M40 22H76V42H40Z', '#fff') + om('cab', -4, 4, 108) + '<text x="58" y="36.5" font-family="sans-serif" font-weight="bold" font-size="15" text-anchor="middle" fill="#222">TAXI</text>',
}
# Short o
P |= {name: om(name) for name in ('cop', 'dog', 'log', 'hog', 'jog', 'fox', 'ox', 'mom', 'pod', 'cob', 'sob', 'hot', 'book')}
P |= {
    'cod': om('cod').replace('#92d3f5', '#aab4bd').replace('#92D3F5', '#aab4bd').replace('#61b2e4', '#8b98a5'),
    'mop': turn(p('M43 -4H49V52H43Z', '#d99a4e') + p('M34 50H58V60H34Z', '#3a8fd6') + ''.join(ln(f'M{40 + i * 2.4:.1f} 61Q{10 + i * 14.4:.1f} 66 {12 + i * 13.6:.1f} 88', 10.5) + ln(f'M{40 + i * 2.4:.1f} 61Q{10 + i * 14.4:.1f} 66 {12 + i * 13.6:.1f} 88', 6.5, '#f4f1e4') for i in range(6)) + p('M34 50H58V60H34Z', '#3a8fd6'), 8, 46, 50) + p('M66 66H98L94 95H70Z', '#5ba7dd') + e(82, 66, 16, 4.5, '#cfeaf8') + ln('M67 64Q82 40 97 64', 3),
    'top': turn(p('M47 4H53V24H47Z', '#d99a4e') + p('M16 42Q16 24 50 24Q84 24 84 42Q82 60 54 86H46Q18 60 16 42Z', '#d22f27') + p('M16 42Q50 56 84 42Q83 52 74 63Q50 74 26 63Q17 52 16 42Z', '#fbd434') + p('M46 84H54L50 95Z', '#4b4f57'), 12) + ln('M4 60Q6 78 22 86M96 34Q92 18 80 10', 4, '#1d4ed8'),
    'hop': om('rabbit', 0, 2, 76) + ln('M92 84Q92 30 74 36', 4.5, '#1d4ed8').replace('/>', ' stroke-dasharray="6 9"/>') + ln('M2 94H98', 5, '#5c9e31') + ln('M22 78V85M36 81V88M50 78V85', 4, '#1d4ed8'),
    'pop': ln('M50 1V10M22 8L28 17M78 8L72 17M4 30L14 34M96 26L86 31M6 60L16 56', 4.5, '#f0a800') + ln('M46 82Q38 88 46 93T44 100', 2.5) + p('M46 74L38 83H54Z', '#b3202c') + p('M20 44Q20 14 48 14Q64 14 72 26L62 32L70 38L56 43L68 50L58 54L64 62Q56 74 46 75Q22 72 20 44Z', '#d22f27') + ln('M30 40Q30 27 40 23', 4, '#f2a0a0') + p('M76 22L88 20L82 31Z', '#d22f27') + p('M78 50L90 54L80 60Z', '#d22f27') + ln('M68 44L92 42', 3.5, '#8b98a5') + c(94, 42, 5, '#3a8fd6'),
    'pot': p('M10 46H22V56H10ZM78 46H90V56H78Z', '#4b4f57') + p('M18 40H82V80Q82 92 70 92H30Q18 92 18 80Z', '#d22f27') + p('M16 40Q18 22 50 22Q82 22 84 40Z', '#e8575a') + p('M44 14H56V23H44Z', '#4b4f57') + ln('M28 52V76', 4, '#f2a0a0'),
    'dot': c(50, 50, 32, '#d22f27'),
    'cot': ln('M22 50L42 88M42 50L22 88M58 50L78 88M78 50L58 88', 5, '#8a5a2b') + p('M4 42H96V54H4Z', '#5c9e31') + p('M6 42Q4 28 18 28H28Q36 30 34 42Z', '#fff') + ln('M44 48H88', 2.5, '#2f6b1c'),
    'fog': om('house', -8, 4, 70) + om('house', 38, 4, 70) + ''.join(f'<path d="{d}" fill="none" stroke="#c3ccd4" stroke-width="13" stroke-linecap="round" opacity=".93"/>' for d in ('M8 38Q20 30 32 38T56 38T80 38T92 36', 'M10 60Q22 52 34 60T58 60T82 60T92 58', 'M8 82Q20 74 32 82T56 82T80 82T92 80')) + ''.join(ln(d, 2.5, '#6b7a88') for d in ('M12 48Q24 41 36 48T60 48T84 47', 'M12 71Q24 64 36 71T60 71T84 70', 'M12 93Q24 86 36 93T60 93T84 92')),
    'box': p('M14 42L50 30L86 42L50 56Z', '#8a5a2b') + p('M14 42L50 56V96L14 80Z', '#d9a05a') + p('M86 42L50 56V96L86 80Z', '#c08c4c') + p('M14 42L50 56L36 66L2 52Z', '#eec48a') + p('M86 42L50 56L64 66L98 52Z', '#eec48a') + p('M14 42L50 30L40 14L6 26Z', '#eec48a') + p('M86 42L50 30L60 14L94 26Z', '#eec48a'),
    'doll': p('M34 72L30 92Q30 97 37 97H42L46 74ZM66 72L70 92Q70 97 63 97H58L54 74Z', '#f7dcc0') + p('M38 48L18 62Q14 68 20 72L42 60ZM62 48L82 62Q86 68 80 72L58 60Z', '#f7dcc0') + p('M40 44H60L76 82H24Z', '#e46aa5') + ln('M29 72H71', 3, '#fff') + c(50, 26, 20, '#f7dcc0') + p('M30 28Q26 2 50 3Q74 2 70 28Q62 16 50 15Q38 16 30 28Z', '#d9622b') + ''.join(c(x, y, 5, '#d9622b') for x, y in ((27, 32), (24, 41), (73, 32), (76, 41))) + ''.join(c(x, 27, 2.2, '#222') + e(x + (-5 if x < 50 else 5), 33, 2.6, 1.8, '#f59aa8').replace('stroke="#222" stroke-width="3"', '') for x in (42, 58)) + ln('M44 34Q50 41 56 34', 2.5, '#d22f27') + c(50, 54, 2.5, '#fff') + c(50, 64, 2.5, '#fff'),
    'rod': ln('M12 94L84 8', 5, '#8a5a2b') + ln('M8 98L26 77', 9) + ln('M9 97L25 78', 5, '#d9a05a') + c(38, 72, 9, '#b9c3cc') + c(38, 72, 3, '#4b4f57') + ln('M46 77L53 82', 3) + ln('M84 8Q88 34 86 64', 2) + c(86, 52, 5, '#d22f27') + ln('M86 64V80Q86 90 78 90Q71 90 71 82L76 84', 3.5),
    'nod': c(42, 50, 34, SKIN) + ln('M27 45Q31 40 35 45M49 45Q53 40 57 45M30 60Q42 70 54 60', 3.5) + ln('M88 12V88M79 24L88 11L97 24M79 76L88 89L97 76', 5, '#1d4ed8'),
    'on': ''.join(ln(d, 4, '#f0a800') for d in ('M12 30L2 25M10 48H0M88 30L98 25M90 48H100M50 9V1')) + '<path d="M22 56H78L92 92H8Z" fill="#fff3a6"/>' + p('M34 14H66L82 56H18Z', '#fbd434') + p('M46 56H54V86H46Z', '#8b98a5') + p('M30 94Q32 84 50 84Q68 84 70 94Z', '#4b4f57') + ln('M66 56V70', 2) + c(66, 72, 3, '#d22f27'),
}
# Short i
ground = p('M2 84Q26 78 50 84T98 84V98H2Z', '#8a5a2b')
P |= {name: om(name) for name in ('pig', 'pin', 'bin', 'win', 'kid')}
P |= {
    'lip': om('lip', -2, -12, 104) + ln('M50 97V72M40 82L50 71L60 82', 5, '#1d4ed8'),
    'wig': p('M44 66H56V88H44Z', '#d99a4e') + e(50, 91, 24, 6, '#b98142') + p('M36 40Q36 70 50 72Q64 70 64 40Z', '#f0cfa0') + p('M50 6Q30 2 24 18Q10 22 14 38Q4 48 14 58Q14 74 28 70Q38 68 35 54Q30 44 38 34Q50 40 62 34Q70 44 65 54Q62 68 72 70Q86 74 86 58Q96 48 86 38Q90 22 76 18Q70 2 50 6Z', '#d9622b') + ln('M34 22Q42 14 48 22M54 20Q62 13 68 22M20 44Q28 42 26 52M80 44Q72 42 74 52M22 60Q28 58 28 64M78 60Q72 58 72 64', 2.5, '#8a3d1c'),
    'dig': ground + e(76, 82, 20, 12, '#8a5a2b') + turn(p('M46 -2H54V52H46Z', '#d99a4e') + p('M38 -8H62V0H38Z', '#4b4f57') + p('M34 50H66V72Q62 88 50 92Q38 88 34 72Z', '#b9c3cc'), -24, 50, 60) + ''.join(c(x, y, r, '#8a5a2b') for x, y, r in ((74, 48, 4), (86, 40, 3), (82, 58, 3), (66, 38, 3))) + p('M2 90Q26 84 50 90T98 90V99H2Z', '#6b431d'),
    'fig': p('M30 10Q36 6 38 12L38 24Q62 40 62 64Q60 88 34 88Q8 88 6 64Q6 40 30 24Z', '#6d3b86') + ln('M26 34Q16 50 18 68M36 32V76M46 38Q54 54 50 70', 2.5, '#8f62a8') + p('M74 38Q96 54 96 74Q94 94 74 94Q54 94 52 74Q52 54 74 38Z', '#6d3b86') + p('M74 46Q90 58 90 74Q88 88 74 88Q60 88 58 74Q58 58 74 46Z', '#f7ecd2') + p('M74 56Q84 64 83 74Q82 82 74 82Q66 82 65 74Q64 64 74 56Z', '#d9535f') + ''.join(c(x, y, .8, '#fbd434').replace('#222', '#fbd434') for x, y in ((71, 66), (77, 67), (70, 73), (75, 73), (79, 74), (73, 78))),
    'big': om('elephant', -8, -8, 92) + om('mouse', 72, 68, 28),
    'fin': p('M30 66Q36 26 70 10Q62 38 78 66Z', '#8b98a5') + ln('M44 58Q48 42 56 32', 2.5, '#c3ccd4') + p('M0 66Q12 56 25 66T50 66T75 66T100 66V100H0Z', '#5ba7dd') + ln('M8 80Q18 74 28 80M44 84Q54 78 64 84M74 78Q82 73 90 78', 3, '#fff'),
    'in': p('M22 54H78V96H22Z', '#d9a05a') + p('M22 54L8 42H18L30 54ZM78 54L92 42H82L70 54Z', '#eec48a') + '<path d="M26 52H74V56H26Z" fill="#8a5a2b"/>' + c(50, 46, 15, '#d22f27') + ln('M36 42Q50 50 64 42', 2.5, '#fff') + p('M22 56H78V96H22Z', '#d9a05a') + ln('M50 2V22M41 14L50 24L59 14', 5, '#1d4ed8'),
    'zip': p('M8 4H92V96H8Z', '#3a8fd6') + p('M28 4H72L50 54Z', '#fff') + ''.join(ln(f'M{28 + i * 4.4 - 3:.1f} {4 + i * 10:.1f}h6M{72 - i * 4.4 - 3:.1f} {4 + i * 10:.1f}h6', 4, '#4b4f57') for i in range(1, 5)) + ln('M50 56V96', 3) + ''.join(ln(f'M44 {y}h12', 3.5, '#4b4f57') for y in range(66, 96, 7)) + p('M42 48H58L56 62H44Z', '#fbd434') + p('M47 60H53V78H47Z', '#fbd434'),
    'rip': turn(p('M8 10H46L40 22L48 34L38 46L46 58L38 70L46 82L42 92H8Z', '#fff') + ln('M16 26H34M16 40H34M16 54H32M16 68H32', 3, '#8fb4cc'), -7) + turn(p('M54 10H92V92H50L54 82L46 70L54 58L46 46L56 34L48 22Z', '#fff') + ln('M62 26H84M62 40H84M62 54H84M62 68H84', 3, '#8fb4cc'), 7) + ln('M44 4L50 12L56 4', 3.5, '#d22f27'),
    'sip': c(34, 36, 27, SKIN) + p('M8 34Q4 4 36 6Q64 8 60 30Q44 26 40 16Q30 30 8 34Z', HAIR) + c(30, 38, 2.6, '#222') + c(48, 38, 2.6, '#222') + ln('M44 54L62 50L78 62', 5) + ln('M44 54L62 50L78 62', 2, '#fff') + p('M60 60H96L91 96H65Z', '#d22f27') + p('M62 72H94L93 82H63Z', '#fff') + p('M57 54H99V62H57Z', '#eef6fb') + ln('M70 55L62 50L46 53', 6) + ln('M70 55L62 50L46 53', 3, '#5ba7dd') + p('M8 96Q8 68 34 68Q50 68 56 82V96Z', '#5c9e31'),
    'dip': p('M8 56H92Q90 92 62 94H38Q10 92 8 56Z', '#5ba7dd') + e(50, 56, 42, 11, '#d22f27') + ln('M24 56h5M38 61h4M70 58h5M30 52h3', 3, '#5c9e31') + turn(p('M50 58L26 12Q50 2 74 12Z', '#fbd434') + ln('M42 20h2M54 16h2M50 32h2M60 24h2', 3, '#c98546'), 16, 50, 58) + '<path d="M34 55Q50 50 66 57Q58 66 40 64Z" fill="#d22f27"/>' + ln('M88 12V34M80 26L88 36L96 26', 4.5, '#1d4ed8'),
    'sit': p('M10 26Q10 20 16 20Q22 20 22 26V64H62V96H54V74H18V96H10Z', '#b98142') + p('M60 62H76L78 88H90V96H62Z', '#3a5fa8') + p('M24 38Q26 31 36 32Q46 34 46 48V54H68Q78 56 76 72H30Q22 70 24 56Z', '#e46aa5') + c(38, 17, 13, SKIN) + p('M25 20Q21 1 40 3Q52 4 50 13Q38 9 34 19Q30 28 25 20Z', HAIR) + c(45, 18, 1.6, '#222') + ln('M42 24Q45 26 48 23', 2.5) + ln('M34 42Q42 52 58 54', 7) + ln('M34 42Q42 52 58 54', 3.5, SKIN),
    'hit': turn(p('M45 98H55L54 66Q62 40 61 18Q60 5 50 5Q40 5 39 18Q38 40 46 66Z', '#d99a4e') + p('M46 70H54L55 94H45Z', '#4b4f57'), -38, 40, 60) + p('M44 2L50 16L64 8L60 22L76 24L63 33L72 46L56 42L50 56L43 42L28 46L36 33L24 24L38 21Z', '#fbd434').replace('/>', ' opacity="1"/>') + c(66, 32, 13, '#fff') + ln('M58 25Q64 32 59 39M74 24Q68 31 73 39', 2, '#d22f27') + ln('M84 22L96 16M86 32H98M84 42L96 48', 4, '#1d4ed8'),
    'kit': p('M36 26V16Q36 10 42 10H58Q64 10 64 16V26H56V18H44V26Z', '#4b4f57') + p('M8 26H92Q96 26 96 30V86Q96 90 92 90H8Q4 90 4 86V30Q4 26 8 26Z', '#2f8f4e') + p('M42 38H58V50H70V66H58V78H42V66H30V50H42Z', '#fff'),
    'mitt': p('M26 72V38Q24 6 50 6Q76 6 74 40V44Q82 32 90 38Q96 44 88 56L74 74Z', '#d22f27') + p('M22 70H78V94H22Z', '#fff') + ln('M22 78H78M22 86H78', 2.5, '#8fb4cc') + ln('M36 60L48 48M36 44L60 20M48 60L64 44M40 24L62 48M36 40L56 60', 2, '#f2a0a0'),
    'six': '<text x="50" y="60" font-family="sans-serif" font-weight="bold" font-size="76" text-anchor="middle" fill="#1d4ed8">6</text>' + ''.join(c(x, y, 6, '#d22f27') for y in (74, 91) for x in (26, 50, 74)),
    'mix': e(50, 50, 42, 11, '#f7ecd2') + turn(p('M46 -8H54V52H46Z', '#d99a4e'), 22, 50, 52) + p('M8 50Q50 72 92 50Q90 92 62 94H38Q10 92 8 50Z', '#5c9e31') + ln('M22 40Q18 24 38 22M34 15L40 22L33 29M80 34Q92 28 84 18', 4, '#1d4ed8'),
    'lid': e(50, 74, 45, 10, '#b3202c') + p('M6 72Q8 34 50 34Q92 34 94 72Q50 86 6 72Z', '#e8575a') + p('M44 26H56V35H44Z', '#4b4f57') + e(50, 23, 13, 6, '#4b4f57') + ln('M22 62Q26 48 40 44', 4, '#fff'),
    'bib': ln('M30 26Q26 4 50 4Q74 4 70 26', 5, '#3a8fd6') + p('M24 22Q36 26 36 34Q40 48 50 48Q60 48 64 34Q64 26 76 22Q90 40 88 66Q86 96 50 96Q14 96 12 66Q10 40 24 22Z', '#a9d8f5') + om('duck', 26, 46, 48),
    'hill': p('M0 96Q10 22 54 20Q92 22 100 96Z', '#5c9e31') + p('M40 96Q30 76 54 64Q70 54 54 44Q46 36 54 21Q56 34 66 42Q80 56 62 68Q50 78 64 96Z', '#e8cf9a') + p('M18 58h5v12h-5Z', '#8a5a2b') + c(20, 50, 9, '#2f6b1c') + c(86, 12, 8, '#fbd434'),
}
OUT.mkdir(parents=True, exist_ok=True)
for name, body in P.items():
    (OUT / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{body}</svg>\n')
print(len(P), 'pictures')
