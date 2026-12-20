import React from 'react';
import { ArrowDown, ArrowUp, Building2, Home, Trash2, X } from 'lucide-react';
import type { GameState, TileDefinition } from '../types/game';
import { canBuildHouse, canSellHouse } from '../engine/rules';
import { BlobAvatar } from './BlobAvatar';
import { TileIcon } from './TileIcon';

interface PropertyPopoverProps {
  tile: TileDefinition;
  state: GameState;
  localPlayerId: string;
  onClose: () => void;
  onBuildHouse: (tileIndex: number) => void;
  onSellHouse: (tileIndex: number) => void;
  onToggleMortgage: (tileIndex: number) => void;
}

export const PropertyPopover: React.FC<PropertyPopoverProps> = ({
  tile,
  state,
  localPlayerId,
  onClose,
  onBuildHouse,
  onSellHouse,
  onToggleMortgage,
}) => {
  const prop = state.properties[tile.index];
  const owner = prop?.ownerId ? state.players.find((p) => p.id === prop.ownerId) : null;
  const isMine = owner?.id === localPlayerId;
  const allowBuild = isMine && canBuildHouse(state, tile.index, localPlayerId);
  const allowSell = isMine && canSellHouse(state, tile.index, localPlayerId);
  const canMortgage =
    isMine &&
    state.settings.mortgage &&
    prop &&
    (!prop.mortgaged ? prop.houses === 0 : (owner?.cash ?? 0) >= Math.ceil((tile.price ?? 0) * 0.55));

  const rentRows: Array<{ label: string; value: string; active: boolean }> = [];
  if (tile.kind === 'property' && tile.rent) {
    const labels = [
      'with rent',
      'with one house',
      'with two houses',
      'with three houses',
      'with four houses',
      'with a hotel',
    ];
    labels.forEach((lbl, idx) => {
      rentRows.push({
        label: lbl,
        value: `$${tile.rent![idx]}`,
        active: prop?.houses === idx,
      });
    });
  } else if (tile.kind === 'airport') {
    rentRows.push(
      { label: 'one airport is owned', value: '$25', active: false },
      { label: '2 airports are owned', value: '$50', active: false },
      { label: '3 airports are owned', value: '$100', active: false },
      { label: '4 airports are owned', value: '$200', active: false }
    );
  } else if (tile.kind === 'utility') {
    rentRows.push(
      { label: 'one utility is owned', value: '4× dice', active: false },
      { label: '2 utilities are owned', value: '10× dice', active: false }
    );
    if (state.settings.boardMap === 'worldwide') {
      rentRows.push({ label: '3 utilities are owned', value: '20× dice', active: false });
    }
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        width: 244,
        background: '#251a39',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 12,
        padding: '14px 16px',
        boxShadow: '0 22px 54px rgba(0,0,0,0.72)',
        color: '#f2eefb',
        position: 'relative',
      }}
    >
      <button
        type="button"
        onClick={onClose}
        style={{
          position: 'absolute',
          top: 9,
          right: 9,
          background: 'transparent',
          border: 'none',
          color: '#8f81b0',
          cursor: 'pointer',
          padding: 2,
        }}
      >
        <X size={14} />
      </button>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 12 }}>
        <TileIcon tile={tile} size={28} />
        <div style={{ fontSize: 16, fontWeight: 700, marginTop: 6 }}>{tile.name}</div>
        {prop?.mortgaged && (
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: '#f87171',
              background: 'rgba(248,113,113,0.12)',
              padding: '2px 8px',
              borderRadius: 999,
              marginTop: 4,
            }}
          >
            Mortgaged
          </span>
        )}
      </div>

      {/* When / Get Rent Table */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 11,
          color: '#8d7fb0',
          marginBottom: 6,
        }}
      >
        <span>when</span>
        <span>get</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
        {rentRows.map((row) => (
          <div
            key={row.label}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '2px 6px',
              borderRadius: 5,
              background: row.active ? 'rgba(124, 82, 242, 0.22)' : 'transparent',
              color: row.active ? '#ffffff' : '#dfd8f2',
              fontWeight: row.active ? 600 : 400,
            }}
          >
            <span>{row.label}</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>{row.value}</span>
          </div>
        ))}
      </div>

      {/* Owner Actions: Build / Sell / Mortgage */}
      {isMine && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: tile.kind === 'property' ? 'space-between' : 'center',
            marginTop: 12,
            gap: 8,
          }}
        >
          {tile.kind === 'property' && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                disabled={!allowBuild}
                onClick={() => onBuildHouse(tile.index)}
                title={
                  prop?.houses === 4
                    ? `Build hotel ($${tile.houseCost})`
                    : `Build house ($${tile.houseCost})`
                }
                style={{
                  width: 34,
                  height: 30,
                  borderRadius: 7,
                  border: 'none',
                  background: allowBuild ? '#7952f2' : '#35274e',
                  color: allowBuild ? '#ffffff' : '#7b6d9c',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: allowBuild ? 'pointer' : 'not-allowed',
                }}
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                disabled={!allowSell}
                onClick={() => onSellHouse(tile.index)}
                title={`Sell house/hotel (+$${Math.floor((tile.houseCost ?? 0) / 2)})`}
                style={{
                  width: 34,
                  height: 30,
                  borderRadius: 7,
                  border: 'none',
                  background: allowSell ? '#7952f2' : '#35274e',
                  color: allowSell ? '#ffffff' : '#7b6d9c',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: allowSell ? 'pointer' : 'not-allowed',
                }}
              >
                <ArrowDown size={15} />
              </button>
            </div>
          )}

          {state.settings.mortgage && (
            <button
              type="button"
              disabled={!canMortgage}
              onClick={() => onToggleMortgage(tile.index)}
              title={
                prop?.mortgaged
                  ? `Unmortgage ($${Math.ceil((tile.price ?? 0) * 0.55)})`
                  : `Mortgage (+$${Math.floor((tile.price ?? 0) * 0.5)})`
              }
              style={{
                width: 34,
                height: 30,
                borderRadius: 7,
                border: 'none',
                background: canMortgage ? '#7952f2' : '#35274e',
                color: canMortgage ? '#ffffff' : '#7b6d9c',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: canMortgage ? 'pointer' : 'not-allowed',
              }}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      )}

      {/* Owner + Price Metadata */}
      {owner && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 12,
            paddingTop: 10,
            borderTop: '1px solid rgba(255,255,255,0.08)',
            fontSize: 12.5,
          }}
        >
          <span style={{ color: '#9c8ec0' }}>Owner</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
            <BlobAvatar color={owner.color} size={18} />
            <span>{owner.name}</span>
          </span>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: tile.kind === 'property' ? 'space-between' : 'center',
          marginTop: 10,
          paddingTop: owner ? 8 : 10,
          borderTop: owner ? 'none' : '1px solid rgba(255,255,255,0.08)',
          fontSize: 12,
          textAlign: 'center',
        }}
      >
        <div>
          <div style={{ color: '#8d7fb0', fontSize: 11 }}>Price</div>
          <div style={{ fontWeight: 700, fontSize: 13 }}>${tile.price}</div>
        </div>
        {tile.kind === 'property' && tile.houseCost && (
          <>
            <div>
              <Home size={13} style={{ color: '#c4b8df', marginBottom: 2 }} />
              <div style={{ fontWeight: 700, fontSize: 13 }}>${tile.houseCost}</div>
            </div>
            <div>
              <Building2 size={13} style={{ color: '#c4b8df', marginBottom: 2 }} />
              <div style={{ fontWeight: 700, fontSize: 13 }}>${tile.houseCost}</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
