"""Our own body part pictures, on a 100 by 100 picture. Used by draw_word_art.py and draw_reading_art.py."""
import math

S = 'stroke="#222" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"'
# The same light skin in every picture (the owner's choice): the color, its shade and its light side.
skin, shade, shine = '#f6c19c', '#e09a70', '#ffdcc2'

def p(d, f): return f'<path d="{d}" fill="{f}" {S}/>'
def flat(d, f): return f'<path d="{d}" fill="{f}"/>'
def ln(d, w=3, col='#222'): return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def e(x, y, a, b, f, t=0, s=S): return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}" transform="rotate({t} {x} {y})" {s}/>'
def spot(x, y, a, b, f, t=0): return e(x, y, a, b, f, t, '')
# A shape with colors inside it, and its outline on top.
def filled(name, d, f, inside): return f'<clipPath id="{name}"><path d="{d}"/></clipPath>' + flat(d, f) + f'<g clip-path="url(#{name})">{inside}</g>' + p(d, 'none')
def up(y): return ln(f'M50 98V{y + 2}M40 {y + 11}L50 {y}L60 {y + 11}', 5, '#1d4ed8')
def sparkle(x, y, r, f='#fbd434'): return p(f'M{x} {y - r}Q{x + r * .2:.1f} {y - r * .2:.1f} {x + r} {y}Q{x + r * .2:.1f} {y + r * .2:.1f} {x} {y + r}Q{x - r * .2:.1f} {y + r * .2:.1f} {x - r} {y}Q{x - r * .2:.1f} {y - r * .2:.1f} {x} {y - r}Z', f).replace('stroke-width="3"', 'stroke-width="2"')

B = {}

FINGERS = (('M36 52L29 22', 11), ('M46 50L43 11', 11), ('M57 50L59 13', 11), ('M67 54L74 26', 10), ('M36 72L14 52', 11))
PALM = 'M30 50Q50 40 73 52Q76 70 64 84H40Q30 74 30 50Z'
B['hand'] = (''.join(ln(d, w + 6) for d, w in FINGERS) + p(PALM, skin) + ''.join(ln(d, w, skin) for d, w in FINGERS) + flat(PALM, skin)
             + ''.join(spot(x, y, 3.6, 5, '#f59a8c', t) for x, y, t in ((29.5, 24, -13), (43.2, 13, -4), (58.9, 15, 3), (73.5, 28, 14), (16, 54, -48)))
             + spot(40, 71, 7, 9, '#f8ab95', -25) + ln('M37 58Q52 56 66 62M46 82Q50 68 38 60', 2.5, shade)
             + p('M34 80H70V98H34Z', '#2aa7a0') + ln('M37 89H67', 5, '#fbd434'))

EAR = 'M32 40Q32 8 60 7Q88 9 86 42Q84 60 72 70Q68 92 50 93Q34 92 34 72Z'
B['ear'] = ('<g transform="translate(-9 0)">' + filled('ear', EAR, skin, spot(84, 60, 14, 44, shade, 20)) + ln('M43 38Q44 19 60 19Q75 21 73 42Q71 54 63 60', 5, shade)
            + p('M52 40Q60 30 65 39Q66 49 57 54Q56 64 48 66Q42 62 46 55Q54 50 52 40Z', '#c9714c') + ln('M41 24Q46 14 56 13', 3, shine) + sparkle(50, 88, 10) + '</g>')

TOES = ((14, 80, 10, 10), (29, 83, 7.5, 7.5), (42, 84.5, 6.5, 6.5), (53.5, 85.5, 5.5, 5.5), (63, 86, 4.8, 4.8))
FOOT = 'M46 20V42Q42 56 24 64Q6 70 5 82Q8 91 18 91H78Q92 90 90 76Q84 62 82 20Z'
B['foot'] = (filled('foot', FOOT, skin, flat('M72 0Q72 50 78 66Q80 78 66 96H100V0Z', shade)) + ln('M54 38Q52 54 38 62', 4, shine) + ln('M76 62Q70 64 70 71', 3)
             + ''.join(e(x, y, a, b, skin) + e(x - a * .2, y - b * .1, round(a * .55, 1), round(b * .5, 1), '#f0567f').replace('stroke-width="3"', 'stroke-width="2"') for x, y, a, b in reversed(TOES))
             + p('M40 3H87V25H40Z', '#3a6fc4') + ln('M44 18H83', 2.5, '#a9cdf5'))

ARM = 'M92 90H26Q8 90 9 72L15 34H38L37 60Q46 38 64 38Q82 40 92 58Z'
B['muscle'] = (filled('arm', ARM, skin, flat('M8 80Q50 86 94 74V94H8Z', shade)) + ln('M48 56Q56 44 68 47', 4, shine) + ln('M37 60Q40 70 48 72') + ln('M20 48L17 70', 3.5, shine)
               + p('M10 18Q12 6 24 6H40Q48 8 47 20V28Q46 38 36 38H18Q9 36 10 18Z', skin) + ln('M21 8V20M30 7V20M39 8V20M12 22H36Q42 22 42 28Q40 32 30 31')
               + p('M76 36Q90 34 98 40V96H78Q70 66 76 36Z', '#e0453a') + ln('M81 41Q77 66 83 91', 3.5, '#fbd434') + ln('M56 26L54 18M68 25L70 16M44 46', 4, '#f58a1f'))

EYE = 'M6 58Q28 28 52 28Q78 30 95 58Q74 82 50 82Q24 80 6 58Z'
B['eye'] = (p('M2 56Q24 16 52 17Q82 18 98 56Q76 92 50 92Q22 90 2 56Z', skin) + ln('M14 14Q46 -6 86 14', 8, '#5a3014')
            + filled('eye', EYE, '#fff', f'<circle cx="50" cy="54" r="24" fill="#1f8a70" {S}/>' + ''.join(ln(f'M{50 + 13 * math.cos(i * math.pi / 8):.1f} {54 + 13 * math.sin(i * math.pi / 8):.1f}L{50 + 20 * math.cos(i * math.pi / 8):.1f} {54 + 20 * math.sin(i * math.pi / 8):.1f}', 2.5, '#7fdcb5') for i in range(16)) + '<circle cx="50" cy="54" r="11.500" fill="#111"/><circle cx="57" cy="46" r="6" fill="#fff"/><circle cx="43" cy="62" r="2.500" fill="#fff"/>')
            + ln('M6 58Q28 28 52 28Q78 30 95 58', 5) + ln('M16 46L9 38M29 35L24 26M44 29L42 20M60 29L63 20M74 35L80 27M86 46L93 39', 3.5))

# From the side, with a bit of cheek.
NOSE = 'M62 4Q58 24 44 40Q28 54 12 62Q2 70 10 80Q18 88 32 84Q42 82 46 88Q50 95 60 96H88Q96 50 88 4Z'
B['nose'] = (filled('nose', NOSE, skin, flat('M100 0H76Q82 50 72 100H100Z', shade) + spot(16, 70, 13, 11, '#f7a58c'))
             + spot(35, 79, 7, 4, '#7a3420', -12) + ln('M46 58Q60 56 60 70Q58 82 46 82', 3.5) + ln('M58 26Q50 40 38 50', 4, shine) + spot(16, 66, 4, 2.8, '#fff', -30))

B['tooth'] = (filled('tooth', 'M20 34Q16 8 36 8Q44 8 50 13Q56 8 64 8Q84 8 80 34Q80 48 74 58L70 88Q62 98 59 84Q57 68 50 68Q43 68 41 84Q38 98 30 88L26 58Q20 48 20 34Z', '#fff', flat('M70 0Q74 40 60 62L62 100H100V0Z', '#bfe3f7'))
              + filled('gum', 'M3 62Q14 50 27 62Q38 74 50 66Q62 74 73 62Q86 50 97 62V84Q97 97 84 97H16Q3 97 3 84Z', '#f58aa0', flat('M0 84Q50 76 100 84V100H0Z', '#e0627f')) + ln('M13 65Q18 61 23 66', 3.5, '#ffd0d9')
              + ln('M30 34Q28 20 37 17', 4, '#d7effb') + sparkle(87, 16, 11) + sparkle(11, 32, 8))

BONE = 'M30 58L58 30Q52 10 68 8Q78 8 80 20Q92 22 92 32Q90 48 70 42L42 70Q48 90 32 92Q22 92 20 80Q8 78 8 68Q10 52 30 58Z'
B['bone'] = filled('bone', BONE, '#fff4d9', flat('M94 30Q88 44 68 38L38 68Q44 86 30 94L60 100L100 60Z', '#e9c98f')) + ln('M36 58L58 36M66 16Q61 20 63 25M17 66Q20 60 26 63', 3.5, '#fff') + sparkle(24, 24, 11, '#7cc4ee') + sparkle(80, 74, 9, '#7cc4ee')

BRAIN = 'M14 62Q2 54 8 42Q6 28 20 25Q24 11 38 14Q48 4 60 11Q74 8 80 21Q94 25 92 40Q100 52 90 62Q82 70 70 66Q58 74 46 68Q34 78 24 70Q15 70 14 62Z'
B['brain'] = (p('M50 60Q54 80 48 96H62Q66 80 66 60Z', '#f3a65c') + p('M56 66Q60 56 78 60Q92 62 88 74Q82 86 68 82Q56 80 56 66Z', '#b98be0') + ln('M64 72Q74 76 84 70M66 66Q74 69 82 65', 2.5, '#7d4fb0')
              + filled('brain', BRAIN, '#fb9dbb', flat('M0 58Q50 50 100 48V80H0Z', '#ee7a9f') + spot(30, 26, 12, 6, '#ffc9d9', -25) + spot(62, 18, 10, 4, '#ffc9d9', 5))
              + ln('M20 25Q30 28 28 38Q18 38 16 46M38 14Q46 22 40 30Q48 36 42 44M60 11Q54 22 62 28Q58 38 66 42M80 21Q72 26 76 34Q84 36 82 46M14 62Q24 62 28 52Q38 54 42 60M46 68Q48 56 58 56Q68 58 74 50', 3, '#a8325f'))

MOUTH = 'M14 42Q34 38 50 42Q66 38 86 42Q78 78 50 80Q22 78 14 42Z'
B['mouth'] = (p('M3 40Q22 26 36 16Q44 12 50 20Q56 12 64 16Q78 26 97 40Q84 92 50 94Q16 92 3 40Z', '#e8384f') + filled('mouth', MOUTH, '#7a1428', flat('M10 34H90V54Q50 62 10 54Z', '#fff') + ln('M26 36V56M38 36V58M50 36V58M62 36V58M74 36V56', 2, '#b9cbd8') + spot(50, 80, 22, 16, '#ff8fa3') + ln('M50 70V82', 2.5, '#d9566f'))
              + ln('M24 32Q32 25 38 22M36 87Q50 90 62 86', 4, '#ff9aa8'))

# For Level Reading. An arrow shows which part is meant.
B['lip'] = (p('M4 34Q26 20 36 10Q44 6 50 14Q56 6 64 10Q74 20 96 34Q74 38 50 38Q26 38 4 34Z', '#d42a48') + p('M4 34Q26 40 50 38Q74 40 96 34Q80 66 50 67Q20 66 4 34Z', '#f0566f')
            + ln('M32 53Q42 59 56 57', 5, '#ffb3bf') + ln('M30 24Q36 19 40 15', 3.5, '#f77d90') + up(73))
LEG = 'M42 20H72Q74 38 67 50Q74 64 64 80Q68 97 56 97H18Q9 95 14 87Q22 82 32 82Q43 80 46 72Q42 60 45 50Q41 38 42 20Z'
B['leg'] = (filled('leg', LEG, skin, flat('M64 18Q64 40 59 50Q64 64 55 80Q56 90 52 100H80V18Z', shade)) + ln('M47 47Q52 54 58 48', 3) + ln('M51 60Q50 68 51 74', 3.5, shine) + ln('M20 91V95M27 90V95', 2.5)
            + p('M36 3H78L79 30H35Z', '#3a8fd6') + ln('M38 24H76', 4, '#fbd434') + ln('M67 7V18', 3, '#a9d8fb'))
FACE = 'M20 34Q20 8 50 8Q80 8 80 34Q80 56 66 68Q58 76 50 76Q42 76 34 68Q20 56 20 34Z'
B['chin'] = (e(19, 40, 6, 8, skin) + e(81, 40, 6, 8, skin) + filled('face', FACE, skin, spot(50, 73, 17, 10, '#fb8f7c') + spot(30, 48, 6, 4, '#f9a894') + spot(70, 48, 6, 4, '#f9a894'))
             + ''.join(e(x, 36, 5.5, 6, '#fff').replace('stroke-width="3"', 'stroke-width="2"') + spot(x, 37, 3.4, 4, '#2f6b3a') + spot(x + 1, 35.5, 1.2, 1.2, '#fff') for x in (38, 62))
             + ln('M50 40Q46 47 51 48', 2.5, shade) + ln('M40 54Q50 61 60 54', 3.5, '#c2303f') + p('M15 36Q8 2 50 2Q92 2 85 36Q78 30 74 20Q52 28 38 18Q28 24 15 36Z', '#b5521f') + ln('M28 14Q40 8 52 9', 3, '#e58a4a') + up(77))
