import { DEFAULT_ROOM_SETTINGS } from '../data/appearances';
import type {
  ActiveCardPopup,
  AuctionState,
  CashDelta,
  GameState,
  LogEntry,
  Player,
  PropertyState,
  RoomSettings,
  TradeOffer,
  TurnPhase,
} from '../types/game';
import type { ServerGameState, ServerRoomMessage, ServerSettings } from '../net/shared';

export function serverSettingsToRoomSettings(s?: Partial<ServerSettings>): RoomSettings {
  if (!s) return { ...DEFAULT_ROOM_SETTINGS };
  return {
    maxPlayers: s.maxPlayers ?? DEFAULT_ROOM_SETTINGS.maxPlayers,
    isPrivate: s.isPrivate ?? DEFAULT_ROOM_SETTINGS.isPrivate,
    allowBots: s.allowBots ?? DEFAULT_ROOM_SETTINGS.allowBots,
    onlyLoggedIn: s.onlyLoggedIn ?? DEFAULT_ROOM_SETTINGS.onlyLoggedIn,
    boardMap: s.boardMap === 'worldwide' ? 'worldwide' : 'classic',
    doubleFullSetRent: s.doubleRentOnFullSet ?? DEFAULT_ROOM_SETTINGS.doubleFullSetRent,
    vacationCash: s.holidayCash ?? DEFAULT_ROOM_SETTINGS.vacationCash,
    auction: s.auction ?? DEFAULT_ROOM_SETTINGS.auction,
    noRentInPrison: s.noRentInJail ?? DEFAULT_ROOM_SETTINGS.noRentInPrison,
    mortgage: s.mortgage ?? DEFAULT_ROOM_SETTINGS.mortgage,
    evenBuild: s.evenBuild ?? DEFAULT_ROOM_SETTINGS.evenBuild,
    startingCash: s.startingCash ?? DEFAULT_ROOM_SETTINGS.startingCash,
    randomizeOrder: s.shuffleOrder ?? DEFAULT_ROOM_SETTINGS.randomizeOrder,
  };
}

export function roomSettingsToServerSettings(patch: Partial<RoomSettings>): Partial<ServerSettings> {
  const out: Partial<ServerSettings> = {};
  if ('maxPlayers' in patch) out.maxPlayers = patch.maxPlayers;
  if ('isPrivate' in patch) out.isPrivate = patch.isPrivate;
  if ('allowBots' in patch) out.allowBots = patch.allowBots;
  if ('onlyLoggedIn' in patch) out.onlyLoggedIn = patch.onlyLoggedIn;
  if ('boardMap' in patch) out.boardMap = patch.boardMap;
  if ('doubleFullSetRent' in patch) out.doubleRentOnFullSet = patch.doubleFullSetRent;
  if ('vacationCash' in patch) out.holidayCash = patch.vacationCash;
  if ('auction' in patch) out.auction = patch.auction;
  if ('noRentInPrison' in patch) out.noRentInJail = patch.noRentInPrison;
  if ('mortgage' in patch) out.mortgage = patch.mortgage;
  if ('evenBuild' in patch) out.evenBuild = patch.evenBuild;
  if ('startingCash' in patch) out.startingCash = patch.startingCash;
  if ('randomizeOrder' in patch) out.shuffleOrder = patch.randomizeOrder;
  return out;
}

export function buildLobbyGameState(room: ServerRoomMessage): GameState {
  const settings = serverSettingsToRoomSettings(room.settings);
  const players: Player[] = room.seats.map((seat, idx) => ({
    id: `seat_${idx}`,
    name: seat.name,
    color: seat.color,
    appearanceId: seat.appearanceId || 'coral',
    isBot: seat.isBot,
    isHost: seat.host,
    cash: settings.startingCash,
    position: 0,
    inPrison: false,
    prisonTurns: 0,
    pardonCards: 0,
    vacationTurnsRemaining: 0,
    bankrupted: false,
    doublesStreak: 0,
  }));

  return {
    roomId: room.code,
    settings,
    phase: 'lobby',
    players,
    currentPlayerIndex: 0,
    properties: {},
    dice: [1, 1],
    hasRolledThisTurn: false,
    canRollAgain: false,
    pendingDebt: null,
    vacationPool: 0,
    auction: null,
    trades: [],
    logs: [],
    chat: room.chat ?? [],
    activeCardPopup: null,
    winnerId: null,
    turnSecondsLeft: 120,
    lastHighlightedTile: null,
    cashDeltas: [],
    updatedAt: Date.now(),
  };
}

function isPropertyBlock(type: string): boolean {
  return type === 'city' || type === 'station' || type === 'utility';
}

function derivePhase(s: ServerGameState): TurnPhase {
  if (s.phase === 'ended') return 'game_over';
  if (s.auction) return 'auction';
  const cur = s.players[s.current];
  if (cur && cur.money < 0 && !cur.bankrupt) return 'awaiting_debt_resolution';
  if (!s.rolled) return 'awaiting_roll';
  const currentTile = cur ? s.blocks[cur.position] : undefined;
  const canBuyNow = Boolean(
    s.canAct &&
      currentTile &&
      isPropertyBlock(currentTile.type) &&
      !currentTile.ownerId &&
      !s.auctionHeld
  );
  if (canBuyNow) return 'awaiting_buy_or_auction';
  return 'turn_complete';
}

export interface AdaptResult {
  gameState: GameState;
  latestFxSeq: number;
  didRollDice: boolean;
  newCardPopup: ActiveCardPopup | null;
}

export function adaptServerGameState(
  room: ServerRoomMessage,
  s: ServerGameState,
  serverNow: number,
  prevFxSeq: number,
  prevCashDeltas: CashDelta[]
): AdaptResult {
  const settings = serverSettingsToRoomSettings({ ...room.settings, ...s.settings });
  const properties: Record<number, PropertyState> = {};

  for (const b of s.blocks) {
    if (!isPropertyBlock(b.type)) continue;
    properties[b.index] = {
      ownerId: b.ownerId ?? null,
      houses: b.level ?? 0,
      mortgaged: Boolean(b.mortgaged),
    };
  }

  // Host seat name matches room.seats entry marked host
  const hostSeat = room.seats.find((seat) => seat.host);

  const players: Player[] = s.players.map((p) => {
    const pardonCount = Object.values(s.decks ?? {}).filter((d) => d?.pardonHolder === p.id).length;
    const isInPrison = p.id in (s.jail ?? {});
    const prisonLeft = s.jail?.[p.id] ?? 0;
    const isHost = hostSeat ? p.name === hostSeat.name && !p.isBot : false;
    return {
      id: p.id,
      name: p.name,
      color: p.color,
      appearanceId: p.appearanceId || 'coral',
      isBot: p.isBot,
      isHost,
      cash: p.money,
      position: p.position,
      inPrison: isInPrison,
      prisonTurns: isInPrison ? Math.max(0, 3 - prisonLeft) : 0,
      pardonCards: pardonCount,
      vacationTurnsRemaining: s.holiday?.[p.id] ?? 0,
      bankrupted: p.bankrupt,
      doublesStreak: s.current === s.players.indexOf(p) ? s.doubles ?? 0 : 0,
    };
  });

  const cur = s.players[s.current];
  const canRollAgain = Boolean(
    s.phase === 'playing' &&
      !s.auction &&
      s.rolled &&
      !s.canAct &&
      !s.noExtraTurn &&
      s.dice[0] === s.dice[1] &&
      cur &&
      cur.money >= 0 &&
      !(cur.id in (s.jail ?? {}))
  );

  const phase = derivePhase(s);
  const secondsLeft = s.clock?.deadline
    ? Math.max(0, Math.round((s.clock.deadline - serverNow) / 1000))
    : 60;

  let auction: AuctionState | null = null;
  if (s.auction) {
    auction = {
      tileIndex: s.auction.index,
      currentBid: s.auction.bid,
      highestBidderId: s.auction.bidderId,
      passedPlayerIds: [],
      activeBidderIndex: s.current,
      secondsLeft: Math.max(0, Math.round((s.auction.deadline - serverNow) / 1000)),
    };
  }

  const trades: TradeOffer[] = (s.trades ?? []).map((t) => ({
    id: String(t.id),
    fromPlayerId: t.fromId,
    toPlayerId: t.toId,
    offer: { cash: t.give.money ?? 0, propertyIndices: t.give.tiles ?? [] },
    request: { cash: t.get.money ?? 0, propertyIndices: t.get.tiles ?? [] },
    status: 'pending',
    createdAt: serverNow,
  }));

  const logs: LogEntry[] = (s.log ?? []).map((entry) => ({
    id: `log_${entry.id}`,
    timestamp: serverNow,
    text: entry.text,
    iconKind:
      entry.kind === 'jail'
        ? 'prison'
        : entry.kind === 'card'
        ? 'surprise'
        : entry.kind === 'money'
        ? 'tax'
        : undefined,
  }));

  // Process newly emitted server fx events
  const freshFx = (s.fx ?? []).filter((f) => f.id > prevFxSeq);
  let latestFxSeq = prevFxSeq;
  let didRollDice = false;
  let newCardPopup: ActiveCardPopup | null = null;
  const nowMs = Date.now();
  const cashDeltas: CashDelta[] = prevCashDeltas.filter((d) => nowMs - d.createdAt < 2500);

  for (const fx of freshFx) {
    if (fx.id > latestFxSeq) latestFxSeq = fx.id;
    if (fx.type === 'dice') didRollDice = true;
    if (fx.type === 'card' && fx.text) {
      newCardPopup = {
        id: `card_${fx.id}`,
        deck: fx.deck === 'treasure' ? 'treasure' : 'surprise',
        text: fx.text,
        tileIndex: s.players.find((p) => p.id === fx.playerId)?.position ?? 0,
      };
    }
    if (fx.type === 'collect' && fx.playerId && fx.amount) {
      cashDeltas.push({ id: `fx_${fx.id}`, playerId: fx.playerId, amount: fx.amount, createdAt: nowMs });
    }
    if (fx.type === 'pay' && fx.playerId && fx.amount) {
      cashDeltas.push({ id: `fx_${fx.id}`, playerId: fx.playerId, amount: -fx.amount, createdAt: nowMs });
    }
    if (fx.type === 'rent' && fx.playerId && fx.toId && fx.amount) {
      cashDeltas.push({ id: `fx_${fx.id}_a`, playerId: fx.playerId, amount: -fx.amount, createdAt: nowMs });
      cashDeltas.push({ id: `fx_${fx.id}_b`, playerId: fx.toId, amount: fx.amount, createdAt: nowMs });
    }
  }

  const pendingDebt =
    cur && cur.money < 0 && !cur.bankrupt
      ? { playerId: cur.id, amount: Math.abs(cur.money), creditorId: cur.debtTo }
      : null;

  return {
    gameState: {
      roomId: room.code,
      settings,
      phase,
      players,
      currentPlayerIndex: s.current,
      properties,
      dice: s.dice,
      hasRolledThisTurn: s.rolled,
      canRollAgain,
      pendingDebt,
      vacationPool: s.holidayPot ?? 0,
      auction,
      trades,
      logs,
      chat: room.chat ?? [],
      activeCardPopup: newCardPopup,
      winnerId: s.winnerId,
      turnSecondsLeft: secondsLeft,
      lastHighlightedTile: cur ? cur.position : null,
      cashDeltas,
      updatedAt: Date.now(),
    },
    latestFxSeq,
    didRollDice,
    newCardPopup,
  };
}
