"""Reads and writes public/fireworks/beats.js, so that making one song leaves the others as they are."""
import json
import re
from pathlib import Path

PUBLIC = Path(__file__).parent.parent / 'public/fireworks'
FILE = PUBLIC / 'beats.js'


def add_songs(made):
    """made: { name: dict(beats=seconds, chords=[3 notes as steps above C], gold=beats from one big beat to the next) }"""
    songs = {}
    if FILE.exists():
        for name, gold, beats, chords in re.findall(r"^  '(.+)': \{\n    gold: (\d+),\n    beats: (.+),\n    chords: (.+),\n  \},$", FILE.read_text(), re.M):
            songs[name] = dict(gold=int(gold), beats=json.loads(beats), chords=json.loads(chords))
    songs |= made
    rows = ''.join(f"  '{name}': {{\n    gold: {s['gold']},\n    beats: {json.dumps(s['beats'])},\n    chords: {json.dumps(s['chords'])},\n  }},\n" for name, s in songs.items())
    FILE.write_text('// Made by scripts/cut_songs.py and make_little_light.py. Do not edit.\n// For each song: when every beat is, in seconds, the chord on it as steps above C,'
                    f' and how many beats from one gold beat to the next.\nexport const recorded = {{\n{rows}}};\n')
