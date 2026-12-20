import { describe, it, expect } from 'vitest';
import {
  createInitialGameState,
  startGame,
  applyDiceRoll,
  createTradeOffer,
} from '../src/engine/rules';
import { DEFAULT_ROOM_SETTINGS } from '../src/data/appearances';
import {
  stepBotTurnAction,
  evaluateTradeForBot,
  stepBotAuctionAction,
} from '../src/engine/botAi';

function makeBotGame() {
  let state = createInitialGameState('botroom', {
    ...DEFAULT_ROOM_SETTINGS,
    randomizeOrder: false,
    allowBots: false,
  });
  state = {
    ...state,
    players: [
      {
        id: 'b1',
        name: 'Greedy Solid',
        color: '#009b86',
        appearanceId: 'teal',
        isBot: true,
        isHost: false,
        cash: 1500,
        position: 0,
        inPrison: false,
        prisonTurns: 0,
        pardonCards: 0,
        vacationTurnsRemaining: 0,
        bankrupted: false,
        doublesStreak: 0,
      },
      {
        id: 'p1',
        name: 'Human',
        color: '#cf4842',
        appearanceId: 'coral',
        isBot: false,
        isHost: true,
        cash: 1500,
        position: 0,
        inPrison: false,
        prisonTurns: 0,
        pardonCards: 0,
        vacationTurnsRemaining: 0,
        bankrupted: false,
        doublesStreak: 0,
      },
    ],
  };
  return startGame(state);
}

describe('Bot AI decisions', () => {
  it('buys affordable unowned properties when landing on them', () => {
    let state = makeBotGame();
    state = applyDiceRoll(state, [1, 2]); // lands on Rio ($60)
    expect(state.phase).toBe('awaiting_buy_or_auction');
    state = stepBotTurnAction(state);
    expect(state.properties[3].ownerId).toBe('b1');
    expect(state.players[0].cash).toBe(1440);
  });

  it('builds houses when holding a full set with ample cash', () => {
    let state = makeBotGame();
    state.properties[1] = { ownerId: 'b1', houses: 0, mortgaged: false };
    state.properties[3] = { ownerId: 'b1', houses: 0, mortgaged: false };
    state.phase = 'turn_complete';
    state.canRollAgain = false;
    state = stepBotTurnAction(state);
    expect(state.properties[1].houses + state.properties[3].houses).toBeGreaterThan(0);
  });

  it('accepts favorable trade offers and declines lopsided ones', () => {
    let state = makeBotGame();
    state.properties[1] = { ownerId: 'b1', houses: 0, mortgaged: false }; // Salvador $60
    state.properties[39] = { ownerId: 'p1', houses: 0, mortgaged: false }; // New York $400

    const goodOfferState = createTradeOffer(state, {
      fromPlayerId: 'p1',
      toPlayerId: 'b1',
      offer: { cash: 100, propertyIndices: [39] },
      request: { cash: 0, propertyIndices: [1] },
    });
    expect(evaluateTradeForBot(goodOfferState, goodOfferState.trades[0])).toBe(true);

    const badOfferState = createTradeOffer(state, {
      fromPlayerId: 'p1',
      toPlayerId: 'b1',
      offer: { cash: 5, propertyIndices: [] },
      request: { cash: 200, propertyIndices: [1] },
    });
    expect(evaluateTradeForBot(badOfferState, badOfferState.trades[0])).toBe(false);
  });

  it('bids reasonably or passes during an auction', () => {
    let state = makeBotGame();
    state = {
      ...state,
      phase: 'auction',
      auction: {
        tileIndex: 1, // Salvador $60
        currentBid: 20,
        highestBidderId: 'p1',
        passedPlayerIds: [],
        activeBidderIndex: 0,
        secondsLeft: 15,
      },
    };
    state = stepBotAuctionAction(state);
    expect(state.auction?.currentBid).toBeGreaterThan(20);
    expect(state.auction?.highestBidderId).toBe('b1');
  });
});
