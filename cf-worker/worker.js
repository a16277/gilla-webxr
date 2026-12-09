// Gilla multiplayer server as a Cloudflare Worker + Durable Object.
// Always-on, free, no PC needed, served from your own domain (play.endlock.net).
// Same protocol as the game: welcome/join/leave/state/profile/ping-pong/rtc + action relay.

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const cors = { 'access-control-allow-origin': '*' };
    if (url.pathname === '/api/status') return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, 'content-type': 'application/json' } });
    if (url.pathname === '/ws') {
      const id = env.LOBBY.idFromName('global');
      return env.LOBBY.get(id).fetch(req);
    }
    return new Response('Gilla server (Cloudflare Worker) is up.', { headers: cors });
  }
};

const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' }];

export class Lobby {
  constructor(state, env) { this.state = state; this.clients = new Map(); this.nextId = 1; }

  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
    const pair = new WebSocketPair();
    const client = pair[0], server = pair[1];
    server.accept();
    const id = this.nextId++;
    const c = { id, ws: server, room: null, profile: {} };
    this.clients.set(id, c);
    server.addEventListener('message', ev => { try { this.onMessage(c, JSON.parse(ev.data)); } catch { } });
    server.addEventListener('close', () => this.onClose(c));
    server.addEventListener('error', () => this.onClose(c));
    return new Response(null, { status: 101, webSocket: client });
  }

  send(c, obj) { try { c.ws.send(JSON.stringify(obj)); } catch { } }
  roomPeers(room, exceptId) { const a = []; for (const [id, c] of this.clients) if (c.room === room && id !== exceptId) a.push(c); return a; }
  broadcast(room, obj, exceptId) { for (const c of this.roomPeers(room, exceptId)) this.send(c, obj); }
  peerInfo(c) { return Object.assign({ id: c.id }, c.profile); }
  publicRooms() {
    const counts = new Map();
    for (const c of this.clients.values()) if (c.room) counts.set(c.room, (counts.get(c.room) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }
  joinRoom(c, room) {
    room = String(room || '').slice(0, 16).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.room != null && c.room !== room) this.broadcast(c.room, { t: 'leave', id: c.id }, c.id);
    c.room = room;
    const peers = this.roomPeers(room, c.id).map(p => this.peerInfo(p));
    this.send(c, { t: 'welcome', id: c.id, room, isPublic: room === '', peers, iceServers: ICE });
    this.broadcast(room, Object.assign({ t: 'join' }, this.peerInfo(c)), c.id);
  }

  onMessage(c, m) {
    const t = m.t;
    if (t === 'hello') { c.profile = { name: m.name, color: m.color, lv: m.lv, cos: m.cos, mon: m.mon, title: m.title, morph: m.morph, inv: m.inv }; this.joinRoom(c, m.room || ''); return; }
    if (t === 'room') { this.joinRoom(c, m.room || ''); return; }
    if (t === 'ping') { this.send(c, { t: 'pong', c: m.c, online: this.clients.size, rooms: this.publicRooms(), max: 20 }); return; }
    if (t === 'rtc') { const to = this.clients.get(m.to); if (to) this.send(to, { t: 'rtc', from: c.id, data: m.data }); return; }
    if (t === 'profile') { c.profile = Object.assign({}, c.profile, { name: m.name, color: m.color, lv: m.lv, cos: m.cos, mon: m.mon, title: m.title }); }
    if (c.room == null) return;
    if (m.id === undefined) m.id = c.id;
    if (m.by === undefined) m.by = c.id;
    m.from = c.id;
    this.broadcast(c.room, m, c.id);
  }

  onClose(c) { const room = c.room; this.clients.delete(c.id); if (room != null) this.broadcast(room, { t: 'leave', id: c.id }, c.id); }
}
