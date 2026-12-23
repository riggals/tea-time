"""Individual teacup PNGs — one per glaze. Couples unlock these by finishing cups of tea."""
from PIL import Image, ImageDraw
import math, json
from mkicons import cup_body

SS = 4

# name, body, tea  — every colour kept in the calm range
GLAZES = [
    ("celadon",  "Celadon",   (244,241,233), (127,163,192)),
    ("sage",     "Sage",      (244,241,233), (169,194,156)),
    ("oat",      "Oat",       (238,229,213), (198,168,124)),
    ("mist",     "Mist",      (223,231,233), (140,168,178)),
    ("plum",     "Plum",      (238,230,234), (168,133,152)),
    ("moss",     "Moss",      (222,230,215), (122,146,110)),
    ("ash",      "Ash",       (219,220,216), (128,134,130)),
    ("clay",     "Clay",      (233,214,201), (183,124,100)),
    ("indigo",   "Indigo",    ( 79,115,145), (206,220,232)),
    ("honey",    "Honey",     (243,232,208), (203,159, 84)),
    ("slate",    "Slate",     ( 96,110,120), (204,214,218)),
    ("steeped",  "Steeped",   ( 51, 84, 79), (200,216,206)),
]

def draw_cup(S, body, tea):
    im = Image.new("RGBA", (S, S), (0,0,0,0))
    d = ImageDraw.Draw(im)
    u = S/512.0
    def P(v): return v*u

    top_hw = P(150); cup_h = P(215); rim_y = P(150); rim_ry = P(28)
    cx = P(240)

    hr = P(72); hx = cx + (top_hw - P(6))
    d.arc([hx-hr, rim_y+P(34), hx+hr, rim_y+P(34)+hr*2], 270, 90, fill=body, width=int(P(31)))
    d.polygon(cup_body(cx, rim_y, top_hw, cup_h), fill=body)
    d.ellipse([cx-top_hw, rim_y-rim_ry, cx+top_hw, rim_y+rim_ry], fill=body)
    d.ellipse([cx-top_hw+P(24), rim_y-P(16), cx+top_hw-P(24), rim_y+P(16)], fill=tea)
    base = rim_y + cup_h
    d.ellipse([cx-P(168), base-P(13), cx+P(168), base+P(32)], fill=body)
    return im

out = []
for key, name, body, tea in GLAZES:
    S = 320*SS
    im = draw_cup(S, body, tea)
    bb = im.getbbox()
    im = im.crop(bb).resize((int((bb[2]-bb[0])/SS), int((bb[3]-bb[1])/SS)), Image.LANCZOS)
    im.save(f"cups/{key}.png")
    out.append({"id": key, "name": name})
print(json.dumps(out))
