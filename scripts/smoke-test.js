// Tests the server without any outside network: starts a fake AI upstream and the real server.
const http = require('http'), { spawn } = require('child_process'), path = require('path');
const root = path.join(__dirname, '..');
function req(port, method, p, body) {
  return new Promise((res, rej) => {
    const r = http.request({ port, method, path: p, headers: body ? { 'content-type': 'application/json' } : {} }, x => { let d = ''; x.on('data', c => d += c); x.on('end', () => res({ status: x.statusCode, body: d })); });
    r.on('error', rej); if (body) r.write(body); r.end();
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
(async () => {
  let seen = null;
  const up = http.createServer((q, s) => { let d = ''; q.on('data', c => d += c); q.on('end', () => { seen = { headers: q.headers, body: JSON.parse(d) }; s.setHeader('content-type', 'application/json'); s.end(JSON.stringify({ content: [{ type: 'text', text: '{"ok":true}' }] })); }); }).listen(8911);
  const mk = (port, env) => spawn(process.execPath, ['server.js'], { cwd: root, env: Object.assign({}, process.env, { PORT: String(port) }, env), stdio: 'ignore' });
  const a = mk(8912, { ANTHROPIC_API_KEY: '', ANTHROPIC_API_URL: '' });
  const b = mk(8913, { ANTHROPIC_API_KEY: 'test-key', ANTHROPIC_API_URL: 'http://localhost:8911/v1/messages', IP_PER_MIN: '3' });
  await wait(900);
  try {
    ok('no key: health says ai=false', JSON.parse((await req(8912, 'GET', '/api/health')).body).ai === false);
    ok('no key: /api/llm refuses with 503', (await req(8912, 'POST', '/api/llm', '{"prompt":"x"}')).status === 503);
    ok('serves index.html', (await req(8912, 'GET', '/')).body.includes('Azure Interview Coach'));
    ok('serves director.js', (await req(8912, 'GET', '/js/director.js')).status === 200);
    ok('does not serve server.js', (await req(8912, 'GET', '/server.js')).status === 404);
    ok('blocks path traversal', [(await req(8912, 'GET', '/%2e%2e/server.js')).status, (await req(8912, 'GET', '/../server.js')).status].every(s => s === 403 || s === 404));
    ok('key: health says ai=true', JSON.parse((await req(8913, 'GET', '/api/health')).body).ai === true);
    const r = await req(8913, 'POST', '/api/llm', JSON.stringify({ prompt: 'hello', tier: 'quick' }));
    ok('key: llm returns text', r.status === 200 && JSON.parse(r.body).text === '{"ok":true}');
    ok('key: upstream got key, version, model and system prompt', seen && seen.headers['x-api-key'] === 'test-key' && seen.headers['anthropic-version'] === '2023-06-01' && seen.body.model === 'claude-haiku-5-5' && /interview/i.test(seen.body.system));
    ok('rejects empty prompt', (await req(8913, 'POST', '/api/llm', '{"prompt":""}')).status === 400);
    ok('rejects oversized prompt', (await req(8913, 'POST', '/api/llm', JSON.stringify({ prompt: 'x'.repeat(15000) }))).status === 400);
    ok('rate limit returns 429', (await req(8913, 'POST', '/api/llm', '{"prompt":"again"}')).status === 429);
    ok('GET on /api/llm is 405', (await req(8913, 'GET', '/api/llm')).status === 405);
  } finally { a.kill(); b.kill(); up.close(); }
  console.log(fails ? fails + ' test(s) failed' : 'All server tests passed');
  process.exit(fails ? 1 : 0);
})();
