/**
 * 2× retina PNG summary card for TEA Time recaps / open promises (web).
 * HTML5 canvas, zero dependencies, fully offline. Uses a manual rounded-rect
 * path helper (no ctx.roundRect) so older iOS Safari works.
 *
 * Returns { blob, dataUrl, width, height, sizeBytes, tooTall } or
 * { unsupported: true } when canvas isn't available.
 */

export const MAX_IMAGE_HEIGHT = 5000;

const C = {
  porcelain: "#FFF8E8",
  surface: "#FFFFFF",
  seafoam: "#E3F5F2",
  honey: "#FFF0C2",
  honeyLine: "#EADBB7",
  seafoamLine: "#C9E9E2",
  steep: "#0B7874",
  line: "#EADBB7",
  soft: "#54635C",
  T: "#1472A0",
  E: "#C23B5D",
  Edeep: "#8E2745",
  Echip: "#FDECF0",
  A: "#1F7E4F",
  warn: "#865518",
  ink: "#0B7571",
};

const SERIF = 'Georgia, "Times New Roman", "Iowan Old Style", serif';
const SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

const W = 1080; // output pixels
const SCALE = 2; // 540 logical px wide
const OUTER = 28; // linen padding around the card (logical)
const CARD_PAD = 30;
const MAX_LOGICAL_H = MAX_IMAGE_HEIGHT / SCALE;

/** Rounded-rect path that works on Safari < 16 (no reliance on ctx.roundRect). */
export function drawRoundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

function setFont(ctx, { family = SANS, size = 16, weight = 400, italic = false }) {
  ctx.font = (italic ? "italic " : "") + weight + " " + size + "px " + family;
}

function wrap(ctx, text, maxW) {
  const out = [];
  const paras = String(text || "").replace(/\r\n?/g, "\n").split("\n");
  for (const p of paras) {
    const words = p.split(/\s+/).filter(Boolean);
    if (!words.length) {
      out.push("");
      continue;
    }
    let line = "";
    for (let word of words) {
      const cand = line ? line + " " + word : word;
      if (ctx.measureText(cand).width <= maxW) {
        line = cand;
        continue;
      }
      if (line) out.push(line);
      line = "";
      // break very long words
      while (ctx.measureText(word).width > maxW && word.length > 1) {
        let n = word.length - 1;
        while (n > 1 && ctx.measureText(word.slice(0, n)).width > maxW) n--;
        out.push(word.slice(0, n));
        word = word.slice(n);
      }
      line = word;
    }
    if (line) out.push(line);
  }
  return out;
}

function trackedWidth(ctx, text, tracking) {
  const chars = Array.from(text);
  let w = 0;
  chars.forEach((c, i) => {
    w += ctx.measureText(c).width + (i < chars.length - 1 ? tracking : 0);
  });
  return w;
}

function fillTracked(ctx, text, x, y, tracking) {
  let cx = x;
  for (const c of Array.from(text)) {
    ctx.fillText(c, cx, y);
    cx += ctx.measureText(c).width + tracking;
  }
  return cx - x;
}

/**
 * Build a list of blocks. Each block: { h, draw(ctx, y), gapBefore }.
 * Coordinates are logical (540-wide) units.
 */
function buildBlocks(ctx, d, promisesList) {
  const blocks = [];
  const cardX = OUTER;
  const cardW = W / SCALE - OUTER * 2;
  const innerX = cardX + CARD_PAD;
  const innerW = cardW - CARD_PAD * 2;

  // ---------- header ----------
  const topicFont = { family: SERIF, size: 30, weight: 700 };
  setFont(ctx, topicFont);
  const topicLines = wrap(ctx, d.topic || (promisesList ? "Open promises" : "TEA Time"), innerW - 40);
  const headerH = 22 + 16 + 14 + 18 + topicLines.length * 36 + 18;
  blocks.push({
    h: headerH,
    draw: (c, y) => {
      drawRoundRect(c, innerX - 0, y, innerW, headerH, 16);
      c.fillStyle = C.honey;
      c.fill();
      c.strokeStyle = C.line;
      c.lineWidth = 1;
      c.stroke();
      const px = innerX + 20;
      let cy = y + 26;
      [C.T, C.E, C.A].forEach((col, i) => {
        c.beginPath();
        c.arc(px + 4 + i * 13, cy, 4.2, 0, Math.PI * 2);
        c.fillStyle = col;
        c.fill();
      });
      setFont(c, { size: 12, weight: 700 });
      c.fillStyle = d.isSolo ? C.warn : C.ink;
      c.textBaseline = "middle";
      fillTracked(c, String(d.eyebrow || "TEA TIME").toUpperCase(), px + 46, cy + 0.5, 2);
      c.textBaseline = "alphabetic";
      setFont(c, { size: 13, weight: 400 });
      c.fillStyle = C.soft;
      c.fillText(d.dateLabel || "", px, cy + 26);
      setFont(c, topicFont);
      c.fillStyle = C.ink;
      topicLines.forEach((ln, i) => c.fillText(ln, px, cy + 26 + 40 + i * 36));
    },
  });

  const turnX = innerX;
  const turnW = innerW;
  const tx = turnX + 24;
  const tw = turnW - 24 - 20;

  const panel = (fill, stroke, stripe) => ({
    start: (c, y, h) => {
      drawRoundRect(c, turnX, y, turnW, h, 14);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = stroke;
      c.lineWidth = 1;
      c.stroke();
      if (stripe) {
        drawRoundRect(c, turnX + 1.5, y + 12, 5, h - 24, 2.5);
        c.fillStyle = stripe;
        c.fill();
      }
    },
  });

  const pill = (letter, label, color) => ({
    h: 24 + 8,
    draw: (c, y) => {
      const txt = letter + "  ·  " + label.toUpperCase();
      setFont(c, { size: 11, weight: 700 });
      const w = trackedWidth(c, txt, 1.2) + 20;
      drawRoundRect(c, tx, y, w, 24, 12);
      c.fillStyle = color;
      c.fill();
      c.fillStyle = "#FFFFFF";
      c.textBaseline = "middle";
      fillTracked(c, txt, tx + 10, y + 12.5, 1.2);
      c.textBaseline = "alphabetic";
    },
  });

  const paragraph = (text, font, color, lead, opts = {}) => {
    setFont(ctx, font);
    const indent = opts.indent || 0;
    const lines = wrap(ctx, text, tw - indent);
    return lines.map((ln, i) => ({
      h: lead,
      draw: (c, y) => {
        if (i === 0 && opts.label) {
          setFont(c, opts.labelFont);
          c.fillStyle = opts.labelColor;
          c.fillText(opts.label, tx, y + font.size);
        }
        setFont(c, font);
        c.fillStyle = color;
        c.fillText(ln, tx + indent, y + font.size);
      },
    }));
  };

  const gap = (h) => ({ h });

  const bodyFont = { family: SERIF, size: 17 };
  const labelFont = (size = 13) => ({ size, weight: 700 });

  const labeled = (label, text, font, color, lead, lcolor, lsize = 13) => {
    const lf = labelFont(lsize);
    setFont(ctx, lf);
    const lw = ctx.measureText(label).width + 8;
    return paragraph(text, font, color, lead, { indent: lw, label, labelFont: lf, labelColor: lcolor });
  };

  const panelBlock = (rows, style, gapBefore) => {
    const padTop = 18;
    const padBottom = 20;
    const h = padTop + padBottom + rows.reduce((a, r) => a + r.h, 0);
    return {
      h,
      gapBefore,
      draw: (c, y) => {
        style.start(c, y, h);
        let yy = y + padTop;
        for (const r of rows) {
          if (r.draw) r.draw(c, yy);
          yy += r.h;
        }
      },
    };
  };

  if (!promisesList) {
    if (d.manual && !(d.turns && d.turns.length)) {
      const rows = [];
      const mLabel = d.minutes > 0 ? "OFF-PHONE LOG · " + d.minutes + " MIN" : "OFF-PHONE LOG";
      rows.push({
        h: 32,
        draw: (c, y) => {
          setFont(c, { size: 12.5, weight: 700 });
          c.fillStyle = C.ink;
          fillTracked(c, mLabel, tx, y + 14, 1.8);
          c.strokeStyle = C.line;
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(tx, y + 25);
          c.lineTo(tx + tw, y + 25);
          c.stroke();
        },
      });
      rows.push(gap(12));
      const mFeel = Array.isArray(d.feelings) ? d.feelings : [];
      if (mFeel.length) {
        rows.push(pill("E", "Emotions", C.E));
        const chipH = 26;
        const lines = [];
        let cur = [];
        let curW = 0;
        setFont(ctx, { size: 13.5 });
        for (const e of mFeel) {
          const ew = ctx.measureText(e).width;
          const cw = Math.min(ew + 22, tw);
          if (cur.length && curW + cw > tw) { lines.push(cur); cur = []; curW = 0; }
          cur.push({ text: e, w: cw, ew });
          curW += cw + 8;
        }
        if (cur.length) lines.push(cur);
        lines.forEach((chips) => {
          rows.push({
            h: chipH + 7,
            draw: (c, y) => {
              let cx = tx;
              setFont(c, { size: 13.5 });
              for (const ch of chips) {
                drawRoundRect(c, cx, y, ch.w, chipH, chipH / 2);
                c.fillStyle = C.Echip;
                c.fill();
                c.fillStyle = C.Edeep;
                c.textBaseline = "middle";
                c.fillText(ch.text, cx + (ch.w - ch.ew) / 2, y + chipH / 2 + 0.5);
                c.textBaseline = "alphabetic";
                cx += ch.w + 8;
              }
            },
          });
        });
        rows.push(gap(8));
      }
      if (d.note) {
        rows.push({
          h: 22,
          draw: (c, y) => {
            setFont(c, { size: 11.5, weight: 700 });
            c.fillStyle = C.soft;
            fillTracked(c, "TAKEAWAY", tx, y + 12, 1.8);
          },
        });
        rows.push(...paragraph(d.note, { family: SERIF, size: 18 }, C.ink, 26));
      }
      if (!mFeel.length && !d.note) {
        rows.push(
          ...paragraph(
            "Logged off the phone — the focus stayed on the conversation.",
            { family: SERIF, size: 17, italic: true },
            C.soft,
            24
          )
        );
      }
      while (rows.length && !rows[rows.length - 1].draw) rows.pop();
      blocks.push(panelBlock(rows, panel(C.surface, C.line, C.steep), 24));
    }
    if (d.manual && d.turns && d.turns.length) {
      const mLabel = d.minutes > 0 ? "OFF-PHONE LOG · " + d.minutes + " MIN" : "OFF-PHONE LOG";
      blocks.push({
        h: 24,
        draw: (c, y) => {
          setFont(c, { size: 11.5, weight: 700 });
          c.fillStyle = C.soft;
          fillTracked(c, mLabel, tx - 24, y + 14, 1.6);
        },
      });
    }
    (d.turns || []).forEach((t, idx) => {
      const rows = [];
      rows.push({
        h: 30,
        draw: (c, y) => {
          setFont(c, { size: 12.5, weight: 700 });
          c.fillStyle = d.isSolo ? C.warn : C.ink;
          fillTracked(c, String(t.who || "").toUpperCase(), tx, y + 13, 1.8);
          c.strokeStyle = C.line;
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(tx, y + 24.5);
          c.lineTo(tx + tw, y + 24.5);
          c.stroke();
        },
      });
      rows.push(gap(12));
      if (t.thoughts) {
        rows.push(pill("T", "Thoughts", C.T));
        rows.push(...paragraph(t.thoughts, bodyFont, C.ink, 24));
        rows.push(gap(14));
      }
      if (t.emotions && t.emotions.length) {
        rows.push(pill("E", "Emotions", C.E));
        const chipH = 26;
        const lines = [];
        let cur = [];
        let curW = 0;
        setFont(ctx, { size: 13.5 });
        for (const e of t.emotions) {
          const ew = ctx.measureText(e).width;
          const cw = Math.min(ew + 22, tw);
          if (cur.length && curW + cw > tw) {
            lines.push(cur);
            cur = [];
            curW = 0;
          }
          cur.push({ text: e, w: cw, ew });
          curW += cw + 8;
        }
        if (cur.length) lines.push(cur);
        lines.forEach((chips) => {
          rows.push({
            h: chipH + 7,
            draw: (c, y) => {
              let cx = tx;
              setFont(c, { size: 13.5 });
              for (const ch of chips) {
                drawRoundRect(c, cx, y, ch.w, chipH, chipH / 2);
                c.fillStyle = C.Echip;
                c.fill();
                c.fillStyle = C.Edeep;
                c.textBaseline = "middle";
                // center; clip overly long single chips gracefully
                if (ch.ew + 22 > tw) {
                  c.save();
                  drawRoundRect(c, cx, y, ch.w, chipH, chipH / 2);
                  c.clip();
                  c.fillText(ch.text, cx + 11, y + chipH / 2 + 0.5);
                  c.restore();
                } else {
                  c.fillText(ch.text, cx + (ch.w - ch.ew) / 2, y + chipH / 2 + 0.5);
                }
                c.textBaseline = "alphabetic";
                cx += ch.w + 8;
              }
            },
          });
        });
        rows.push(gap(8));
      }
      if (t.action || t.offered) {
        rows.push(pill("A", "Actions", C.A));
        if (t.action) rows.push(...labeled("Action", t.action, bodyFont, C.ink, 24, C.A));
        if (t.offered) rows.push(...labeled("Offered", t.offered, bodyFont, C.ink, 24, C.A));
        rows.push(gap(10));
      }
      const italic = { family: SERIF, size: 16, italic: true };
      if (t.mirror) rows.push(...labeled("Heard back as", t.mirror, italic, C.soft, 22, C.soft, 12.5));
      if (t.withYou) rows.push(...labeled("On your side", t.withYou, italic, C.soft, 22, C.soft, 12.5));
      while (rows.length && !rows[rows.length - 1].draw) rows.pop();
      const stripe = d.isSolo ? C.warn : idx % 2 === 0 ? C.steep : C.T;
      blocks.push(panelBlock(rows, panel(C.surface, C.line, stripe), idx === 0 ? 24 : 16));
    });

    if (d.manual && d.turns && d.turns.length && d.note) {
      const nRows = [
        {
          h: 22,
          draw: (c, y) => {
            setFont(c, { size: 11.5, weight: 700 });
            c.fillStyle = C.soft;
            fillTracked(c, "TAKEAWAY", tx, y + 12, 1.8);
          },
        },
        ...paragraph(d.note, { family: SERIF, size: 18 }, C.ink, 26),
      ];
      blocks.push(panelBlock(nRows, panel(C.surface, C.line, C.steep), 22));
    }

    if (d.isSolo && d.headline) {
      const rows = [];
      rows.push({
        h: 26,
        draw: (c, y) => {
          setFont(c, { size: 11.5, weight: 700 });
          c.fillStyle = C.warn;
          fillTracked(c, "IF THEY ONLY HEAR ONE THING", tx, y + 12, 1.8);
        },
      });
      rows.push(...paragraph(d.headline, { family: SERIF, size: 20, italic: true }, C.ink, 28));
      blocks.push(panelBlock(rows, panel(C.honey, C.honeyLine), 18));
    }
  }

  const checkbox = (c, x, y, size, done) => {
    if (done) {
      drawRoundRect(c, x, y, size, size, 3);
      c.fillStyle = C.A;
      c.fill();
      c.strokeStyle = "#FFFFFF";
      c.lineWidth = size * 0.14;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(x + size * 0.24, y + size * 0.52);
      c.lineTo(x + size * 0.43, y + size * 0.72);
      c.lineTo(x + size * 0.78, y + size * 0.3);
      c.stroke();
    } else {
      drawRoundRect(c, x + 0.75, y + 0.75, size - 1.5, size - 1.5, 3);
      c.strokeStyle = C.A;
      c.lineWidth = 1.5;
      c.stroke();
    }
  };

  const sectionHeading = (text, color) => ({
    h: 24,
    gapBefore: 28,
    draw: (c, y) => {
      setFont(c, { size: 12.5, weight: 700 });
      c.fillStyle = color;
      const w = fillTracked(c, text.toUpperCase(), innerX + 2, y + 15, 2);
      c.strokeStyle = C.line;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(innerX + w + 16, y + 11);
      c.lineTo(innerX + innerW, y + 11);
      c.stroke();
    },
  });

  const vows = Array.isArray(d.vows) ? d.vows : [];
  if (promisesList || (!d.isSolo && vows.length)) {
    if (!promisesList) blocks.push(sectionHeading("Promises", C.A));
    const rows = [];
    const box = 16;
    const px = tx + box + 12;
    if (promisesList && !vows.length) {
      rows.push({
        h: 28,
        draw: (c, y) => {
          setFont(c, { family: SERIF, size: 18, italic: true });
          c.fillStyle = C.soft;
          c.fillText("No open promises right now.", tx, y + 19);
        },
      });
    }
    vows.forEach((v, i) => {
      if (i > 0) rows.push(gap(14));
      const who = String(v.displayWho || "").toUpperCase();
      setFont(ctx, { size: 12.5, weight: 700 });
      const whoW = trackedWidth(ctx, who, 1) + 12;
      const avail = tx + tw - px;
      const inline = whoW < avail * 0.45;
      const font = { family: SERIF, size: 17 };
      setFont(ctx, font);
      const lines = wrap(ctx, v.text || "", inline ? avail - whoW : avail);
      if (!inline) {
        rows.push({
          h: 20,
          draw: (c, y) => {
            checkbox(c, tx, y + 2, box, !!v.done);
            setFont(c, { size: 12.5, weight: 700 });
            c.fillStyle = C.A;
            fillTracked(c, who, px, y + 14, 1);
          },
        });
      }
      if (!lines.length) lines.push("");
      lines.forEach((ln, li) => {
        rows.push({
          h: 24,
          draw: (c, y) => {
            if (li === 0 && inline) {
              checkbox(c, tx, y + 3, box, !!v.done);
              setFont(c, { size: 12.5, weight: 700 });
              c.fillStyle = C.A;
              fillTracked(c, who, px, y + 17, 1);
            }
            setFont(c, font);
            c.fillStyle = v.done ? C.soft : C.ink;
            c.fillText(ln, px + (inline ? whoW : 0), y + 17);
          },
        });
      });
      if (promisesList) {
        const ctxt = [v.dateLabel, v.topic].filter(Boolean).join("  ·  ");
        if (ctxt) {
          setFont(ctx, { size: 12 });
          wrap(ctx, ctxt, avail - (inline ? whoW : 0)).forEach((ln) => {
            rows.push({
              h: 17,
              draw: (c, y) => {
                setFont(c, { size: 12 });
                c.fillStyle = C.soft;
                c.fillText(ln, px + (inline ? whoW : 0), y + 12);
              },
            });
          });
        }
      }
    });
    blocks.push(panelBlock(rows, panel(C.surface, C.line, C.A), promisesList ? 24 : 12));
  }

  const appr = !promisesList && !d.isSolo && Array.isArray(d.appreciations) ? d.appreciations : [];
  if (appr.length) {
    blocks.push(sectionHeading("Appreciations", C.ink));
    const rows = [];
    appr.forEach((a, i) => {
      if (i > 0) rows.push(gap(10));
      const who = String(a.displayWho || "").toUpperCase();
      setFont(ctx, { size: 12.5, weight: 700 });
      const whoW = trackedWidth(ctx, who, 1) + 12;
      const inline = whoW < tw * 0.45;
      const font = { family: SERIF, size: 17, italic: true };
      setFont(ctx, font);
      const lines = wrap(ctx, a.text || "", inline ? tw - whoW : tw);
      if (!inline) {
        rows.push({
          h: 20,
          draw: (c, y) => {
            setFont(c, { size: 12.5, weight: 700 });
            c.fillStyle = C.ink;
            fillTracked(c, who, tx, y + 14, 1);
          },
        });
      }
      lines.forEach((ln, li) => {
        rows.push({
          h: 24,
          draw: (c, y) => {
            if (li === 0 && inline) {
              setFont(c, { size: 12.5, weight: 700 });
              c.fillStyle = C.ink;
              fillTracked(c, who, tx, y + 17, 1);
            }
            setFont(c, font);
            c.fillStyle = C.ink;
            c.fillText(ln, tx + (inline ? whoW : 0), y + 17);
          },
        });
      });
    });
    blocks.push(panelBlock(rows, panel(C.seafoam, C.seafoamLine), 12));
  }

  // footer
  blocks.push({
    h: 22,
    gapBefore: 26,
    draw: (c, y) => {
      c.strokeStyle = C.line;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(innerX, y - 12.5);
      c.lineTo(innerX + innerW, y - 12.5);
      c.stroke();
      setFont(c, { size: 12 });
      c.fillStyle = C.soft;
      const f = d.footer || "tea time · Thoughts, Emotions, Actions";
      const fw = c.measureText(f).width;
      c.fillText(f, innerX + (innerW - fw) / 2, y + 12);
    },
  });

  return { blocks, cardX, cardW };
}

function canvasToBlob(canvas) {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob === "function") {
      try {
        canvas.toBlob((b) => resolve(b || null), "image/png");
        return;
      } catch {
        /* fall through */
      }
    }
    try {
      const url = canvas.toDataURL("image/png");
      const bin = atob(url.split(",")[1] || "");
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      resolve(new Blob([arr], { type: "image/png" }));
    } catch {
      resolve(null);
    }
  });
}

/**
 * Render a recap / promises display model to a PNG.
 * @param {object} data recapData() or promisesData()
 */
export async function buildRecapImage(data) {
  if (typeof document === "undefined" || !data) return { unsupported: true };
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext && canvas.getContext("2d");
  if (!ctx) return { unsupported: true };

  const promisesList = data.kind === "promises";
  const { blocks, cardX, cardW } = buildBlocks(ctx, data, promisesList);

  let total = OUTER + CARD_PAD;
  for (const b of blocks) total += (b.gapBefore || 0) + b.h;
  total += CARD_PAD + OUTER;
  const logicalH = Math.ceil(total);

  if (logicalH * SCALE > MAX_IMAGE_HEIGHT) {
    return { tooTall: true, width: W, height: logicalH * SCALE, blob: null, dataUrl: null, sizeBytes: 0 };
  }

  canvas.width = W;
  canvas.height = logicalH * SCALE;
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.fillStyle = C.porcelain;
  ctx.fillRect(0, 0, W / SCALE, logicalH);

  // outer card
  drawRoundRect(ctx, cardX, OUTER, cardW, logicalH - OUTER * 2, 22);
  ctx.fillStyle = C.surface;
  ctx.fill();
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  let y = OUTER + CARD_PAD;
  for (const b of blocks) {
    y += b.gapBefore || 0;
    b.draw(ctx, y);
    y += b.h;
  }

  const blob = await canvasToBlob(canvas);
  let dataUrl = null;
  try {
    dataUrl = canvas.toDataURL("image/png");
  } catch {
    dataUrl = null;
  }
  // release memory promptly on iOS
  canvas.width = 0;
  canvas.height = 0;
  if (!blob && !dataUrl) return { unsupported: true };
  return {
    blob,
    dataUrl,
    width: W,
    height: logicalH * SCALE,
    sizeBytes: blob ? blob.size : 0,
    tooTall: false,
  };
}

export const buildPromisesImage = buildRecapImage;
