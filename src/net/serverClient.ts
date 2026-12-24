import { fromHost } from '../../shared/validate.js';
import type { RoomSummary } from '../types/game';
import type { ServerMessage, ServerRoomMessage, ServerStateMessage } from './shared';

const ID_KEY = 'grandstreet.clientId';

export function getClientId(): string {
  let id: string | null = null;
  try {
    id = sessionStorage.getItem(ID_KEY);
  } catch {
    // storage blocked
  }
  if (!id || !/^[a-f0-9]{32}$/.test(id)) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    try {
      sessionStorage.setItem(ID_KEY, id);
    } catch {
      // ignore
    }
  }
  return id;
}

export interface ServerClientHandlers {
  onRoom?: (msg: ServerRoomMessage) => void;
  onState?: (msg: ServerStateMessage) => void;
  onError?: (msg: string) => void;
  onKicked?: () => void;
  onLeft?: () => void;
  onConnectionChange?: (connected: boolean) => void;
}

export class ServerClient {
  private ws: WebSocket | null = null;
  private queue: Array<Record<string, unknown>> = [];
  private rejoin: { code: string; name: string; appearanceId?: string } | null = null;
  private stopped = false;
  private retry = 0;
  private retryTimer: number | null = null;
  private handlers: ServerClientHandlers;
  public readonly id: string;

  constructor(handlers: ServerClientHandlers) {
    this.handlers = handlers;
    this.id = getClientId();
    this.open();
  }

  public updateHandlers(handlers: ServerClientHandlers): void {
    this.handlers = handlers;
  }

  private get url(): string {
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    return `${proto}://${window.location.host}/ws`;
  }

  private open(): void {
    if (this.stopped) return;
    const ws = new WebSocket(this.url);
    this.ws = ws;

    ws.onopen = () => {
      this.retry = 0;
      this.handlers.onConnectionChange?.(true);
      if (this.rejoin) {
        ws.send(JSON.stringify({ t: 'join', clientId: this.id, ...this.rejoin }));
      }
      for (const msg of this.queue.splice(0)) {
        ws.send(JSON.stringify(msg));
      }
    };

    ws.onmessage = (ev) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      const msg: ServerMessage | null = fromHost(parsed);
      if (!msg) return;

      switch (msg.t) {
        case 'room':
          this.rejoin = { code: msg.code, name: '' };
          this.handlers.onRoom?.(msg);
          break;
        case 'state':
          this.handlers.onState?.(msg);
          break;
        case 'error':
          this.handlers.onError?.(msg.msg);
          break;
        case 'kicked':
          this.rejoin = null;
          this.handlers.onKicked?.();
          break;
        case 'left':
          this.rejoin = null;
          this.handlers.onLeft?.();
          break;
        default:
          break;
      }
    };

    ws.onclose = () => {
      if (this.stopped) return;
      this.handlers.onConnectionChange?.(false);
      const delay = Math.min(8000, 500 * 2 ** this.retry++);
      this.retryTimer = window.setTimeout(() => this.open(), delay);
    };

    ws.onerror = () => {
      // onclose will handle reconnect
    };
  }

  public send(payload: Record<string, unknown>): void {
    if (payload.t === 'leave') {
      this.rejoin = null;
    } else if (payload.t === 'join' && typeof payload.code === 'string') {
      this.rejoin = {
        code: payload.code,
        name: typeof payload.name === 'string' ? payload.name : '',
        appearanceId: typeof payload.appearanceId === 'string' ? payload.appearanceId : undefined,
      };
    }
    const msg = { clientId: this.id, ...payload };
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else {
      this.queue.push(msg);
    }
  }

  public stop(): void {
    this.stopped = true;
    this.rejoin = null;
    if (this.retryTimer !== null) {
      window.clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
  }
}

export async function fetchPublicRooms(): Promise<RoomSummary[]> {
  try {
    const res = await fetch('/api/rooms', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = (await res.json()) as { rooms?: Array<Record<string, unknown>> };
    if (!Array.isArray(data.rooms)) return [];
    return data.rooms.map((r) => {
      const s = (r.settings ?? {}) as Record<string, unknown>;
      return {
        roomId: String(r.roomId ?? ''),
        hostName: String(r.hostName ?? 'Host'),
        hostColor: String(r.hostColor ?? '#7b52f2'),
        playerCount: Number(r.playerCount ?? 0),
        maxPlayers: Number(r.maxPlayers ?? 4),
        boardMap: s.boardMap === 'worldwide' ? 'worldwide' : 'classic',
        settings: {
          maxPlayers: Number(s.maxPlayers ?? 4),
          isPrivate: Boolean(s.isPrivate),
          allowBots: s.allowBots !== false,
          onlyLoggedIn: Boolean(s.onlyLoggedIn),
          boardMap: s.boardMap === 'worldwide' ? 'worldwide' : 'classic',
          doubleFullSetRent: Boolean(s.doubleRentOnFullSet),
          vacationCash: Boolean(s.holidayCash),
          auction: Boolean(s.auction),
          noRentInPrison: Boolean(s.noRentInJail),
          mortgage: Boolean(s.mortgage),
          evenBuild: s.evenBuild !== false,
          startingCash: Number(s.startingCash ?? 1500),
          randomizeOrder: s.shuffleOrder !== false,
        },
        phase: (r.phase as RoomSummary['phase']) ?? 'lobby',
        updatedAt: Number(r.updatedAt ?? Date.now()),
      };
    });
  } catch {
    return [];
  }
}
