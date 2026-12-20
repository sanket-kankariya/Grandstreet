import { describe, it, expect } from 'vitest';
import {
  createInitialGameState,
  startGame,
  applyDiceRoll,
  buyCurrentProperty,
  buildHouse,
  sellHouse,
  toggleMortgage,
  payOutOfPrison,
  executeTrade,
  createTradeOffer,
  respondToTrade,
  placeAuctionBid,
  passAuction,
  declareBankruptcy,
  endTurn,
} from '../src/engine/rules';
import { DEFAULT_ROOM_SETTINGS } from '../src/data/appearances';

function createTwoPlayerStartedGame(overrides = {}) {
  let state = createInitialGameState('test1', {
    ...DEFAULT_ROOM_SETTINGS,
    randomizeOrder: false,
    allowBots: false,
    ...overrides,
  });
  state = {
    ...state,
    players: [
      {
        id: 'p1',
        name: 'Alice',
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
      {
        id: 'p2',
        name: 'Bob',
        color: '#5697e8',
        appearanceId: 'sky',
        isBot: false,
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
    ],
  };
  return startGame(state);
}

describe('Grandstreet Monopoly Engine', () => {
  it('awards $200 when passing Start and $300 when landing on Start', () => {
    let state = createTwoPlayerStartedGame();
    state.players[0].position = 37;
    state = applyDiceRoll(state, [1, 2]); // lands on 40 -> 0 (START)
    expect(state.players[0].position).toBe(0);
    expect(state.players[0].cash).toBe(1800);

    let state2 = createTwoPlayerStartedGame();
    state2.players[0].position = 38;
    state2 = applyDiceRoll(state2, [1, 2]); // passes 0, lands on 1 (Salvador)
    expect(state2.players[0].position).toBe(1);
    expect(state2.players[0].cash).toBe(1700);
  });

  it('allows buying an unowned property and doubles base rent on full set', () => {
    let state = createTwoPlayerStartedGame({ doubleFullSetRent: true });
    state.players[0].position = 39;
    state = applyDiceRoll(state, [1, 1]); // passes Start (+200), lands on Salvador (index 1)
    expect(state.phase).toBe('awaiting_buy_or_auction');
    state = buyCurrentProperty(state);
    expect(state.properties[1].ownerId).toBe('p1');
    expect(state.players[0].cash).toBe(1500 + 200 - 60);

    // Also give Alice Rio (index 3) to complete Brazil set
    state.properties[3] = { ownerId: 'p1', houses: 0, mortgaged: false };
    // End Alice's turn (since doubles gave roll again, force turn switch for test)
    state.canRollAgain = false;
    state = endTurn(state);
    expect(state.currentPlayerIndex).toBe(1);

    // Bob lands on Salvador (base rent $2, doubled to $4 because full Brazil set is owned)
    let s3 = createTwoPlayerStartedGame({ doubleFullSetRent: true });
    s3.properties[1] = { ownerId: 'p1', houses: 0, mortgaged: false };
    s3.properties[3] = { ownerId: 'p1', houses: 0, mortgaged: false };
    s3.currentPlayerIndex = 1;
    s3.players[1].position = 38;
    s3 = applyDiceRoll(s3, [1, 2]); // passes start (+200 -> 1700), lands on Salvador (index 1), pays $4
    expect(s3.players[1].cash).toBe(1700 - 4);
    expect(s3.players[0].cash).toBe(1504);
  });

  it('enforces even-build rule for houses and hotels', () => {
    let state = createTwoPlayerStartedGame({ evenBuild: true });
    state.properties[1] = { ownerId: 'p1', houses: 0, mortgaged: false }; // Salvador ($50 house)
    state.properties[3] = { ownerId: 'p1', houses: 0, mortgaged: false }; // Rio ($50 house)

    state = buildHouse(state, 1, 'p1');
    expect(state.properties[1].houses).toBe(1);

    // Cannot build 2nd house on Salvador while Rio has 0
    const blocked = buildHouse(state, 1, 'p1');
    expect(blocked.properties[1].houses).toBe(1);

    // Build on Rio -> now both have 1, then Salvador can reach 2
    state = buildHouse(state, 3, 'p1');
    state = buildHouse(state, 1, 'p1');
    expect(state.properties[1].houses).toBe(2);

    // Selling must also keep even
    const blockedSell = sellHouse(state, 3, 'p1');
    expect(blockedSell.properties[3].houses).toBe(1);
  });

  it('handles Earnings Tax (10%), Premium Tax ($75), and Vacation cash pool', () => {
    let state = createTwoPlayerStartedGame({ vacationCash: true });
    state.players[0].position = 1;
    state = applyDiceRoll(state, [1, 2]); // index 4 = Earnings Tax (10% of 1500 = 150)
    expect(state.players[0].cash).toBe(1350);
    expect(state.vacationPool).toBe(150);

    state = endTurn(state);
    state.players[1].position = 17;
    state = applyDiceRoll(state, [1, 2]); // index 20 = Vacation! collects $150 pool
    expect(state.players[1].cash).toBe(1650);
    expect(state.vacationPool).toBe(0);
  });

  it('sends player to prison on 3 consecutive doubles and allows $50 bail', () => {
    let state = createTwoPlayerStartedGame();
    // Own landing tiles so rolls don't pause on buy/card prompts
    state.properties[12] = { ownerId: 'p1', houses: 0, mortgaged: false };
    state.properties[16] = { ownerId: 'p1', houses: 0, mortgaged: false };
    state.players[0].position = 10;
    state = applyDiceRoll(state, [1, 1]); // streak 1 -> pos 12
    expect(state.canRollAgain).toBe(true);
    state = applyDiceRoll(state, [2, 2]); // streak 2 -> pos 16
    expect(state.canRollAgain).toBe(true);
    state = applyDiceRoll(state, [3, 3]); // streak 3 -> prison!
    expect(state.players[0].inPrison).toBe(true);
    expect(state.players[0].position).toBe(10);

    state = endTurn(state);
    state = endTurn(state);
    state = payOutOfPrison(state);
    expect(state.players[0].inPrison).toBe(false);
    expect(state.players[0].cash).toBe(1450);
  });

  it('skips rent when owner is in prison and noRentInPrison is true', () => {
    let state = createTwoPlayerStartedGame({ noRentInPrison: true });
    state.players[0].inPrison = true;
    state.players[0].position = 10;
    state.properties[1] = { ownerId: 'p1', houses: 0, mortgaged: false };
    state.currentPlayerIndex = 1;
    state.players[1].position = 38;
    state = applyDiceRoll(state, [1, 2]); // passes start (+200), lands on Salvador
    expect(state.players[1].cash).toBe(1700);
    expect(state.players[0].cash).toBe(1500);
  });

  it('supports mortgage/unmortgage and blocks rent on mortgaged tiles', () => {
    let state = createTwoPlayerStartedGame({ mortgage: true });
    state.properties[1] = { ownerId: 'p1', houses: 0, mortgaged: false };
    state = toggleMortgage(state, 1, 'p1');
    expect(state.properties[1].mortgaged).toBe(true);
    expect(state.players[0].cash).toBe(1530); // +50% of 60

    state.currentPlayerIndex = 1;
    state.players[1].position = 38;
    state = applyDiceRoll(state, [1, 2]); // lands on mortgaged Salvador -> $0 rent
    expect(state.players[1].cash).toBe(1700);

    state = toggleMortgage(state, 1, 'p1'); // unmortgage costs 50% + 10% = $33
    expect(state.properties[1].mortgaged).toBe(false);
    expect(state.players[0].cash).toBe(1530 - 33);
  });

  it('executes trade offers transferring cash and properties atomically', () => {
    let state = createTwoPlayerStartedGame();
    state.properties[1] = { ownerId: 'p1', houses: 0, mortgaged: false };
    state.properties[9] = { ownerId: 'p2', houses: 0, mortgaged: false };

    state = createTradeOffer(state, {
      fromPlayerId: 'p1',
      toPlayerId: 'p2',
      offer: { cash: 50, propertyIndices: [1] },
      request: { cash: 0, propertyIndices: [9] },
    });
    expect(state.trades).toHaveLength(1);
    const tradeId = state.trades[0].id;
    state = respondToTrade(state, tradeId, true);
    expect(state.properties[1].ownerId).toBe('p2');
    expect(state.properties[9].ownerId).toBe('p1');
    expect(state.players[0].cash).toBe(1450);
    expect(state.players[1].cash).toBe(1550);
  });

  it('runs auctions when property purchase is skipped and awards to highest bidder', () => {
    let state = createTwoPlayerStartedGame({ auction: true });
    state.players[0].position = 39;
    state = applyDiceRoll(state, [1, 1]); // lands on Salvador
    // Initiate auction by placing bid or skipping
    state = executeTrade(state, state.players[0].id, state.players[1].id, { cash: 0, propertyIndices: [] }, { cash: 0, propertyIndices: [] });
    state = placeAuctionBid(
      { ...state, phase: 'auction', auction: { tileIndex: 1, currentBid: 0, highestBidderId: null, passedPlayerIds: [], activeBidderIndex: 0, secondsLeft: 15 } },
      'p1',
      40
    );
    state = passAuction(state, 'p2');
    expect(state.properties[1].ownerId).toBe('p1');
    expect(state.players[0].cash).toBe(1700 - 40);
  });

  it('declares bankruptcy and crowns remaining active player as winner', () => {
    let state = createTwoPlayerStartedGame();
    state.properties[1] = { ownerId: 'p1', houses: 1, mortgaged: false };
    state = declareBankruptcy(state, 'p1');
    expect(state.players[0].bankrupted).toBe(true);
    expect(state.properties[1].ownerId).toBeNull();
    expect(state.properties[1].houses).toBe(0);
    expect(state.phase).toBe('game_over');
    expect(state.winnerId).toBe('p2');
  });
});
