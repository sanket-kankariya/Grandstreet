import React, { useState } from 'react';
import {
  Copy,
  Check,
  HelpCircle,
  Info,
  Maximize2,
  MessageSquare,
  Minimize2,
  Send,
  Settings,
  Volume1,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ChatMessage } from '../types/game';
import { BlobAvatar } from './BlobAvatar';

interface LeftSidebarProps {
  roomId: string;
  joined: boolean;
  inActiveGame: boolean;
  localPlayerId: string;
  chat: ChatMessage[];
  muted: boolean;
  volume: number;
  chatMuted: boolean;
  zoomed: boolean;
  isFullscreen: boolean;
  onGoHome: () => void;
  onToggleMute: () => void;
  onVolumeChange: (volume: number) => void;
  onToggleChatMute: () => void;
  onToggleZoom: () => void;
  onToggleFullscreen: () => void;
  onOpenRules: () => void;
  onOpenSettingsModal: () => void;
  onSendChat: (text: string) => void;
}

const DiscordIcon: React.FC<{ size?: number }> = ({ size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.01.06.02.09.01 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02zM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12z" />
  </svg>
);

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  roomId,
  joined,
  inActiveGame,
  localPlayerId,
  chat,
  muted,
  volume,
  chatMuted,
  zoomed,
  isFullscreen,
  onGoHome,
  onToggleMute,
  onVolumeChange,
  onToggleChatMute,
  onToggleZoom,
  onToggleFullscreen,
  onOpenRules,
  onOpenSettingsModal,
  onSendChat,
}) => {
  const [copied, setCopied] = useState(false);
  const [showAd, setShowAd] = useState(true);
  const [showVolumePopover, setShowVolumePopover] = useState(false);
  const [chatCollapsed, setChatCollapsed] = useState(false);
  const [draft, setDraft] = useState('');

  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/#/room/${roomId}`
      : `https://grandstreet.io/room/${roomId}`;

  const displayUrl = `https://grandstreet.io/room/${roomId}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joined || !draft.trim()) return;
    onSendChat(draft);
    setDraft('');
  };

  return (
    <aside
      className="ru-left-sidebar"
      style={{
        width: 274,
        flexShrink: 0,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {/* Top Brand + 4 Utility Icons matching Screenshot (1) & (9) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '2px 2px 4px',
        }}
      >
        <button
          type="button"
          onClick={onGoHome}
          title="Back to Home"
          style={{
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
          }}
        >
          <span className="grandstreet-wordmark" style={{ fontSize: 21 }}>
            <span className="brand-main">GRANDSTREET</span>
            <span className="brand-io">.IO</span>
          </span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#bfb4da' }}>
          <button
            type="button"
            onClick={onOpenRules}
            title="Community"
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 3 }}
          >
            <DiscordIcon size={17} />
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            title="Rules & Tips"
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 3 }}
          >
            <HelpCircle size={17} />
          </button>
          <div style={{ position: 'relative', display: 'inline-flex' }}>
            <button
              type="button"
              onClick={() => setShowVolumePopover((v) => !v)}
              title={muted ? 'Audio muted (click for volume)' : `Volume ${Math.round(volume * 100)}%`}
              aria-label="Volume"
              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 3 }}
            >
              <VolumeIcon size={17} />
            </button>
            {showVolumePopover && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  zIndex: 50,
                  background: '#221636',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: 10,
                  padding: '10px 12px',
                  boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  minWidth: 185,
                }}
              >
                <button
                  type="button"
                  onClick={onToggleMute}
                  title={muted ? 'Unmute game audio' : 'Mute game audio'}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: muted ? '#f87171' : '#e2dbf5',
                    cursor: 'pointer',
                    padding: 2,
                    display: 'inline-flex',
                  }}
                >
                  <VolumeIcon size={16} />
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={muted ? 0 : volume}
                  aria-label="Game volume"
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  style={{ flex: 1, accentColor: '#8b5cf6', cursor: 'pointer' }}
                />
                <span
                  style={{
                    fontSize: 11.5,
                    color: '#bfb4da',
                    minWidth: 32,
                    textAlign: 'right',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {muted ? '0%' : `${Math.round(volume * 100)}%`}
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleZoom}
            title={zoomed ? 'Reset board zoom' : 'Zoom board'}
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 3 }}
          >
            {zoomed ? <ZoomOut size={17} /> : <ZoomIn size={17} />}
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit full screen' : 'Go full screen'}
            aria-label={isFullscreen ? 'Exit full screen' : 'Go full screen'}
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 3 }}
          >
            {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
        </div>
      </div>

      {/* Share This Game Card */}
      <div
        style={{
          background: '#2b1d42',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 12,
          padding: '11px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            fontSize: 13,
            fontWeight: 600,
            color: '#c9bedf',
          }}
        >
          <span>Share this game</span>
          <span title="Copy this link to open in another tab or share with friends">
            <Info size={13} style={{ color: '#8f81b0' }} />
          </span>
        </div>

        <div style={{ display: 'flex', gap: 4, alignItems: 'center', minWidth: 0 }}>
          <input
            readOnly
            value={displayUrl}
            onClick={(e) => e.currentTarget.select()}
            style={{
              flex: 1,
              minWidth: 0,
              background: '#1b112c',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: 7,
              padding: '6px 6px',
              color: '#d8d0ec',
              fontSize: 11,
              outline: 'none',
            }}
          />
          <button
            type="button"
            onClick={handleCopy}
            className="ru-btn-secondary"
            style={{
              padding: '6px 6px',
              fontSize: 11,
              background: '#2d2045',
              borderRadius: 7,
              flexShrink: 0,
            }}
          >
            {copied ? <Check size={11} color="#4ade80" /> : <Copy size={11} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          {inActiveGame && (
            <button
              type="button"
              onClick={onOpenSettingsModal}
              title="View room settings"
              className="ru-settings-inline-btn"
              style={{
                background: '#150d21',
                border: '1px solid rgba(255,255,255,0.07)',
                color: '#e5dff3',
                borderRadius: 7,
                padding: '6px 6px',
                fontSize: 10.5,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 1,
                minWidth: 0,
                overflow: 'hidden',
              }}
            >
              <Settings size={11} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>View room settings</span>
            </button>
          )}
        </div>
      </div>

      {/* Closable Ad Slot in lobby */}
      {showAd && !inActiveGame && (
        <div
          style={{
            height: 150,
            flexShrink: 0,
            borderRadius: 10,
            background: '#140c1f',
            border: '1px solid rgba(255,255,255,0.04)',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#6b5e8a',
            fontSize: 12,
          }}
        >
          <span>advertisement</span>
          <button
            type="button"
            onClick={() => setShowAd(false)}
            title="Hide placeholder"
            style={{
              position: 'absolute',
              top: 6,
              right: 6,
              background: 'transparent',
              border: 'none',
              color: '#8f81b0',
              cursor: 'pointer',
              padding: 3,
            }}
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Chat Panel */}
      <div
        style={{
          flex: 1,
          minHeight: chatCollapsed ? 'auto' : 190,
          background: '#2b1d42',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 12,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 12px',
            borderBottom: chatCollapsed ? 'none' : '1px solid rgba(255,255,255,0.05)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#7e709e' }}>
            <button
              type="button"
              onClick={onToggleChatMute}
              title={chatMuted ? 'Unmute chat notifications' : 'Mute chat notifications'}
              style={{
                background: 'transparent',
                border: 'none',
                color: chatMuted ? '#f87171' : 'inherit',
                cursor: 'pointer',
                padding: 2,
              }}
            >
              {chatMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
            <button
              type="button"
              onClick={() => setChatCollapsed(!chatCollapsed)}
              title={chatCollapsed ? 'Expand chat' : 'Collapse chat'}
              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 2 }}
            >
              {chatCollapsed ? <Maximize2 size={13} /> : <Minimize2 size={13} />}
            </button>
          </div>
          <span style={{ fontSize: 13.5, fontWeight: 600, color: '#cfc5e6' }}>Chat</span>
          <span style={{ width: 34 }} />
        </div>

        {!chatCollapsed && (
          <>
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {chat.length === 0 ? (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    color: '#7a6d99',
                    fontSize: 12.5,
                  }}
                >
                  <MessageSquare size={14} />
                  <span>No messages yet</span>
                </div>
              ) : (
                chat.map((msg) => {
                  const isMine = msg.senderId === localPlayerId;
                  return (
                    <div
                      key={msg.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: isMine ? 'flex-end' : 'flex-start',
                        gap: 7,
                      }}
                    >
                      {!isMine && <BlobAvatar color={msg.senderColor} size={22} />}
                      <div
                        style={{
                          maxWidth: '78%',
                          background: isMine ? '#49386b' : '#33244c',
                          borderRadius: 10,
                          padding: '7px 11px',
                          fontSize: 12.5,
                          lineHeight: 1.35,
                          color: '#f2eefb',
                          wordBreak: 'break-word',
                        }}
                      >
                        {!isMine && (
                          <div style={{ fontSize: 10.5, color: '#a89bc4', marginBottom: 2 }}>
                            {msg.senderName}
                          </div>
                        )}
                        <div>{msg.text}</div>
                      </div>
                      {isMine && <BlobAvatar color={msg.senderColor} size={22} />}
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              style={{
                padding: '8px 10px',
                borderTop: '1px solid rgba(255,255,255,0.05)',
                display: 'flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <input
                type="text"
                disabled={!joined}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={joined ? 'Say something...' : 'Only game players can send chat messages'}
                style={{
                  flex: 1,
                  minWidth: 0,
                  background: '#170e23',
                  border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: 999,
                  padding: '8px 13px',
                  color: '#f2eefb',
                  fontSize: 12,
                  outline: 'none',
                }}
              />
              {joined && (
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: draft.trim() ? '#6c45e0' : '#2d2045',
                    border: 'none',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: draft.trim() ? 'pointer' : 'default',
                    flexShrink: 0,
                  }}
                >
                  <Send size={13} />
                </button>
              )}
            </form>
          </>
        )}
      </div>
    </aside>
  );
};
