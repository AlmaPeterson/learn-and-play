// Runs the app in a real browser (needs chromium), for scripts/check-reading.js.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

// From the first screen to the home screen, as someone new.
export async function newPlayer(b, name) {
  await b.until(`!!document.querySelector('.child-card.add')`, 'it asks who is playing');
  await b.press('.child-card.add');
  await b.run(`document.getElementById('new-name').value = ${JSON.stringify(name)}`);
  await b.press('.new-player .big');
  await b.until(`!document.getElementById('home').hidden`, `${name} can pick a game`);
}

export async function openBrowser(name, home, debug) {
  const profile = mkdtempSync(join(tmpdir(), 'learn-and-play-'));
  const browser = spawn('chromium', ['--headless=new', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', `--remote-debugging-port=${debug}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  let tabs;
  for (let i = 0; i < 50 && !tabs; i++) tabs = await fetch(`http://127.0.0.1:${debug}/json`).then((r) => r.json()).catch(() => sleep(200));
  const socket = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => { socket.onopen = r; });
  const waiting = new Map(), errors = [];
  let id = 0;
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) return waiting.get(m.id)?.(m.result);
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`${m.params.entry.text} ${m.params.entry.url}`);
  };
  const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); socket.send(JSON.stringify({ id, method, params })); });
  for (const part of ['Page', 'Runtime', 'Log']) await send(`${part}.enable`);
  const run = async (code) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true, userGesture: true });
    if (exceptionDetails) throw new Error(`${exceptionDetails.exception?.description} in ${code}`);
    return result.value;
  };
  return {
    errors, run,
    size: (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true }),
    open: async () => { await send('Page.navigate', { url: home }); await sleep(400); },
    press: (what) => run(`(() => { const el = document.querySelector(${JSON.stringify(what)}); if (!el || el.closest('[hidden]')) throw new Error('not there: ${what.replace(/'/g, '"')}'); el.click(); })()`),
    mouse: async (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }),
    // type: touchStart, touchMove or touchEnd. points: every finger still down, as { x, y, id }.
    touch: (type, points = []) => send('Input.dispatchTouchEvent', { type, touchPoints: points }),
    until: async (code, what, tries = 80) => {
      for (let i = 0; i < tries; i++) { if (await run(code).catch(() => false)) return console.log(`✓ ${name}: ${what}`); await sleep(100); }
      throw new Error(`Did not happen: ${what}. The page says: ${await run('document.body.innerText')}`);
    },
    picture: async (file) => writeFileSync(file, Buffer.from((await send('Page.captureScreenshot')).data, 'base64')),
    close: async () => {
      const gone = new Promise((r) => { browser.on('exit', r); });
      browser.kill();
      await Promise.race([gone, sleep(3000)]);
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
