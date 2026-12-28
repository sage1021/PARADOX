"""Generate PARADOX/src/game/heroSheetData.ts from the frame tables.

Official sheets: /tmp/hero_frames.json (jon, yu, vivian)
Repacked painted sheets: /tmp/herogen2/<hero>-frames.json (karim, julian, mera, myrin, milo, tessa, caroline)
"""
import json, os, glob

TARGET = 62.0
OFFICIAL = json.load(open('/tmp/hero_frames.json'))
GEN_NAMES = ['karim', 'julian', 'mera', 'myrin', 'milo', 'tessa', 'caroline']
GEN_FR = {n: json.load(open(f'/tmp/herogen2/{n}-frames.json')) for n in GEN_NAMES}

def rng(a, b): return list(range(a, b + 1))

# anim: (row, frame indices, fps, loop)
GEN = {
 'karim': {
   'idle': (0, rng(0, 7), 5, True), 'idle2': (0, [3, 4, 5, 6], 5, True),
   'walk': (1, rng(0, 6), 9, True), 'run': (1, rng(0, 6), 13, True),
   'attack': (2, [4, 5, 6, 6, 6], 10, False), 'ability': (2, [4, 5, 6, 6], 8, False),
   'dodge': (2, [1, 2, 3], 12, False), 'hit': (0, [1], 6, False),
   'death': (3, None, 7, False), 'interact': (0, [0, 1, 2, 3], 6, False)},
 'julian': {
   'idle': (0, [0, 1], 2.5, True), 'idle2': (0, [0, 1], 3, True),
   'walk': (0, [2, 3, 4, 5, 6], 9, True), 'run': (0, [2, 3, 4, 5, 6], 13, True),
   'attack': (1, [3, 4, 5, 6, 6], 9, False), 'ability': (1, [3, 4, 5, 6, 6], 8, False),
   'dodge': (0, [2, 3], 12, False), 'hit': (1, [0], 6, False),
   'death': (2, None, 7, False), 'interact': (0, [0, 1], 4, False)},
 'mera': {
   'idle': (0, rng(0, 6), 4, True), 'idle2': (0, [2, 3, 4, 5], 4, True),
   'walk': (1, [0, 1, 2, 3, 4], 8, True), 'run': (1, [0, 1, 2, 3, 4], 12, True),
   'attack': (2, [2, 3, 4, 5, 6], 9, False), 'ability': (2, [0, 4, 5, 6, 6], 8, False),
   'dodge': (1, [0, 1], 12, False), 'hit': (0, [1], 6, False),
   'death': (3, None, 7, False), 'interact': (0, [0, 1, 2], 5, False)},
 'myrin': {
   'idle': (0, rng(0, 7), 4, True), 'idle2': (0, [2, 3, 4, 5], 4, True),
   'walk': (1, rng(0, 6), 7, True), 'run': (1, rng(0, 6), 11, True),
   'attack': (2, [4, 5, 6, 7, 7], 9, False), 'ability': (2, [4, 5, 6, 7, 7], 8, False),
   'dodge': (1, [1, 2], 10, False), 'hit': (0, [1], 6, False),
   'death': (3, None, 6, False), 'interact': (0, [0, 1, 2], 4, False)},
 'milo': {
   'idle': (0, [0, 1, 3, 4, 5, 6, 7, 8], 5, True), 'idle2': (0, [3, 4, 5, 6], 5, True),
   'walk': (1, rng(0, 5), 9, True), 'run': (1, rng(0, 5), 13, True),
   'attack': (2, [2, 3, 4, 4, 4], 10, False), 'ability': (2, [3, 4, 4, 4], 9, False),
   'dodge': (1, [2, 3], 12, False), 'hit': (0, [3], 6, False),
   'death': (3, None, 6, False), 'interact': (0, [0, 1, 4], 6, False)},
 'tessa': {
   'idle': (0, [0, 1, 2, 3], 4, True), 'idle2': (0, [4, 5, 6, 7], 4, True),
   'walk': (1, rng(0, 4), 9, True), 'run': (1, rng(0, 4), 13, True),
   'attack': (2, [1, 2, 3, 4, 5], 9, False), 'ability': (2, [3, 4, 5, 5], 8, False),
   'dodge': (1, [2, 3], 12, False), 'hit': (0, [1], 6, False),
   'death': (3, None, 6, False), 'interact': (0, [0, 1, 2], 5, False)},
 'caroline': {
   'idle': (0, rng(0, 8), 4, True), 'idle2': (0, [2, 3, 4, 5], 4, True),
   'walk': (1, rng(0, 6), 8, True), 'run': (1, rng(0, 6), 12, True),
   'attack': (2, [1, 2, 3, 4, 5], 9, False), 'ability': (2, [3, 4, 5, 6, 6], 8, False),
   'dodge': (1, [3, 4], 12, False), 'hit': (0, [1], 6, False),
   'death': (3, None, 6, False), 'interact': (0, [0, 1, 2], 4, False)},
}
RATIO = {'idle': 1.0, 'idle2': 1.0, 'walk': 1.0, 'run': 1.0, 'interact': 1.0, 'hit': 1.0, 'attack': 0.92, 'ability': 0.92, 'dodge': 0.92, 'death': 1.0}

OFF_MAP = {
 'jon': {'idle': 3, 'walk': 0, 'run': 2, 'attack': 4, 'dodge': 5, 'ability': 11, 'hit': 7, 'death': 10, 'interact': 8, 'idle2': 9},
 'yu': {'idle': 0, 'walk': 8, 'run': 7, 'attack': 4, 'dodge': 3, 'ability': 11, 'hit': 9, 'death': 10, 'interact': 2, 'idle2': 6},
 'vivian': {'idle': 4, 'walk': 5, 'run': 3, 'attack': 6, 'dodge': 7, 'ability': 0, 'hit': 8, 'death': 2, 'interact': 9, 'idle2': 1},
}
ROOT = '/workspace/chats/ba6207a7d8bf45dd7cf490a7/PARADOX/public/assets/characters'

def js_escape(s):
    return s.replace('\\', '\\\\').replace("'", "\\'")

out = []
out.append("// Painted animation-sheet data for the ten PARADOX characters.")
out.append("// Official 2688x1512 sheets (Jon, Yu, Vivian) use explicit frame rectangles cut from")
out.append("// the alpha outline, each clip from its own sheet file. The other seven use painted")
out.append("// sheets repacked into clean per-figure cells. Frame entry: [sx, sy, w, h, anchorX, anchorY].")
out.append("")
out.append("export interface HeroClipData {")
out.append("  src: string;")
out.append("  frames: number[][];")
out.append("  fps: number;")
out.append("  loop: boolean;")
out.append("  /** World pixels per source pixel for this clip. */")
out.append("  scale: number;")
out.append("}")
out.append("")
out.append("export const HERO_CLIPS: Record<string, Record<string, HeroClipData>> = {")

for char in ['jon', 'yu', 'vivian']:
    fs = sorted(glob.glob(f'{ROOT}/{char}/*.png'))
    out.append(f"  {char}: {{")
    for anim, idx in OFF_MAP[char].items():
        cl = OFFICIAL[char][anim]
        h = cl['frames'][0][3]
        scale = round(TARGET / (h * RATIO[anim]), 4)
        src = f"/assets/characters/{char}/" + js_escape(os.path.basename(fs[idx]))
        fr = ",".join("[" + ",".join(str(int(v)) for v in f) + "]" for f in cl['frames'])
        out.append(f"    {anim}: {{ src: '{src}', frames: [{fr}], fps: {cl['fps']}, loop: {'true' if cl['loop'] else 'false'}, scale: {scale:g} }},")
    out.append("  },")

for char, cfg in GEN.items():
    rows = GEN_FR[char]['rows']
    idle_h = GEN_FR[char]['bandH'][0]
    out.append(f"  {char}: {{")
    for anim, (ri, lst, fps, loop) in cfg.items():
        if lst is None:
            lst = list(range(len(rows[ri])))
        frames = [rows[ri][i] for i in lst]
        src = f"/assets/characters/heroes/{char}-sheet.png"
        fr = ",".join("[" + ",".join(str(int(v)) for v in f) + "]" for f in frames)
        # Scale normalization: walk/run for Caroline and any death row use their own row height.
        if char == 'caroline' and anim in ('walk', 'run'):
            row_h = GEN_FR[char]['bandH'][ri]
            sc = round(TARGET / row_h, 4)
        elif anim == 'death' and ri < len(GEN_FR[char]['bandH']):
            row_h = GEN_FR[char]['bandH'][ri]
            sc = round(TARGET / row_h, 4)
        else:
            sc = round(TARGET / idle_h, 4)
        out.append(f"    {anim}: {{ src: '{src}', frames: [{fr}], fps: {fps:g}, loop: {'true' if loop else 'false'}, scale: {sc:g} }},")
    out.append("  },")

out.append("};")
dest = '/workspace/chats/ba6207a7d8bf45dd7cf490a7/PARADOX/src/game/heroSheetData.ts'
open(dest, 'w').write("\n".join(out) + "\n")
print('written', len("\n".join(out)), 'chars')
