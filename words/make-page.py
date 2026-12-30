# Makes words/our-words.html, to print and check. Run: python3 words/make-page.py
import html, re
from pathlib import Path
here = Path(__file__).parent
new, old, seen, avoid = [], [], [], []
body = new
for block in re.split(r'\n\s*\n', '\n'.join(l for l in (here/'our-words.txt').read_text().splitlines() if not l.startswith('#'))):
    cards = ''
    for line in block.strip().splitlines():
        if line.startswith('['):
            name, state = line[1:].split(']')
            body = new if state.strip() == 'to check' else old
            body.append(f'<h2>{html.escape(name)}{"" if body is new else " (checked)"}</h2>')
            continue
        if line.startswith('not with:'): avoid += line[9:].strip().split(', '); continue
        word, picture = [p.strip() for p in line.split('|')]
        assert word not in seen, f'{word} is there twice'
        seen.append(word)
        cards += f'<li><b>{html.escape(word)}</b><span>{html.escape(picture)}</span></li>'
    body.append(f'<ul>{cards}</ul>')
for pair in avoid: assert all(w in seen for w in pair.split()), pair
pairs = ', '.join(' and '.join(p.split()) for p in avoid)
(here/'our-words.html').write_text(f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reading game words to check</title>
<meta name="claude:search" content="A word list to check for a children's reading game. Each card has a short vowel word and says what its picture will show. A plain white page to read or print."><style>
body{{color-scheme:light;background:#fff;font:18px/1.35 sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#17324d}}h1,h2{{margin:0 0 8px}}
ul{{list-style:none;padding:0;margin:0 0 14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}}
li{{border:2px solid #8fb4cc;border-radius:12px;padding:8px 12px;break-inside:avoid}}b{{display:block;font-size:30px}}span{{font-size:15px;color:#4d6172}}</style></head><body>
<h1>Words to check</h1><p>Cross out any word you do not want. Write in any you would add. The small words say what the picture will show.</p>
{''.join(new + old)}<p>Never in the same round, because both could be right: {html.escape(pairs)}.</p></body></html>
''')
print(len(seen), 'words')
