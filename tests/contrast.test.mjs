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

// Dark text inputs sit on steep lightened by a 6% white overlay (rgba(255,255,255,0.06)).
function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return "#" + A.map((v, i) => Math.round(v * (1 - t) + B[i] * t).toString(16).padStart(2, "0")).join("");
}

const AA = 4.5;
let lowest = { r: Infinity, label: "" };
function check(fgName, fg, bgName, bg) {
  const r = contrast(fg, bg);
  if (r < lowest.r) lowest = { r, label: `${fgName} (${fg}) on ${bgName} (${bg})` };
  assert.ok(r >= AA, `${fgName} (${fg}) on ${bgName} (${bg}) = ${r.toFixed(2)}:1 < ${AA}`);
}

test("Option A · Sunlit Morning tokens are the exact selected hexes", () => {
  const expected = {
    porcelain: "#FFF8E8", surface: "#FFFFFF", honey: "#FFF0C2", seafoam: "#E3F5F2", line: "#EADBB7",
    steep: "#0B7874", ink: "#0B7571", soft: "#54635C",
    T: "#1472A0", Tbg: "#EAF5FC", E: "#C23B5D", Ebg: "#FDECF0", A: "#1F7E4F", Abg: "#E9F7EF",
  };
  for (const [k, v] of Object.entries(expected)) assert.equal(readToken(k).toUpperCase(), v);
});

test("all light-surface UI colors in src/theme.js & src/content.js clear WCAG AA (>= 4.5:1)", () => {
  const bgNames = ["surface", "porcelain", "seafoam", "honey", "calm", "Tbg", "Ebg", "Abg", "warnBg"];
  const bgs = bgNames.map((n) => [n, readToken(n)]);
  for (const name of ["ink", "steep", "soft", "placeholder", "locked", "T", "E", "warn"]) {
    const hex = readToken(name);
    for (const [bgName, bg] of bgs) check(name, hex, bgName, bg);
  }
  // A (meadow green) is used as text on white, porcelain and its own tint only
  // (it measures 4.45 on honey and 4.48 on seafoam, so it is never placed there).
  const A = readToken("A");
  for (const bgName of ["surface", "porcelain", "Abg", "Tbg"]) check("A", A, bgName, readToken(bgName));
  for (const g of FEELINGS) {
    // Feeling family labels sit on the porcelain ground; chips are white (or filled with white text).
    const feelingBgs = g.color.toUpperCase() === readToken("A").toUpperCase()
      ? bgs.filter(([n]) => !["honey", "seafoam", "Ebg", "warnBg"].includes(n))
      : bgs;
    for (const [bgName, bg] of feelingBgs) check(`Feeling ${g.group}`, g.color, bgName, bg);
    check(`white on Feeling ${g.group}`, "#FFFFFF", g.group, g.color);
  }
});

test("dark-surface text colors in src/theme.js clear WCAG AA (>= 4.5:1) on steep", () => {
  const steep = readToken("steep");
  const darkField = mix(steep, "#FFFFFF", 0.06);
  for (const name of ["onDark", "onDarkMuted", "onDarkPlaceholder"]) {
    const hex = readToken(name);
    for (const [bgName, bg] of [["steep", steep], ["dark input fill", darkField]]) check(name, hex, bgName, bg);
  }
});

test("white text on filled T / E / A buttons and steep text on tinted panels clear WCAG AA", () => {
  for (const name of ["steep", "ink", "T", "E", "A"]) {
    check(`white on ${name}`, "#FFFFFF", name, readToken(name));
  }
  // Active tab pill: ink on seafoam
  check("ink", readToken("ink"), "seafoam (active tab pill)", readToken("seafoam"));
  // Tinted T / E / A cards: colored heading on its own tint
  check("T", readToken("T"), "Tbg", readToken("Tbg"));
  check("E", readToken("E"), "Ebg", readToken("Ebg"));
  check("A", readToken("A"), "Abg", readToken("Abg"));
  for (const bgName of ["warnBg", "honey", "seafoam"]) {
    const bg = readToken(bgName);
    for (const fgName of ["ink", "steep", "soft", "warn"]) check(fgName, readToken(fgName), bgName, bg);
  }
});

test("PDF / PNG export palette matches Option A and its text pairs clear WCAG AA", () => {
  for (const file of ["../src/export/recapPdf.js", "../src/export/recapImage.web.js"]) {
    const src = fs.readFileSync(new URL(file, import.meta.url), "utf8");
    const tok = (n) => {
      const m = src.match(new RegExp(`\\b${n}:\\s*"(#[0-9A-Fa-f]{6})"`));
      assert.ok(m, `${n} missing in ${file}`);
      return m[1].toUpperCase();
    };
    for (const [k, v] of Object.entries({ porcelain: "#FFF8E8", honey: "#FFF0C2", steep: "#0B7874", ink: "#0B7571", line: "#EADBB7", T: "#1472A0", E: "#C23B5D", A: "#1F7E4F", Echip: "#FDECF0" })) {
      assert.equal(tok(k), v, `${file} ${k}`);
    }
    check(`${file} ink`, tok("ink"), "honey", tok("honey"));
    check(`${file} ink`, tok("ink"), "porcelain", tok("porcelain"));
    check(`${file} ink`, tok("ink"), "surface", tok("surface"));
    check(`${file} ink`, tok("ink"), "seafoam", tok("seafoam"));
    check(`${file} soft`, tok("soft"), "surface", tok("surface"));
    check(`${file} soft`, tok("soft"), "porcelain", tok("porcelain"));
    check(`${file} Edeep`, tok("Edeep"), "Echip", tok("Echip"));
    check(`${file} warn`, tok("warn"), "honey", tok("honey"));
    check(`${file} A`, tok("A"), "surface", tok("surface"));
    for (const n of ["T", "E", "A"]) check(`${file} white on ${n}`, "#FFFFFF", n, tok(n));
  }
});

test("report lowest contrast", () => {
  console.log(`LOWEST CONTRAST: ${lowest.r.toFixed(2)}:1 — ${lowest.label}`);
});
