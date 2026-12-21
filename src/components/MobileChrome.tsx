import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Bot,
  Crown,
  HelpCircle,
  Maximize2,
  MessageSquare,
  Minimize2,
  Plus,
  Send,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getBoardDefinition } from '../data/boards';
import type { ChatMessage, GameState, RoomSettings, TileDefinition } from '../types/game';
import { BlobAvatar } from './BlobAvatar';
import { RoomSettingsPanel } from './RoomSettingsPanel';
import { TileIcon } from './TileIcon';

interface MobileTopPlayersProps {
  state: GameState;
  localPlayerId: string;
  muted: boolean;
  isFullscreen: boolean;
  onGoHome: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onAddBot: () => void;
  onChangeAppearance: () => void;
}

export const MobileTopPlayers: React.FC<MobileTopPlayersProps> = ({
  state,
  localPlayerId,
  muted,
  isFullscreen,
  onGoHome,
  onToggleMute,
  onToggleFullscreen,
  onAddBot,
  onChangeAppearance,
}) => {
  const localPlayer = state.players.find((p) => p.id === localPlayerId);
  const isHost = localPlayer?.isHost ?? state.players.length === 0;
  const currentTurnPlayer = state.players[state.currentPlayerIndex];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%', flexShrink: 0 }}>
      {/* Compact Brand Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '2px 4px',
        }}
      >
        <button
          type="button"
          onClick={onGoHome}
          style={{ background: 'transparent', border: 'none', padding: 0, cursor: 'pointer' }}
        >
          <span className="grandstreet-wordmark" style={{ fontSize: 18 }}>
            <span className="brand-main">GRANDSTREET</span>
            <span className="brand-io">.IO</span>
          </span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {state.phase === 'lobby' && isHost && state.settings.allowBots && state.players.length < state.settings.maxPlayers && (
            <button
              type="button"
              onClick={onAddBot}
              className="ru-btn-secondary"
              style={{ padding: '4px 9px', fontSize: 11, borderRadius: 7 }}
            >
              + Bot
            </button>
          )}
          {state.phase === 'lobby' && (
            <button
              type="button"
              onClick={onChangeAppearance}
              className="ru-btn-secondary"
              style={{ padding: '4px 9px', fontSize: 11, borderRadius: 7 }}
            >
              Avatar
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label="Toggle sound"
            style={{ background: 'transparent', border: 'none', color: '#bfb4da', padding: 3, cursor: 'pointer' }}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit full screen' : 'Go full screen'}
            title={isFullscreen ? 'Exit full screen' : 'Go full screen'}
            style={{ background: 'transparent', border: 'none', color: '#bfb4da', padding: 3, cursor: 'pointer' }}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>

      {/* Players List Grid */}
      <div
        style={{
          background: '#2b1d42',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 10,
          padding: 4,
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 4,
        }}
      >
        {state.players.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', fontSize: 12, color: '#9c8ec0', padding: 6 }}>
            Waiting for players...
          </div>
        ) : (
          state.players.map((p) => {
            const isActive = state.phase !== 'lobby' && currentTurnPlayer?.id === p.id && !p.bankrupted;
            return (
              <div
                key={p.id}
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  padding: '6px 8px',
                  borderRadius: 8,
                  background: isActive ? 'rgba(131, 91, 246, 0.2)' : 'rgba(27, 17, 44, 0.55)',
                  border: isActive ? '1px solid rgba(167, 139, 250, 0.55)' : '1px solid rgba(255,255,255,0.05)',
                  opacity: p.bankrupted ? 0.45 : 1,
                  minWidth: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  <BlobAvatar color={p.color} size={18} />
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#f2eefb',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {p.name}
                  </span>
                  {p.isHost && <Crown size={11} color="#facc15" style={{ flexShrink: 0 }} />}
                  {p.isBot && <Bot size={11} color="#9c8ec0" style={{ flexShrink: 0 }} />}
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#e8e2f8', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                  ${p.cash}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

interface MobileBottomDockProps {
  state: GameState;
  localPlayerId: string;
  joined: boolean;
  chat: ChatMessage[];
  onOpenBankruptModal: () => void;
  onOpenCreateTrade: () => void;
  onInspectTrade: (tradeId: string) => void;
  onSelectProperty: (tile: TileDefinition) => void;
  onUpdateSettings: (patch: Partial<RoomSettings>) => void;
  onOpenRules: () => void;
  onSendChat: (text: string) => void;
}

export const MobileBottomDock: React.FC<MobileBottomDockProps> = ({
  state,
  localPlayerId,
  joined,
  chat,
  onOpenBankruptModal,
  onOpenCreateTrade,
  onInspectTrade,
  onSelectProperty,
  onUpdateSettings,
  onOpenRules,
  onSendChat,
}) => {
  const [showOptionsDrawer, setShowOptionsDrawer] = useState(false);
  const [draft, setDraft] = useState('');

  const board = getBoardDefinition(state.settings.boardMap);
  const localPlayer = state.players.find((p) => p.id === localPlayerId);
  const isHost = localPlayer?.isHost ?? state.players.length === 0;
  const myProperties = board.tiles.filter((t) => state.properties[t.index]?.ownerId === localPlayerId);
  const activeTrades = state.trades.filter((t) => t.status === 'pending');

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joined || !draft.trim()) return;
    onSendChat(draft);
    setDraft('');
  };

  return (
    <>
      <div
        style={{
          width: '100%',
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: '94px 1fr 1fr',
          gap: 6,
          alignItems: 'stretch',
          overflow: 'hidden',
        }}
      >
        {/* Left column: Bankrupt / Options / New Trade */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <button
            type="button"
            disabled={!joined || state.phase === 'lobby' || localPlayer?.bankrupted}
            onClick={onOpenBankruptModal}
            style={{
              background: '#cc6d51',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '8px 6px',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              opacity: !joined || state.phase === 'lobby' || localPlayer?.bankrupted ? 0.45 : 1,
            }}
          >
            Bankrupt
          </button>
          <button
            type="button"
            onClick={() => setShowOptionsDrawer(true)}
            className="ru-btn-secondary"
            style={{ padding: '8px 6px', fontSize: 12, borderRadius: 8, gap: 4 }}
          >
            <Settings size={12} />
            <span>Options</span>
          </button>
          <button
            type="button"
            disabled={!joined || state.phase === 'lobby' || localPlayer?.bankrupted}
            onClick={onOpenCreateTrade}
            className="ru-btn-primary"
            style={{
              padding: '8px 6px',
              fontSize: 12,
              borderRadius: 8,
              gap: 3,
              opacity: !joined || state.phase === 'lobby' || localPlayer?.bankrupted ? 0.45 : 1,
            }}
          >
            <Plus size={12} />
            <span>New Trade</span>
          </button>
        </div>

        {/* Middle column: Open Trades List */}
        <div
          style={{
            background: '#2b1d42',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 10,
            padding: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
            height: '100%',
            minHeight: 0,
            overflowY: 'auto',
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#bfb4da', display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
            <ArrowLeftRight size={11} />
            <span>Open Trades ({activeTrades.length})</span>
          </div>
          {activeTrades.length === 0 ? (
            <div style={{ fontSize: 11.5, color: '#7e6fa3', margin: 'auto 0', textAlign: 'center' }}>
              No trades
            </div>
          ) : (
            activeTrades.map((tr) => {
              const fromP = state.players.find((p) => p.id === tr.fromPlayerId);
              const toP = state.players.find((p) => p.id === tr.toPlayerId);
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => onInspectTrade(tr.id)}
                  style={{
                    background: 'rgba(27, 17, 44, 0.7)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 6,
                    padding: '5px 7px',
                    color: '#f2eefb',
                    fontSize: 11.5,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  {fromP?.name} → {toP?.name}
                </button>
              );
            })
          )}
        </div>

        {/* Right column: My Properties List */}
        <div
          style={{
            background: '#2b1d42',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 10,
            padding: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
            height: '100%',
            minHeight: 0,
            overflowY: 'auto',
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#bfb4da', flexShrink: 0 }}>
            My Properties ({myProperties.length})
          </div>
          {myProperties.length === 0 ? (
            <div style={{ fontSize: 11.5, color: '#7e6fa3', margin: 'auto 0', textAlign: 'center' }}>
              None yet
            </div>
          ) : (
            myProperties.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => onSelectProperty(tile)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'rgba(27, 17, 44, 0.7)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 6,
                  padding: '5px 7px',
                  color: '#f2eefb',
                  fontSize: 11.5,
                  textAlign: 'left',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <TileIcon tile={tile} size={14} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {tile.name}
                </span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Mobile Options & Chat Modal */}
      {showOptionsDrawer && (
        <div
          onClick={() => setShowOptionsDrawer(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(8, 4, 16, 0.74)',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            zIndex: 80,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 480,
              maxHeight: '82vh',
              overflowY: 'auto',
              background: '#26183b',
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              border: '1px solid rgba(255,255,255,0.1)',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 15, color: '#f5f2fc' }}>Options & Chat</strong>
              <button
                type="button"
                onClick={() => setShowOptionsDrawer(false)}
                style={{ background: 'transparent', border: 'none', color: '#bfb4da', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowOptionsDrawer(false);
                onOpenRules();
              }}
              className="ru-btn-secondary"
              style={{ padding: '8px 12px', fontSize: 13 }}
            >
              <HelpCircle size={14} />
              <span>How to Play / Rules</span>
            </button>

            {/* Quick Chat */}
            <div style={{ background: '#1b112c', borderRadius: 10, padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#bfb4da', display: 'flex', alignItems: 'center', gap: 5 }}>
                <MessageSquare size={12} />
                <span>Chat</span>
              </div>
              <div style={{ maxHeight: 110, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {chat.length === 0 ? (
                  <span style={{ fontSize: 12, color: '#7e6fa3' }}>No messages yet</span>
                ) : (
                  chat.map((m) => (
                    <div key={m.id} style={{ fontSize: 12, color: '#e6e0f5' }}>
                      <strong>{m.senderName}:</strong> {m.text}
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleChatSubmit} style={{ display: 'flex', gap: 6 }}>
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Say something..."
                  style={{
                    flex: 1,
                    background: '#2b1d42',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 8,
                    padding: '6px 10px',
                    color: '#fff',
                    fontSize: 12,
                  }}
                />
                <button type="submit" className="ru-btn-primary" style={{ padding: '6px 10px', borderRadius: 8 }}>
                  <Send size={13} />
                </button>
              </form>
            </div>

            <RoomSettingsPanel
              settings={state.settings}
              readOnly={!isHost || state.phase !== 'lobby'}
              onUpdate={onUpdateSettings}
            />
          </div>
        </div>
      )}
    </>
  );
};
