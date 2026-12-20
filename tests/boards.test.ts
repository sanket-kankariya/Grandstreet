import { describe, it, expect } from 'vitest';
import { getBoardDefinition, CLASSIC_BOARD, WORLDWIDE_BOARD } from '../src/data/boards';

describe('Board definitions', () => {
  it('defines Classic board with 40 tiles and 9 tiles per side', () => {
    expect(CLASSIC_BOARD.sideCount).toBe(9);
    expect(CLASSIC_BOARD.tiles).toHaveLength(40);
    expect(CLASSIC_BOARD.tiles[0].name).toBe('START');
    expect(CLASSIC_BOARD.tiles[10].name).toBe('In Prison');
    expect(CLASSIC_BOARD.tiles[20].name).toBe('Vacation');
    expect(CLASSIC_BOARD.tiles[30].name).toBe('Go to prison');
  });

  it('matches exact Classic prices and rent for Salvador and TLV Airport from screenshots', () => {
    const salvador = CLASSIC_BOARD.tiles.find((t) => t.name === 'Salvador');
    expect(salvador).toBeDefined();
    expect(salvador?.price).toBe(60);
    expect(salvador?.houseCost).toBe(50);
    expect(salvador?.rent).toEqual([2, 10, 30, 90, 150, 240]);

    const tlv = CLASSIC_BOARD.tiles.find((t) => t.name === 'TLV Airport');
    expect(tlv).toBeDefined();
    expect(tlv?.kind).toBe('airport');
    expect(tlv?.price).toBe(200);
  });

  it('defines Mr. Worldwide board with 48 tiles, 11 tiles per side, India/Japan groups and Gas Company', () => {
    const board = getBoardDefinition('worldwide');
    expect(board.id).toBe('worldwide');
    expect(board.sideCount).toBe(11);
    expect(board.tiles).toHaveLength(48);
    expect(board.tiles[0].name).toBe('START');
    expect(board.tiles[12].name).toBe('In Prison');
    expect(board.tiles[24].name).toBe('Vacation');
    expect(board.tiles[36].name).toBe('Go to prison');

    const names = board.tiles.map((t) => t.name);
    expect(names).toContain('Mumbai');
    expect(names).toContain('New Delhi');
    expect(names).toContain('Bologna');
    expect(names).toContain('Gas Company');
    expect(names).toContain('Yokohama');
    expect(names).toContain('Tokyo');
    expect(names).toContain('Birmingham');
    expect(names).toContain('Los Angeles');
  });

  it('has sequential indices matching array positions on both maps', () => {
    for (const board of [CLASSIC_BOARD, WORLDWIDE_BOARD]) {
      board.tiles.forEach((tile, idx) => {
        expect(tile.index).toBe(idx);
      });
    }
  });
});
