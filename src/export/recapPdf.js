/**
 * Zero-dependency PDF 1.4 generator for TEA Time recaps and open-promises lists.
 * Pure JavaScript: runs identically in the browser and in Node (tests, pdftoppm).
 *
 * Built-in Type1 fonts only (Times-Roman/Bold/Italic, Helvetica/Bold) with
 * WinAnsiEncoding, so files stay tiny and fully offline. No document metadata
 * (no Info dictionary, no IDs) is written.
 */

export const PDF_COLORS = {
  porcelain: "#FFF8E8",
  surface: "#FFFFFF",
  seafoam: "#E3F5F2",
  honey: "#FFF0C2",
  steep: "#0B7874",
  line: "#EADBB7",
  soft: "#54635C",
  T: "#1472A0",
  E: "#C23B5D",
  Edeep: "#8E2745",
  Echip: "#FDECF0",
  A: "#1F7E4F",
  warn: "#865518",
  seafoamLine: "#C9E9E2",
  ink: "#0B7571",
};

// ---------------------------------------------------------------------------
// Font metrics (Adobe core-font AFM widths, 1/1000 em)
// ---------------------------------------------------------------------------

const W_HELV = {
  32: 278, 33: 278, 34: 355, 35: 556, 36: 556, 37: 889, 38: 667, 39: 191, 40: 333, 41: 333,
  42: 389, 43: 584, 44: 278, 45: 333, 46: 278, 47: 278, 48: 556, 49: 556, 50: 556, 51: 556,
  52: 556, 53: 556, 54: 556, 55: 556, 56: 556, 57: 556, 58: 278, 59: 278, 60: 584, 61: 584,
  62: 584, 63: 556, 64: 1015, 65: 667, 66: 667, 67: 722, 68: 722, 69: 667, 70: 611, 71: 778,
  72: 722, 73: 278, 74: 500, 75: 667, 76: 556, 77: 833, 78: 722, 79: 778, 80: 667, 81: 778,
  82: 722, 83: 667, 84: 611, 85: 722, 86: 667, 87: 944, 88: 667, 89: 667, 90: 611, 91: 278,
  92: 278, 93: 278, 94: 469, 95: 556, 96: 333, 97: 556, 98: 556, 99: 500, 100: 556, 101: 556,
  102: 278, 103: 556, 104: 556, 105: 222, 106: 222, 107: 500, 108: 222, 109: 833, 110: 556,
  111: 556, 112: 556, 113: 556, 114: 333, 115: 500, 116: 278, 117: 556, 118: 500, 119: 722,
  120: 500, 121: 500, 122: 500, 123: 334, 124: 260, 125: 334, 126: 584,
};
const W_HELV_BOLD = {
  32: 278, 33: 333, 34: 474, 35: 556, 36: 556, 37: 889, 38: 722, 39: 238, 40: 333, 41: 333,
  42: 389, 43: 584, 44: 278, 45: 333, 46: 278, 47: 278, 48: 556, 49: 556, 50: 556, 51: 556,
  52: 556, 53: 556, 54: 556, 55: 556, 56: 556, 57: 556, 58: 333, 59: 333, 60: 584, 61: 584,
  62: 584, 63: 611, 64: 975, 65: 722, 66: 722, 67: 722, 68: 722, 69: 667, 70: 611, 71: 778,
  72: 722, 73: 278, 74: 556, 75: 722, 76: 611, 77: 833, 78: 722, 79: 778, 80: 667, 81: 778,
  82: 722, 83: 667, 84: 611, 85: 722, 86: 667, 87: 944, 88: 667, 89: 667, 90: 611, 91: 333,
  92: 278, 93: 333, 94: 584, 95: 556, 96: 333, 97: 556, 98: 611, 99: 556, 100: 611, 101: 556,
  102: 333, 103: 611, 104: 611, 105: 278, 106: 278, 107: 556, 108: 278, 109: 889, 110: 611,
  111: 611, 112: 611, 113: 611, 114: 389, 115: 556, 116: 333, 117: 611, 118: 556, 119: 778,
  120: 556, 121: 556, 122: 500, 123: 389, 124: 280, 125: 389, 126: 584,
};
const W_TIMES = {
  32: 250, 33: 333, 34: 408, 35: 500, 36: 500, 37: 833, 38: 778, 39: 180, 40: 333, 41: 333,
  42: 500, 43: 564, 44: 250, 45: 333, 46: 250, 47: 278, 48: 500, 49: 500, 50: 500, 51: 500,
  52: 500, 53: 500, 54: 500, 55: 500, 56: 500, 57: 500, 58: 278, 59: 278, 60: 564, 61: 564,
  62: 564, 63: 444, 64: 921, 65: 722, 66: 667, 67: 667, 68: 722, 69: 611, 70: 556, 71: 722,
  72: 722, 73: 333, 74: 389, 75: 722, 76: 611, 77: 889, 78: 722, 79: 722, 80: 556, 81: 722,
  82: 667, 83: 556, 84: 611, 85: 722, 86: 722, 87: 944, 88: 722, 89: 722, 90: 611, 91: 333,
  92: 278, 93: 333, 94: 469, 95: 500, 96: 333, 97: 444, 98: 500, 99: 444, 100: 500, 101: 444,
  102: 333, 103: 500, 104: 500, 105: 278, 106: 278, 107: 500, 108: 278, 109: 778, 110: 500,
  111: 500, 112: 500, 113: 500, 114: 333, 115: 389, 116: 278, 117: 500, 118: 500, 119: 722,
  120: 500, 121: 500, 122: 444, 123: 480, 124: 200, 125: 480, 126: 541,
};
const W_TIMES_BOLD = {
  32: 250, 33: 333, 34: 555, 35: 500, 36: 500, 37: 1000, 38: 833, 39: 278, 40: 333, 41: 333,
  42: 500, 43: 570, 44: 250, 45: 333, 46: 250, 47: 278, 48: 500, 49: 500, 50: 500, 51: 500,
  52: 500, 53: 500, 54: 500, 55: 500, 56: 500, 57: 500, 58: 333, 59: 333, 60: 570, 61: 570,
  62: 570, 63: 500, 64: 930, 65: 722, 66: 667, 67: 722, 68: 722, 69: 667, 70: 611, 71: 778,
  72: 778, 73: 389, 74: 500, 75: 778, 76: 667, 77: 944, 78: 722, 79: 778, 80: 611, 81: 778,
  82: 722, 83: 556, 84: 667, 85: 722, 86: 722, 87: 1000, 88: 722, 89: 722, 90: 667, 91: 333,
  92: 278, 93: 333, 94: 581, 95: 500, 96: 333, 97: 500, 98: 556, 99: 444, 100: 556, 101: 444,
  102: 333, 103: 500, 104: 556, 105: 278, 106: 333, 107: 556, 108: 278, 109: 833, 110: 556,
  111: 500, 112: 556, 113: 556, 114: 444, 115: 389, 116: 333, 117: 556, 118: 500, 119: 722,
  120: 500, 121: 500, 122: 444, 123: 394, 124: 220, 125: 394, 126: 520,
};
const W_TIMES_ITALIC = {
  32: 250, 33: 333, 34: 420, 35: 500, 36: 500, 37: 833, 38: 778, 39: 214, 40: 333, 41: 333,
  42: 500, 43: 675, 44: 250, 45: 333, 46: 250, 47: 278, 48: 500, 49: 500, 50: 500, 51: 500,
  52: 500, 53: 500, 54: 500, 55: 500, 56: 500, 57: 500, 58: 333, 59: 333, 60: 675, 61: 675,
  62: 675, 63: 500, 64: 920, 65: 611, 66: 611, 67: 667, 68: 722, 69: 611, 70: 611, 71: 722,
  72: 722, 73: 333, 74: 444, 75: 667, 76: 556, 77: 833, 78: 667, 79: 722, 80: 611, 81: 722,
  82: 611, 83: 500, 84: 556, 85: 722, 86: 611, 87: 833, 88: 611, 89: 556, 90: 556, 91: 389,
  92: 278, 93: 389, 94: 422, 95: 500, 96: 333, 97: 500, 98: 500, 99: 444, 100: 500, 101: 444,
  102: 278, 103: 500, 104: 500, 105: 278, 106: 278, 107: 444, 108: 278, 109: 722, 110: 500,
  111: 500, 112: 500, 113: 500, 114: 389, 115: 389, 116: 278, 117: 500, 118: 444, 119: 667,
  120: 444, 121: 444, 122: 389, 123: 400, 124: 275, 125: 400, 126: 541,
};

export const FONTS = {
  serif: { res: "F1", base: "Times-Roman", w: W_TIMES, def: 500 },
  serifBold: { res: "F2", base: "Times-Bold", w: W_TIMES_BOLD, def: 500 },
  serifItalic: { res: "F3", base: "Times-Italic", w: W_TIMES_ITALIC, def: 500 },
  sans: { res: "F4", base: "Helvetica", w: W_HELV, def: 556 },
  sansBold: { res: "F5", base: "Helvetica-Bold", w: W_HELV_BOLD, def: 556 },
};

// WinAnsi 0x80–0x9F (the slots that differ from Latin-1)
const WIN_SPECIAL = {
  0x20ac: 0x80, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86,
  0x2021: 0x87, 0x02c6: 0x88, 0x2030: 0x89, 0x0160: 0x8a, 0x2039: 0x8b, 0x0152: 0x8c,
  0x017d: 0x8e, 0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95,
  0x2013: 0x96, 0x2014: 0x97, 0x02dc: 0x98, 0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b,
  0x0153: 0x9c, 0x017e: 0x9e, 0x0178: 0x9f,
};
const SPECIAL_WIDTH = {
  0x80: 556, 0x82: 333, 0x83: 556, 0x84: 500, 0x85: 1000, 0x86: 500, 0x87: 500, 0x88: 333,
  0x89: 1000, 0x8a: 667, 0x8b: 333, 0x8c: 889, 0x8e: 611, 0x91: 333, 0x92: 333, 0x93: 444,
  0x94: 444, 0x95: 350, 0x96: 500, 0x97: 1000, 0x98: 333, 0x99: 1000, 0x9a: 500, 0x9b: 333,
  0x9c: 722, 0x9e: 444, 0x9f: 667,
};
// Characters outside WinAnsi that have a readable ASCII stand-in.
const FALLBACK = {
  0x2010: "-", 0x2011: "-", 0x2012: "-", 0x2015: "-", 0x2212: "-", 0x2044: "/",
  0x2032: "'", 0x2033: '"', 0x02b9: "'", 0x02bc: "'", 0x2035: "'",
  0x2027: "·", 0x2219: "·", 0x25cf: "•", 0x25e6: "•", 0x2043: "-",
  0x2264: "<=", 0x2265: ">=", 0x2260: "!=", 0x2192: "->", 0x2190: "<-", 0x2194: "<->",
  0x2713: "", 0x2714: "", 0x2611: "", 0x2610: "",
};

function isInvisible(cp) {
  return (
    cp === 0x200b || cp === 0x200c || cp === 0x200d || cp === 0x200e || cp === 0x200f ||
    cp === 0x2060 || cp === 0xfeff || cp === 0xfe0e || cp === 0xfe0f ||
    (cp >= 0x1f3fb && cp <= 0x1f3ff) || // skin tones
    (cp >= 0xe0100 && cp <= 0xe01ef) ||
    (cp >= 0x0300 && cp <= 0x036f && false)
  );
}

/**
 * Convert text to WinAnsi bytes. Smart quotes, dashes, ellipsis, bullets and
 * Latin-1 accents are preserved; emoji and unsupported glyphs are dropped
 * safely (never garbled, never throws).
 */
export function toWinAnsi(input) {
  const out = [];
  let text = String(input == null ? "" : input);
  try {
    text = text.normalize("NFC");
  } catch {
    /* ignore */
  }
  text = text.replace(/\r\n?/g, "\n").replace(/\t/g, " ");
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cp = ch.codePointAt(0);
    if (cp === 0x0a) {
      out.push(0x0a);
      continue;
    }
    if (cp === 0x0d) continue;
    if (cp === 0xa0 || cp === 0x202f || cp === 0x2007 || cp === 0x2009 || cp === 0x200a || cp === 0x2002 || cp === 0x2003) {
      out.push(0x20);
      continue;
    }
    if (isInvisible(cp)) continue;
    if (cp >= 0x20 && cp <= 0x7e) {
      out.push(cp);
      continue;
    }
    if (cp >= 0xa0 && cp <= 0xff) {
      out.push(cp);
      continue;
    }
    if (WIN_SPECIAL[cp] != null) {
      out.push(WIN_SPECIAL[cp]);
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(FALLBACK, cp)) {
      for (const c of FALLBACK[cp]) out.push(...toWinAnsi(c));
      continue;
    }
    // Accented Latin letters outside Latin-1 (e.g. ā, ő): drop the accent.
    if (cp > 0xff && cp < 0x0250) {
      const base = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      if (base && base !== ch && /^[\x20-\x7e]+$/.test(base)) {
        for (const c of base) out.push(c.charCodeAt(0));
        continue;
      }
    }
    // Unsupported (emoji, CJK, symbols): skip, and avoid leaving double spaces.
    if (out.length && out[out.length - 1] === 0x20 && chars[i + 1] === " ") i++;
  }
  // Trim spaces around newlines and collapse runs left by removed emoji.
  let s = String.fromCharCode(...out);
  s = s.replace(/ {2,}/g, " ").replace(/ *\n */g, "\n").trim();
  return Array.from(s, (c) => c.charCodeAt(0));
}

function baseLetter(b) {
  // Map Latin-1 accented letters to their unaccented base (same width in core fonts).
  const map = {
    0xc0: 65, 0xc1: 65, 0xc2: 65, 0xc3: 65, 0xc4: 65, 0xc5: 65, 0xc7: 67,
    0xc8: 69, 0xc9: 69, 0xca: 69, 0xcb: 69, 0xcc: 73, 0xcd: 73, 0xce: 73, 0xcf: 73,
    0xd1: 78, 0xd2: 79, 0xd3: 79, 0xd4: 79, 0xd5: 79, 0xd6: 79, 0xd8: 79,
    0xd9: 85, 0xda: 85, 0xdb: 85, 0xdc: 85, 0xdd: 89,
    0xe0: 97, 0xe1: 97, 0xe2: 97, 0xe3: 97, 0xe4: 97, 0xe5: 97, 0xe7: 99,
    0xe8: 101, 0xe9: 101, 0xea: 101, 0xeb: 101, 0xec: 105, 0xed: 105, 0xee: 105, 0xef: 105,
    0xf1: 110, 0xf2: 111, 0xf3: 111, 0xf4: 111, 0xf5: 111, 0xf6: 111, 0xf8: 111,
    0xf9: 117, 0xfa: 117, 0xfb: 117, 0xfc: 117, 0xfd: 121, 0xff: 121,
  };
  return map[b];
}

export function charWidth(font, b) {
  if (font.w[b] != null) return font.w[b];
  const base = baseLetter(b);
  if (base != null && font.w[base] != null) return font.w[base];
  if (b === 0xc6) return font === FONTS.sans || font === FONTS.sansBold ? 1000 : 889; // Æ
  if (b === 0xe6) return font === FONTS.sans || font === FONTS.sansBold ? 889 : 667; // æ
  if (b === 0xdf) return font === FONTS.sans || font === FONTS.sansBold ? 611 : 500; // ß
  if (SPECIAL_WIDTH[b] != null) {
    // Scale Times specials roughly: quotes narrower in Times.
    return SPECIAL_WIDTH[b];
  }
  const misc = { 0xa0: font.w[32], 0xa1: 333, 0xa2: 500, 0xa3: 556, 0xa5: 556, 0xa7: 556, 0xa9: 737, 0xae: 737, 0xb0: 400, 0xb7: 278, 0xab: 556, 0xbb: 556, 0xbf: 444, 0xd7: 564, 0xf7: 564 };
  if (misc[b] != null) return misc[b];
  return font.def;
}

/** Width in points of WinAnsi bytes. */
export function bytesWidth(bytes, font, size, tracking = 0) {
  let w = 0;
  for (const b of bytes) w += charWidth(font, b);
  const extra = tracking && bytes.length > 1 ? tracking * (bytes.length - 1) : 0;
  return (w * size) / 1000 + extra;
}

export function textWidth(text, font, size, tracking = 0) {
  return bytesWidth(toWinAnsi(text), font, size, tracking);
}

/** Greedy word wrap of WinAnsi bytes into lines of bytes. Honors explicit newlines. */
export function wrapBytes(bytes, font, size, maxWidth, tracking = 0) {
  const lines = [];
  const paragraphs = [];
  let cur = [];
  for (const b of bytes) {
    if (b === 0x0a) {
      paragraphs.push(cur);
      cur = [];
    } else cur.push(b);
  }
  paragraphs.push(cur);

  const splitLong = (word) => {
    const parts = [];
    let piece = [];
    for (const b of word) {
      if (piece.length && bytesWidth([...piece, b], font, size, tracking) > maxWidth) {
        parts.push(piece);
        piece = [];
      }
      piece.push(b);
    }
    if (piece.length) parts.push(piece);
    return parts;
  };

  for (const para of paragraphs) {
    const words = [];
    let w = [];
    for (const b of para) {
      if (b === 0x20) {
        if (w.length) words.push(w);
        w = [];
      } else w.push(b);
    }
    if (w.length) words.push(w);
    if (!words.length) {
      lines.push([]);
      continue;
    }
    let line = [];
    for (const word of words) {
      const candidate = line.length ? [...line, 0x20, ...word] : [...word];
      if (bytesWidth(candidate, font, size, tracking) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line.length) {
        lines.push(line);
        line = [];
      }
      if (bytesWidth(word, font, size, tracking) <= maxWidth) {
        line = [...word];
      } else {
        const parts = splitLong(word);
        for (let i = 0; i < parts.length - 1; i++) lines.push(parts[i]);
        line = parts[parts.length - 1] || [];
      }
    }
    lines.push(line);
  }
  return lines;
}

// ---------------------------------------------------------------------------
// Low-level PDF writing
// ---------------------------------------------------------------------------

const PAGE_W = 612;
const PAGE_H = 792;
const MX = 48;
const MT = 44;
const MB = 44;
const FOOTER_SPACE = 26;

const f2 = (n) => {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? "0" : String(v);
};

function rgb(hex) {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => f2(parseInt(h.slice(i, i + 2), 16) / 255)).join(" ");
}

function pdfString(bytes) {
  let s = "";
  for (const b of bytes) {
    if (b === 0x28 || b === 0x29 || b === 0x5c) s += "\\" + String.fromCharCode(b);
    else if (b < 32 || b > 126) s += "\\" + b.toString(8).padStart(3, "0");
    else s += String.fromCharCode(b);
  }
  return "(" + s + ")";
}

function roundRectPath(x, yTop, w, h, r) {
  // yTop is distance from top of page; convert to PDF bottom-origin.
  const y = PAGE_H - yTop - h;
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  const k = 0.5523 * r;
  const x2 = x + w;
  const y2 = y + h;
  return [
    f2(x + r) + " " + f2(y) + " m",
    f2(x2 - r) + " " + f2(y) + " l",
    f2(x2 - r + k) + " " + f2(y) + " " + f2(x2) + " " + f2(y + r - k) + " " + f2(x2) + " " + f2(y + r) + " c",
    f2(x2) + " " + f2(y2 - r) + " l",
    f2(x2) + " " + f2(y2 - r + k) + " " + f2(x2 - r + k) + " " + f2(y2) + " " + f2(x2 - r) + " " + f2(y2) + " c",
    f2(x + r) + " " + f2(y2) + " l",
    f2(x + r - k) + " " + f2(y2) + " " + f2(x) + " " + f2(y2 - r + k) + " " + f2(x) + " " + f2(y2 - r) + " c",
    f2(x) + " " + f2(y + r) + " l",
    f2(x) + " " + f2(y + r - k) + " " + f2(x + r - k) + " " + f2(y) + " " + f2(x + r) + " " + f2(y) + " c",
    "h",
  ].join("\n");
}

class Page {
  constructor() {
    this.ops = [];
  }
}

class Doc {
  constructor() {
    this.pages = [new Page()];
  }
  get page() {
    return this.pages[this.pages.length - 1];
  }
  newPage() {
    this.pages.push(new Page());
  }
  op(s) {
    this.page.ops.push(s);
  }
  fillRect(x, yTop, w, h, color) {
    this.op("q " + rgb(color) + " rg " + f2(x) + " " + f2(PAGE_H - yTop - h) + " " + f2(w) + " " + f2(h) + " re f Q");
  }
  roundRect(x, yTop, w, h, r, { fill, stroke, lineWidth = 0.8 } = {}) {
    let s = "q ";
    if (fill) s += rgb(fill) + " rg ";
    if (stroke) s += rgb(stroke) + " RG " + f2(lineWidth) + " w ";
    s += roundRectPath(x, yTop, w, h, r) + " ";
    s += fill && stroke ? "B" : fill ? "f" : "S";
    this.op(s + " Q");
  }
  circle(cx, cyTop, r, color) {
    const cy = PAGE_H - cyTop;
    const k = 0.5523 * r;
    this.op(
      "q " + rgb(color) + " rg " +
        f2(cx + r) + " " + f2(cy) + " m " +
        f2(cx + r) + " " + f2(cy + k) + " " + f2(cx + k) + " " + f2(cy + r) + " " + f2(cx) + " " + f2(cy + r) + " c " +
        f2(cx - k) + " " + f2(cy + r) + " " + f2(cx - r) + " " + f2(cy + k) + " " + f2(cx - r) + " " + f2(cy) + " c " +
        f2(cx - r) + " " + f2(cy - k) + " " + f2(cx - k) + " " + f2(cy - r) + " " + f2(cx) + " " + f2(cy - r) + " c " +
        f2(cx + k) + " " + f2(cy - r) + " " + f2(cx + r) + " " + f2(cy - k) + " " + f2(cx + r) + " " + f2(cy) + " c f Q"
    );
  }
  line(x1, y1Top, x2, y2Top, color, lw = 0.6) {
    this.op("q " + rgb(color) + " RG " + f2(lw) + " w " + f2(x1) + " " + f2(PAGE_H - y1Top) + " m " + f2(x2) + " " + f2(PAGE_H - y2Top) + " l S Q");
  }
  /** Draw one line of WinAnsi bytes with baseline at yBaseTop (from top). */
  text(bytes, x, yBaseTop, font, size, color, tracking = 0) {
    if (!bytes || !bytes.length) return;
    this.op(
      "q BT /" + font.res + " " + f2(size) + " Tf " + rgb(color) + " rg " +
        (tracking ? f2(tracking) + " Tc " : "") +
        f2(x) + " " + f2(PAGE_H - yBaseTop) + " Td " + pdfString(bytes) + " Tj ET Q"
    );
  }
  checkbox(x, yTop, size, done) {
    const C = PDF_COLORS;
    if (done) {
      this.roundRect(x, yTop, size, size, 2, { fill: C.A });
      const y = PAGE_H - yTop; // top edge in PDF coords
      this.op(
        "q 1 1 1 RG " + f2(size * 0.14) + " w 1 J 1 j " +
          f2(x + size * 0.24) + " " + f2(y - size * 0.52) + " m " +
          f2(x + size * 0.43) + " " + f2(y - size * 0.72) + " l " +
          f2(x + size * 0.77) + " " + f2(y - size * 0.3) + " l S Q"
      );
    } else {
      this.roundRect(x + 0.5, yTop + 0.5, size - 1, size - 1, 2, { stroke: C.A, lineWidth: 1.1 });
    }
  }
}

function assemblePdf(doc) {
  const objects = [];
  const add = (body) => {
    objects.push(body);
    return objects.length; // object number
  };
  const catalogNo = add(null);
  const pagesNo = add(null);
  const fontNos = {};
  for (const key of Object.keys(FONTS)) {
    const f = FONTS[key];
    fontNos[f.res] = add("<< /Type /Font /Subtype /Type1 /BaseFont /" + f.base + " /Encoding /WinAnsiEncoding >>");
  }
  const fontDict = Object.keys(fontNos).map((r) => "/" + r + " " + fontNos[r] + " 0 R").join(" ");
  const kids = [];
  for (const p of doc.pages) {
    const stream = p.ops.join("\n");
    const contentNo = add("<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream");
    const pageNo = add(
      "<< /Type /Page /Parent " + pagesNo + " 0 R /MediaBox [0 0 " + PAGE_W + " " + PAGE_H + "] " +
        "/Resources << /Font << " + fontDict + " >> /ProcSet [/PDF /Text] >> /Contents " + contentNo + " 0 R >>"
    );
    kids.push(pageNo + " 0 R");
  }
  objects[catalogNo - 1] = "<< /Type /Catalog /Pages " + pagesNo + " 0 R >>";
  objects[pagesNo - 1] = "<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + kids.length + " >>";

  let out = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  const offsets = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += i + 1 + " 0 obj\n" + body + "\nendobj\n";
  });
  const xrefPos = out.length;
  out += "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
  for (const off of offsets) out += String(off).padStart(10, "0") + " 00000 n \n";
  out += "trailer\n<< /Size " + (objects.length + 1) + " /Root " + catalogNo + " 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF\n";

  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
  return bytes;
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

const C = PDF_COLORS;
const CONTENT_W = PAGE_W - 2 * MX;
const BOTTOM = PAGE_H - MB - FOOTER_SPACE;

const BODY_SIZE = 11.5;
const BODY_LEAD = 15.5;

function teaDots(doc, x, cy, r = 3.2, gap = 9) {
  doc.circle(x + r, cy, r, C.T);
  doc.circle(x + r + gap, cy, r, C.E);
  doc.circle(x + r + gap * 2, cy, r, C.A);
  return gap * 2 + r * 2;
}

/** Header band on page 1. Returns y below the band. */
function drawHeader(doc, d) {
  const x = MX;
  const w = CONTENT_W;
  const padX = 22;
  const innerW = w - padX * 2;
  const topicFont = FONTS.serifBold;
  const topicSize = 23;
  const topicLines = wrapBytes(toWinAnsi(d.topic || (d.kind === "promises" ? "Open promises" : "TEA Time")), topicFont, topicSize, innerW);
  const topicLead = 27;

  const top = MT;
  let y = top + 20; // dots row center
  const dotsW = teaDots(doc, x + padX, y, 3.4, 9.5);
  const eyebrow = toWinAnsi(String(d.eyebrow || "TEA TIME").toUpperCase());
  doc.text(eyebrow, x + padX + dotsW + 10, y + 3, FONTS.sansBold, 9, d.isSolo ? C.warn : C.ink, 1.6);

  y += 16;
  const date = toWinAnsi(d.dateLabel || "");
  doc.text(date, x + padX, y + 9, FONTS.sans, 9.5, C.soft, 0.2);
  y += 16;

  const topicTop = y + 4;
  topicLines.forEach((ln, i) => {
    doc.text(ln, x + padX, topicTop + 19 + i * topicLead, topicFont, topicSize, C.ink);
  });
  const bandBottom = topicTop + topicLines.length * topicLead + 14;

  // Draw band behind text: since ops are painted in order, prepend instead.
  const bandOps = [];
  const page = doc.page;
  const saved = page.ops;
  page.ops = bandOps;
  doc.roundRect(x, top, w, bandBottom - top, 12, { fill: C.honey, stroke: C.line, lineWidth: 0.8 });
  // thin accent line under band? keep simple
  page.ops = bandOps.concat(saved);
  return bandBottom + 18;
}

function drawContinuationHeader(doc, d) {
  const y = MT + 4;
  const dotsW = teaDots(doc, MX, y + 3, 2.6, 7.5);
  const label = toWinAnsi((String(d.eyebrow || "TEA TIME") + " · continued").toUpperCase());
  doc.text(label, MX + dotsW + 9, y + 6.5, FONTS.sansBold, 8, C.soft, 1.3);
  doc.line(MX, y + 15, MX + CONTENT_W, y + 15, C.line, 0.7);
  return y + 30;
}

function drawFooters(doc, d) {
  const total = doc.pages.length;
  const footer = toWinAnsi(d.footer || "tea time · Thoughts, Emotions, Actions");
  doc.pages.forEach((p, i) => {
    const saved = doc.pages;
    // temporarily target page
    const idx = saved.indexOf(p);
    const tail = saved.splice(idx + 1);
    const baseY = PAGE_H - MB + 8;
    doc.line(MX, baseY - 16, MX + CONTENT_W, baseY - 16, C.line, 0.6);
    doc.text(footer, MX, baseY, FONTS.sans, 8.5, C.soft, 0.2);
    const pn = toWinAnsi("Page " + (i + 1) + " of " + total);
    const pw = bytesWidth(pn, FONTS.sans, 8.5);
    doc.text(pn, MX + CONTENT_W - pw, baseY, FONTS.sans, 8.5, C.soft);
    saved.push(...tail);
  });
}

// --- Turn cards -------------------------------------------------------------

const CARD_PAD_X = 18;
const STRIPE_W = 4.5;

function labelPill(doc, letter, label, x, yTop, color) {
  // Small rounded pill: letter + label, e.g. "T · THOUGHTS"
  const txt = toWinAnsi(letter + "  ·  " + label.toUpperCase());
  const size = 8;
  const tracking = 1;
  const tw = bytesWidth(txt, FONTS.sansBold, size, tracking);
  const w = tw + 14;
  const h = 15;
  doc.roundRect(x, yTop, w, h, h / 2, { fill: color });
  doc.text(txt, x + 7, yTop + 10.6, FONTS.sansBold, size, "#FFFFFF", tracking);
  return h;
}

/**
 * Lay out a speaker turn into drawable rows. Each row knows its height and how
 * to paint itself at a given y, plus card-edge metadata for split cards.
 */
function turnRows(turn, textX, textW) {
  const rows = [];
  const body = (text, opts = {}) => {
    const font = opts.font || FONTS.serif;
    const size = opts.size || BODY_SIZE;
    const lead = opts.lead || BODY_LEAD;
    const lines = wrapBytes(toWinAnsi(text), font, size, textW - (opts.indent || 0));
    lines.forEach((ln, i) => {
      rows.push({
        h: lead,
        kind: "text",
        draw: (doc, y) => doc.text(ln, textX + (opts.indent || 0), y + size + 1, font, size, opts.color || C.ink),
        first: i === 0,
      });
    });
  };
  const gap = (h) => rows.push({ h, kind: "gap" });
  const pill = (letter, label, color) =>
    rows.push({ h: 15 + 6, kind: "pill", draw: (doc, y) => labelPill(doc, letter, label, textX, y, color) });

  // speaker header
  rows.push({
    h: 22,
    kind: "speaker",
    draw: (doc, y, ctx) => {
      const name = toWinAnsi(String(turn.who || "").toUpperCase() + (ctx && ctx.continued ? "  (continued)" : ""));
      doc.text(name, textX, y + 11, FONTS.sansBold, 9.5, ctx && ctx.solo ? C.warn : C.ink, 1.5);
      doc.line(textX, y + 18, textX + textW, y + 18, C.line, 0.6);
    },
  });
  gap(9);

  if (turn.thoughts) {
    pill("T", "Thoughts", C.T);
    body(turn.thoughts);
    gap(10);
  }
  if (turn.emotions && turn.emotions.length) {
    pill("E", "Emotions", C.E);
    // chips
    const chipFont = FONTS.sans;
    const chipSize = 9.5;
    const padX = 8;
    const chipH = 17;
    const gapX = 6;
    const gapY = 5;
    let lineChips = [];
    let lineW = 0;
    const flush = () => {
      if (!lineChips.length) return;
      const chips = lineChips;
      rows.push({
        h: chipH + gapY,
        kind: "chips",
        draw: (doc, y) => {
          let cx = textX;
          for (const c of chips) {
            doc.roundRect(cx, y, c.w, chipH, chipH / 2, { fill: C.Echip });
            doc.text(c.bytes, cx + (c.w - c.tw) / 2, y + 12, chipFont, chipSize, C.Edeep);
            cx += c.w + gapX;
          }
        },
      });
      lineChips = [];
      lineW = 0;
    };
    for (const emo of turn.emotions) {
      let bytes = toWinAnsi(emo);
      let tw = bytesWidth(bytes, chipFont, chipSize);
      let w = Math.min(tw + padX * 2, textW);
      if (tw + padX * 2 > textW) {
        // very long emotion: fall back to wrapped text rows
        flush();
        body(emo, { font: chipFont, size: chipSize, color: C.Edeep });
        continue;
      }
      if (lineChips.length && lineW + w > textW) flush();
      lineChips.push({ bytes, tw, w });
      lineW += w + gapX;
    }
    flush();
    gap(6);
  }
  if (turn.action || turn.offered) {
    pill("A", "Actions", C.A);
    const labeled = (label, text) => {
      const lf = FONTS.sansBold;
      const lw = textWidth(label, lf, 9.5) + 6;
      const lines = wrapBytes(toWinAnsi(text), FONTS.serif, BODY_SIZE, textW - lw);
      lines.forEach((ln, i) => {
        rows.push({
          h: BODY_LEAD,
          kind: "text",
          draw: (doc, y) => {
            if (i === 0) doc.text(toWinAnsi(label), textX, y + 10.8, lf, 9.5, C.A);
            doc.text(ln, textX + lw, y + BODY_SIZE + 1, FONTS.serif, BODY_SIZE, C.ink);
          },
        });
      });
    };
    if (turn.action) labeled("Action", turn.action);
    if (turn.offered) labeled("Offered", turn.offered);
    gap(8);
  }
  const note = (label, text) => {
    const lf = FONTS.sansBold;
    const lw = textWidth(label, lf, 9) + 6;
    const lines = wrapBytes(toWinAnsi(text), FONTS.serifItalic, 11, textW - lw);
    lines.forEach((ln, i) => {
      rows.push({
        h: 15,
        kind: "text",
        draw: (doc, y) => {
          if (i === 0) doc.text(toWinAnsi(label), textX, y + 10.5, lf, 9, C.soft);
          doc.text(ln, textX + lw, y + 11.5, FONTS.serifItalic, 11, C.soft);
        },
      });
    });
  };
  if (turn.mirror) note("Heard back as", turn.mirror);
  if (turn.withYou) note("On your side", turn.withYou);

  // trim trailing gaps
  while (rows.length && rows[rows.length - 1].kind === "gap") rows.pop();
  return rows;
}

const CARD_PAD_TOP = 12;
const CARD_PAD_BOTTOM = 14;

function drawCardFragment(doc, y, h, stripe) {
  const x = MX;
  doc.roundRect(x, y, CONTENT_W, h, 9, { fill: C.surface, stroke: C.line, lineWidth: 0.8 });
  // left stripe (inset so it sits inside the rounded border)
  doc.roundRect(x + 1, y + 7, STRIPE_W, h - 14, STRIPE_W / 2, { fill: stripe });
}

/**
 * Flow engine: draws a list of rows as card fragments, splitting across pages.
 */
function flowCard(state, rows, stripe, ctx, opts = {}) {
  const { doc } = state;
  let i = 0;
  let continued = false;
  const minRows = opts.minRows || 3;
  while (i < rows.length) {
    // skip leading gaps on continuation
    while (i < rows.length && rows[i].kind === "gap" && continued) i++;
    if (i >= rows.length) break;
    const speakerRow0 = rows.find((r) => r.kind === "speaker");
    const reserve = continued && speakerRow0 ? speakerRow0.h + 8 : 0;
    let avail = BOTTOM - state.y - CARD_PAD_TOP - CARD_PAD_BOTTOM - reserve;
    // how many rows fit?
    const fitCount = (space) => {
      let used = 0;
      let n = 0;
      for (let j = i; j < rows.length; j++) {
        if (used + rows[j].h > space) break;
        used += rows[j].h;
        n++;
      }
      return { n, used };
    };
    let { n, used } = fitCount(avail);
    const remaining = rows.length - i;
    if (n < remaining && n < minRows && state.y > state.pageTop + 1) {
      state.nextPage();
      continue;
    }
    if (n === 0) {
      if (state.y > state.pageTop + 1) {
        state.nextPage();
        continue;
      }
      n = 1; // pathological: force progress
      used = rows[i].h;
    }
    // Don't end a fragment right after a pill/speaker label (keep label with content)
    if (n < remaining) {
      while (n > 1 && (rows[i + n - 1].kind === "pill" || rows[i + n - 1].kind === "speaker" || rows[i + n - 1].kind === "gap")) {
        used -= rows[i + n - 1].h;
        n--;
      }
      // drop trailing gaps in fragment
    }
    if (n < remaining && remaining - n < 3 && n - (3 - (remaining - n)) >= minRows) {
      const move = 3 - (remaining - n);
      for (let k = 0; k < move; k++) {
        used -= rows[i + n - 1].h;
        n--;
      }
      while (n > 1 && (rows[i + n - 1].kind === "pill" || rows[i + n - 1].kind === "speaker" || rows[i + n - 1].kind === "gap")) {
        used -= rows[i + n - 1].h;
        n--;
      }
    }
    let end = i + n;
    let fragRows = rows.slice(i, end);
    while (fragRows.length > 1 && fragRows[fragRows.length - 1].kind === "gap" && end < rows.length) {
      used -= fragRows[fragRows.length - 1].h;
      fragRows = fragRows.slice(0, -1);
    }
    const speakerRow = rows.find((r) => r.kind === "speaker");
    const addCont = continued && speakerRow && fragRows[0] && fragRows[0].kind !== "speaker";
    const contH = addCont ? speakerRow.h + 8 : 0;
    const fragH = used + contH + CARD_PAD_TOP + CARD_PAD_BOTTOM;
    drawCardFragment(doc, state.y, fragH, stripe);
    let y = state.y + CARD_PAD_TOP;
    const drawCtx = { ...ctx, continued };
    let first = true;
    if (addCont) {
      speakerRow.draw(doc, y, drawCtx);
      y += contH;
      first = false;
    }
    for (const r of fragRows) {
      if (r.draw) r.draw(doc, y, first ? drawCtx : { ...ctx, continued: false });
      first = false;
      y += r.h;
    }
    state.y += fragH;
    i = end;
    if (i < rows.length) {
      continued = true;
      state.nextPage();
    }
  }
}

function sectionHeading(state, text, color, keepWith = 40) {
  const h = 26;
  if (state.y + h + keepWith > BOTTOM && state.y > state.pageTop + 1) state.nextPage();
  const t = toWinAnsi(text.toUpperCase());
  state.doc.text(t, MX + 2, state.y + 14, FONTS.sansBold, 9.5, color, 1.6);
  const tw = bytesWidth(t, FONTS.sansBold, 9.5, 1.6);
  state.doc.line(MX + tw + 12, state.y + 10.5, MX + CONTENT_W, state.y + 10.5, C.line, 0.6);
  state.y += h;
}


function manualRows(d, textX, textW) {
  const rows = [];
  const label = d.minutes > 0 ? "OFF-PHONE LOG · " + d.minutes + " MIN" : "OFF-PHONE LOG";
  rows.push({
    h: 22,
    kind: "speaker",
    draw: (doc, y) => {
      doc.text(toWinAnsi(label), textX, y + 11, FONTS.sansBold, 9.5, C.ink, 1.5);
      doc.line(textX, y + 18, textX + textW, y + 18, C.line, 0.6);
    },
  });
  rows.push({ h: 8, kind: "gap" });

  const feelings = Array.isArray(d.feelings) ? d.feelings : [];
  if (feelings.length) {
    rows.push({
      h: 21,
      kind: "pill",
      draw: (doc, y) => labelPill(doc, "E", "Emotions", textX, y, C.E),
    });
    const chipFont = FONTS.sans;
    const chipSize = 9.5;
    const padX = 8;
    const chipH = 17;
    const gapX = 6;
    const gapY = 5;
    let lineChips = [];
    let lineW = 0;
    const flush = () => {
      if (!lineChips.length) return;
      const chips = lineChips;
      rows.push({
        h: chipH + gapY,
        kind: "chips",
        draw: (doc, y) => {
          let cx = textX;
          for (const c of chips) {
            doc.roundRect(cx, y, c.w, chipH, chipH / 2, { fill: C.Echip });
            doc.text(c.bytes, cx + (c.w - c.tw) / 2, y + 12, chipFont, chipSize, C.Edeep);
            cx += c.w + gapX;
          }
        },
      });
      lineChips = [];
      lineW = 0;
    };
    for (const emo of feelings) {
      const bytes = toWinAnsi(emo);
      const tw = bytesWidth(bytes, chipFont, chipSize);
      const w = Math.min(tw + padX * 2, textW);
      if (lineChips.length && lineW + w > textW) flush();
      lineChips.push({ bytes, tw, w });
      lineW += w + gapX;
    }
    flush();
    rows.push({ h: 8, kind: "gap" });
  }

  if (d.note) {
    rows.push({
      h: 16,
      kind: "pill",
      draw: (doc, y) => doc.text(toWinAnsi("TAKEAWAY"), textX, y + 10.5, FONTS.sansBold, 8.5, C.soft, 1.4),
    });
    wrapBytes(toWinAnsi(d.note), FONTS.serif, BODY_SIZE, textW).forEach((ln) => {
      rows.push({
        h: BODY_LEAD,
        kind: "text",
        draw: (doc, y) => doc.text(ln, textX, y + BODY_SIZE + 1, FONTS.serif, BODY_SIZE, C.ink),
      });
    });
    rows.push({ h: 6, kind: "gap" });
  }

  if (!feelings.length && !d.note) {
    wrapBytes(
      toWinAnsi("Logged off the phone — the focus stayed on the conversation."),
      FONTS.serifItalic,
      BODY_SIZE,
      textW
    ).forEach((ln) => {
      rows.push({
        h: BODY_LEAD,
        kind: "text",
        draw: (doc, y) => doc.text(ln, textX, y + BODY_SIZE + 1, FONTS.serifItalic, BODY_SIZE, C.soft),
      });
    });
  }

  return rows;
}

function promiseRows(vows, { showContext }) {
  const textX = MX + CARD_PAD_X + 4;
  const boxSize = 11;
  const tx = textX + boxSize + 10;
  const maxW = MX + CONTENT_W - CARD_PAD_X - tx;
  const rows = [];
  vows.forEach((v, idx) => {
    if (idx > 0) rows.push({ h: 9, kind: "gap" });
    const who = toWinAnsi(String(v.displayWho || "").toUpperCase());
    const whoW = bytesWidth(who, FONTS.sansBold, 9, 0.8) + 9;
    const inlineGuess = whoW < maxW * 0.45;
    const lines = wrapBytes(toWinAnsi(v.text || ""), FONTS.serif, BODY_SIZE, inlineGuess ? maxW - whoW : maxW);
    // Put name inline before first line if it fits; otherwise name on its own line.
    const inline = inlineGuess;
    if (!inline) {
      rows.push({
        h: 14,
        kind: "text",
        draw: (doc, y) => {
          doc.checkbox(textX, y + 2, boxSize, !!v.done);
          doc.text(who, tx, y + 10.5, FONTS.sansBold, 9, C.A, 0.8);
        },
      });
    }
    lines.forEach((ln, i) => {
      rows.push({
        h: BODY_LEAD,
        kind: "text",
        draw: (doc, y) => {
          if (i === 0 && inline) {
            doc.checkbox(textX, y + 3, boxSize, !!v.done);
            doc.text(who, tx, y + 11, FONTS.sansBold, 9, C.A, 0.8);
            doc.text(ln, tx + whoW, y + BODY_SIZE + 1, FONTS.serif, BODY_SIZE, v.done ? C.soft : C.ink);
          } else {
            doc.text(ln, inline ? tx + whoW : tx, y + BODY_SIZE + 1, FONTS.serif, BODY_SIZE, v.done ? C.soft : C.ink);
          }
        },
      });
    });
    if (!lines.length || (lines.length === 1 && !lines[0].length)) {
      // ensure checkbox drawn even if text empty
      if (inline) {
        rows.push({
          h: BODY_LEAD,
          kind: "text",
          draw: (doc, y) => {
            doc.checkbox(textX, y + 3, boxSize, !!v.done);
            doc.text(who, tx, y + 11, FONTS.sansBold, 9, C.A, 0.8);
          },
        });
      }
    }
    if (showContext) {
      const ctx = [v.dateLabel, v.topic].filter(Boolean).join("  ·  ");
      if (ctx) {
        const cl = wrapBytes(toWinAnsi(ctx), FONTS.sans, 8.5, maxW - (inline ? whoW : 0));
        cl.forEach((ln) => {
          rows.push({
            h: 12,
            kind: "text",
            draw: (doc, y) => doc.text(ln, tx + (inline ? whoW : 0), y + 9, FONTS.sans, 8.5, C.soft),
          });
        });
      }
    }
  });
  return rows;
}

function appreciationRows(list) {
  const textX = MX + CARD_PAD_X + 2;
  const textW = CONTENT_W - CARD_PAD_X * 2 - 6;
  const rows = [];
  list.forEach((a, idx) => {
    if (idx > 0) rows.push({ h: 7, kind: "gap" });
    const who = toWinAnsi(String(a.displayWho || "").toUpperCase());
    const whoW = bytesWidth(who, FONTS.sansBold, 9, 0.8) + 8;
    const inline = whoW < textW * 0.45;
    const lines = wrapBytes(toWinAnsi(a.text || ""), FONTS.serifItalic, BODY_SIZE, inline ? textW - whoW : textW);
    if (!inline) {
      rows.push({ h: 14, kind: "text", draw: (doc, y) => doc.text(who, textX, y + 10.5, FONTS.sansBold, 9, C.ink, 0.8) });
    }
    lines.forEach((ln, i) => {
      rows.push({
        h: BODY_LEAD,
        kind: "text",
        draw: (doc, y) => {
          if (i === 0 && inline) doc.text(who, textX, y + 11, FONTS.sansBold, 9, C.ink, 0.8);
          doc.text(ln, textX + (inline ? whoW : 0), y + BODY_SIZE + 1, FONTS.serifItalic, BODY_SIZE, C.ink);
        },
      });
    });
  });
  return rows;
}

function headlineRows(headline) {
  const textX = MX + CARD_PAD_X + 2;
  const textW = CONTENT_W - CARD_PAD_X * 2 - 6;
  const rows = [];
  rows.push({
    h: 20,
    kind: "pill",
    draw: (doc, y) => doc.text(toWinAnsi("IF THEY ONLY HEAR ONE THING"), textX, y + 11, FONTS.sansBold, 8.5, C.warn, 1.4),
  });
  wrapBytes(toWinAnsi(headline), FONTS.serifItalic, 14, textW).forEach((ln) => {
    rows.push({ h: 19, kind: "text", draw: (doc, y) => doc.text(ln, textX, y + 14, FONTS.serifItalic, 14, C.ink) });
  });
  return rows;
}

function makeState(doc, d) {
  const state = {
    doc,
    y: 0,
    pageTop: 0,
    nextPage() {
      doc.newPage();
      doc.fillRect(0, 0, PAGE_W, PAGE_H, C.porcelain);
      state.y = drawContinuationHeader(doc, d);
      state.pageTop = state.y;
    },
  };
  return state;
}

function renderDocument(d, { promisesList = false } = {}) {
  const doc = new Doc();
  doc.fillRect(0, 0, PAGE_W, PAGE_H, C.porcelain);
  const state = makeState(doc, d);
  state.y = drawHeader(doc, d);
  state.pageTop = state.y;

  if (promisesList) {
    const vows = Array.isArray(d.vows) ? d.vows : [];
    if (!vows.length) {
      const rows = [
        {
          h: 20,
          kind: "text",
          draw: (doc2, y) =>
            doc2.text(toWinAnsi("No open promises right now."), MX + CARD_PAD_X + 2, y + 14, FONTS.serifItalic, 13, C.soft),
        },
      ];
      flowCard(state, rows, C.A, {});
    } else {
      flowCard(state, promiseRows(vows, { showContext: true }), C.A, {}, { minRows: 2 });
    }
  } else {
    const turns = Array.isArray(d.turns) ? d.turns : [];
    const textX = MX + CARD_PAD_X + 2;
    const textW = CONTENT_W - CARD_PAD_X * 2 - 6;
    if (d.manual && turns.length === 0) {
      flowCard(state, manualRows(d, textX, textW), C.steep, {}, { minRows: 2 });
    } else {
      if (d.manual) {
        const badge = d.minutes > 0 ? "OFF-PHONE LOG · " + d.minutes + " MIN" : "OFF-PHONE LOG";
        state.doc.text(toWinAnsi(badge), MX, state.y + 9, FONTS.sansBold, 8.5, C.soft, 1.4);
        state.y += 18;
      }
      turns.forEach((t, idx) => {
        if (idx > 0) state.y += 12;
        const stripe = d.isSolo ? C.warn : idx % 2 === 0 ? C.steep : C.T;
        flowCard(state, turnRows(t, textX, textW), stripe, { solo: !!d.isSolo }, { minRows: 4 });
      });
      if (d.manual && d.note) {
        state.y += 12;
        const noteRows = [
          {
            h: 16,
            kind: "pill",
            draw: (doc, y) => doc.text(toWinAnsi("TAKEAWAY"), textX, y + 10.5, FONTS.sansBold, 8.5, C.soft, 1.4),
          },
          ...wrapBytes(toWinAnsi(d.note), FONTS.serif, BODY_SIZE, textW).map((ln) => ({
            h: BODY_LEAD,
            kind: "text",
            draw: (doc, y) => doc.text(ln, textX, y + BODY_SIZE + 1, FONTS.serif, BODY_SIZE, C.ink),
          })),
        ];
        flowCard(state, noteRows, C.steep, {}, { minRows: 2 });
      }
    }

    if (d.isSolo && d.headline) {
      state.y += 14;
      // honey callout: draw rows, then paint honey behind? We'll draw fragment with honey fill.
      flowCardColored(state, headlineRows(d.headline), C.honey, C.line);
    }

    const vows = !d.isSolo && Array.isArray(d.vows) ? d.vows : [];
    if (vows.length) {
      state.y += 20;
      sectionHeading(state, "Promises", C.A, 60);
      flowCard(state, promiseRows(vows, { showContext: false }), C.A, {}, { minRows: 2 });
    }

    const appr = !d.isSolo && Array.isArray(d.appreciations) ? d.appreciations : [];
    if (appr.length) {
      state.y += 20;
      sectionHeading(state, "Appreciations", C.ink, 56);
      flowCardColored(state, appreciationRows(appr), C.seafoam, C.seafoamLine);
    }
  }

  drawFooters(doc, d);
  const bytes = assemblePdf(doc);
  return { bytes, pageCount: doc.pages.length, sizeBytes: bytes.length };
}

/** Like flowCard but with custom fill/border (honey callout, seafoam appreciations). */
function flowCardColored(state, rows, fill, border) {
  const { doc } = state;
  let i = 0;
  while (i < rows.length) {
    let avail = BOTTOM - state.y - CARD_PAD_TOP - CARD_PAD_BOTTOM + 4;
    let used = 0;
    let n = 0;
    for (let j = i; j < rows.length; j++) {
      if (used + rows[j].h > avail) break;
      used += rows[j].h;
      n++;
    }
    const remaining = rows.length - i;
    if (n < remaining && n < 2 && state.y > state.pageTop + 1) {
      state.nextPage();
      continue;
    }
    if (n === 0) {
      if (state.y > state.pageTop + 1) {
        state.nextPage();
        continue;
      }
      n = 1;
      used = rows[i].h;
    }
    if (n < remaining) {
      while (n > 1 && (rows[i + n - 1].kind === "pill" || rows[i + n - 1].kind === "gap")) {
        used -= rows[i + n - 1].h;
        n--;
      }
    }
    const fragH = used + CARD_PAD_TOP + CARD_PAD_BOTTOM - 4;
    doc.roundRect(MX, state.y, CONTENT_W, fragH, 9, { fill, stroke: border, lineWidth: 0.8 });
    let y = state.y + CARD_PAD_TOP - 2;
    for (const r of rows.slice(i, i + n)) {
      if (r.draw) r.draw(doc, y, {});
      y += r.h;
    }
    state.y += fragH;
    i += n;
    if (i < rows.length) state.nextPage();
  }
}

const EMPTY_SESSION = {
  kind: "session", eyebrow: "TEA TIME", dateLabel: "", topic: "", isSolo: false,
  turns: [], headline: "", vows: [], appreciations: [], footer: "tea time · Thoughts, Emotions, Actions",
};

export function buildRecapPdf(data) {
  return renderDocument(data || EMPTY_SESSION, { promisesList: false });
}

export function buildPromisesPdf(data) {
  const d = data || { ...EMPTY_SESSION, kind: "promises", eyebrow: "OPEN PROMISES" };
  return renderDocument({ ...d, kind: "promises" }, { promisesList: true });
}
