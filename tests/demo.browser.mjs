// Opens the demo in Chrome, four states at once: no shader error, visible change where it is meant, cost printed. Needs playwright-core and Chrome.
//   PLAYWRIGHT=<dir with node_modules> [THREE_DIR=<local three package, instead of the CDN>] [OUT=<dir for stills>] node tests/demo.browser.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const { chromium } = createRequire(join(process.env.PLAYWRIGHT ?? root, 'x.js'))('playwright-core');
const type = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer(async (q, r) => {
  const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname));
  try { r.writeHead(200, { 'content-type': type[extname(path)] ?? 'application/octet-stream' }).end(await readFile(join(root, path))); } catch { r.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const base = `http://127.0.0.1:${server.address().port}/examples/index.html`;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
if (process.env.OUT) await mkdir(process.env.OUT, { recursive: true });
let failed = false;
const shoot = async (name, q) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' || /shader error|INVALID_/i.test(m.text())) errors.push(m.text().slice(0, 600)); });
  if (process.env.THREE_DIR) await page.route('https://unpkg.com/three@*/**', async (r) => r.fulfill({ contentType: 'text/javascript', body: await readFile(join(process.env.THREE_DIR, new URL(r.request().url()).pathname.replace(/^\/three@[^/]+/, ''))) }));
  await page.goto(`${base}?ui=0&still=1&${q}`);
  await page.waitForFunction(() => window.demo, null, { timeout: 40000 }).catch(() => errors.push('the demo did not start'));
  const png = await page.screenshot(process.env.OUT ? { path: join(process.env.OUT, `${name}.png`) } : {});
  const info = errors.length ? null : await page.evaluate(() => ({ late: window.demo.late().length, gl: window.demo.error() }));
  if (errors.length || info.gl || info.late) failed = true;
  console.log(name, errors.length ? errors : JSON.stringify(info));
  return { page, png };
};
const shots = await Promise.all([['off', 'leaves=0&rooms=0&camera=0'], ['leaves', 'leaves=1&rooms=0&camera=0'], ['rooms', 'leaves=0&rooms=1&camera=0'], ['all', 'leaves=1&rooms=1&camera=1']].map((a) => shoot(...a)));
for (const i of [1, 2, 3]) if (shots[0].png.equals(shots[i].png)) { failed = true; console.log('state', i, 'changes nothing'); }
// cost: one page alone on the GPU, the states in turn, twice (a drift of the machine then shows as a difference between equal states)
await Promise.all(shots.slice(1).map((s) => s.page.close()));
if (!failed) for (const name of ['off', 'leaves', 'rooms', 'all', 'off', 'leaves', 'rooms', 'all']) console.log('cost', name, JSON.stringify(await shots[0].page.evaluate((n) => window.demo.cost(n), name)));
await browser.close(); server.close();
console.log(failed ? 'DEMO-FAIL' : 'DEMO-OK'); process.exit(failed ? 1 : 0);
