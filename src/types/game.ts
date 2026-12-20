export type BoardMapId = 'classic' | 'worldwide';

export type CountryCode =
  | 'BR'
  | 'IL'
  | 'IN'
  | 'IT'
  | 'DE'
  | 'CN'
  | 'FR'
  | 'JP'
  | 'GB'
  | 'US';

export type TileKind =
  | 'start'
  | 'property'
  | 'airport'
  | 'utility'
  | 'tax'
  | 'treasure'
  | 'surprise'
  | 'prison'
  | 'vacation'
  | 'go_to_prison';

export interface TileDefinition {
  id: string;
  index: number;
  name: string;
  kind: TileKind;
  price?: number;
  country?: CountryCode;
  groupId?: string;
  groupColor?: string;
  rent?: [number, number, number, number, number, number]; // base, 1H, 2H, 3H, 4H, Hotel
  houseCost?: number;
  taxPercent?: number;
  taxAmount?: number;
  utilityKind?: 'power' | 'water' | 'gas';
}

export interface BoardDefinition {
  id: BoardMapId;
  name: string;
  sideCount: number; // number of tiles per edge excluding corners (9 for classic, 11 for worldwide)
  tiles: TileDefinition[];
}

export interface AppearanceOption {
  id: string;
  name: string;
  color: string;
  glow: string;
  premium?: boolean;
}

export interface RoomSettings {
  maxPlayers: number;
  isPrivate: boolean;
  allowBots: boolean;
  onlyLoggedIn: boolean;
  boardMap: BoardMapId;
  doubleFullSetRent: boolean;
  vacationCash: boolean;
  auction: boolean;
  noRentInPrison: boolean;
  mortgage: boolean;
  evenBuild: boolean;
  startingCash: number;
  randomizeOrder: boolean;
}

export interface PropertyState {
  ownerId: string | null;
  houses: number; // 0..4 = houses, 5 = hotel
  mortgaged: boolean;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  appearanceId: string;
  isBot: boolean;
  isHost: boolean;
  avatarUrl?: string;
  cash: number;
  position: number;
  inPrison: boolean;
  prisonTurns: number;
  pardonCards: number;
  vacationTurnsRemaining: number;
  bankrupted: boolean;
  doublesStreak: number;
}

export type CardDeckType = 'treasure' | 'surprise';

export interface CardDefinition {
  id: string;
  deck: CardDeckType;
  text: string;
  effect:
    | { type: 'collect'; amount: number }
    | { type: 'pay'; amount: number }
    | { type: 'collect_from_each'; amount: number }
    | { type: 'pay_each'; amount: number }
    | { type: 'advance_to'; tileIndex?: number; tileName?: string }
    | { type: 'go_to_prison' }
    | { type: 'pardon' }
    | { type: 'repairs'; perHouse: number; perHotel: number }
    | { type: 'move_steps'; steps: number };
}

export interface ActiveCardPopup {
  id: string;
  deck: CardDeckType;
  text: string;
  tileIndex: number;
  variant?: 'pardon' | 'default';
}

export interface TradeSide {
  cash: number;
  propertyIndices: number[];
}

export interface TradeOffer {
  id: string;
  fromPlayerId: string;
  toPlayerId: string;
  offer: TradeSide;
  request: TradeSide;
  note?: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt: number;
}

export interface AuctionState {
  tileIndex: number;
  currentBid: number;
  highestBidderId: string | null;
  passedPlayerIds: string[];
  activeBidderIndex: number;
  secondsLeft: number;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  actorId?: string;
  targetId?: string;
  tileIndex?: number;
  iconKind?: 'treasure' | 'surprise' | 'prison' | 'vacation' | 'start' | 'trade' | 'house' | 'hotel' | 'tax';
  text: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  text: string;
  timestamp: number;
}

export type TurnPhase =
  | 'lobby'
  | 'awaiting_roll'
  | 'rolling'
  | 'awaiting_buy_or_auction'
  | 'auction'
  | 'awaiting_debt_resolution'
  | 'turn_complete'
  | 'game_over';

export interface CashDelta {
  id: string;
  playerId: string;
  amount: number;
  createdAt: number;
}

export interface GameState {
  roomId: string;
  settings: RoomSettings;
  phase: TurnPhase;
  players: Player[];
  currentPlayerIndex: number;
  properties: Record<number, PropertyState>;
  dice: [number, number];
  hasRolledThisTurn: boolean;
  canRollAgain: boolean;
  pendingDebt: { playerId: string; amount: number; creditorId: string | null } | null;
  vacationPool: number;
  auction: AuctionState | null;
  trades: TradeOffer[];
  logs: LogEntry[];
  chat: ChatMessage[];
  activeCardPopup: ActiveCardPopup | null;
  winnerId: string | null;
  turnSecondsLeft: number;
  lastHighlightedTile: number | null;
  cashDeltas: CashDelta[];
  updatedAt: number;
}

export interface RoomSummary {
  roomId: string;
  hostName: string;
  hostColor: string;
  playerCount: number;
  maxPlayers: number;
  boardMap: BoardMapId;
  settings: RoomSettings;
  phase: TurnPhase;
  updatedAt: number;
}
