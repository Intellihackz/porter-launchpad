import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, '.brand-render');
const publicDir = path.join(root, 'public');
const brandDir = path.join(publicDir, 'brand');

const sans = pathToFileURL(path.join(publicDir, 'fonts/geist-sans-400_500-normal.woff2')).href;
const mono = pathToFileURL(path.join(publicDir, 'fonts/geist-mono-400_600-normal.woff2')).href;

function triangle(x, y, width) {
  const height = width * (20 / 22);
  const apexX = (x + width / 2).toFixed(2);
  const apexY = y.toFixed(2);
  const baseY = (y + height).toFixed(2);
  const left = x.toFixed(2);
  const right = (x + width).toFixed(2);
  return `<path d="M${apexX} ${apexY}L${right} ${baseY}H${left}Z" fill="currentColor"/>`;
}

const css = `
  @font-face {
    font-family: "Geist Sans";
    src: url("${sans}") format("woff2");
    font-weight: 400 500;
    font-style: normal;
    font-display: block;
  }
  @font-face {
    font-family: "Geist Mono";
    src: url("${mono}") format("woff2");
    font-weight: 400 600;
    font-style: normal;
    font-display: block;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; background: #111; }
  body { display: flex; flex-direction: column; gap: 24px; padding: 24px; }
  .art {
    position: relative;
    overflow: hidden;
    background: #fafafa;
    color: #171717;
    font-family: "Geist Sans", sans-serif;
    font-weight: 400;
  }
  .lockup {
    display: flex;
    align-items: center;
    gap: 12px;
    color: #171717;
  }
  .lockup span {
    font-size: 28px;
    letter-spacing: -0.06em;
    line-height: 1;
  }
  .eyebrow, .label {
    margin: 0;
    font-family: "Geist Mono", monospace;
    font-size: 13px;
    font-weight: 400;
    letter-spacing: 0.08em;
    line-height: 1.4;
    text-transform: uppercase;
  }
  .title {
    margin: 0;
    font-weight: 450;
    letter-spacing: -0.06em;
    line-height: 0.92;
  }
  .title span { display: block; }
  .summary {
    margin: 0;
    color: #4d4d4d;
    font-size: 22px;
    line-height: 1.45;
  }
  .facts {
    display: flex;
    gap: 28px;
  }
  .facts p { margin: 4px 0 0; color: #4d4d4d; font-size: 15px; line-height: 1.4; letter-spacing: 0; text-transform: none; font-family: "Geist Sans", sans-serif; }
  .mark { color: #171717; display: block; }
`;

const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><style>${css}</style></head>
<body>
  <section id="logo" class="art" style="width:1024px;height:1024px;display:grid;place-items:center;">
    <svg class="mark" width="560" height="510" viewBox="0 0 22 20" aria-hidden="true">${triangle(0, 0, 22)}</svg>
  </section>

  <section id="touch" class="art" style="width:180px;height:180px;display:grid;place-items:center;">
    <svg class="mark" width="96" height="88" viewBox="0 0 22 20" aria-hidden="true">${triangle(0, 0, 22)}</svg>
  </section>

  <section id="wordmark" class="art" style="width:440px;height:140px;display:flex;align-items:center;padding:0 40px;background:#fafafa;">
    <div class="lockup">
      <svg class="mark" width="56" height="51" viewBox="0 0 22 20">${triangle(0, 0, 22)}</svg>
      <span style="font-size:64px;">Porter</span>
    </div>
  </section>

  <section id="og" class="art" style="width:1200px;height:630px;display:flex;flex-direction:column;padding:44px 64px 36px;">
    <div class="lockup">
      <svg class="mark" width="22" height="20" viewBox="0 0 22 20">${triangle(0, 0, 22)}</svg>
      <span style="font-size:22px;">Porter</span>
    </div>
    <div style="flex:1;display:grid;grid-template-columns:minmax(0,1fr) 220px;align-items:center;gap:48px;margin-top:36px;">
      <div>
        <p class="eyebrow" style="padding-bottom:12px;border-bottom:1px solid #ebebeb;margin-bottom:22px;">ML-DSA-65 · NIST FIPS 204</p>
        <h1 class="title" style="font-size:68px;">
          <span>Post-quantum</span>
          <span>cryptography for</span>
          <span>Solana launches</span>
        </h1>
      </div>
      <svg class="mark" width="220" height="200" viewBox="0 0 22 20">${triangle(0, 0, 22)}</svg>
    </div>
    <div class="facts" style="padding-top:16px;border-top:1px solid #ebebeb;margin-top:28px;">
      <div><p class="label">Available now</p><p>Launch and trade on Solana.</p></div>
      <div><p class="label">PQ launch attestation</p><p>Wallet-bound intent and signed receipt.</p></div>
    </div>
  </section>

  <section id="banner" class="art" style="width:1500px;height:500px;">
    <div style="position:absolute;top:40px;left:56px;" class="lockup">
      <svg class="mark" width="20" height="18" viewBox="0 0 22 20">${triangle(0, 0, 22)}</svg>
      <span style="font-size:20px;">Porter</span>
    </div>
    <div style="position:absolute;left:56px;top:118px;width:980px;">
      <p class="eyebrow" style="margin-bottom:18px;">ML-DSA-65 · NIST FIPS 204</p>
      <h1 class="title" style="font-size:72px;">
        <span>Post-quantum cryptography</span>
        <span>for Solana token launches</span>
      </h1>
      <p class="summary" style="margin-top:22px;font-size:20px;">A cryptographically signed record of what launched and who authorized it.</p>
    </div>
    <svg class="mark" width="210" height="191" viewBox="0 0 22 20" style="position:absolute;right:80px;top:150px;">${triangle(0, 0, 22)}</svg>
  </section>

  <section id="square" class="art" style="width:1200px;height:1200px;">
    <div style="position:absolute;top:72px;left:80px;" class="lockup">
      <svg class="mark" width="28" height="26" viewBox="0 0 22 20">${triangle(0, 0, 22)}</svg>
      <span style="font-size:28px;">Porter</span>
    </div>
    <p class="eyebrow" style="position:absolute;left:80px;top:168px;">ML-DSA-65 · NIST FIPS 204</p>
    <h1 class="title" style="position:absolute;left:80px;top:230px;font-size:108px;width:900px;">
      <span>Post-quantum</span>
      <span>token launches</span>
      <span>on Solana</span>
    </h1>
    <div style="position:absolute;left:80px;top:640px;max-width:720px;">
      <p class="summary" style="font-size:28px;">ML-DSA-65 signed records of what launched and who authorized it.</p>
      <p class="summary" style="margin-top:8px;font-size:28px;">Wallet-bound launch intents and receipts.</p>
    </div>
    <svg class="mark" width="360" height="328" viewBox="0 0 22 20" style="position:absolute;right:88px;bottom:88px;">${triangle(0, 0, 22)}</svg>
  </section>

  <section id="guidelines" style="width:1680px;height:1120px;background:#141414;padding:28px;display:grid;grid-template-columns:1.1fr 1fr 1fr;grid-template-rows:1.15fr 0.85fr;gap:16px;">
    <div class="art" style="display:grid;place-items:center;">
      <svg class="mark" width="280" height="255" viewBox="0 0 22 20">${triangle(0, 0, 22)}</svg>
    </div>
    <div class="art" style="padding:36px;display:flex;flex-direction:column;justify-content:space-between;">
      <p class="label">Wordmark</p>
      <div class="lockup">
        <svg class="mark" width="48" height="44" viewBox="0 0 22 20">${triangle(0, 0, 22)}</svg>
        <span style="font-size:64px;">Porter</span>
      </div>
      <p class="summary" style="font-size:16px;max-width:28rem;">A black triangle on white paper. The mark is the geometry. The name sits beside it.</p>
    </div>
    <div class="art" style="padding:36px;display:flex;flex-direction:column;justify-content:space-between;background:#171717;color:#fafafa;">
      <p class="label" style="color:#fafafa;">On ink</p>
      <div class="lockup" style="color:#fafafa;">
        <svg width="48" height="44" viewBox="0 0 22 20" style="color:#fafafa;">${triangle(0, 0, 22)}</svg>
        <span style="font-size:64px;color:#fafafa;">Porter</span>
      </div>
      <p style="margin:0;color:#c9c9c9;font-size:16px;line-height:1.45;">Inverse only when the surface is ink. Do not recolor the mark.</p>
    </div>
    <div class="art" style="padding:28px 32px;">
      <p class="label">Color</p>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px 16px;margin-top:22px;">
        ${[
          ['#fafafa', 'Paper', '#fafafa'],
          ['#ffffff', 'Surface', '#ffffff'],
          ['#ebebeb', 'Line', '#ebebeb'],
          ['#171717', 'Ink', '#171717'],
          ['#4d4d4d', 'Support', '#4d4d4d'],
          ['#297a3a', 'Signal', '#297a3a'],
        ]
          .map(
            ([fill, name, hex]) => `<div>
              <div style="height:36px;background:${fill};border:1px solid #171717;border-radius:6px;"></div>
              <div class="label" style="margin-top:8px;font-size:11px;">${name}</div>
              <div style="margin-top:2px;font-family:'Geist Mono',monospace;font-size:12px;color:#4d4d4d;">${hex}</div>
            </div>`,
          )
          .join('')}
      </div>
    </div>
    <div class="art" style="padding:28px 32px;display:flex;flex-direction:column;justify-content:space-between;">
      <p class="label">Geist Sans · Geist Mono</p>
      <div>
        <div style="font-size:64px;letter-spacing:-0.06em;line-height:0.9;font-weight:450;">Aa</div>
        <div style="margin-top:10px;font-family:'Geist Mono',monospace;font-size:22px;letter-spacing:0.04em;">0123456789</div>
      </div>
      <p class="summary" style="font-size:15px;">Regular weight. Tight tracking on display. Mono for labels only.</p>
    </div>
    <div class="art" style="padding:28px 32px;display:flex;flex-direction:column;justify-content:space-between;">
      <p class="label">Voice</p>
      <h2 class="title" style="font-size:42px;max-width:12ch;">Post-quantum cryptography for Solana token launches</h2>
      <p class="summary" style="font-size:15px;">ML-DSA-65 signs wallet-bound launch intents and receipts.</p>
    </div>
  </section>
</body>
</html>`;

await mkdir(outDir, { recursive: true });
await mkdir(brandDir, { recursive: true });
const htmlPath = path.join(outDir, 'board.html');
await writeFile(htmlPath, html);

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ deviceScaleFactor: 2 });
await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

const shots = [
  ['logo', path.join(brandDir, 'logo-mark.png')],
  ['touch', path.join(publicDir, 'apple-touch-icon.png')],
  ['wordmark', path.join(brandDir, 'wordmark.png')],
  ['og', path.join(publicDir, 'og.png')],
  ['og', path.join(brandDir, 'og-banner.png')],
  ['banner', path.join(publicDir, 'banner.png')],
  ['banner', path.join(brandDir, 'banner.png')],
  ['square', path.join(brandDir, 'og-square.png')],
  ['guidelines', path.join(brandDir, 'brand-guidelines.png')],
];

for (const [id, file] of shots) {
  await page.locator(`#${id}`).screenshot({ path: file });
}

await browser.close();

const mark = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <path d="M16 4.2 28.6 27.8H3.4L16 4.2Z" fill="#171717"/>
</svg>
`;

const markInverse = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <path d="M16 4.2 28.6 27.8H3.4L16 4.2Z" fill="#fafafa"/>
</svg>
`;

const sansB64 = (await readFile(path.join(publicDir, 'fonts/geist-sans-400_500-normal.woff2'))).toString('base64');
const wordmark = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 80" fill="none">
  <style>
    @font-face {
      font-family: "Geist Sans";
      src: url("data:font/woff2;base64,${sansB64}") format("woff2");
      font-weight: 400 500;
    }
    text { font-family: "Geist Sans", sans-serif; }
  </style>
  <path d="M22 14.2 40.4 48.6H3.6L22 14.2Z" fill="#171717"/>
  <text x="56" y="52" fill="#171717" font-size="40" font-weight="450" letter-spacing="-2">Porter</text>
</svg>
`;

await writeFile(path.join(publicDir, 'logo.svg'), mark);
await writeFile(path.join(publicDir, 'logo-dark.svg'), markInverse);
await writeFile(path.join(publicDir, 'wordmark.svg'), wordmark);
await writeFile(path.join(brandDir, 'logo.svg'), mark);
await writeFile(path.join(brandDir, 'logo-inverse.svg'), markInverse);

console.log('rendered brand assets');
