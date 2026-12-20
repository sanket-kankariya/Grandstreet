import { getBoardDefinition, getGroupTileIndices } from '../data/boards';
import type { GameState, TradeOffer } from '../types/game';
import {
  applyDiceRoll,
  buildHouse,
  buyCurrentProperty,
  canBuildHouse,
  canSellHouse,
  declareBankruptcy,
  endTurn,
  ownsFullGroup,
  passAuction,
  payOutOfPrison,
  placeAuctionBid,
  sellHouse,
  skipBuyOrStartAuction,
  toggleMortgage,
  usePardonCard,
} from './rules';

export function stepBotTurnAction(state: GameState, forcedDice?: [number, number]): GameState {
  const player = state.players[state.currentPlayerIndex];
  if (!player || !player.isBot || player.bankrupted) return state;

  if (state.phase === 'awaiting_debt_resolution') {
    const ownedIndices = Object.entries(state.properties)
      .filter(([, p]) => p.ownerId === player.id)
      .map(([k]) => Number(k));

    for (const idx of ownedIndices) {
      if (canSellHouse(state, idx, player.id)) {
        return sellHouse(state, idx, player.id);
      }
    }
    for (const idx of ownedIndices) {
      const prop = state.properties[idx];
      if (state.settings.mortgage && !prop.mortgaged && prop.houses === 0) {
        return toggleMortgage(state, idx, player.id);
      }
    }
    return declareBankruptcy(state, player.id);
  }

  if (state.phase === 'awaiting_roll') {
    if (player.inPrison) {
      if (player.pardonCards > 0) return usePardonCard(state);
      if (player.prisonTurns >= 1 && player.cash >= 350) return payOutOfPrison(state);
    }
    return applyDiceRoll(state, forcedDice);
  }

  if (state.phase === 'awaiting_buy_or_auction') {
    const board = getBoardDefinition(state.settings.boardMap);
    const tile = board.tiles[player.position];
    const price = tile.price ?? 0;
    const buffer = player.cash > 350 ? 60 : 20;
    if (price > 0 && player.cash >= price + buffer) {
      return buyCurrentProperty(state);
    }
    return skipBuyOrStartAuction(state);
  }

  if (state.phase === 'turn_complete') {
    if (state.canRollAgain) {
      return applyDiceRoll(state, forcedDice);
    }

    // Try building a house if bot owns a full set and keeps a healthy cash reserve
    const board = getBoardDefinition(state.settings.boardMap);
    for (const tile of board.tiles) {
      if (
        tile.kind === 'property' &&
        tile.houseCost &&
        player.cash >= tile.houseCost + 180 &&
        canBuildHouse(state, tile.index, player.id)
      ) {
        return buildHouse(state, tile.index, player.id);
      }
    }

    // Unmortgage if cash-rich
    if (state.settings.mortgage) {
      for (const tile of board.tiles) {
        const prop = state.properties[tile.index];
        if (
          prop?.ownerId === player.id &&
          prop.mortgaged &&
          tile.price &&
          player.cash >= Math.ceil(tile.price * 0.55) + 280
        ) {
          return toggleMortgage(state, tile.index, player.id);
        }
      }
    }

    return endTurn(state);
  }

  return state;
}

export function stepBotAuctionAction(state: GameState): GameState {
  if (state.phase !== 'auction' || !state.auction) return state;
  const activeBidder = state.players[state.auction.activeBidderIndex];
  if (!activeBidder || !activeBidder.isBot || activeBidder.bankrupted) return state;

  if (state.auction.highestBidderId === activeBidder.id) {
    return passAuction(state, activeBidder.id);
  }

  const board = getBoardDefinition(state.settings.boardMap);
  const tile = board.tiles[state.auction.tileIndex];
  const basePrice = tile.price ?? 100;

  let completesSet = false;
  if (tile.groupId) {
    const group = getGroupTileIndices(board, tile.groupId);
    const ownedInGroup = group.filter(
      (idx) => state.properties[idx]?.ownerId === activeBidder.id
    ).length;
    completesSet = ownedInGroup === group.length - 1;
  }

  const maxWilling = Math.min(
    activeBidder.cash - 50,
    Math.round(basePrice * (completesSet ? 1.4 : 1.15))
  );
  const nextBid = state.auction.currentBid === 0 ? Math.max(10, Math.round(basePrice * 0.5)) : state.auction.currentBid + 10;

  if (nextBid <= maxWilling && nextBid <= activeBidder.cash) {
    return placeAuctionBid(state, activeBidder.id, nextBid);
  }
  return passAuction(state, activeBidder.id);
}

export function evaluateTradeForBot(state: GameState, trade: TradeOffer): boolean {
  const board = getBoardDefinition(state.settings.boardMap);
  const bot = state.players.find((p) => p.id === trade.toPlayerId);
  const sender = state.players.find((p) => p.id === trade.fromPlayerId);
  if (!bot || !sender) return false;
  if (trade.request.cash > bot.cash || trade.offer.cash > sender.cash) return false;

  const scoreSide = (
    cash: number,
    indices: number[],
    receiverId: string,
    giverId: string
  ): number => {
    let score = cash;
    for (const idx of indices) {
      const tile = board.tiles[idx];
      const prop = state.properties[idx];
      if (!tile || !tile.price) continue;
      let val = prop?.mortgaged ? tile.price * 0.55 : tile.price * 1.1;
      if (tile.groupId && tile.kind === 'property') {
        const group = getGroupTileIndices(board, tile.groupId);
        const receiverAlready = group.filter(
          (g) => state.properties[g]?.ownerId === receiverId
        ).length;
        const giverHolds = group.filter(
          (g) => state.properties[g]?.ownerId === giverId
        ).length;
        if (receiverAlready + 1 >= group.length) val *= 1.6;
        if (ownsFullGroup(state, giverId, tile.groupId) || giverHolds >= group.length - 1) {
          val *= 1.25;
        }
      }
      score += val;
    }
    return score;
  };

  const incomingValue = scoreSide(
    trade.offer.cash,
    trade.offer.propertyIndices,
    bot.id,
    sender.id
  );
  const outgoingValue = scoreSide(
    trade.request.cash,
    trade.request.propertyIndices,
    sender.id,
    bot.id
  );

  return incomingValue >= outgoingValue * 0.95 && incomingValue > 0;
}
