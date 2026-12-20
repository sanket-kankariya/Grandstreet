import React, { useState } from 'react';
import { Crown, X } from 'lucide-react';
import { APPEARANCES } from '../data/appearances';
import type { Player, RoomSettings } from '../types/game';
import { BlobAvatar } from './BlobAvatar';
import { RoomSettingsPanel } from './RoomSettingsPanel';

export const BankruptModal: React.FC<{
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ onConfirm, onCancel }) => (
  <div className="ru-modal-backdrop" onClick={onCancel}>
    <div
      className="ru-modal-card"
      onClick={(e) => e.stopPropagation()}
      style={{ width: 410, maxWidth: '92vw', padding: '24px 26px', textAlign: 'center' }}
    >
      <button
        type="button"
        onClick={onCancel}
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
        <X size={18} />
      </button>

      <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>File your bankruptcy</div>
      <div style={{ fontSize: 13.5, color: '#dfd8f2', lineHeight: 1.45, marginBottom: 12 }}>
        Are you sure you want to bankrupt?
        <br />
        You will lose all your money and purchased properties!
      </div>
      <div style={{ fontSize: 13, color: '#cfc5e6', marginBottom: 20 }}>This cannot be undone.</div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
        <button
          type="button"
          onClick={onConfirm}
          className="ru-btn-coral"
          style={{ padding: '9px 20px', fontSize: 13.5 }}
        >
          Bankrupt
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="ru-btn-primary"
          style={{ padding: '9px 22px', fontSize: 13.5 }}
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
);

export const RoomSettingsModal: React.FC<{
  settings: RoomSettings;
  readOnly: boolean;
  onUpdate: (patch: Partial<RoomSettings>) => void;
  onClose: () => void;
}> = ({ settings, readOnly, onUpdate, onClose }) => (
  <div className="ru-modal-backdrop" onClick={onClose}>
    <div
      className="ru-modal-card"
      onClick={(e) => e.stopPropagation()}
      style={{
        width: 575,
        maxWidth: '94vw',
        maxHeight: '88vh',
        overflowY: 'auto',
        padding: '22px 26px',
      }}
    >
      <button
        type="button"
        onClick={onClose}
        style={{
          position: 'absolute',
          top: 14,
          right: 14,
          background: '#1b112c',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '50%',
          width: 30,
          height: 30,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#e5dff3',
          cursor: 'pointer',
        }}
      >
        <X size={16} />
      </button>

      <RoomSettingsPanel
        settings={settings}
        readOnly={readOnly}
        title="Room Settings"
        onUpdate={onUpdate}
      />
    </div>
  </div>
);

export const ProfileModal: React.FC<{
  currentName: string;
  onSave: (name: string) => void;
  onClose: () => void;
}> = ({ currentName, onSave, onClose }) => {
  const [name, setName] = useState(currentName);
  return (
    <div className="ru-modal-backdrop" onClick={onClose}>
      <form
        className="ru-modal-card"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) {
            onSave(name.trim());
            onClose();
          }
        }}
        style={{ width: 360, maxWidth: '92vw', padding: '22px 24px' }}
      >
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 14, textAlign: 'center' }}>
          Player Profile
        </div>
        <label style={{ display: 'block', fontSize: 12.5, color: '#a89bc4', marginBottom: 6 }}>
          Display Name
        </label>
        <input
          autoFocus
          maxLength={24}
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{
            width: '100%',
            background: '#1b112c',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 8,
            padding: '10px 12px',
            color: '#fff',
            fontSize: 14,
            marginBottom: 18,
          }}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" onClick={onClose} className="ru-btn-secondary" style={{ padding: '8px 16px', fontSize: 13 }}>
            Cancel
          </button>
          <button type="submit" className="ru-btn-primary" style={{ padding: '8px 18px', fontSize: 13 }}>
            Save
          </button>
        </div>
      </form>
    </div>
  );
};

export const StoreModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="ru-modal-backdrop" onClick={onClose}>
    <div
      className="ru-modal-card"
      onClick={(e) => e.stopPropagation()}
      style={{ width: 460, maxWidth: '94vw', padding: '22px 24px' }}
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
        <X size={18} />
      </button>
      <div style={{ fontSize: 17, fontWeight: 700, textAlign: 'center', marginBottom: 8 }}>
        Player Appearances
      </div>
      <div style={{ fontSize: 12.5, color: '#9c8ec0', textAlign: 'center', marginBottom: 18 }}>
        All 12 classic Grandstreet blob skins are unlocked for free in this room!
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        {APPEARANCES.map((a) => (
          <div
            key={a.id}
            style={{
              background: '#241838',
              borderRadius: 10,
              padding: '12px 8px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <BlobAvatar color={a.color} size={36} glow />
            <span style={{ fontSize: 11.5, color: '#e5dff3', fontWeight: 600 }}>{a.name}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export const RulesModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="ru-modal-backdrop" onClick={onClose}>
    <div
      className="ru-modal-card"
      onClick={(e) => e.stopPropagation()}
      style={{ width: 500, maxWidth: '94vw', padding: '22px 26px', maxHeight: '85vh', overflowY: 'auto' }}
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
      <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 12, textAlign: 'center' }}>
        How to Play Grandstreet.io
      </div>
      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.6, color: '#d8d0ec' }}>
        <li>Roll the dice to move clockwise. Passing START grants $200; landing directly on START grants $300.</li>
        <li>Click any unowned city, airport, or utility you land on to buy it or start a live auction.</li>
        <li>Own every city in a country color set to double base rent and unlock building Houses & Hotels (click a property on the board or in My properties).</li>
        <li>Roll doubles to roll again — but rolling doubles 3 times in a row sends you straight to Prison!</li>
        <li>Trade properties and cash with other players or bots at any time from the Trades panel.</li>
      </ul>
    </div>
  </div>
);

export const VictoryModal: React.FC<{
  winner: Player;
  onPlayAgain: () => void;
  onGoHome: () => void;
}> = ({ winner, onPlayAgain, onGoHome }) => (
  <div className="ru-modal-backdrop">
    <div
      className="ru-modal-card"
      style={{ width: 400, maxWidth: '92vw', padding: '28px 26px', textAlign: 'center' }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
        <Crown size={36} color="#facc15" />
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
        <BlobAvatar color={winner.color} size={58} glow />
      </div>
      <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>{winner.name} Wins!</div>
      <div style={{ fontSize: 13.5, color: '#a89bc4', marginBottom: 22 }}>
        Final balance: ${winner.cash} — Ruled the economy!
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
        <button type="button" onClick={onPlayAgain} className="ru-btn-primary" style={{ padding: '10px 20px', fontSize: 14 }}>
          Play Again
        </button>
        <button type="button" onClick={onGoHome} className="ru-btn-secondary" style={{ padding: '10px 18px', fontSize: 14 }}>
          Back to Lobby
        </button>
      </div>
    </div>
  </div>
);
