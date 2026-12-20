import React, { useState } from 'react';
import { ArrowLeftRight, MessageSquarePlus, Send, X } from 'lucide-react';
import { getBoardDefinition } from '../data/boards';
import type { GameState, TradeOffer } from '../types/game';
import { BlobAvatar } from './BlobAvatar';
import { TileIcon } from './TileIcon';

interface TradeModalProps {
  state: GameState;
  localPlayerId: string;
  inspectingTrade?: TradeOffer | null;
  onClose: () => void;
  onSendTrade: (params: {
    toPlayerId: string;
    offerCash: number;
    offerProperties: number[];
    requestCash: number;
    requestProperties: number[];
    note?: string;
  }) => void;
  onRespondTrade: (tradeId: string, accept: boolean) => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({
  state,
  localPlayerId,
  inspectingTrade = null,
  onClose,
  onSendTrade,
  onRespondTrade,
}) => {
  const board = getBoardDefinition(state.settings.boardMap);
  const me = state.players.find((p) => p.id === localPlayerId);
  const opponents = state.players.filter((p) => p.id !== localPlayerId && !p.bankrupted);

  const [targetId, setTargetId] = useState<string | null>(
    inspectingTrade
      ? inspectingTrade.fromPlayerId === localPlayerId
        ? inspectingTrade.toPlayerId
        : inspectingTrade.fromPlayerId
      : null
  );
  const [offerCash, setOfferCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);
  const [showNote, setShowNote] = useState(false);
  const [note, setNote] = useState('');

  if (inspectingTrade) {
    const from = state.players.find((p) => p.id === inspectingTrade.fromPlayerId);
    const to = state.players.find((p) => p.id === inspectingTrade.toPlayerId);
    if (!from || !to) return null;

    const isRecipient = inspectingTrade.toPlayerId === localPlayerId;

    return (
      <div className="ru-modal-backdrop" onClick={onClose}>
        <div
          className="ru-modal-card"
          onClick={(e) => e.stopPropagation()}
          style={{ width: 520, maxWidth: '94vw', padding: '20px 24px' }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              position: 'absolute',
              top: 14,
              right: 14,
              background: 'transparent',
              border: 'none',
              color: '#a89bc4',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>

          <div style={{ textAlign: 'center', fontSize: 15, fontWeight: 600, marginBottom: 18 }}>
            Trade Offer
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 24px 1fr', gap: 12, alignItems: 'start' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 12 }}>
                <BlobAvatar color={from.color} size={22} />
                <span style={{ fontWeight: 600, fontSize: 13.5 }}>{from.name}</span>
              </div>
              <div style={{ textAlign: 'center', marginBottom: 10 }}>
                <span
                  style={{
                    background: '#7b52f2',
                    color: '#fff',
                    padding: '4px 12px',
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {inspectingTrade.offer.cash} $
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {inspectingTrade.offer.propertyIndices.map((idx) => {
                  const t = board.tiles[idx];
                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: '#2a1c42',
                        padding: '8px 10px',
                        borderRadius: 8,
                        fontSize: 12.5,
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <TileIcon tile={t} size={18} />
                        <span>{t.name}</span>
                      </span>
                      <span style={{ color: '#a89bc4' }}>${t.price}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 4 }}>
              <ArrowLeftRight size={16} style={{ color: '#8f81b0' }} />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 12 }}>
                <BlobAvatar color={to.color} size={22} />
                <span style={{ fontWeight: 600, fontSize: 13.5 }}>{to.name}</span>
              </div>
              <div style={{ textAlign: 'center', marginBottom: 10 }}>
                <span
                  style={{
                    background: '#7b52f2',
                    color: '#fff',
                    padding: '4px 12px',
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {inspectingTrade.request.cash} $
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {inspectingTrade.request.propertyIndices.map((idx) => {
                  const t = board.tiles[idx];
                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: '#2a1c42',
                        padding: '8px 10px',
                        borderRadius: 8,
                        fontSize: 12.5,
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <TileIcon tile={t} size={18} />
                        <span>{t.name}</span>
                      </span>
                      <span style={{ color: '#a89bc4' }}>${t.price}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {inspectingTrade.note && (
            <div style={{ marginTop: 14, textAlign: 'center', fontSize: 12, color: '#bfb4da' }}>
              “{inspectingTrade.note}”
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 20 }}>
            {isRecipient ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onRespondTrade(inspectingTrade.id, true);
                    onClose();
                  }}
                  className="ru-btn-primary"
                  style={{ padding: '9px 22px', fontSize: 13.5 }}
                >
                  Accept trade
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRespondTrade(inspectingTrade.id, false);
                    onClose();
                  }}
                  className="ru-btn-coral"
                  style={{ padding: '9px 20px', fontSize: 13.5 }}
                >
                  Decline
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="ru-btn-secondary"
                style={{ padding: '9px 22px', fontSize: 13.5 }}
              >
                Close
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Step 1: Select Opponent (Screenshot 14)
  if (!targetId || !me) {
    return (
      <div className="ru-modal-backdrop" onClick={onClose}>
        <div
          className="ru-modal-card"
          onClick={(e) => e.stopPropagation()}
          style={{ width: 320, maxWidth: '92vw', padding: '20px 20px 22px' }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              background: 'transparent',
              border: 'none',
              color: '#a89bc4',
              cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>

          <div style={{ textAlign: 'center', fontSize: 15, fontWeight: 600, marginBottom: 14 }}>
            Create a trade
          </div>
          <div style={{ textAlign: 'center', fontSize: 13, color: '#a89bc4', marginBottom: 16 }}>
            Select a player to trade with:
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {opponents.map((opp) => (
              <button
                key={opp.id}
                type="button"
                onClick={() => setTargetId(opp.id)}
                className="ru-btn-secondary"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  fontSize: 14,
                  background: '#2c1f43',
                  borderRadius: 9,
                }}
              >
                <BlobAvatar color={opp.color} size={20} />
                <span>{opp.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const target = state.players.find((p) => p.id === targetId);
  if (!target) return null;

  const myTradeables = board.tiles.filter(
    (t) => state.properties[t.index]?.ownerId === me.id && state.properties[t.index]?.houses === 0
  );
  const targetTradeables = board.tiles.filter(
    (t) => state.properties[t.index]?.ownerId === target.id && state.properties[t.index]?.houses === 0
  );

  const toggleIndex = (list: number[], setList: (next: number[]) => void, idx: number) => {
    if (list.includes(idx)) setList(list.filter((x) => x !== idx));
    else setList([...list, idx]);
  };

  const canSend =
    offerCash > 0 || requestCash > 0 || offerProps.length > 0 || requestProps.length > 0;

  return (
    <div className="ru-modal-backdrop" onClick={onClose}>
      <div
        className="ru-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{ width: 575, maxWidth: '95vw', padding: '20px 24px 22px' }}
      >
        <button
          type="button"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            background: 'transparent',
            border: 'none',
            color: '#a89bc4',
            cursor: 'pointer',
          }}
        >
          <X size={18} />
        </button>

        <div style={{ textAlign: 'center', fontSize: 15, fontWeight: 600, marginBottom: 18 }}>
          Create a trade
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 26px 1fr', gap: 10 }}>
          {/* Left Side (Local Player) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <BlobAvatar color={me.color} size={22} />
              <span style={{ fontSize: 14, fontWeight: 600 }}>{me.name}</span>
            </div>

            <div>
              <input
                type="range"
                min={0}
                max={Math.max(0, me.cash)}
                value={offerCash}
                onChange={(e) => setOfferCash(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#ffffff' }}
              />
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 11,
                  color: '#8f81b0',
                }}
              >
                <span>0</span>
                <span>{Math.max(0, me.cash)}</span>
              </div>
              <div style={{ textAlign: 'center', marginTop: 4 }}>
                <span
                  style={{
                    background: '#7b52f2',
                    color: '#ffffff',
                    padding: '4px 12px',
                    borderRadius: 999,
                    fontSize: 12.5,
                    fontWeight: 700,
                  }}
                >
                  {offerCash} $
                </span>
              </div>
            </div>

            <div style={{ maxHeight: 205, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {myTradeables.map((tile) => {
                const selected = offerProps.includes(tile.index);
                return (
                  <button
                    key={tile.index}
                    type="button"
                    onClick={() => toggleIndex(offerProps, setOfferProps, tile.index)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 11px',
                      borderRadius: 9,
                      border: selected ? '1px solid #8a63f6' : '1px solid rgba(255,255,255,0.08)',
                      background: selected ? 'rgba(123, 82, 242, 0.28)' : '#241838',
                      color: '#f2eefb',
                      cursor: 'pointer',
                      fontSize: 12.5,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <TileIcon tile={tile} size={18} />
                      <span>{tile.name}</span>
                    </span>
                    <span style={{ color: '#a89bc4' }}>${tile.price}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center Arrow Divider */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              paddingTop: 2,
            }}
          >
            <ArrowLeftRight size={16} style={{ color: '#9c8ec0', marginBottom: 14 }} />
            <div
              style={{
                width: 2,
                flex: 1,
                background: 'linear-gradient(180deg, rgba(124,82,242,0.45), rgba(124,82,242,0.05))',
              }}
            />
          </div>

          {/* Right Side (Target Player) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <BlobAvatar color={target.color} size={22} />
              <span style={{ fontSize: 14, fontWeight: 600 }}>{target.name}</span>
            </div>

            <div>
              <input
                type="range"
                min={0}
                max={Math.max(0, target.cash)}
                value={requestCash}
                onChange={(e) => setRequestCash(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#ffffff' }}
              />
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 11,
                  color: '#8f81b0',
                }}
              >
                <span>0</span>
                <span>{Math.max(0, target.cash)}</span>
              </div>
              <div style={{ textAlign: 'center', marginTop: 4 }}>
                <span
                  style={{
                    background: '#7b52f2',
                    color: '#ffffff',
                    padding: '4px 12px',
                    borderRadius: 999,
                    fontSize: 12.5,
                    fontWeight: 700,
                  }}
                >
                  {requestCash} $
                </span>
              </div>
            </div>

            <div style={{ maxHeight: 205, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {targetTradeables.map((tile) => {
                const selected = requestProps.includes(tile.index);
                return (
                  <button
                    key={tile.index}
                    type="button"
                    onClick={() => toggleIndex(requestProps, setRequestProps, tile.index)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 11px',
                      borderRadius: 9,
                      border: selected ? '1px solid #8a63f6' : '1px solid rgba(255,255,255,0.08)',
                      background: selected ? 'rgba(123, 82, 242, 0.28)' : '#241838',
                      color: '#f2eefb',
                      cursor: 'pointer',
                      fontSize: 12.5,
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <TileIcon tile={tile} size={18} />
                      <span>{tile.name}</span>
                    </span>
                    <span style={{ color: '#a89bc4' }}>${tile.price}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {showNote && (
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add an optional trade note..."
            style={{
              width: '100%',
              marginTop: 12,
              background: '#1b112c',
              border: '1px solid rgba(255,255,255,0.09)',
              borderRadius: 8,
              padding: '8px 12px',
              color: '#f2eefb',
              fontSize: 12.5,
            }}
          />
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            marginTop: 18,
          }}
        >
          <button
            type="button"
            onClick={() => setShowNote(!showNote)}
            title="Attach message"
            style={{
              position: 'absolute',
              left: 0,
              background: 'transparent',
              border: 'none',
              color: '#9c8ec0',
              cursor: 'pointer',
              padding: 4,
            }}
          >
            <MessageSquarePlus size={18} />
          </button>

          <button
            type="button"
            disabled={!canSend}
            onClick={() => {
              onSendTrade({
                toPlayerId: target.id,
                offerCash,
                offerProperties: offerProps,
                requestCash,
                requestProperties: requestProps,
                note: note.trim() || undefined,
              });
              onClose();
            }}
            className="ru-btn-primary"
            style={{ padding: '9px 22px', fontSize: 13.5 }}
          >
            <Send size={14} />
            <span>Send trade</span>
          </button>
        </div>
      </div>
    </div>
  );
};
