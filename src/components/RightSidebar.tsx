import React from 'react';
import {
  ArrowLeftRight,
  Bot,
  Crown,
  Eye,
  Play,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { getBoardDefinition } from '../data/boards';
import type { GameState, RoomSettings, TileDefinition } from '../types/game';
import { BlobAvatar } from './BlobAvatar';
import { RoomSettingsPanel } from './RoomSettingsPanel';
import { TileIcon } from './TileIcon';

interface RightSidebarProps {
  state: GameState;
  localPlayerId: string;
  joined: boolean;
  onUpdateSettings: (patch: Partial<RoomSettings>) => void;
  onChangeAppearance: () => void;
  onAddBot: () => void;
  onOpenBankruptModal: () => void;
  onOpenCreateTrade: () => void;
  onInspectTrade: (tradeId: string) => void;
  onCancelTrade: (tradeId: string) => void;
  onSelectProperty: (tile: TileDefinition) => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  state,
  localPlayerId,
  joined,
  onUpdateSettings,
  onChangeAppearance,
  onAddBot,
  onOpenBankruptModal,
  onOpenCreateTrade,
  onInspectTrade,
  onCancelTrade,
  onSelectProperty,
}) => {
  const board = getBoardDefinition(state.settings.boardMap);
  const localPlayer = state.players.find((p) => p.id === localPlayerId);
  const isHost = localPlayer?.isHost ?? state.players.length === 0;
  const currentTurnPlayer = state.players[state.currentPlayerIndex];

  const myProperties = board.tiles.filter(
    (t) => state.properties[t.index]?.ownerId === localPlayerId
  );
  const activeTrades = state.trades.filter((t) => t.status === 'pending');

  const now = Date.now();

  return (
    <aside
      className="ru-right-sidebar"
      style={{
        width: 274,
        flexShrink: 0,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        overflow: 'hidden',
      }}
    >
      {/* Players List Card */}
      <div
        style={{
          background: '#2b1d42',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 12,
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        {state.players.length === 0 ? (
          <div style={{ padding: '14px 16px', fontSize: 13, color: '#9c8ec0', textAlign: 'center' }}>
            Waiting for players to join...
          </div>
        ) : (
          state.players.map((p) => {
            const isActiveTurn = state.phase !== 'lobby' && currentTurnPlayer?.id === p.id && !p.bankrupted;
            const latestDelta = state.cashDeltas
              .filter((d) => d.playerId === p.id && now - d.createdAt < 3500)
              .slice(-1)[0];

            return (
              <div
                key={p.id}
                style={{
                  position: 'relative',
                  padding: '10px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  borderBottom: '1px solid rgba(255,255,255,0.05)',
                  background: isActiveTurn ? 'rgba(255,255,255,0.03)' : 'transparent',
                  opacity: p.bankrupted ? 0.44 : 1,
                }}
              >
                {isActiveTurn && (
                  <span
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 6,
                      bottom: 6,
                      width: 3,
                      borderRadius: '0 3px 3px 0',
                      background: '#e5dff3',
                    }}
                  />
                )}

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    <BlobAvatar color={p.color} size={26} dimmed={p.bankrupted} />
                    {!p.isBot && (
                      <span
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          background: '#382956',
                          border: '1px solid rgba(255,255,255,0.12)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 10,
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {p.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span
                      style={{
                        fontSize: 13.5,
                        fontWeight: 600,
                        color: p.bankrupted ? '#9c8ec0' : '#f4f0fc',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {p.name}
                    </span>
                    {p.isBot && <Bot size={14} style={{ color: '#8f81b0', flexShrink: 0 }} />}
                    {p.isHost && <Crown size={14} style={{ color: '#ca8a04', flexShrink: 0 }} />}
                  </div>

                  {state.phase !== 'lobby' && (
                    <div style={{ position: 'relative', textAlign: 'right', flexShrink: 0 }}>
                      {latestDelta && (
                        <span
                          key={latestDelta.id}
                          className="cash-delta-float"
                          style={{
                            position: 'absolute',
                            right: 0,
                            top: -13,
                            fontSize: 11,
                            fontWeight: 700,
                            color: latestDelta.amount > 0 ? '#4ade80' : '#ef6464',
                          }}
                        >
                          {latestDelta.amount > 0 ? `${latestDelta.amount}` : `${latestDelta.amount}`}
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: 14,
                          fontWeight: 700,
                          fontVariantNumeric: 'tabular-nums',
                          color: p.cash < 0 ? '#ef6464' : '#f2eefb',
                        }}
                      >
                        ${p.cash}
                      </span>
                    </div>
                  )}
                </div>

                {state.phase === 'lobby' && p.id === localPlayerId && joined && (
                  <div style={{ display: 'flex', gap: 6, marginLeft: 34 }}>
                    <button
                      type="button"
                      onClick={onChangeAppearance}
                      style={{
                        background: 'transparent',
                        border: '1px solid rgba(255,255,255,0.14)',
                        color: '#dcd5ee',
                        borderRadius: 7,
                        padding: '4px 10px',
                        fontSize: 11.5,
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      Change appearance
                    </button>
                    {isHost && state.players.length < state.settings.maxPlayers && (
                      <button
                        type="button"
                        onClick={onAddBot}
                        style={{
                          background: '#31214a',
                          border: '1px solid rgba(255,255,255,0.1)',
                          color: '#dcd5ee',
                          borderRadius: 7,
                          padding: '4px 9px',
                          fontSize: 11.5,
                          fontWeight: 500,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <UserPlus size={12} />
                        <span>Bot</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Lobby: Game Settings Panel OR Active Game: Bankrupt + Trades + My Properties */}
      {state.phase === 'lobby' ? (
        <div
          style={{
            flex: 1,
            background: '#2b1d42',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 12,
            padding: '12px 14px',
            overflowY: 'auto',
          }}
        >
          <RoomSettingsPanel
            settings={state.settings}
            readOnly={!isHost}
            onUpdate={onUpdateSettings}
          />
        </div>
      ) : (
        <>
          {/* Bankrupt Button */}
          {joined && localPlayer && !localPlayer.bankrupted && state.phase !== 'game_over' && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={onOpenBankruptModal}
                className="ru-btn-coral"
                style={{ padding: '7px 14px', fontSize: 12.5 }}
              >
                <Play size={12} fill="currentColor" />
                <span>Bankrupt</span>
              </button>
            </div>
          )}

          {/* Trades Panel */}
          <div
            style={{
              background: '#2b1d42',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 12,
              padding: '10px 13px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <span style={{ flex: 1 }} />
              <span style={{ fontSize: 13.5, fontWeight: 600, color: '#cfc5e6' }}>Trades</span>
              <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  disabled={!joined || !localPlayer || localPlayer.bankrupted || state.phase === 'game_over'}
                  onClick={onOpenCreateTrade}
                  className="ru-btn-primary"
                  style={{ padding: '5px 10px', fontSize: 12, borderRadius: 7 }}
                >
                  <Plus size={13} />
                  <span>Create</span>
                </button>
              </div>
            </div>

            {activeTrades.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 110, overflowY: 'auto' }}>
                {activeTrades.map((tr) => {
                  const from = state.players.find((p) => p.id === tr.fromPlayerId);
                  const to = state.players.find((p) => p.id === tr.toPlayerId);
                  if (!from || !to) return null;
                  const canManage =
                    tr.fromPlayerId === localPlayerId || tr.toPlayerId === localPlayerId;
                  return (
                    <div
                      key={tr.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        padding: '6px 8px',
                        borderRadius: 8,
                        background: '#191027',
                        fontSize: 12,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                        <BlobAvatar color={from.color} size={16} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {from.name}
                        </span>
                        <ArrowLeftRight size={12} style={{ color: '#8f81b0', flexShrink: 0 }} />
                        <BlobAvatar color={to.color} size={16} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {to.name}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => onInspectTrade(tr.id)}
                          title="View trade"
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#bfb4da',
                            cursor: 'pointer',
                            padding: 3,
                          }}
                        >
                          <Eye size={14} />
                        </button>
                        {canManage && tr.fromPlayerId === localPlayerId && (
                          <button
                            type="button"
                            onClick={() => onCancelTrade(tr.id)}
                            title="Cancel trade"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#ef6464',
                              cursor: 'pointer',
                              padding: 3,
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* My Properties List */}
          <div
            style={{
              flex: 1,
              minHeight: 120,
              background: '#2b1d42',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 12,
              padding: '11px 13px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                textAlign: 'center',
                fontSize: 13.5,
                fontWeight: 600,
                color: '#9c8ec0',
                marginBottom: 8,
              }}
            >
              My properties ({myProperties.length})
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {myProperties.map((tile) => {
                const prop = state.properties[tile.index];
                return (
                  <button
                    key={tile.index}
                    type="button"
                    onClick={() => onSelectProperty(tile)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      borderRadius: 8,
                      padding: '6px 8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      color: '#ece7f7',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                      <TileIcon tile={tile} size={18} />
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{tile.name}</span>
                    </span>
                    <span style={{ fontSize: 11.5, color: '#9c8ec0' }}>
                      {prop?.mortgaged
                        ? 'Mortgaged'
                        : prop?.houses === 5
                          ? 'Hotel'
                          : prop?.houses
                            ? `${prop.houses}H`
                            : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </aside>
  );
};
