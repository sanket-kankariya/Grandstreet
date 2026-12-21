import React, { useState } from 'react';
import { ArrowRight, ShoppingCart } from 'lucide-react';
import { APPEARANCES } from '../data/appearances';
import { BlobAvatar } from './BlobAvatar';

interface AppearancePickerProps {
  selectedId: string;
  takenIds: string[];
  isAlreadyJoined?: boolean;
  onSelect: (id: string) => void;
  onConfirm: () => void;
  onOpenStore: () => void;
}

export const AppearancePicker: React.FC<AppearancePickerProps> = ({
  selectedId,
  takenIds,
  isAlreadyJoined = false,
  onSelect,
  onConfirm,
  onOpenStore,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '16px 12px',
        overflow: 'hidden',
      }}
    >
      <div />

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div
          style={{
            fontSize: 15,
            fontWeight: 500,
            color: '#e5dff3',
            marginBottom: 26,
          }}
        >
          Select your player appearance:
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 54px)',
            gap: '22px 24px',
            justifyItems: 'center',
            alignItems: 'center',
            marginBottom: 30,
          }}
        >
          {APPEARANCES.map((opt) => {
            const isSelected = selectedId === opt.id;
            const isHovered = hoveredId === opt.id;
            const isTaken = takenIds.includes(opt.id) && !isSelected;
            const showEyes = isSelected || isHovered;

            return (
              <button
                key={opt.id}
                type="button"
                disabled={isTaken}
                onClick={() => onSelect(opt.id)}
                onMouseEnter={() => setHoveredId(opt.id)}
                onMouseLeave={() => setHoveredId(null)}
                title={isTaken ? `${opt.name} (taken)` : opt.name}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: isTaken ? 'not-allowed' : 'pointer',
                  opacity: isTaken ? 0.25 : 1,
                  transform: showEyes ? 'scale(1.18)' : opt.id === 'indigo' ? 'scale(0.66)' : 'scale(1)',
                  transition: 'transform 0.16s ease, opacity 0.16s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <BlobAvatar
                  color={opt.color}
                  size={48}
                  showEyes={showEyes}
                  glow={showEyes}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onConfirm}
          className="ru-btn-primary"
          style={{
            padding: '11px 24px',
            fontSize: 15,
            fontWeight: 600,
            borderRadius: 10,
            background: 'linear-gradient(180deg, #6949cb 0%, #5034a8 100%)',
          }}
        >
          <span>{isAlreadyJoined ? 'Save appearance' : 'Join game'}</span>
          <ArrowRight size={17} />
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenStore}
        style={{
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.14)',
          color: '#dcd5ee',
          borderRadius: 9,
          padding: '9px 18px',
          fontSize: 13,
          fontWeight: 500,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          cursor: 'pointer',
        }}
      >
        <ShoppingCart size={15} />
        <span>Get more appearances</span>
      </button>
    </div>
  );
};
