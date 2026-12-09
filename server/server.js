// Gilla multiplayer server (your own). Speaks the game's WebSocket protocol:
//   client -> hello / room / profile / ping / rtc / state / <actions>
//   server -> welcome / join / leave / profile / state / pong / rtc / <relayed actions>
// It is a room relay: it gives each client an id, groups them by room, and forwards
// messages to the others in the same room. Minigames (monster, splash) elect their own
// master client by lowest id, so relaying is enough. Voice chat uses WebRTC (rtc relay).
const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' }];

const clients = new Map();           // id -> client
let nextId = 1;

const httpServer = http.createServer((req, res) => {
  res.setHeader('access-control-allow-origin', '*');
  if (req.url && req.url.startsWith('/api/status')) {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, online: clients.size }));
    return;
  }
  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end('Gilla server is up. Players online: ' + clients.size);
});

const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

const send = (c, obj) => { try { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(obj)); } catch {} };
const roomPeers = (room, exceptId) => { const a = []; for (const [id, c] of clients) if (c.room === room && id !== exceptId) a.push(c); return a; };
const broadcast = (room, obj, exceptId) => { for (const c of roomPeers(room, exceptId)) send(c, obj); };
const peerInfo = (c) => Object.assign({ id: c.id }, c.profile);

function publicRooms() {
  const counts = new Map();
  for (const c of clients.values()) if (c.room) counts.set(c.room, (counts.get(c.room) || 0) + 1);
  return [...counts.entries()].map(([code, n]) => [code, n]).sort((a, b) => b[1] - a[1]).slice(0, 3);
}

function joinRoom(c, room) {
  room = String(room || '').slice(0, 16).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (c.room != null && c.room !== room) broadcast(c.room, { t: 'leave', id: c.id }, c.id);
  c.room = room;
  const peers = roomPeers(room, c.id).map(peerInfo);
  send(c, { t: 'welcome', id: c.id, room, isPublic: room === '', peers, iceServers: ICE });
  broadcast(room, Object.assign({ t: 'join' }, peerInfo(c)), c.id);
}

wss.on('connection', (ws) => {
  const id = nextId++;
  const c = { id, ws, room: null, profile: {} };
  clients.set(id, c);

  ws.on('message', (buf) => {
    let m; try { m = JSON.parse(buf.toString()); } catch { return; }
    const t = m.t;
    if (t === 'hello') {
      c.profile = { name: m.name, color: m.color, lv: m.lv, cos: m.cos, mon: m.mon, title: m.title, morph: m.morph, inv: m.inv };
      joinRoom(c, m.room || '');
      return;
    }
    if (t === 'room') { joinRoom(c, m.room || ''); return; }
    if (t === 'ping') { send(c, { t: 'pong', c: m.c, online: clients.size, rooms: publicRooms(), max: 20 }); return; }
    if (t === 'rtc') { const to = clients.get(m.to); if (to) send(to, { t: 'rtc', from: id, data: m.data }); return; }
    if (t === 'profile') {
      c.profile = Object.assign({}, c.profile, { name: m.name, color: m.color, lv: m.lv, cos: m.cos, mon: m.mon, title: m.title });
    }
    if (c.room == null) return;
    // stamp the sender's identity without clobbering a target id the message already carries
    if (m.id === undefined) m.id = id;
    if (m.by === undefined) m.by = id;
    m.from = id;
    broadcast(c.room, m, id);
  });

  ws.on('close', () => { const room = c.room; clients.delete(id); if (room != null) broadcast(room, { t: 'leave', id }, id); });
  ws.on('error', () => {});
});

// keep-alive ping so idle sockets (and free hosts) don't drop
setInterval(() => { for (const c of clients.values()) { try { c.ws.ping(); } catch {} } }, 25000);

httpServer.listen(PORT, () => console.log('Gilla server listening on ' + PORT));
