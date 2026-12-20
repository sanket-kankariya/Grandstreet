import { DEFAULT_ROOM_SETTINGS } from '../data/appearances';
import type { GameState, RoomSummary } from '../types/game';

const ROOM_STORAGE_PREFIX = 'grandstreet_room_';
const CHANNEL_NAME = 'grandstreet_room_sync_v1';

export const SEEDED_PUBLIC_ROOMS: RoomSummary[] = [
  {
    roomId: '7y8n6',
    hostName: 'Alex',
    hostColor: '#9ca3af',
    playerCount: 1,
    maxPlayers: 4,
    boardMap: 'classic',
    settings: {
      ...DEFAULT_ROOM_SETTINGS,
      isPrivate: false,
      doubleFullSetRent: false,
      vacationCash: true,
      auction: false,
      noRentInPrison: false,
      mortgage: true,
      evenBuild: true,
      startingCash: 2000,
    },
    phase: 'lobby',
    updatedAt: Date.now() - 60000,
  },
  {
    roomId: '9ebkl',
    hostName: 'Kai',
    hostColor: '#48c78e',
    playerCount: 1,
    maxPlayers: 4,
    boardMap: 'classic',
    settings: {
      ...DEFAULT_ROOM_SETTINGS,
      isPrivate: false,
      doubleFullSetRent: true,
      vacationCash: true,
      auction: false,
      noRentInPrison: true,
      mortgage: true,
      evenBuild: true,
      startingCash: 1500,
    },
    phase: 'lobby',
    updatedAt: Date.now() - 120000,
  },
  {
    roomId: 'ku34e',
    hostName: 'Mina',
    hostColor: '#cf4842',
    playerCount: 2,
    maxPlayers: 4,
    boardMap: 'worldwide',
    settings: {
      ...DEFAULT_ROOM_SETTINGS,
      boardMap: 'worldwide',
      isPrivate: false,
      onlyLoggedIn: true,
      doubleFullSetRent: true,
      vacationCash: true,
      auction: false,
      noRentInPrison: true,
      mortgage: false,
      evenBuild: false,
      startingCash: 500,
    },
    phase: 'lobby',
    updatedAt: Date.now() - 180000,
  },
  {
    roomId: 'kxngg',
    hostName: 'Sanket',
    hostColor: '#7b52f2',
    playerCount: 1,
    maxPlayers: 4,
    boardMap: 'classic',
    settings: {
      ...DEFAULT_ROOM_SETTINGS,
      isPrivate: false,
      doubleFullSetRent: true,
      vacationCash: true,
      auction: true,
      noRentInPrison: true,
      mortgage: true,
      evenBuild: true,
      startingCash: 2000,
    },
    phase: 'lobby',
    updatedAt: Date.now() - 240000,
  },
];

export function generateRoomId(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 5; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function saveRoomState(state: GameState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${ROOM_STORAGE_PREFIX}${state.roomId}`, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadRoomState(roomId: string): GameState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${ROOM_STORAGE_PREFIX}${roomId}`);
    if (!raw) return null;
    return JSON.parse(raw) as GameState;
  } catch {
    return null;
  }
}

export function listPublicRooms(): RoomSummary[] {
  const stored: RoomSummary[] = [];
  if (typeof window !== 'undefined') {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(ROOM_STORAGE_PREFIX)) continue;
      try {
        const state = JSON.parse(localStorage.getItem(key) ?? '') as GameState;
        if (!state || !state.roomId || state.settings.isPrivate) continue;
        stored.push({
          roomId: state.roomId,
          hostName: state.players[0]?.name ?? 'Host',
          hostColor: state.players[0]?.color ?? '#7b52f2',
          playerCount: state.players.length,
          maxPlayers: state.settings.maxPlayers,
          boardMap: state.settings.boardMap,
          settings: state.settings,
          phase: state.phase,
          updatedAt: state.updatedAt,
        });
      } catch {
        // skip corrupted entry
      }
    }
  }

  const seen = new Set(stored.map((r) => r.roomId));
  const combined = [...stored];
  for (const seed of SEEDED_PUBLIC_ROOMS) {
    if (!seen.has(seed.roomId)) {
      combined.push(seed);
    }
  }
  return combined.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function createRoomBroadcaster(
  roomId: string,
  onRemoteState: (state: GameState) => void
): {
  broadcast: (state: GameState) => void;
  close: () => void;
} {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return { broadcast: () => {}, close: () => {} };
  }

  const channel = new BroadcastChannel(CHANNEL_NAME);
  const handleMsg = (ev: MessageEvent<{ roomId: string; state: GameState }>) => {
    if (ev.data?.roomId === roomId && ev.data.state) {
      onRemoteState(ev.data.state);
    }
  };
  channel.addEventListener('message', handleMsg);

  return {
    broadcast: (state: GameState) => {
      saveRoomState(state);
      channel.postMessage({ roomId: state.roomId, state });
    },
    close: () => {
      channel.removeEventListener('message', handleMsg);
      channel.close();
    },
  };
}
