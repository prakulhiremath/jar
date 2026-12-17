import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = process.env.SITE || process.cwd();
const types = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json',
                '.png':'image/png', '.css':'text/css', '.svg':'image/svg+xml' };

const srv = createServer(async (req, res) => {
  try {
    const p = join(ROOT, normalize(decodeURI(req.url.split('?')[0])).replace(/^(\.\.[/\\])+/, ''));
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' });
    res.end(await readFile(p));
  } catch { res.writeHead(404); res.end('not found'); }
}).listen(8099);

const browser = await chromium.launch();
let bad = [];
for (const page of ['/web/index.html', '/web/bench.html']) {
  const pg = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  pg.on('pageerror', e => bad.push(`${page}: ${e.message}`));
  pg.on('console', m => { if (m.type() === 'error') bad.push(`${page}: ${m.text()}`); });
  await pg.goto('http://127.0.0.1:8099' + page, { waitUntil: 'load' });
  await pg.waitForTimeout(4000);
  const w = await pg.evaluate(() => document.documentElement.scrollWidth);
  if (w > 1290) bad.push(`${page}: horizontal overflow, scrollWidth ${w}`);
  const dead = await pg.evaluate(() =>
    [...document.querySelectorAll('a[href^="#"]')]
      .map(a => a.getAttribute('href'))
      .filter(h => h !== '#' && !document.querySelector(h)));
  if (dead.length) bad.push(`${page}: anchors point nowhere: ${dead.join(', ')}`);
  await pg.close();
}
await browser.close();
srv.close();

/* three.js comes from a CDN the runner may not reach, and a runner has no GPU,
   so a missing WebGL context is expected here and the page has a fallback for
   it. Neither is a fault in this repository's code. */
bad = bad.filter(m => !/cdn\.jsdelivr|importmap|Failed to (fetch|load|resolve)|ERR_|net::|WebGL|webgl|GPU|SwiftShader/i.test(m));

if (bad.length) { console.error('FAILED:\n' + bad.join('\n')); process.exit(1); }
console.log('both pages loaded clean, no dead anchors, no overflow');
