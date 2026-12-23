import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { FEELINGS } from "../src/content.js";

function lum(hex) {
  const h = hex.replace("#", "");
  const rgb = [0, 2, 4]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrast(a, b) {
  const l1 = lum(a);
  const l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// Parse exact hex tokens directly from src/theme.js so tests never drift from app code.
const themeSrc = fs.readFileSync(new URL("../src/theme.js", import.meta.url), "utf8");
function readToken(name) {
  const m = themeSrc.match(new RegExp(`\\b${name}:\\s*"(#[0-9A-Fa-f]{6})"`));
  assert.ok(m, `Token ${name} not found in src/theme.js`);
  return m[1];
}

test("all light-surface UI colors in src/theme.js & src/content.js clear WCAG AA (>= 4.5:1)", () => {
  const surface = readToken("surface");
  const porcelain = readToken("porcelain");
  const white = "#FFFFFF";
  for (const name of ["steep", "soft", "placeholder", "locked", "T", "E", "A", "warn"]) {
    const hex = readToken(name);
    for (const [bgName, bg] of [["surface", surface], ["porcelain", porcelain], ["white", white]]) {
      const r = contrast(hex, bg);
      assert.ok(r >= 4.5, `${name} (${hex}) on ${bgName} (${bg}) = ${r.toFixed(2)}:1 < 4.5`);
    }
  }
  for (const g of FEELINGS) {
    for (const [bgName, bg] of [["surface", surface], ["porcelain", porcelain], ["white", white]]) {
      const r = contrast(g.color, bg);
      assert.ok(r >= 4.5, `Feeling ${g.group} (${g.color}) on ${bgName} = ${r.toFixed(2)}:1 < 4.5`);
    }
  }
});

test("all dark-surface text colors in src/theme.js clear WCAG AA (>= 4.5:1) on steep", () => {
  const steep = readToken("steep");
  for (const name of ["onDark", "onDarkMuted", "onDarkPlaceholder"]) {
    const hex = readToken(name);
    const r = contrast(hex, steep);
    assert.ok(r >= 4.5, `${name} (${hex}) on steep (${steep}) = ${r.toFixed(2)}:1 < 4.5`);
  }
});
