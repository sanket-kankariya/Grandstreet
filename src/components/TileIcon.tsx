import React from 'react';
import type { TileDefinition } from '../types/game';
import { CountryFlag } from './CountryFlag';

interface TileIconProps {
  tile: TileDefinition;
  size?: number | string;
}

export const TileIcon: React.FC<TileIconProps> = ({ tile, size = 22 }) => {
  const svgStyle: React.CSSProperties = {
    width: size,
    height: size,
    display: 'block',
    flexShrink: 0,
  };

  if (tile.kind === 'property' && tile.country) {
    return <CountryFlag code={tile.country} size={size} />;
  }

  if (tile.kind === 'airport') {
    return (
      <svg style={svgStyle} viewBox="0 0 24 24" fill="none">
        <path
          d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0v5l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2z"
          fill="#d9d4eb"
        />
      </svg>
    );
  }

  if (tile.kind === 'utility') {
    if (tile.utilityKind === 'power') {
      return (
        <svg style={svgStyle} viewBox="0 0 24 24" fill="none">
          <path
            d="M13 2L4.5 13.5H11L10 22L19.5 10.5H13L13 2Z"
            fill="#facc15"
            stroke="#eab308"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      );
    }
    if (tile.utilityKind === 'gas') {
      return (
        <svg style={svgStyle} viewBox="0 0 24 24" fill="none">
          <path
            d="M12.5 2C12.5 2 18 7.5 18 13.5a6 6 0 1 1-12 0c0-3.2 1.9-6.2 3.3-8.1.3-.4.9-.2.9.3 0 1.4.8 2.3 1.7 2.8.2-2.2.6-4.7.6-6.5z"
            fill="#38bdf8"
          />
          <path
            d="M12 10.5c1.8 1.5 3 3.2 3 5a3 3 0 1 1-6 0c0-1.6 1.2-3.4 3-5z"
            fill="#f97316"
          />
        </svg>
      );
    }
    return (
      <svg style={svgStyle} viewBox="0 0 24 24" fill="none">
        <path
          d="M5 10h9a3 3 0 0 1 3 3v2h-3v-2H5v-3zm5-5h4v2h-4V5zm1 2h2v3h-2V7z"
          fill="#60a5fa"
        />
        <path d="M16.5 17.2c.9 1.3 1.5 2.1 1.5 2.8a1.5 1.5 0 1 1-3 0c0-.7.6-1.5 1.5-2.8z" fill="#38bdf8" />
      </svg>
    );
  }

  if (tile.kind === 'treasure') {
    return (
      <svg style={svgStyle} viewBox="0 0 24 24" fill="none">
        <rect x="2.5" y="8.5" width="19" height="11" rx="2.5" fill="#b45309" />
        <path d="M2.5 9.8A4.5 4.5 0 0 1 7 5h10a4.5 4.5 0 0 1 4.5 4.8V11H2.5V9.8z" fill="#f59e0b" />
        <rect x="2.5" y="10.4" width="19" height="2" fill="#78350f" />
        <rect x="10" y="9" width="4" height="5.2" rx="1" fill="#fde047" />
        <circle cx="12" cy="11.6" r="0.9" fill="#78350f" />
      </svg>
    );
  }

  if (tile.kind === 'surprise') {
    return (
      <svg style={svgStyle} viewBox="0 0 24 24" fill="none">
        <defs>
          <linearGradient id="ru_surprise_q" x1="6" y1="3" x2="18" y2="21" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f9a8d4" />
            <stop offset="45%" stopColor="#f472b6" />
            <stop offset="100%" stopColor="#db2777" />
          </linearGradient>
        </defs>
        <path
          transform="rotate(8 12 12)"
          d="M7.6 7.8C7.6 5 9.8 3.2 12.6 3.2c2.9 0 4.9 1.7 4.9 4.2 0 1.9-1 3.1-2.7 4.1-1.3.7-1.7 1.3-1.7 2.4v.8h-3v-1.1c0-2 .8-3.1 2.5-4.1 1.1-.6 1.7-1.2 1.7-2.1 0-1-.8-1.7-1.8-1.7-1.1 0-1.8.7-1.9 2.1H7.6zm3.9 9.2a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z"
          fill="url(#ru_surprise_q)"
        />
      </svg>
    );
  }

  if (tile.kind === 'tax') {
    if (tile.taxPercent) {
      return (
        <svg style={svgStyle} viewBox="0 0 24 24" fill="none">
          <rect x="3.5" y="6.5" width="16.5" height="11" rx="2" fill="#475569" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="6.5" y1="10.2" x2="11" y2="10.2" stroke="#e2e8f0" strokeWidth="1.4" />
          <line x1="6.5" y1="13.5" x2="10" y2="13.5" stroke="#94a3b8" strokeWidth="1.4" />
          <path d="M13.2 15.2l5.2-6.2" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg style={svgStyle} viewBox="0 0 24 24" fill="none">
        <circle cx="11.5" cy="14" r="5.3" stroke="#cbd5e1" strokeWidth="2.1" />
        <polygon points="14,3.2 17.8,6.5 14.2,9.5 10.6,6.8" fill="#7dd3fc" />
      </svg>
    );
  }

  if (tile.kind === 'go_to_prison') {
    return (
      <svg style={svgStyle} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3c-4 0-7 2.8-7 6.3 0 2.1 1.1 4 2.8 5v2.2c0 .8.7 1.5 1.5 1.5h5.4c.8 0 1.5-.7 1.5-1.5v-2.2c1.7-1 2.8-2.9 2.8-5C19 5.8 16 3 12 3z"
          fill="#e2e8f0"
        />
        <circle cx="9.6" cy="9.5" r="1.4" fill="#170e22" />
        <circle cx="14.4" cy="9.5" r="1.4" fill="#170e22" />
        <path d="M6 20l12-3M18 20L6 17" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (tile.kind === 'vacation') {
    return (
      <svg style={svgStyle} viewBox="0 0 24 24" fill="none">
        <path d="M4 19.5c2.6-2 5.2-2.7 8-2.7s5.4.7 8 2.7H4z" fill="#eab308" />
        <path d="M12 17c0-3.7.7-6.5 2-9.2" stroke="#92400e" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M14 7.8c-2.4-1.5-5.3-1.1-6.9.8 2.2.2 4.3.6 6.9-.8z" fill="#22c55e" />
        <path d="M14 7.8c2.4-1.3 5.1-.7 6.5 1.2-2.1 0-4.3.2-6.5-1.2z" fill="#16a34a" />
        <path d="M13.8 7.5c-1-2.2.5-4.3 2.5-4.8-.6 1.7-1.1 3.2-2.5 4.8z" fill="#4ade80" />
        <path d="M14 7.7c-.2-2.4 1.2-4.3 3.4-5-.4 1.8-.9 3.5-3.4 5z" fill="#4ade80" />
      </svg>
    );
  }

  return null;
};
