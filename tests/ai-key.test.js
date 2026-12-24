// Admin → Integrations: Claude API key. A local stand-in for the Claude API checks the key, so no real calls are made.
process.env.DATABASE_FILE = ':memory:';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { openDb } from '../server/db.js';
import { createApp } from '../server/index.js';
import { hashPassword, totp } from '../server/auth.js';
import { setAnthropicKey } from '../server/integrations/anthropicKey.js';

const GOOD = 'sk-ant-api03-test-key-ABCDEFGHIJKLMNOPQRSTUVWXYZ';
let server, fake, base, db;
const seenKeys = [];
class Client {
  cookie = '';
  async req(method, path, body) {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'bifa', ...(this.cookie ? { Cookie: this.cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) this.cookie = sc.split(';')[0];
    return { status: r.status, body: await r.json().catch(() => null) };
  }
}
before(async () => {
  delete process.env.ANTHROPIC_API_KEY; delete process.env.ANTHROPIC_AUTH_TOKEN;
  fake = http.createServer((req, res) => {
    const key = req.headers['x-api-key'] || String(req.headers.authorization || '').replace(/^Bearer /, '');
    seenKeys.push(key);
    const okKey = key === GOOD;
    res.writeHead(okKey ? 200 : 401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(okKey ? { type: 'model', id: req.url.split('/').pop(), display_name: 'Claude Opus 5.6' } : { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }));
  });
  await new Promise((r) => fake.listen(0, r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${fake.address().port}`;
  db = openDb(':memory:'); server = http.createServer(createApp(db)); await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); fake.close(); delete process.env.ANTHROPIC_BASE_URL; setAnthropicKey(null); });

test('owner pastes a Claude key in Admin → Integrations: checked, stored server-side only, turns the assistant on', async () => {
  db.prepare("INSERT INTO users(email,password_hash,display_name,role) VALUES ('owner@bifa.test',?,'Owner','super_admin')").run(hashPassword('OwnerPass123'));
  const owner = new Client(), anon = new Client();
  await owner.req('POST', '/api/auth/login', { email: 'owner@bifa.test', password: 'OwnerPass123' });
  const { secret } = (await owner.req('POST', '/api/auth/mfa/setup')).body;
  await owner.req('POST', '/api/auth/mfa/enable', { code: totp(secret) });

  assert.equal((await anon.req('PUT', '/api/admin/integrations/anthropic', { api_key: GOOD })).status, 401);
  assert.equal((await owner.req('GET', '/api/admin/integrations/anthropic')).body.configured, false);
  assert.equal((await owner.req('PUT', '/api/admin/integrations/anthropic', { api_key: 'hello' })).status, 422);
  const bad = await owner.req('PUT', '/api/admin/integrations/anthropic', { api_key: 'sk-ant-api03-wrong-key-0000000000000000000' });
  assert.equal(bad.status, 422);
  assert.match(JSON.stringify(bad.body), /not accepted/);
  assert.equal((await anon.req('GET', '/api/public/config')).body.features.assistant, false);

  const good = await owner.req('PUT', '/api/admin/integrations/anthropic', { api_key: GOOD });
  assert.equal(good.status, 200, JSON.stringify(good.body));
  assert.equal(good.body.test.model, 'claude-opus-5-6');
  assert.equal((await anon.req('GET', '/api/public/config')).body.features.assistant, true);
  assert.equal((await owner.req('POST', '/api/admin/integrations/anthropic/test')).status, 200);

  // The key never comes back out: not in settings, status, overview or the audit log.
  for (const p of ['/api/admin/integrations/anthropic', '/api/admin/settings', '/api/admin/overview']) assert.ok(!JSON.stringify((await owner.req('GET', p)).body).includes(GOOD), p);
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM audit_log').all()).includes(GOOD));
  assert.ok(seenKeys.includes(GOOD)); // the key went only to the Claude API

  // On/off switch, then remove.
  await owner.req('PUT', '/api/admin/settings', { 'assistant.enabled': false });
  assert.equal((await anon.req('GET', '/api/public/config')).body.features.assistant, false);
  await owner.req('PUT', '/api/admin/settings', { 'assistant.enabled': true });
  await owner.req('PUT', '/api/admin/integrations/anthropic', {});
  assert.equal((await anon.req('GET', '/api/public/config')).body.features.assistant, false);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM settings WHERE key='secret.anthropic_key'").get().n, 0);
});
