process.env.DATABASE_FILE = ':memory:';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { openDb } from '../server/db.js';
import { createApp } from '../server/index.js';
import { setAssistantClient, knowledgePack, cleanHistory } from '../server/services/assistant.js';

let server, base, db;
const call = async (method, path, body) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'bifa' }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json() };
};
before(async () => { db = openDb(':memory:'); server = http.createServer(createApp(db)); await new Promise((r) => server.listen(0, r)); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); delete process.env.ANTHROPIC_API_KEY; });

test('assistant is hidden and refuses without a server-side API key', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  assert.equal((await call('GET', '/api/public/config')).body.features.assistant, false);
  assert.equal((await call('POST', '/api/public/assistant', { messages: [{ role: 'user', content: 'hi' }] })).status, 503);
});

test('knowledge pack: English site content, no Arabic duplicates, no hidden donation data', () => {
  const k = knowledgePack(db);
  assert.ok(k.includes('Salem'));
  assert.ok(!k.includes('"amounts_aed"') && !k.includes('"causes"'));
  assert.ok(!/"[a-z_]*_ar":/.test(k));
});

test('history validation', () => {
  assert.equal(cleanHistory([{ role: 'assistant', content: 'x' }]), null);
  assert.equal(cleanHistory([{ role: 'user', content: 5 }]), null);
  assert.deepEqual(cleanHistory([{ role: 'assistant', content: 'hello' }, { role: 'user', content: ' hi ' }]), [{ role: 'user', content: 'hi' }]);
});

test('tool loop: model calls the news tool, gets real published articles, answers; prompt is cached', async () => {
  process.env.ANTHROPIC_API_KEY = 'test-key-not-real';
  const seen = [];
  setAssistantClient(() => ({ beta: { messages: { create: async (req) => {
    seen.push(structuredClone(req));
    if (seen.length === 1) return { stop_reason: 'tool_use', model: req.model, content: [{ type: 'tool_use', id: 't1', name: 'news', input: { query: 'India chapter' } }] };
    const result = JSON.parse(req.messages.at(-1).content[0].content);
    return { stop_reason: 'end_turn', model: req.model, content: [{ type: 'text', text: `Found: ${result[0].title} ${result[0].link}` }] };
  } } } }));
  assert.equal((await call('GET', '/api/public/config')).body.features.assistant, true);
  const r = await call('POST', '/api/public/assistant', { lang: 'ru', messages: [{ role: 'user', content: 'Any news about India?' }] });
  assert.equal(r.status, 200);
  assert.match(r.body.reply, /BIFA announces its India chapter \/news\/bifa-announces-india-chapter/);
  const first = seen[0];
  assert.equal(first.model, 'claude-opus-5-6');
  assert.equal(first.system.at(-1).cache_control.type, 'ephemeral');
  assert.match(first.messages.at(-1).content, /Russian/);
  assert.equal(first.messages.at(-1).role, 'system');
  // The tool round is appended unchanged, with all results in one user message.
  assert.equal(seen[1].messages.at(-2).role, 'assistant');
  assert.equal(seen[1].messages.at(-1).content[0].type, 'tool_result');
  // Same knowledge prefix on every request → cache hits.
  assert.equal(JSON.stringify(seen[0].system), JSON.stringify(seen[1].system));
});

test('assistant errors are reported without leaking details; refusal gets a polite reply', async () => {
  setAssistantClient(() => ({ beta: { messages: { create: async () => ({ stop_reason: 'refusal', content: [] }) } } }));
  const r = await call('POST', '/api/public/assistant', { messages: [{ role: 'user', content: 'x' }] });
  assert.equal(r.status, 200);
  assert.match(r.body.reply, /contact/);
  setAssistantClient(() => ({ beta: { messages: { create: async () => { throw new Error('secret upstream detail'); } } } }));
  const e = await call('POST', '/api/public/assistant', { messages: [{ role: 'user', content: 'x' }] });
  assert.equal(e.status, 502);
  assert.ok(!JSON.stringify(e.body).includes('secret'));
});
