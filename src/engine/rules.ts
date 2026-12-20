import { APPEARANCES, BOT_NAME_POOL, DEFAULT_ROOM_SETTINGS } from '../data/appearances';
import {
  getBoardDefinition,
  getGroupTileIndices,
  getPrisonTileIndex,
  SURPRISE_CARDS,
  TREASURE_CARDS,
} from '../data/boards';
import type {
  ActiveCardPopup,
  BoardDefinition,
  CardDeckType,
  CardDefinition,
  CashDelta,
  ChatMessage,
  GameState,
  LogEntry,
  Player,
  PropertyState,
  RoomSettings,
  TradeOffer,
  TradeSide,
} from '../types/game';

function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function appendLog(
  logs: LogEntry[],
  entry: Omit<LogEntry, 'id' | 'timestamp'>
): LogEntry[] {
  return [
    {
      id: uid('log'),
      timestamp: Date.now(),
      ...entry,
    },
    ...logs,
  ].slice(0, 120);
}

function addDelta(
  deltas: CashDelta[],
  playerId: string,
  amount: number
): CashDelta[] {
  if (amount === 0) return deltas;
  const now = Date.now();
  return [
    ...deltas.filter((d) => now - d.createdAt < 4000),
    { id: uid('delta'), playerId, amount, createdAt: now },
  ];
}

function buildInitialProperties(board: BoardDefinition): Record<number, PropertyState> {
  const props: Record<number, PropertyState> = {};
  for (const tile of board.tiles) {
    if (tile.kind === 'property' || tile.kind === 'airport' || tile.kind === 'utility') {
      props[tile.index] = { ownerId: null, houses: 0, mortgaged: false };
    }
  }
  return props;
}

export function createInitialGameState(
  roomId: string,
  settings: RoomSettings = DEFAULT_ROOM_SETTINGS,
  initialPlayers: Player[] = []
): GameState {
  const board = getBoardDefinition(settings.boardMap);
  return {
    roomId,
    settings: { ...settings },
    phase: 'lobby',
    players: initialPlayers.map((p) => ({ ...p, cash: settings.startingCash })),
    currentPlayerIndex: 0,
    properties: buildInitialProperties(board),
    dice: [3, 4],
    hasRolledThisTurn: false,
    canRollAgain: false,
    pendingDebt: null,
    vacationPool: 0,
    auction: null,
    trades: [],
    logs: [
      {
        id: uid('log'),
        timestamp: Date.now(),
        text: `Joined room ${roomId}`,
      },
    ],
    chat: [],
    activeCardPopup: null,
    winnerId: null,
    turnSecondsLeft: 120,
    lastHighlightedTile: null,
    cashDeltas: [],
    updatedAt: Date.now(),
  };
}

export function joinPlayer(state: GameState, player: Omit<Player, 'cash' | 'position' | 'inPrison' | 'prisonTurns' | 'pardonCards' | 'vacationTurnsRemaining' | 'bankrupted' | 'doublesStreak'>): GameState {
  if (state.phase !== 'lobby') return state;
  if (state.players.some((p) => p.id === player.id)) return state;
  if (state.players.length >= state.settings.maxPlayers) return state;

  const newPlayer: Player = {
    ...player,
    cash: state.settings.startingCash,
    position: 0,
    inPrison: false,
    prisonTurns: 0,
    pardonCards: 0,
    vacationTurnsRemaining: 0,
    bankrupted: false,
    doublesStreak: 0,
  };

  return {
    ...state,
    players: [...state.players, newPlayer],
    logs: appendLog(state.logs, {
      actorId: newPlayer.id,
      text: `${newPlayer.name} joined the game`,
    }),
    updatedAt: Date.now(),
  };
}

export function updatePlayerAppearance(
  state: GameState,
  playerId: string,
  appearanceId: string
): GameState {
  const opt = APPEARANCES.find((a) => a.id === appearanceId);
  if (!opt) return state;
  return {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, appearanceId: opt.id, color: opt.color } : p
    ),
    updatedAt: Date.now(),
  };
}

export function updateRoomSettings(
  state: GameState,
  patch: Partial<RoomSettings>
): GameState {
  const nextSettings: RoomSettings = { ...state.settings, ...patch };
  const mapChanged = patch.boardMap && patch.boardMap !== state.settings.boardMap;
  const cashChanged =
    state.phase === 'lobby' &&
    patch.startingCash !== undefined &&
    patch.startingCash !== state.settings.startingCash;

  const board = getBoardDefinition(nextSettings.boardMap);
  return {
    ...state,
    settings: nextSettings,
    properties: mapChanged ? buildInitialProperties(board) : state.properties,
    players: cashChanged
      ? state.players.map((p) => ({ ...p, cash: nextSettings.startingCash }))
      : state.players,
    updatedAt: Date.now(),
  };
}

export function addBotPlayers(state: GameState, targetCount?: number): GameState {
  if (state.phase !== 'lobby') return state;
  const desired = Math.min(state.settings.maxPlayers, targetCount ?? state.settings.maxPlayers);
  let next = state;
  const usedColors = new Set(next.players.map((p) => p.appearanceId));
  const usedNames = new Set(next.players.map((p) => p.name));

  while (next.players.length < desired) {
    const appearance = APPEARANCES.find((a) => !usedColors.has(a.id)) ?? APPEARANCES[next.players.length % APPEARANCES.length];
    usedColors.add(appearance.id);
    const botName =
      BOT_NAME_POOL.find((n) => !usedNames.has(n)) ?? `Bot ${next.players.length + 1}`;
    usedNames.add(botName);

    next = joinPlayer(next, {
      id: uid('bot'),
      name: botName,
      color: appearance.color,
      appearanceId: appearance.id,
      isBot: true,
      isHost: false,
    });
  }
  return next;
}

export function startGame(state: GameState): GameState {
  if (state.phase !== 'lobby') return state;
  let working = state;
  if (working.players.length < 2 && working.settings.allowBots) {
    working = addBotPlayers(working, Math.min(4, working.settings.maxPlayers));
  }
  if (working.players.length < 2) return working;

  let orderedPlayers = [...working.players];
  if (working.settings.randomizeOrder) {
    for (let i = orderedPlayers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [orderedPlayers[i], orderedPlayers[j]] = [orderedPlayers[j], orderedPlayers[i]];
    }
  }

  orderedPlayers = orderedPlayers.map((p) => ({
    ...p,
    cash: working.settings.startingCash,
    position: 0,
    inPrison: false,
    prisonTurns: 0,
    pardonCards: 0,
    vacationTurnsRemaining: 0,
    bankrupted: false,
    doublesStreak: 0,
  }));

  const board = getBoardDefinition(working.settings.boardMap);
  return {
    ...working,
    phase: 'awaiting_roll',
    players: orderedPlayers,
    currentPlayerIndex: 0,
    properties: buildInitialProperties(board),
    turnSecondsLeft: 120,
    logs: appendLog(working.logs, {
      text: working.settings.randomizeOrder
        ? 'Game started with a randomized players order. Good luck!'
        : 'Game started. Good luck!',
    }),
    updatedAt: Date.now(),
  };
}

export function ownsFullGroup(
  state: GameState,
  ownerId: string,
  groupId: string
): boolean {
  const board = getBoardDefinition(state.settings.boardMap);
  const indices = getGroupTileIndices(board, groupId);
  return indices.length > 0 && indices.every((idx) => state.properties[idx]?.ownerId === ownerId);
}

export function computeRentAmount(
  state: GameState,
  tileIndex: number,
  diceSum: number
): number {
  const board = getBoardDefinition(state.settings.boardMap);
  const tile = board.tiles[tileIndex];
  const prop = state.properties[tileIndex];
  if (!tile || !prop || !prop.ownerId || prop.mortgaged) return 0;

  const owner = state.players.find((p) => p.id === prop.ownerId);
  if (!owner || owner.bankrupted) return 0;
  if (state.settings.noRentInPrison && owner.inPrison) return 0;

  if (tile.kind === 'property' && tile.rent && tile.groupId) {
    if (prop.houses > 0) {
      return tile.rent[Math.min(prop.houses, 5)];
    }
    const base = tile.rent[0];
    if (state.settings.doubleFullSetRent && ownsFullGroup(state, owner.id, tile.groupId)) {
      return base * 2;
    }
    return base;
  }

  if (tile.kind === 'airport') {
    const ownedCount = board.tiles
      .filter((t) => t.kind === 'airport' && state.properties[t.index]?.ownerId === owner.id && !state.properties[t.index]?.mortgaged)
      .length;
    const airportTable = [0, 25, 50, 100, 200];
    return airportTable[Math.min(ownedCount, 4)];
  }

  if (tile.kind === 'utility') {
    const ownedCount = board.tiles
      .filter((t) => t.kind === 'utility' && state.properties[t.index]?.ownerId === owner.id && !state.properties[t.index]?.mortgaged)
      .length;
    const mult = ownedCount >= 3 ? 20 : ownedCount === 2 ? 10 : 4;
    return diceSum * mult;
  }

  return 0;
}

function transferCash(
  state: GameState,
  fromPlayerId: string | null,
  toPlayerId: string | null,
  amount: number
): GameState {
  if (amount <= 0) return state;
  let deltas = state.cashDeltas;
  const players = state.players.map((p) => {
    if (p.id === fromPlayerId) {
      deltas = addDelta(deltas, p.id, -amount);
      return { ...p, cash: p.cash - amount };
    }
    if (p.id === toPlayerId) {
      deltas = addDelta(deltas, p.id, amount);
      return { ...p, cash: p.cash + amount };
    }
    return p;
  });

  const debtor = fromPlayerId ? players.find((p) => p.id === fromPlayerId) : null;
  const pendingDebt =
    debtor && debtor.cash < 0
      ? { playerId: debtor.id, amount: Math.abs(debtor.cash), creditorId: toPlayerId }
      : state.pendingDebt;

  return {
    ...state,
    players,
    cashDeltas: deltas,
    pendingDebt,
  };
}

function sendPlayerToPrison(state: GameState, playerId: string, reasonLog: string): GameState {
  const board = getBoardDefinition(state.settings.boardMap);
  const prisonIdx = getPrisonTileIndex(board);
  return {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId
        ? { ...p, position: prisonIdx, inPrison: true, prisonTurns: 0, doublesStreak: 0 }
        : p
    ),
    canRollAgain: false,
    hasRolledThisTurn: true,
    phase: 'turn_complete',
    lastHighlightedTile: prisonIdx,
    logs: appendLog(state.logs, {
      actorId: playerId,
      tileIndex: prisonIdx,
      iconKind: 'prison',
      text: reasonLog,
    }),
  };
}

function drawCard(deck: CardDeckType): CardDefinition {
  const list = deck === 'treasure' ? TREASURE_CARDS : SURPRISE_CARDS;
  return list[Math.floor(Math.random() * list.length)];
}

function resolveTileLanding(
  state: GameState,
  playerId: string,
  diceSum: number,
  allowCardChain = true
): GameState {
  const board = getBoardDefinition(state.settings.boardMap);
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return state;

  const tile = board.tiles[player.position];
  let next: GameState = { ...state, lastHighlightedTile: tile.index };

  if (tile.kind === 'go_to_prison') {
    return sendPlayerToPrison(next, playerId, `${player.name} got into prison`);
  }

  if (tile.kind === 'vacation') {
    if (next.settings.vacationCash && next.vacationPool > 0) {
      const pot = next.vacationPool;
      next = transferCash(next, null, playerId, pot);
      next = {
        ...next,
        vacationPool: 0,
        logs: appendLog(next.logs, {
          actorId: playerId,
          iconKind: 'vacation',
          text: `${player.name} landed on Vacation and collected $${pot}!`,
        }),
      };
    } else {
      next = {
        ...next,
        logs: appendLog(next.logs, {
          actorId: playerId,
          iconKind: 'vacation',
          text: `${player.name} is resting on Vacation`,
        }),
      };
    }
    return {
      ...next,
      phase: next.pendingDebt ? 'awaiting_debt_resolution' : 'turn_complete',
    };
  }

  if (tile.kind === 'tax') {
    const p = next.players.find((x) => x.id === playerId)!;
    const taxAmt = tile.taxPercent
      ? Math.max(10, Math.round((Math.max(0, p.cash) * tile.taxPercent) / 100))
      : (tile.taxAmount ?? 75);
    next = transferCash(next, playerId, null, taxAmt);
    const poolBoost = next.settings.vacationCash ? taxAmt : 0;
    next = {
      ...next,
      vacationPool: next.vacationPool + poolBoost,
      logs: appendLog(next.logs, {
        actorId: playerId,
        tileIndex: tile.index,
        iconKind: 'tax',
        text: `${p.name} paid a $${taxAmt} tax`,
      }),
    };
    return {
      ...next,
      phase: next.pendingDebt ? 'awaiting_debt_resolution' : 'turn_complete',
    };
  }

  if ((tile.kind === 'treasure' || tile.kind === 'surprise') && allowCardChain) {
    const card = drawCard(tile.kind);
    const popup: ActiveCardPopup = {
      id: uid('card'),
      deck: card.deck,
      text: card.text,
      tileIndex: tile.index,
      variant: card.effect.type === 'pardon' ? 'pardon' : 'default',
    };
    next = {
      ...next,
      activeCardPopup: popup,
      logs: appendLog(next.logs, {
        actorId: playerId,
        iconKind: card.deck,
        text: `${player.name} got a ${card.deck} card: ${card.text}`,
      }),
    };

    const eff = card.effect;
    if (eff.type === 'collect') {
      next = transferCash(next, null, playerId, eff.amount);
    } else if (eff.type === 'pay') {
      next = transferCash(next, playerId, null, eff.amount);
      if (next.settings.vacationCash) {
        next = { ...next, vacationPool: next.vacationPool + eff.amount };
      }
    } else if (eff.type === 'collect_from_each') {
      for (const other of next.players) {
        if (other.id !== playerId && !other.bankrupted) {
          next = transferCash(next, other.id, playerId, eff.amount);
        }
      }
    } else if (eff.type === 'pay_each') {
      for (const other of next.players) {
        if (other.id !== playerId && !other.bankrupted) {
          next = transferCash(next, playerId, other.id, eff.amount);
        }
      }
    } else if (eff.type === 'pardon') {
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === playerId ? { ...p, pardonCards: p.pardonCards + 1 } : p
        ),
      };
    } else if (eff.type === 'go_to_prison') {
      return sendPlayerToPrison(next, playerId, `${player.name} got into prison`);
    } else if (eff.type === 'repairs') {
      let houses = 0;
      let hotels = 0;
      for (const [, prop] of Object.entries(next.properties)) {
        if (prop.ownerId === playerId) {
          if (prop.houses === 5) hotels += 1;
          else houses += prop.houses;
        }
      }
      const total = houses * eff.perHouse + hotels * eff.perHotel;
      if (total > 0) {
        next = transferCash(next, playerId, null, total);
        if (next.settings.vacationCash) {
          next = { ...next, vacationPool: next.vacationPool + total };
        }
      }
    } else if (eff.type === 'advance_to') {
      const targetTile =
        eff.tileIndex !== undefined
          ? board.tiles[eff.tileIndex]
          : board.tiles.find((t) => t.name === eff.tileName);
      if (targetTile) {
        const curPos = next.players.find((p) => p.id === playerId)!.position;
        const passedStart = targetTile.index < curPos && targetTile.index !== 0;
        const landedStart = targetTile.index === 0;
        next = {
          ...next,
          players: next.players.map((p) =>
            p.id === playerId ? { ...p, position: targetTile.index } : p
          ),
        };
        if (landedStart) {
          next = transferCash(next, null, playerId, 300);
          next = {
            ...next,
            logs: appendLog(next.logs, {
              actorId: playerId,
              iconKind: 'start',
              text: `${player.name} landed on Start and received $300`,
            }),
          };
        } else if (passedStart) {
          next = transferCash(next, null, playerId, 200);
          next = {
            ...next,
            logs: appendLog(next.logs, {
              actorId: playerId,
              iconKind: 'start',
              text: `${player.name} passed through Start and received $200`,
            }),
          };
        }
        return resolveTileLanding(next, playerId, diceSum, false);
      }
    } else if (eff.type === 'move_steps') {
      const totalTiles = board.tiles.length;
      const curPos = next.players.find((p) => p.id === playerId)!.position;
      const newPos = (curPos + eff.steps + totalTiles) % totalTiles;
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === playerId ? { ...p, position: newPos } : p
        ),
      };
      return resolveTileLanding(next, playerId, diceSum, false);
    }

    return {
      ...next,
      phase: next.pendingDebt ? 'awaiting_debt_resolution' : 'turn_complete',
    };
  }

  if (tile.kind === 'property' || tile.kind === 'airport' || tile.kind === 'utility') {
    const prop = next.properties[tile.index];
    if (!prop.ownerId) {
      return {
        ...next,
        phase: 'awaiting_buy_or_auction',
      };
    }

    if (prop.ownerId !== playerId) {
      const rent = computeRentAmount(next, tile.index, diceSum);
      if (rent > 0) {
        const owner = next.players.find((p) => p.id === prop.ownerId)!;
        next = transferCash(next, playerId, owner.id, rent);
        next = {
          ...next,
          logs: appendLog(next.logs, {
            actorId: playerId,
            targetId: owner.id,
            tileIndex: tile.index,
            text: `${player.name} paid $${rent} to ${owner.name}`,
          }),
        };
      }
    }
  }

  return {
    ...next,
    phase: next.pendingDebt ? 'awaiting_debt_resolution' : 'turn_complete',
  };
}

export function applyDiceRoll(
  state: GameState,
  forcedDice?: [number, number]
): GameState {
  if (state.phase !== 'awaiting_roll' && state.phase !== 'turn_complete') {
    return state;
  }
  if (state.phase === 'turn_complete' && !state.canRollAgain) {
    return state;
  }

  const player = state.players[state.currentPlayerIndex];
  if (!player || player.bankrupted) return state;

  const d1 = forcedDice ? forcedDice[0] : Math.floor(Math.random() * 6) + 1;
  const d2 = forcedDice ? forcedDice[1] : Math.floor(Math.random() * 6) + 1;
  const sum = d1 + d2;
  const isDoubles = d1 === d2;

  let next: GameState = {
    ...state,
    dice: [d1, d2],
    hasRolledThisTurn: true,
    activeCardPopup: null,
  };

  if (player.inPrison) {
    if (isDoubles) {
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === player.id
            ? { ...p, inPrison: false, prisonTurns: 0, doublesStreak: 0 }
            : p
        ),
        canRollAgain: false,
        logs: appendLog(next.logs, {
          actorId: player.id,
          iconKind: 'prison',
          text: `${player.name} rolled doubles and got out of prison!`,
        }),
      };
    } else {
      const nextTurns = player.prisonTurns + 1;
      if (nextTurns >= 3) {
        next = transferCash(next, player.id, null, 50);
        next = {
          ...next,
          players: next.players.map((p) =>
            p.id === player.id ? { ...p, inPrison: false, prisonTurns: 0 } : p
          ),
          canRollAgain: false,
          logs: appendLog(next.logs, {
            actorId: player.id,
            iconKind: 'prison',
            text: `${player.name} paid $50 after 3 turns in prison`,
          }),
        };
      } else {
        return {
          ...next,
          players: next.players.map((p) =>
            p.id === player.id ? { ...p, prisonTurns: nextTurns } : p
          ),
          canRollAgain: false,
          phase: 'turn_complete',
          logs: appendLog(next.logs, {
            actorId: player.id,
            iconKind: 'prison',
            text: `${player.name} failed to throw doubles to get out of prison`,
          }),
          updatedAt: Date.now(),
        };
      }
    }
  } else if (isDoubles) {
    const newStreak = player.doublesStreak + 1;
    if (newStreak >= 3) {
      return sendPlayerToPrison(
        next,
        player.id,
        `${player.name} rolled doubles 3 times in a row and got into prison`
      );
    }
    next = {
      ...next,
      players: next.players.map((p) =>
        p.id === player.id ? { ...p, doublesStreak: newStreak } : p
      ),
      canRollAgain: true,
    };
  } else {
    next = {
      ...next,
      players: next.players.map((p) =>
        p.id === player.id ? { ...p, doublesStreak: 0 } : p
      ),
      canRollAgain: false,
    };
  }

  const board = getBoardDefinition(next.settings.boardMap);
  const totalTiles = board.tiles.length;
  const activePlayer = next.players.find((p) => p.id === player.id)!;
  const oldPos = activePlayer.position;
  const rawNewPos = oldPos + sum;
  const newPos = rawNewPos % totalTiles;
  const landedStart = newPos === 0;
  const passedStart = rawNewPos >= totalTiles && !landedStart;

  next = {
    ...next,
    players: next.players.map((p) =>
      p.id === player.id ? { ...p, position: newPos } : p
    ),
  };

  if (landedStart) {
    next = transferCash(next, null, player.id, 300);
    next = {
      ...next,
      logs: appendLog(next.logs, {
        actorId: player.id,
        iconKind: 'start',
        text: `${player.name} landed on Start and received $300`,
      }),
    };
  } else if (passedStart) {
    next = transferCash(next, null, player.id, 200);
    next = {
      ...next,
      logs: appendLog(next.logs, {
        actorId: player.id,
        iconKind: 'start',
        text: `${player.name} passed through Start and received $200`,
      }),
    };
  }

  const resolved = resolveTileLanding(next, player.id, sum);
  return {
    ...resolved,
    updatedAt: Date.now(),
  };
}

export function buyCurrentProperty(state: GameState): GameState {
  if (state.phase !== 'awaiting_buy_or_auction') return state;
  const player = state.players[state.currentPlayerIndex];
  const board = getBoardDefinition(state.settings.boardMap);
  const tile = board.tiles[player.position];
  const prop = state.properties[tile.index];
  if (!tile.price || !prop || prop.ownerId || player.cash < tile.price) return state;

  let next = transferCash(state, player.id, null, tile.price);
  next = {
    ...next,
    properties: {
      ...next.properties,
      [tile.index]: { ...prop, ownerId: player.id },
    },
    phase: 'turn_complete',
    logs: appendLog(next.logs, {
      actorId: player.id,
      tileIndex: tile.index,
      text: `${player.name} bought ${tile.name}`,
    }),
    updatedAt: Date.now(),
  };
  return next;
}

export function skipBuyOrStartAuction(state: GameState): GameState {
  if (state.phase !== 'awaiting_buy_or_auction') return state;
  const player = state.players[state.currentPlayerIndex];
  if (!state.settings.auction) {
    return {
      ...state,
      phase: 'turn_complete',
      updatedAt: Date.now(),
    };
  }

  const board = getBoardDefinition(state.settings.boardMap);
  const tile = board.tiles[player.position];
  return {
    ...state,
    phase: 'auction',
    auction: {
      tileIndex: tile.index,
      currentBid: 0,
      highestBidderId: null,
      passedPlayerIds: [],
      activeBidderIndex: state.currentPlayerIndex,
      secondsLeft: 15,
    },
    logs: appendLog(state.logs, {
      actorId: player.id,
      tileIndex: tile.index,
      text: `${player.name} started an auction for ${tile.name}`,
    }),
    updatedAt: Date.now(),
  };
}

function finalizeAuction(state: GameState): GameState {
  const auction = state.auction;
  if (!auction) return state;
  const board = getBoardDefinition(state.settings.boardMap);
  const tile = board.tiles[auction.tileIndex];

  if (auction.highestBidderId && auction.currentBid > 0) {
    const winner = state.players.find((p) => p.id === auction.highestBidderId)!;
    let next = transferCash(state, winner.id, null, auction.currentBid);
    next = {
      ...next,
      properties: {
        ...next.properties,
        [auction.tileIndex]: {
          ...next.properties[auction.tileIndex],
          ownerId: winner.id,
        },
      },
      auction: null,
      phase: 'turn_complete',
      logs: appendLog(next.logs, {
        actorId: winner.id,
        tileIndex: tile.index,
        text: `${winner.name} won ${tile.name} auction for $${auction.currentBid}`,
      }),
      updatedAt: Date.now(),
    };
    return next;
  }

  return {
    ...state,
    auction: null,
    phase: 'turn_complete',
    logs: appendLog(state.logs, {
      tileIndex: tile.index,
      text: `No bids placed for ${tile.name}`,
    }),
    updatedAt: Date.now(),
  };
}

function findNextAuctionBidderIndex(state: GameState, passedIds: string[], fromIdx: number): number {
  const total = state.players.length;
  for (let step = 1; step <= total; step++) {
    const idx = (fromIdx + step) % total;
    const candidate = state.players[idx];
    if (!candidate.bankrupted && !passedIds.includes(candidate.id)) {
      return idx;
    }
  }
  return fromIdx;
}

export function placeAuctionBid(
  state: GameState,
  playerId: string,
  amount: number
): GameState {
  if (state.phase !== 'auction' || !state.auction) return state;
  const bidder = state.players.find((p) => p.id === playerId && !p.bankrupted);
  if (!bidder || amount <= state.auction.currentBid || amount > bidder.cash) return state;

  const passedIds = state.auction.passedPlayerIds.filter((id) => id !== playerId);
  const bidderIdx = state.players.findIndex((p) => p.id === playerId);
  const activeLeft = state.players.filter(
    (p) => !p.bankrupted && !passedIds.includes(p.id)
  );
  if (activeLeft.length <= 1) {
    return finalizeAuction({
      ...state,
      auction: {
        ...state.auction,
        currentBid: amount,
        highestBidderId: playerId,
        passedPlayerIds: passedIds,
      },
    });
  }

  return {
    ...state,
    auction: {
      ...state.auction,
      currentBid: amount,
      highestBidderId: playerId,
      passedPlayerIds: passedIds,
      activeBidderIndex: findNextAuctionBidderIndex(state, passedIds, bidderIdx),
      secondsLeft: 15,
    },
    updatedAt: Date.now(),
  };
}

export function passAuction(state: GameState, playerId: string): GameState {
  if (state.phase !== 'auction' || !state.auction) return state;
  if (state.auction.passedPlayerIds.includes(playerId)) return state;
  const passedIds = [...state.auction.passedPlayerIds, playerId];
  const remaining = state.players.filter(
    (p) => !p.bankrupted && !passedIds.includes(p.id)
  );

  if (
    remaining.length === 0 ||
    (remaining.length === 1 && state.auction.highestBidderId === remaining[0].id)
  ) {
    return finalizeAuction({
      ...state,
      auction: { ...state.auction, passedPlayerIds: passedIds },
    });
  }

  const curIdx = state.players.findIndex((p) => p.id === playerId);
  return {
    ...state,
    auction: {
      ...state.auction,
      passedPlayerIds: passedIds,
      activeBidderIndex: findNextAuctionBidderIndex(state, passedIds, curIdx),
    },
    updatedAt: Date.now(),
  };
}

export function canBuildHouse(
  state: GameState,
  tileIndex: number,
  playerId: string
): boolean {
  const board = getBoardDefinition(state.settings.boardMap);
  const tile = board.tiles[tileIndex];
  const prop = state.properties[tileIndex];
  const player = state.players.find((p) => p.id === playerId);
  if (!tile || tile.kind !== 'property' || !tile.groupId || !tile.houseCost || !prop || !player) {
    return false;
  }
  if (prop.ownerId !== playerId || prop.mortgaged || prop.houses >= 5) return false;
  if (player.cash < tile.houseCost) return false;
  if (!ownsFullGroup(state, playerId, tile.groupId)) return false;

  const groupIndices = getGroupTileIndices(board, tile.groupId);
  if (groupIndices.some((idx) => state.properties[idx]?.mortgaged)) return false;

  if (state.settings.evenBuild) {
    const minHouses = Math.min(...groupIndices.map((idx) => state.properties[idx]?.houses ?? 0));
    if (prop.houses > minHouses) return false;
  }
  return true;
}

export function buildHouse(
  state: GameState,
  tileIndex: number,
  playerId: string
): GameState {
  if (!canBuildHouse(state, tileIndex, playerId)) return state;
  const board = getBoardDefinition(state.settings.boardMap);
  const tile = board.tiles[tileIndex];
  const prop = state.properties[tileIndex];
  const player = state.players.find((p) => p.id === playerId)!;
  const nextHouses = prop.houses + 1;
  const isHotel = nextHouses === 5;

  let next = transferCash(state, playerId, null, tile.houseCost!);
  next = {
    ...next,
    properties: {
      ...next.properties,
      [tileIndex]: { ...prop, houses: nextHouses },
    },
    logs: appendLog(next.logs, {
      actorId: playerId,
      tileIndex,
      iconKind: isHotel ? 'hotel' : 'house',
      text: `${player.name} bought a ${isHotel ? 'hotel' : 'house'} in ${tile.name}`,
    }),
    updatedAt: Date.now(),
  };
  return next;
}

export function canSellHouse(
  state: GameState,
  tileIndex: number,
  playerId: string
): boolean {
  const board = getBoardDefinition(state.settings.boardMap);
  const tile = board.tiles[tileIndex];
  const prop = state.properties[tileIndex];
  if (!tile || tile.kind !== 'property' || !tile.groupId || !tile.houseCost || !prop) {
    return false;
  }
  if (prop.ownerId !== playerId || prop.houses <= 0) return false;

  if (state.settings.evenBuild) {
    const groupIndices = getGroupTileIndices(board, tile.groupId);
    const maxHouses = Math.max(...groupIndices.map((idx) => state.properties[idx]?.houses ?? 0));
    if (prop.houses < maxHouses) return false;
  }
  return true;
}

export function sellHouse(
  state: GameState,
  tileIndex: number,
  playerId: string
): GameState {
  if (!canSellHouse(state, tileIndex, playerId)) return state;
  const board = getBoardDefinition(state.settings.boardMap);
  const tile = board.tiles[tileIndex];
  const prop = state.properties[tileIndex];
  const player = state.players.find((p) => p.id === playerId)!;
  const refund = Math.floor(tile.houseCost! / 2);
  const wasHotel = prop.houses === 5;

  let next = transferCash(state, null, playerId, refund);
  next = {
    ...next,
    properties: {
      ...next.properties,
      [tileIndex]: { ...prop, houses: prop.houses - 1 },
    },
    logs: appendLog(next.logs, {
      actorId: playerId,
      tileIndex,
      iconKind: wasHotel ? 'hotel' : 'house',
      text: `${player.name} destroyed a ${wasHotel ? 'hotel' : 'house'} in ${tile.name}`,
    }),
    updatedAt: Date.now(),
  };
  return resolvePendingDebt(next);
}

export function toggleMortgage(
  state: GameState,
  tileIndex: number,
  playerId: string
): GameState {
  if (!state.settings.mortgage) return state;
  const board = getBoardDefinition(state.settings.boardMap);
  const tile = board.tiles[tileIndex];
  const prop = state.properties[tileIndex];
  const player = state.players.find((p) => p.id === playerId);
  if (!tile || !tile.price || !prop || !player || prop.ownerId !== playerId) return state;

  if (!prop.mortgaged) {
    if (prop.houses > 0) return state;
    if (tile.groupId) {
      const groupIndices = getGroupTileIndices(board, tile.groupId);
      if (groupIndices.some((idx) => (state.properties[idx]?.houses ?? 0) > 0)) return state;
    }
    const credit = Math.floor(tile.price * 0.5);
    let next = transferCash(state, null, playerId, credit);
    next = {
      ...next,
      properties: {
        ...next.properties,
        [tileIndex]: { ...prop, mortgaged: true },
      },
      logs: appendLog(next.logs, {
        actorId: playerId,
        tileIndex,
        text: `${player.name} mortgaged ${tile.name} for $${credit}`,
      }),
      updatedAt: Date.now(),
    };
    return resolvePendingDebt(next);
  }

  const unmortgageCost = Math.ceil(tile.price * 0.55);
  if (player.cash < unmortgageCost) return state;
  let next = transferCash(state, playerId, null, unmortgageCost);
  next = {
    ...next,
    properties: {
      ...next.properties,
      [tileIndex]: { ...prop, mortgaged: false },
    },
    logs: appendLog(next.logs, {
      actorId: playerId,
      tileIndex,
      text: `${player.name} unmortgaged ${tile.name} for $${unmortgageCost}`,
    }),
    updatedAt: Date.now(),
  };
  return next;
}

export function payOutOfPrison(state: GameState): GameState {
  const player = state.players[state.currentPlayerIndex];
  if (!player || !player.inPrison || player.cash < 50) return state;
  let next = transferCash(state, player.id, null, 50);
  next = {
    ...next,
    players: next.players.map((p) =>
      p.id === player.id ? { ...p, inPrison: false, prisonTurns: 0 } : p
    ),
    logs: appendLog(next.logs, {
      actorId: player.id,
      iconKind: 'prison',
      text: `${player.name} paid $50 to get out of prison`,
    }),
    updatedAt: Date.now(),
  };
  return next;
}

export function usePardonCard(state: GameState): GameState {
  const player = state.players[state.currentPlayerIndex];
  if (!player || !player.inPrison || player.pardonCards < 1) return state;
  return {
    ...state,
    players: state.players.map((p) =>
      p.id === player.id
        ? { ...p, inPrison: false, prisonTurns: 0, pardonCards: p.pardonCards - 1 }
        : p
    ),
    logs: appendLog(state.logs, {
      actorId: player.id,
      iconKind: 'prison',
      text: `${player.name} used a Pardon card to get out of prison`,
    }),
    updatedAt: Date.now(),
  };
}

export function executeTrade(
  state: GameState,
  fromPlayerId: string,
  toPlayerId: string,
  offer: TradeSide,
  request: TradeSide
): GameState {
  const from = state.players.find((p) => p.id === fromPlayerId && !p.bankrupted);
  const to = state.players.find((p) => p.id === toPlayerId && !p.bankrupted);
  if (!from || !to) return state;
  if (offer.cash < 0 || request.cash < 0 || offer.cash > from.cash || request.cash > to.cash) {
    return state;
  }

  for (const idx of offer.propertyIndices) {
    if (state.properties[idx]?.ownerId !== fromPlayerId || state.properties[idx]?.houses > 0) {
      return state;
    }
  }
  for (const idx of request.propertyIndices) {
    if (state.properties[idx]?.ownerId !== toPlayerId || state.properties[idx]?.houses > 0) {
      return state;
    }
  }

  let next = state;
  if (offer.cash > 0) next = transferCash(next, fromPlayerId, toPlayerId, offer.cash);
  if (request.cash > 0) next = transferCash(next, toPlayerId, fromPlayerId, request.cash);

  const updatedProps = { ...next.properties };
  for (const idx of offer.propertyIndices) {
    updatedProps[idx] = { ...updatedProps[idx], ownerId: toPlayerId };
  }
  for (const idx of request.propertyIndices) {
    updatedProps[idx] = { ...updatedProps[idx], ownerId: fromPlayerId };
  }

  return {
    ...next,
    properties: updatedProps,
    updatedAt: Date.now(),
  };
}

export function createTradeOffer(
  state: GameState,
  params: {
    fromPlayerId: string;
    toPlayerId: string;
    offer: TradeSide;
    request: TradeSide;
    note?: string;
  }
): GameState {
  const from = state.players.find((p) => p.id === params.fromPlayerId);
  const to = state.players.find((p) => p.id === params.toPlayerId);
  if (!from || !to) return state;

  const trade: TradeOffer = {
    id: uid('trade'),
    fromPlayerId: params.fromPlayerId,
    toPlayerId: params.toPlayerId,
    offer: { ...params.offer, propertyIndices: [...params.offer.propertyIndices] },
    request: { ...params.request, propertyIndices: [...params.request.propertyIndices] },
    note: params.note,
    status: 'pending',
    createdAt: Date.now(),
  };

  return {
    ...state,
    trades: [trade, ...state.trades],
    logs: appendLog(state.logs, {
      actorId: from.id,
      targetId: to.id,
      iconKind: 'trade',
      text: `${from.name} created a trade with ${to.name}`,
    }),
    updatedAt: Date.now(),
  };
}

export function respondToTrade(
  state: GameState,
  tradeId: string,
  accept: boolean
): GameState {
  const trade = state.trades.find((t) => t.id === tradeId && t.status === 'pending');
  if (!trade) return state;
  const from = state.players.find((p) => p.id === trade.fromPlayerId);
  const to = state.players.find((p) => p.id === trade.toPlayerId);
  if (!from || !to) return state;

  let next = state;
  if (accept) {
    next = executeTrade(next, trade.fromPlayerId, trade.toPlayerId, trade.offer, trade.request);
  }

  return {
    ...next,
    trades: next.trades.map((t) =>
      t.id === tradeId ? { ...t, status: accept ? 'accepted' : 'declined' } : t
    ),
    logs: appendLog(next.logs, {
      actorId: to.id,
      targetId: from.id,
      iconKind: 'trade',
      text: `${to.name} ${accept ? 'accepted' : 'declined'} a trade created by ${from.name}`,
    }),
    updatedAt: Date.now(),
  };
}

export function cancelTradeOffer(state: GameState, tradeId: string): GameState {
  return {
    ...state,
    trades: state.trades.map((t) =>
      t.id === tradeId && t.status === 'pending' ? { ...t, status: 'cancelled' } : t
    ),
    updatedAt: Date.now(),
  };
}

export function resolvePendingDebt(state: GameState): GameState {
  if (!state.pendingDebt) return state;
  const debtor = state.players.find((p) => p.id === state.pendingDebt!.playerId);
  if (!debtor || debtor.cash >= 0) {
    return {
      ...state,
      pendingDebt: null,
      phase: state.phase === 'awaiting_debt_resolution' ? 'turn_complete' : state.phase,
    };
  }
  return state;
}

export function declareBankruptcy(state: GameState, playerId: string): GameState {
  const player = state.players.find((p) => p.id === playerId && !p.bankrupted);
  if (!player) return state;

  const creditorId =
    state.pendingDebt?.playerId === playerId ? state.pendingDebt.creditorId : null;

  const updatedProps = { ...state.properties };
  for (const [idxStr, prop] of Object.entries(updatedProps)) {
    const idx = Number(idxStr);
    if (prop.ownerId === playerId) {
      updatedProps[idx] = {
        ownerId: creditorId ?? null,
        houses: 0,
        mortgaged: creditorId ? prop.mortgaged : false,
      };
    }
  }

  const players = state.players.map((p) =>
    p.id === playerId ? { ...p, bankrupted: true, cash: 0 } : p
  );
  const alive = players.filter((p) => !p.bankrupted);
  const isGameOver = alive.length <= 1;

  let next: GameState = {
    ...state,
    players,
    properties: updatedProps,
    pendingDebt: state.pendingDebt?.playerId === playerId ? null : state.pendingDebt,
    trades: state.trades.map((t) =>
      t.status === 'pending' && (t.fromPlayerId === playerId || t.toPlayerId === playerId)
        ? { ...t, status: 'cancelled' }
        : t
    ),
    phase: isGameOver ? 'game_over' : state.phase,
    winnerId: isGameOver ? (alive[0]?.id ?? null) : null,
    logs: appendLog(state.logs, {
      actorId: playerId,
      text: `${player.name} went bankrupt!`,
    }),
    updatedAt: Date.now(),
  };

  if (!isGameOver && state.players[state.currentPlayerIndex]?.id === playerId) {
    next = endTurn({ ...next, canRollAgain: false, phase: 'turn_complete' });
  }
  return next;
}

export function endTurn(state: GameState): GameState {
  if (state.phase === 'game_over' || state.phase === 'lobby') return state;
  if (state.pendingDebt) {
    const debtor = state.players.find((p) => p.id === state.pendingDebt!.playerId);
    if (debtor && debtor.cash < 0) return state;
  }

  const total = state.players.length;
  let nextIdx = state.currentPlayerIndex;
  for (let step = 1; step <= total; step++) {
    const candidateIdx = (state.currentPlayerIndex + step) % total;
    if (!state.players[candidateIdx].bankrupted) {
      nextIdx = candidateIdx;
      break;
    }
  }

  return {
    ...state,
    currentPlayerIndex: nextIdx,
    phase: 'awaiting_roll',
    hasRolledThisTurn: false,
    canRollAgain: false,
    pendingDebt: null,
    turnSecondsLeft: 120,
    updatedAt: Date.now(),
  };
}

export function addChatMessage(
  state: GameState,
  senderId: string,
  text: string
): GameState {
  const trimmed = text.trim();
  if (!trimmed) return state;
  const sender = state.players.find((p) => p.id === senderId);
  if (!sender) return state;

  const msg: ChatMessage = {
    id: uid('chat'),
    senderId: sender.id,
    senderName: sender.name,
    senderColor: sender.color,
    text: trimmed,
    timestamp: Date.now(),
  };

  return {
    ...state,
    chat: [...state.chat, msg].slice(-100),
    updatedAt: Date.now(),
  };
}
