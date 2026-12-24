export interface ServerRoomSeat {
  name: string;
  color: string;
  appearanceId: string;
  isBot: boolean;
  online: boolean;
  host: boolean;
}

export interface ServerChatItem {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  text: string;
  timestamp: number;
}

export interface ServerSettings {
  boardMap: 'classic' | 'worldwide';
  startingCash: number;
  doubleRentOnFullSet: boolean;
  holidayCash: boolean;
  auction: boolean;
  noRentInJail: boolean;
  mortgage: boolean;
  evenBuild: boolean;
  shuffleOrder: boolean;
  turnTimer: boolean;
  isPrivate: boolean;
  maxPlayers: number;
  allowBots: boolean;
  onlyLoggedIn: boolean;
}

export interface ServerRoomMessage {
  t: 'room';
  code: string;
  started: boolean;
  settings: Partial<ServerSettings>;
  chat: ServerChatItem[];
  you: { seat: number; pid: string | null; host: boolean };
  seats: ServerRoomSeat[];
}

export interface ServerBlock {
  index: number;
  id: string;
  name: string;
  type: string;
  ownerId?: string | null;
  mortgaged?: boolean;
  level?: number;
}

export interface ServerPlayer {
  id: string;
  name: string;
  color: string;
  appearanceId: string;
  isBot: boolean;
  position: number;
  money: number;
  bankrupt: boolean;
  debtTo: string | null;
  bankMs?: number;
  autoTurns?: number;
}

export interface ServerTradeOffer {
  id: number;
  fromId: string;
  toId: string;
  give: { money: number; tiles: number[]; pardons?: string[] };
  get: { money: number; tiles: number[]; pardons?: string[] };
}

export interface ServerAuction {
  index: number;
  bid: number;
  bidderId: string | null;
  deadline: number;
}

export interface ServerFxEvent {
  id: number;
  type: string;
  playerId?: string;
  toId?: string;
  deck?: 'treasure' | 'surprise';
  text?: string;
  amount?: number;
  from?: number;
  to?: number;
  index?: number;
  reason?: string;
}

export interface ServerGameState {
  phase: 'playing' | 'ended';
  settings: Partial<ServerSettings>;
  blocks: ServerBlock[];
  players: ServerPlayer[];
  current: number;
  dice: [number, number];
  rolled: boolean;
  canAct: boolean;
  doubles: number;
  noExtraTurn: boolean;
  jail: Record<string, number>;
  holiday: Record<string, number>;
  holidayPot: number;
  decks: Record<string, { pardonHolder: string | null }>;
  auction: ServerAuction | null;
  auctionHeld: boolean;
  trades: ServerTradeOffer[];
  log: Array<{ id: number; turn: number; text: string; kind?: string }>;
  turnCount: number;
  winnerId: string | null;
  clock: { deadline?: number; kind?: string } | null;
  fx: ServerFxEvent[];
  fxSeq: number;
  stats?: Record<string, unknown>;
  tileRent?: Record<string, number>;
}

export interface ServerStateMessage {
  t: 'state';
  now: number;
  game: number;
  state: ServerGameState;
}

export type ServerMessage =
  | ServerRoomMessage
  | ServerStateMessage
  | { t: 'error'; msg: string }
  | { t: 'kicked' }
  | { t: 'left' }
  | { t: 'hello' };
