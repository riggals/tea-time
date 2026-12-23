"""TEA Time mark: a T cup, an E heart, an A cup — steam connecting all three.
Calming palette: soft teal ground, warm porcelain, dusty blue / mauve / sage."""
from PIL import Image, ImageDraw, ImageFont
import math

# --- calming palette -------------------------------------------------
TEAL    = (51, 84, 79)      # #33544F  ground
PORC    = (244, 241, 233)   # #F4F1E9  porcelain
BLUE    = (127, 163, 192)   # #7FA3C0  dusty blue   — T
ROSE    = (210, 160, 172)   # #D2A0AC  dusty rose   — E
SAGE    = (169, 194, 156)   # #A9C29C  soft sage    — A
BLUE_D  = (79, 115, 145)    # #4F7391  deeper T — used for the letter
SAGE_D  = (95, 125, 92)     # #5F7D5C  deeper A — used for the letter
ROSE_D  = (140, 90, 107)    # #8C5A6B  deeper E
STEAM_D = (143, 176, 170)   # on the teal ground
STEAM_L = (150, 176, 168)   # on porcelain

FONT = "/usr/share/fonts/truetype/google-fonts/Poppins-Medium.ttf"
SS = 4  # supersample

# --- geometry helpers ------------------------------------------------

def heart_pts(cx, cy, w, h, n=240):
    raw = []
    for i in range(n):
        t = 2*math.pi*i/n
        raw.append((16*math.sin(t)**3,
                    13*math.cos(t) - 5*math.cos(2*t) - 2*math.cos(3*t) - math.cos(4*t)))
    xs=[p[0] for p in raw]; ys=[p[1] for p in raw]
    x0,x1,y0,y1 = min(xs),max(xs),min(ys),max(ys)
    return [(cx + ((x-(x0+x1)/2)/(x1-x0))*w,
             cy - ((y-(y0+y1)/2)/(y1-y0))*h) for x,y in raw]

def cup_body(cx, top_y, top_hw, h, taper=0.34, round_frac=0.30):
    N=60; L=[]; R=[]
    for i in range(N+1):
        f=i/N; y=top_y+f*h; hw=top_hw*(1-taper*f)
        if f > 1-round_frac:
            k=(f-(1-round_frac))/round_frac
            hw *= math.sqrt(max(0.0, 1-k*k))
        L.append((cx-hw,y)); R.append((cx+hw,y))
    return L + R[::-1]

def bez(p0,p1,p2,p3,n=60):
    out=[]
    for i in range(n+1):
        t=i/n; u=1-t
        out.append((u**3*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t**3*p3[0],
                    u**3*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t**3*p3[1]))
    return out

def ribbon(d, pts, w0, w1, fill):
    L=[];R=[]; n=len(pts)
    for i,(x,y) in enumerate(pts):
        j=min(max(i,1),n-2)
        dx=pts[j+1][0]-pts[j-1][0]; dy=pts[j+1][1]-pts[j-1][1]
        ln=math.hypot(dx,dy) or 1.0
        nx,ny=-dy/ln,dx/ln
        t=i/(n-1); w=(w0+(w1-w0)*(t*t*(3-2*t)))/2.0
        L.append((x+nx*w,y+ny*w)); R.append((x-nx*w,y-ny*w))
    d.polygon(L+R[::-1], fill=fill)

def centre_text(d, ch, cx, cy, px, fill):
    f = ImageFont.truetype(FONT, int(px))
    bb = d.textbbox((0,0), ch, font=f)
    d.text((cx-(bb[2]-bb[0])/2-bb[0], cy-(bb[3]-bb[1])/2-bb[1]), ch, font=f, fill=fill)

# --- the mark --------------------------------------------------------

def draw_mark(d, S, cupcol, heartcol, colT, colA, letter_on_heart, inkT, inkA):
    """Cup -> Heart -> Cup, on one baseline. The heart leads the silhouette."""
    u = S/1024.0
    def P(v): return v*u

    top_hw = P(112)
    cup_h  = P(170)
    rim_ry = P(22)
    lcx, rcx, hcx = P(271), P(753), P(512)

    # vertical: align the cup's visual centre with the heart's
    rim_y   = P(428)
    sauc_dy = P(26)
    mid = (rim_y - rim_ry + rim_y + cup_h + sauc_dy) / 2
    hw, hh = P(288), P(252)

    d.polygon(heart_pts(hcx, mid, hw, hh), fill=heartcol)
    centre_text(d, "E", hcx, mid - P(12), P(146), letter_on_heart)

    for cx, sgn, tea, ink, ch in ((lcx,-1,colT,inkT,"T"), (rcx,1,colA,inkA,"A")):
        hr = P(56); hx = cx + sgn*(top_hw - P(4))
        d.arc([hx-hr, rim_y+P(26), hx+hr, rim_y+P(26)+hr*2],
              270 if sgn>0 else 90, 90 if sgn>0 else 270, fill=cupcol, width=int(P(24)))
        d.polygon(cup_body(cx, rim_y, top_hw, cup_h), fill=cupcol)
        d.ellipse([cx-top_hw, rim_y-rim_ry, cx+top_hw, rim_y+rim_ry], fill=cupcol)
        d.ellipse([cx-top_hw+P(19), rim_y-P(12), cx+top_hw-P(19), rim_y+P(12)], fill=tea)
        centre_text(d, ch, cx, rim_y + P(70), P(104), ink)
        base = rim_y + cup_h
        d.ellipse([cx-P(126), base-P(10), cx+P(126), base+sauc_dy], fill=cupcol)

def render(size, bg, cupcol, heartcol, colT, colA, letter_on_heart, inkT, inkA, scale=1.0):
    S=size*SS
    im=Image.new("RGB",(S,S),bg)
    W=int(S*scale)
    tmp=Image.new("RGBA",(W,W),(0,0,0,0))
    draw_mark(ImageDraw.Draw(tmp), W, cupcol, heartcol, colT, colA, letter_on_heart, inkT, inkA)
    bb = tmp.getbbox()
    if bb:
        tmp = tmp.crop(bb)
        im.paste(tmp, ((S-tmp.width)//2, (S-tmp.height)//2), tmp)
    else:
        im.paste(tmp, ((S-W)//2,(S-W)//2), tmp)
    return im.resize((size,size), Image.LANCZOS)


# ======================================================================
#  WORDMARK LOCKUPS  —  the mark reads "TEA"; this adds "TIME"
# ======================================================================

CUP_LETTER_CY = 498      # y of the T/A letter centres in the 1024 layout
CUP_LETTER_PX = 104      # their font size in that layout

def _tracked(d, s, x, y_center, px, fill, track):
    """Draw letterspaced text; x is the left edge, y_center the optical centre."""
    f = ImageFont.truetype(FONT, int(px))
    cap = d.textbbox((0, 0), "H", font=f)
    y = y_center - (cap[3] - cap[1]) / 2 - cap[1]
    for ch in s:
        d.text((x, y), ch, font=f, fill=fill)
        x += d.textlength(ch, font=f) + track
    return x

def _tracked_width(d, s, px, track):
    f = ImageFont.truetype(FONT, int(px))
    return sum(d.textlength(c, font=f) for c in s) + track * (len(s) - 1)

def mark_layer(MS, cupcol, heartcol, colT, colA, letter_on_heart, inkT, inkA):
    """Render the TEA mark to a cropped RGBA layer; return it plus the y of the letters."""
    im = Image.new("RGBA", (MS, MS), (0, 0, 0, 0))
    draw_mark(ImageDraw.Draw(im), MS, cupcol, heartcol, colT, colA,
              letter_on_heart, inkT, inkA)
    bb = im.getbbox()
    return im.crop(bb), CUP_LETTER_CY * MS / 1024.0 - bb[1]

def lockup(orientation, bg, cupcol, heartcol, colT, colA, letter_on_heart,
           inkT, inkA, wordcol, MS=1600, pad=0.10, word_width=0.55):
    """orientation: 'row' -> [TEA mark] TIME    |    'stack' -> mark over TIME"""
    ss = 2
    MSx = MS * ss
    mark, letter_cy = mark_layer(MSx, cupcol, heartcol, colT, colA,
                                 letter_on_heart, inkT, inkA)
    px = CUP_LETTER_PX * MSx / 1024.0          # same cap height as T / E / A
    probe = ImageDraw.Draw(Image.new("RGB", (10, 10)))

    if orientation == "row":
        track = px * 0.10
        gap = px * 0.46
        tw = _tracked_width(probe, "TIME", px, track)
        W = int(mark.width + gap + tw)
        H = mark.height
        p = int(max(W, H) * pad)
        canvas = Image.new("RGBA", (W + 2*p, H + 2*p), bg or (0, 0, 0, 0))
        canvas.paste(mark, (p, p), mark)
        _tracked(ImageDraw.Draw(canvas), "TIME", p + mark.width + gap,
                 p + letter_cy, px, wordcol, track)
    else:
        # letterspace TIME so it spans the width of the mark exactly
        base = _tracked_width(probe, "TIME", px, 0)
        track = (mark.width * word_width - base) / 3.0
        tw = _tracked_width(probe, "TIME", px, track)
        gap = px * 0.42
        cap = ImageDraw.Draw(Image.new("RGB", (10, 10))).textbbox(
            (0, 0), "H", font=ImageFont.truetype(FONT, int(px)))
        capH = cap[3] - cap[1]
        W, H = mark.width, int(mark.height + gap + capH)
        p = int(max(W, H) * pad)
        canvas = Image.new("RGBA", (W + 2*p, H + 2*p), bg or (0, 0, 0, 0))
        canvas.paste(mark, (p, p), mark)
        _tracked(ImageDraw.Draw(canvas), "TIME",
                 p + int((mark.width - tw) / 2),
                 p + mark.height + gap + capH/2, px, wordcol, track)

    return canvas.resize((canvas.width // ss, canvas.height // ss), Image.LANCZOS)

def build_lockups():
    # on a dark ground: porcelain cups, porcelain word
    dark = dict(cupcol=PORC, heartcol=ROSE, colT=BLUE, colA=SAGE,
                letter_on_heart=TEAL, inkT=BLUE_D, inkA=SAGE_D, wordcol=PORC)
    # on a light ground: teal cups, light tea tints for the letters, teal word
    light = dict(cupcol=TEAL, heartcol=ROSE, colT=BLUE, colA=SAGE,
                 letter_on_heart=PORC, inkT=BLUE, inkA=SAGE, wordcol=TEAL)

    for name, kw in (("ondark", dark), ("onlight", light)):
        for orient, tag in (("row", "horizontal"), ("stack", "stacked")):
            lockup(orient, None, **kw).save(f"logo-{tag}-{name}.png")

    # splash: stacked lockup on the teal ground — mark, then TIME in porcelain
    sp = Image.new("RGB", (1284, 2778), TEAL)
    lg = lockup("stack", None, **dark)
    W = 880
    lg = lg.resize((W, int(lg.height * W / lg.width)), Image.LANCZOS)
    sp.paste(lg, ((1284 - lg.width) // 2, (2778 - lg.height) // 2), lg)
    sp.save("splash.png")
    print("lockups ok")


def build_icons():
    render(1024, TEAL, PORC, ROSE, BLUE, SAGE, TEAL, BLUE_D, SAGE_D, scale=1.12).save("icon.png")
    render(1024, TEAL, PORC, ROSE, BLUE, SAGE, TEAL, BLUE_D, SAGE_D, scale=0.80).save("adaptive-icon.png")
    render(196,  TEAL, PORC, ROSE, BLUE, SAGE, TEAL, BLUE_D, SAGE_D, scale=1.12).save("favicon.png")


if __name__ == "__main__":
    build_icons()
    build_lockups()
    print("all assets written")
