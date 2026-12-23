// Real-time fan-out over WebSockets. Channels: match:<id>, division:<id>, tournament:<id>,
// stream:<id>, news, user:<id> (private, bound to the authenticated socket only).
// For horizontal scaling, replace the in-process Map with Redis pub/sub (same publish() API).
import { WebSocketServer } from 'ws';
import { parseCookies, userFromToken } from './auth.js';

const channels = new Map(); // channel -> Set<ws>
let wss;

export function attachRealtime(server, db) {
  wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });
  wss.on('connection', (ws, req) => {
    const url = new URL(req.url, 'http://x');
    const token = url.searchParams.get('token') || parseCookies(req.headers.cookie).bp_session;
    const user = userFromToken(db, token);
    ws.subs = new Set();
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });
    if (user) join(ws, `user:${user.id}`);
    ws.on('message', (raw) => {
      let msg;
      try { msg = JSON.parse(raw); } catch { return; }
      if (msg.sub && /^(match|division|tournament|stream):\d+$|^news$|^live$/.test(msg.sub) && ws.subs.size < 50) join(ws, msg.sub);
      if (msg.unsub) leave(ws, msg.unsub);
    });
    ws.on('close', () => { for (const c of ws.subs) leave(ws, c); });
    ws.send(JSON.stringify({ type: 'hello', user: user ? user.id : null }));
  });
  const iv = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);
  wss.on('close', () => clearInterval(iv));
  return wss;
}

function join(ws, ch) {
  if (!channels.has(ch)) channels.set(ch, new Set());
  channels.get(ch).add(ws);
  ws.subs.add(ch);
}
function leave(ws, ch) {
  channels.get(ch)?.delete(ws);
  ws.subs.delete(ch);
  if (channels.get(ch)?.size === 0) channels.delete(ch);
}

export function publish(channel, type, data) {
  const set = channels.get(channel);
  if (!set) return 0;
  const msg = JSON.stringify({ channel, type, data, ts: Date.now() });
  for (const ws of set) if (ws.readyState === 1) ws.send(msg);
  return set.size;
}
