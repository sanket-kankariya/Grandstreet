// Online rooms: the room owner (the Node server, or the host's browser tab in peer-to-peer games) holds the
// game state and runs the same rules engine and bots as local play. Clients send intents ({t:'act', action});
// the owner validates them with the engine and broadcasts state. Runs in Node and in browsers (Web Crypto).
import { createGame, act, tick, currentPlayer, activePlayers, player, canEndTurn, GameError, DEFAULT_SETTINGS } from './engine.js';
import { botTurnAction, botAuctionBid, botTradeResponse } from './bots.js';
import { APPEARANCE_COLOR_MAP, PLAYER_COLORS } from './board.js';

/** Uniform random integer in [0, n) from the platform CSPRNG (rejection sampling, no modulo bias). */
function randomInt(n) {
  const limit = Math.floor(2 ** 32 / n) * n;
  const buf = new Uint32Array(1);
  do globalThis.crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % n;
}
const randomHex = (bytes) => [...globalThis.crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const randomCode = () => Array.from({ length: 5 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');

export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_NAMES = ['Modest Sock', 'Ugly Credit', 'Greedy Solid', 'Clever Vault', 'Lucky Mint', 'Sharp Coin', 'Bold Deed'];
const APPEARANCE_IDS = Object.keys(APPEARANCE_COLOR_MAP);
const MAX_ROOMS = 200; // default for the Node server
const ROOM_IDLE_MS = 10 * 60 * 1000;

// Animation time the clients need per event, so bots don't act while players are still watching.
const FX_MS = { dice: 1000, teleport: 650, card: 3900, buy: 650, build: 260, collect: 380, rent: 800, pay: 500, set: 1900, jail: 150, bankrupt: 500, win: 900 };
const fxMs = (f) => (f.type === 'move' ? (Math.abs(f.steps) > 12 ? 650 : Math.abs(f.steps) * 190 + 120) : FX_MS[f.type] ?? 0);

// ---------- input sanitising ----------
const int = (v, min = 0, max = 1e7) => { const n = Number(v); return Number.isInteger(n) && n >= min && n <= max ? n : null; };
const cleanName = (v, fallback) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 18) || fallback;
const cleanId = (v) => (typeof v === 'string' && /^[a-f0-9]{16,64}$/.test(v) ? v : null);
function cleanOffer(o) {
  const tiles = Array.isArray(o?.tiles) ? [...new Set(o.tiles.map((t) => int(t, 0, 47)).filter((t) => t !== null))].slice(0, 48) : [];
  const pardons = Array.isArray(o?.pardons) ? [...new Set(o.pardons.filter((d) => d === 'treasure' || d === 'surprise' || d === 'fortune' || d === 'mystery'))] : [];
  return { money: int(o?.money) ?? 0, tiles, pardons };
}
/** Only known action types and fields get through; e.g. a client can never force dice values. */
export function cleanAction(a) {
  if (!a || typeof a !== 'object') return null;
  switch (a.type) {
    case 'roll': case 'buy': case 'auction': case 'endTurn': case 'payJail': case 'usePardon': case 'bankrupt':
      return { type: a.type };
    case 'build': case 'sellBuilding': case 'mortgage': case 'unmortgage': case 'sellProperty': {
      const index = int(a.index, 0, 47);
      return index === null ? null : { type: a.type, index };
    }
    case 'bid': { const amount = int(a.amount, 1); return amount === null ? null : { type: 'bid', amount }; }
    case 'proposeTrade':
      return typeof a.toId === 'string' ? { type: 'proposeTrade', toId: a.toId.slice(0, 8), give: cleanOffer(a.give), get: cleanOffer(a.get) } : null;
    case 'acceptTrade': case 'declineTrade': case 'cancelTrade': {
      const tradeId = int(a.tradeId, 1);
      return tradeId === null ? null : { type: a.type, tradeId };
    }
    default: return null;
  }
}
const ROOM_EXTRAS = {
  isPrivate: true,
  maxPlayers: 4,
  allowBots: true,
  onlyLoggedIn: false,
};
function cleanSettings(s) {
  const out = { ...DEFAULT_SETTINGS, ...ROOM_EXTRAS };
  if (s && (s.boardMap === 'classic' || s.boardMap === 'worldwide')) {
    out.boardMap = s.boardMap;
  }
  for (const [k, def] of Object.entries(DEFAULT_SETTINGS)) {
    if (k === 'boardMap' || !s || !(k in s)) continue;
    if (typeof def === 'boolean') out[k] = !!s[k];
    else if (typeof def === 'number') { const n = int(s[k], 100, 10000); if (n !== null) out[k] = n; }
  }
  if (s && 'isPrivate' in s) out.isPrivate = !!s.isPrivate;
  if (s && 'allowBots' in s) out.allowBots = !!s.allowBots;
  if (s && 'onlyLoggedIn' in s) out.onlyLoggedIn = !!s.onlyLoggedIn;
  if (s && 'maxPlayers' in s) {
    const mp = int(s.maxPlayers, 2, 8);
    if (mp !== null) out.maxPlayers = mp;
  }
  return out;
}
/** What clients see: no RNG seed and no deck order (they would reveal upcoming dice and cards).
 *  Also omits static tile metadata (clients rebuild it from shared/board.js via validate.js)
 *  and trims log/fx tails so every WebSocket broadcast stays tiny and snappy. */
function publicState(s) {
  const { rng, decks, blocks, log, fx, ...rest } = s;
  return {
    ...rest,
    blocks: blocks.map((b) => ({
      index: b.index,
      ...(b.ownerId !== undefined ? { ownerId: b.ownerId } : {}),
      ...(b.mortgaged !== undefined ? { mortgaged: b.mortgaged } : {}),
      ...(b.level !== undefined ? { level: b.level } : {}),
    })),
    log: log.length > 60 ? log.slice(-60) : log,
    fx: fx.length > 20 ? fx.slice(-20) : fx,
    decks: Object.fromEntries(Object.entries(decks).map(([k, d]) => [k, { pardonHolder: d.pardonHolder }])),
  };
}

// ---------- rooms ----------
class Room {
  constructor(code, hostId, settings) {
    this.code = code;
    this.hostId = hostId;
    this.settings = cleanSettings(settings);
    this.seats = []; // { clientId | null, name, color, appearanceId, isBot }
    this.clients = new Map(); // clientId -> conn
    this.chat = [];
    this.chatSeq = 0;
    this.state = null;
    this.busyUntil = 0;
    this.lastFxSeq = 0;
    this.botTimer = null;
    this.lastActive = Date.now();
    this.gameNo = 0;
    this.loop = setInterval(() => this.heartbeat(), 250);
  }

  nextAppearance() {
    const id = APPEARANCE_IDS.find((a) => !this.seats.some((s) => s.appearanceId === a)) || 'coral';
    return { appearanceId: id, color: APPEARANCE_COLOR_MAP[id] || PLAYER_COLORS[0] };
  }
  nextColor() { return this.nextAppearance().color; }
  seatOf(clientId) { return this.seats.findIndex((s) => s.clientId === clientId); }
  pidOf(clientId) { const i = this.seatOf(clientId); return i < 0 || !this.state ? null : `p${i + 1}`; }

  addHuman(clientId, name, requestedAppearance) {
    if (this.seatOf(clientId) >= 0) return true;
    const cap = this.settings.maxPlayers || 8;
    if (this.state || this.seats.length >= cap) return false;
    const free = this.nextAppearance();
    const validReq = typeof requestedAppearance === 'string' && requestedAppearance in APPEARANCE_COLOR_MAP && !this.seats.some((s) => s.appearanceId === requestedAppearance);
    const appearanceId = validReq ? requestedAppearance : free.appearanceId;
    const color = APPEARANCE_COLOR_MAP[appearanceId] || free.color;
    this.seats.push({ clientId, name: cleanName(name, `Player ${this.seats.length + 1}`), color, appearanceId, isBot: false });
    return true;
  }

  addChat(clientId, rawText) {
    const i = this.seatOf(clientId);
    if (i < 0) return;
    const text = String(rawText ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 220);
    if (!text) return;
    const seat = this.seats[i];
    const senderId = this.pidOf(clientId) || `seat_${i}`;
    this.chat.push({
      id: `chat_${++this.chatSeq}`,
      senderId,
      senderName: seat.name,
      senderColor: seat.color,
      text,
      timestamp: Date.now(),
    });
    if (this.chat.length > 100) this.chat.splice(0, this.chat.length - 100);
    this.lastActive = Date.now();
    this.broadcastRoom();
  }

  summary() {
    const host = this.seats.find((s) => s.clientId === this.hostId) || this.seats[0];
    return {
      roomId: this.code,
      hostName: host?.name || 'Host',
      hostColor: host?.color || '#7b52f2',
      playerCount: this.seats.length,
      maxPlayers: this.settings.maxPlayers || 4,
      boardMap: this.settings.boardMap || 'classic',
      settings: this.settings,
      phase: !this.state ? 'lobby' : this.state.phase === 'ended' ? 'game_over' : 'awaiting_roll',
      updatedAt: this.lastActive,
    };
  }

  lobbyView(clientId) {
    return {
      t: 'room', code: this.code, started: !!this.state, settings: this.settings,
      chat: this.chat,
      you: { clientId, seat: this.seatOf(clientId), pid: this.pidOf(clientId), host: clientId === this.hostId },
      seats: this.seats.map((s) => ({ name: s.name, color: s.color, appearanceId: s.appearanceId || 'coral', isBot: s.isBot, online: !!s.clientId && this.clients.has(s.clientId), host: s.clientId === this.hostId })),
    };
  }
  broadcastRoom() { for (const [id, c] of this.clients) c.send(this.lobbyView(id)); }
  broadcastState() {
    if (!this.state) return;
    const msg = { t: 'state', now: Date.now(), game: this.gameNo, state: publicState(this.state) };
    for (const c of this.clients.values()) c.send(msg);
  }

  start(now = Date.now()) {
    this.gameNo += 1;
    this.state = createGame({
      players: this.seats.map(({ name, color, appearanceId, isBot }) => ({ name, color, appearanceId, isBot })),
      settings: this.settings, seed: randomInt(2 ** 31), now,
    });
    this.lastFxSeq = this.state.fxSeq;
    this.busyUntil = now + 600;
    this.broadcastRoom();
    this.broadcastState();
  }

  /** After any state change: broadcast, work out how long clients will animate, then let bots continue. */
  changed() {
    const s = this.state;
    const fresh = s.fx.filter((f) => f.id > this.lastFxSeq);
    this.lastFxSeq = s.fxSeq;
    const ms = Math.min(15000, fresh.reduce((n, f) => n + fxMs(f), 0));
    this.busyUntil = Math.max(this.busyUntil, Date.now()) + ms;
    this.lastActive = Date.now();
    this.broadcastState();
  }

  heartbeat() {
    const s = this.state;
    if (!s || s.phase !== 'playing') return;
    if (Date.now() >= this.busyUntil && tick(s, Date.now())) this.changed();
    this.scheduleBots();
  }

  runBot(id, choose) {
    const s = this.state;
    if (!s || s.phase !== 'playing') return;
    try {
      const action = choose();
      if (action) act(s, id, action, Date.now());
    } catch (err) {
      try { act(s, id, { type: canEndTurn(s, id) ? 'endTurn' : 'bankrupt' }, Date.now()); } catch { /* next tick */ }
    }
    this.changed();
  }

  scheduleBots() {
    const s = this.state;
    if (!s || s.phase !== 'playing' || this.botTimer) return;
    const wait = (base) => Math.max(base, this.busyUntil - Date.now() + 250);
    const later = (ms, fn) => { this.botTimer = setTimeout(() => { this.botTimer = null; fn(); }, ms); };
    const botTrade = s.trades.find((t) => player(s, t.toId)?.isBot);
    if (botTrade) return later(wait(1200), () => this.runBot(botTrade.toId, () => botTradeResponse(s, botTrade.toId, botTrade)));
    if (s.auction) {
      const bidder = activePlayers(s).find((p) => p.isBot && botAuctionBid(s, p.id));
      if (bidder) later(wait(700 + Math.random() * 900), () => { if (this.state?.auction) this.runBot(bidder.id, () => botAuctionBid(this.state, bidder.id)); });
      return;
    }
    const p = currentPlayer(s);
    if (!p.isBot) return;
    later(wait(s.rolled ? 650 : 900), () => { if (this.state && currentPlayer(this.state).id === p.id) this.runBot(p.id, () => botTurnAction(this.state, p.id)); });
  }

  dispose() { clearInterval(this.loop); clearTimeout(this.botTimer); }
}

export class Lobby {
  /** opts.maxRooms caps open rooms; opts.newCode() picks a room code (peer-to-peer hosts use their own). */
  constructor({ maxRooms = MAX_ROOMS, newCode = null } = {}) {
    this.maxRooms = maxRooms;
    this.makeCode = newCode;
    this.rooms = new Map();
    this.sweeper = setInterval(() => this.sweep(), 60_000);
  }
  newCode() {
    for (let k = 0; k < 50; k++) {
      const code = this.makeCode ? this.makeCode() : randomCode();
      if (!this.rooms.has(code)) return code;
    }
    return null;
  }
  sweep() {
    for (const [code, r] of this.rooms) {
      if (r.clients.size === 0 && Date.now() - r.lastActive > ROOM_IDLE_MS) { r.dispose(); this.rooms.delete(code); }
    }
  }
  close() { clearInterval(this.sweeper); for (const r of this.rooms.values()) r.dispose(); this.rooms.clear(); }
  listPublicRooms() {
    return [...this.rooms.values()]
      .filter((r) => !r.settings.isPrivate && r.seats.length > 0)
      .map((r) => r.summary())
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /** Wire one connection ({ send(obj), close(), onmessage, onclose }). canCreate: may it open new rooms? */
  connect(conn, { canCreate = true } = {}) {
    let clientId = null;
    let room = null;
    let tokens = 20;
    const refill = setInterval(() => { tokens = Math.min(20, tokens + 10); }, 1000);
    const err = (msg) => conn.send({ t: 'error', msg });

    const attach = (r) => {
      if (room && room !== r) detach();
      room = r;
      const old = r.clients.get(clientId);
      if (old && old !== conn) old.close();
      r.clients.set(clientId, conn);
      r.lastActive = Date.now();
      r.broadcastRoom();
      if (r.state) conn.send({ t: 'state', now: Date.now(), game: r.gameNo, state: publicState(r.state) });
    };
    const detach = () => {
      if (!room) return;
      const r = room;
      room = null;
      if (r.clients.get(clientId) === conn) r.clients.delete(clientId);
      if (!r.state) {
        // before the game starts, leaving frees the seat; the host role passes on
        const i = r.seatOf(clientId);
        if (i >= 0 && !r.clients.has(clientId)) r.seats.splice(i, 1);
        if (r.hostId === clientId) r.hostId = r.seats.find((s) => s.clientId && r.clients.has(s.clientId))?.clientId ?? null;
        if (!r.seats.some((s) => !s.isBot)) { r.dispose(); this.rooms.delete(r.code); return; }
      }
      r.broadcastRoom();
    };

    conn.onclose = () => { clearInterval(refill); detach(); };
    conn.onmessage = (m) => {
      if (--tokens < 0) return err('Slow down.');
      if (!m || typeof m !== 'object') return;
      if (!clientId) {
        clientId = cleanId(m.clientId);
        if (!clientId) { clientId = randomHex(16); conn.send({ t: 'hello', clientId }); }
      }
      switch (m.t) {
        case 'create': {
          if (!canCreate) return err('Only the host can create a room.');
          if (this.rooms.size >= this.maxRooms) return err('The server is full. Try again later.');
          const code = this.newCode();
          if (!code) return err('Could not create a room.');
          const r = new Room(code, clientId, m.settings);
          r.addHuman(clientId, m.name, m.appearanceId);
          this.rooms.set(code, r);
          return attach(r);
        }
        case 'join': {
          const r = this.rooms.get(String(m.code || '').toUpperCase().trim());
          if (!r) return err('No room with that code.');
          if (r.seatOf(clientId) < 0 && !r.addHuman(clientId, m.name, m.appearanceId)) return err(r.state ? 'That game has already started.' : 'That room is full.');
          return attach(r);
        }
      }
      if (!room) return err('Join a room first.');
      const r = room;
      const isHost = r.hostId === clientId;
      switch (m.t) {
        case 'leave': detach(); conn.send({ t: 'left' }); return;
        case 'chat':
          r.addChat(clientId, m.text);
          return;
        case 'appearance': {
          if (r.state) return;
          const i = r.seatOf(clientId);
          const id = typeof m.appearanceId === 'string' && m.appearanceId in APPEARANCE_COLOR_MAP ? m.appearanceId : null;
          if (i < 0 || !id) return;
          if (r.seats.some((s, idx) => idx !== i && s.appearanceId === id)) return err('That color is already taken.');
          r.seats[i].appearanceId = id;
          r.seats[i].color = APPEARANCE_COLOR_MAP[id];
          return r.broadcastRoom();
        }
        case 'name': {
          const i = r.seatOf(clientId);
          if (i < 0) return;
          const nextName = cleanName(m.name, r.seats[i].name);
          r.seats[i].name = nextName;
          if (r.state) {
            const p = player(r.state, r.pidOf(clientId));
            if (p) p.name = nextName;
            r.broadcastState();
          }
          return r.broadcastRoom();
        }
        case 'addBot': {
          if (!isHost || r.state) return;
          const cap = r.settings.maxPlayers || 8;
          if (r.seats.length >= cap) return err(`Maximum ${cap} players in this room.`);
          const free = r.nextAppearance();
          r.seats.push({ clientId: null, name: BOT_NAMES.find((n) => !r.seats.some((s) => s.name === n)) || 'Bot', color: free.color, appearanceId: free.appearanceId, isBot: true });
          return r.broadcastRoom();
        }
        case 'removeSeat': {
          const i = int(m.seat, 0, 7);
          if (!isHost || r.state || i === null || !r.seats[i] || r.seats[i].clientId === clientId) return;
          const [gone] = r.seats.splice(i, 1);
          if (gone.clientId) {
            const c = r.clients.get(gone.clientId);
            r.clients.delete(gone.clientId);
            c?.send({ t: 'kicked' });
            setTimeout(() => c?.close(), 300); // let the message arrive first
          }
          return r.broadcastRoom();
        }
        case 'settings':
          if (!isHost || r.state) return;
          r.settings = cleanSettings(m.settings);
          return r.broadcastRoom();
        case 'start':
          if (!isHost || r.state) return;
          if (r.seats.length < 2) return err('Add at least one more player or a bot.');
          return r.start();
        case 'rematch':
          if (!isHost || !r.state || r.state.phase !== 'ended') return;
          return r.start();
        case 'act': {
          if (!r.state) return;
          const pid = r.pidOf(clientId);
          const action = cleanAction(m.action);
          if (!pid || !action) return err('That move is not allowed.');
          try {
            act(r.state, pid, action, Date.now());
            r.changed();
          } catch (e) {
            if (e instanceof GameError) err(e.message);
            else { console.error('action failed', e); err('That move failed.'); }
          }
        }
      }
    };
  }
}
