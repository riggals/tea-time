import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const rootDir = path.resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const outIdx = args.indexOf("--output-dir");
const outDir = path.resolve(rootDir, outIdx !== -1 && args[outIdx + 1] ? args[outIdx + 1] : "dist");
const publicDir = path.join(rootDir, "public");

// Clean previous export directory cleanly
fs.rmSync(outDir, { recursive: true, force: true });

console.log(`[build-web] Exporting Expo web bundle to ${outDir} (EXPO_BASE_URL="${process.env.EXPO_BASE_URL || ""}")`);
const res = spawnSync("npx", ["expo", "export", "--platform", "web", "--clear", "--output-dir", outDir], {
  cwd: rootDir,
  stdio: "inherit",
  env: process.env,
  shell: process.platform === "win32",
});
if (res.status !== 0) {
  process.exit(res.status || 1);
}

// Compute a unique cache version hash from the exported bundle files
const hash = crypto.createHash("sha256");
function hashDir(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) hashDir(full);
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".css") || entry.name === "index.html") {
      hash.update(entry.name);
      hash.update(fs.readFileSync(full));
    }
  }
}
hashDir(outDir);
const cacheVersion = hash.digest("hex").slice(0, 12);

// Copy public/ assets into outDir and stamp sw.js cache version
if (fs.existsSync(publicDir)) {
  for (const entry of fs.readdirSync(publicDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const src = path.join(publicDir, entry.name);
    const dst = path.join(outDir, entry.name);
    if (entry.name === "sw.js") {
      const swSrc = fs.readFileSync(src, "utf8").replaceAll("__CACHE_VERSION__", cacheVersion);
      fs.writeFileSync(dst, swSrc, "utf8");
    } else {
      fs.copyFileSync(src, dst);
    }
  }
}

// Ensure GitHub Pages serves underscore directories (_expo/static/...)
fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");

// Patch index.html with iPhone Home Screen PWA meta tags, manifest, icons, and mobile CSS
const htmlPath = path.join(outDir, "index.html");
if (!fs.existsSync(htmlPath)) {
  throw new Error(`Missing index.html at ${htmlPath}`);
}
let html = fs.readFileSync(htmlPath, "utf8");

// Ensure viewport includes viewport-fit=cover
const viewportTag =
  '<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover" />';
if (/<meta\s+name="viewport"[^>]*>/i.test(html)) {
  html = html.replace(/<meta\s+name="viewport"[^>]*>/i, viewportTag);
} else {
  html = html.replace("</head>", `  ${viewportTag}\n</head>`);
}

// Remove any stale manifest / apple-touch-icon tags before adding canonical relative ones
html = html.replace(/<link\s+rel="(?:manifest|apple-touch-icon)"[^>]*>\s*/gi, "");

const pwaHead = [
  '  <meta name="theme-color" content="#FFF8E8" />',
  '  <meta name="apple-mobile-web-app-capable" content="yes" />',
  '  <meta name="mobile-web-app-capable" content="yes" />',
  '  <meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  '  <meta name="apple-mobile-web-app-title" content="TEA Time" />',
  '  <link rel="apple-touch-icon" href="./apple-touch-icon.png" />',
  '  <link rel="manifest" href="./manifest.webmanifest" />',
  '  <style id="tea-time-pwa-css">',
  '    html, body, #root { height: 100%; margin: 0; padding: 0; background-color: #FFF8E8; overflow: hidden; }',
  '    body { -webkit-tap-highlight-color: transparent; overscroll-behavior-y: none; }',
  '    input, textarea, select { font-size: max(16px, 1em) !important; }',
  '    /* iOS 26/27 draw a scroll-edge blur over the top of installed Home Screen web apps,',
  '       reaching ~35-40pt below the status bar even with status-bar-style "default".',
  '       WebKit skips that blur when the element under the top edge is position:fixed/sticky,',
  '       nearly full width and has a background. The app header is a plain flex child, so this',
  '       invisible fixed strip stands in for it. background-clip:text keeps it from painting;',
  '       even if unsupported it only paints the same #FFF8E8 as the page. No taps captured. */',
  '    .tea-ios-edge-strip { display: none; }',
  '    @supports (-webkit-touch-callout: none) {',
  '      @media (display-mode: standalone), (display-mode: fullscreen) {',
  '        .tea-ios-edge-strip {',
  '          display: block;',
  '          position: fixed;',
  '          top: 0;',
  '          left: 0;',
  '          right: 0;',
  '          height: max(env(safe-area-inset-top, 0px), 12px);',
  '          background-color: #FFF8E8;',
  '          -webkit-background-clip: text;',
  '          background-clip: text;',
  '          pointer-events: none;',
  '          z-index: 20;',
  '        }',
  '      }',
  '    }',
  '  </style>',
].join("\n");

html = html.replace("</head>", `${pwaHead}\n</head>`);

// Guarantee title matches app name
if (/<title>.*<\/title>/i.test(html)) {
  html = html.replace(/<title>.*<\/title>/i, "<title>TEA Time</title>");
}

if (!html.includes('class="tea-ios-edge-strip"')) {
  html = html.replace('<div id="root"></div>', '<div id="root"></div>\n  <div class="tea-ios-edge-strip" aria-hidden="true"></div>');
}
fs.writeFileSync(htmlPath, html, "utf8");
console.log(`[build-web] Done. Cache version: ${cacheVersion}, .nojekyll created, PWA meta injected.`);
