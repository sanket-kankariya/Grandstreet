import React from 'react';
import {
  Bot,
  ChevronRight,
  Coins,
  Gavel,
  HandCoins,
  Home,
  Key,
  Map,
  Palmtree,
  Play,
  Shuffle,
  TrendingDown,
  UserCheck,
  Users,
} from 'lucide-react';
import type { RoomSettings } from '../types/game';

interface RoomSettingsPanelProps {
  settings: RoomSettings;
  readOnly?: boolean;
  title?: string;
  onUpdate: (patch: Partial<RoomSettings>) => void;
}

interface ToggleRowProps {
  icon: React.ReactNode;
  label: string;
  badge?: string;
  description: string;
  checked: boolean;
  readOnly?: boolean;
  onChange: (val: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  icon,
  label,
  badge,
  description,
  checked,
  readOnly,
  onChange,
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 14,
      padding: '9px 0',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11, flex: 1, minWidth: 0 }}>
      <span style={{ color: '#8f81b0', marginTop: 2, flexShrink: 0 }}>{icon}</span>
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            fontSize: 13,
            fontWeight: 600,
            color: '#f2eefb',
          }}
        >
          <span>{label}</span>
          {badge && (
            <span
              style={{
                background: '#6742d6',
                color: '#ffffff',
                fontSize: 10,
                fontWeight: 700,
                padding: '1px 6px',
                borderRadius: 5,
              }}
            >
              {badge}
            </span>
          )}
        </div>
        <div style={{ fontSize: 11.5, color: '#8c7eae', lineHeight: 1.35, marginTop: 2 }}>
          {description}
        </div>
      </div>
    </div>

    <button
      type="button"
      disabled={readOnly}
      onClick={() => !readOnly && onChange(!checked)}
      className={`ru-switch ${checked ? 'active' : ''}`}
      style={{ opacity: readOnly ? 0.72 : 1, cursor: readOnly ? 'default' : 'pointer' }}
    >
      <span className="ru-switch-knob" />
    </button>
  </div>
);

export const RoomSettingsPanel: React.FC<RoomSettingsPanelProps> = ({
  settings,
  readOnly = false,
  title = 'Game settings',
  onUpdate,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div
        style={{
          textAlign: 'center',
          fontSize: 14,
          fontWeight: 600,
          color: '#c9bedf',
          marginBottom: 8,
        }}
      >
        {title}
      </div>

      {/* Maximum players */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '8px 0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
          <Users size={16} style={{ color: '#8f81b0', marginTop: 2 }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#f2eefb' }}>Maximum players</div>
            <div style={{ fontSize: 11.5, color: '#8c7eae', marginTop: 2 }}>
              How many players can join the game
            </div>
          </div>
        </div>
        <select
          disabled={readOnly}
          value={settings.maxPlayers}
          onChange={(e) => onUpdate({ maxPlayers: Number(e.target.value) })}
          style={{
            background: '#2a1d42',
            color: '#f2eefb',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 8,
            padding: '5px 10px',
            fontSize: 13,
            fontWeight: 600,
            cursor: readOnly ? 'default' : 'pointer',
          }}
        >
          {[2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>

      <ToggleRow
        icon={<Key size={16} />}
        label="Private room"
        description="Private rooms can be accessed using the room URL only"
        checked={settings.isPrivate}
        readOnly={readOnly}
        onChange={(v) => onUpdate({ isPrivate: v })}
      />

      <ToggleRow
        icon={<Bot size={16} />}
        label="Allow bots to join"
        badge="Beta"
        description="Bots will join the game based on availability"
        checked={settings.allowBots}
        readOnly={readOnly}
        onChange={(v) => onUpdate({ allowBots: v })}
      />

      <ToggleRow
        icon={<UserCheck size={16} />}
        label="Only logged-in users"
        description="Only allow logged-in users to join the game"
        checked={settings.onlyLoggedIn}
        readOnly={readOnly}
        onChange={(v) => onUpdate({ onlyLoggedIn: v })}
      />

      {/* Board Map Selector */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '9px 0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
          <Map size={16} style={{ color: '#8f81b0', marginTop: 2 }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#f2eefb' }}>Board map</div>
            <div style={{ fontSize: 11.5, color: '#8c7eae', marginTop: 2 }}>
              Change map tiles, properties and stacks
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled={readOnly}
          onClick={() =>
            !readOnly &&
            onUpdate({ boardMap: settings.boardMap === 'classic' ? 'worldwide' : 'classic' })
          }
          style={{
            background: 'transparent',
            border: 'none',
            color: readOnly ? '#8c7eae' : '#f2eefb',
            textAlign: 'right',
            cursor: readOnly ? 'default' : 'pointer',
            padding: 0,
            flexShrink: 0,
            opacity: readOnly ? 0.65 : 1,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 600 }}>
            {settings.boardMap === 'worldwide' ? 'Mr. Worldwide' : 'Classic'}
          </div>
          {!readOnly && (
            <div
              style={{
                fontSize: 11,
                color: '#9b87d6',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2,
              }}
            >
              <span>Change map</span>
              <ChevronRight size={12} />
            </div>
          )}
        </button>
      </div>

      <div
        style={{
          textAlign: 'center',
          fontSize: 14,
          fontWeight: 600,
          color: '#c9bedf',
          margin: '12px 0 6px',
        }}
      >
        Gameplay rules
      </div>

      <ToggleRow
        icon={<Coins size={16} />}
        label="x2 rent on full-set properties"
        description="If a player owns a full property set, the base rent payment will be doubled"
        checked={settings.doubleFullSetRent}
        readOnly={readOnly}
        onChange={(v) => onUpdate({ doubleFullSetRent: v })}
      />

      <ToggleRow
        icon={<Palmtree size={16} />}
        label="Vacation cash"
        description="If a player lands on Vacation, all collected money from taxes and bank payments will be earned"
        checked={settings.vacationCash}
        readOnly={readOnly}
        onChange={(v) => onUpdate({ vacationCash: v })}
      />

      <ToggleRow
        icon={<Gavel size={16} />}
        label="Auction"
        description="If someone skips purchasing the property landed on, it will be sold to the highest bidder"
        checked={settings.auction}
        readOnly={readOnly}
        onChange={(v) => onUpdate({ auction: v })}
      />

      <ToggleRow
        icon={<TrendingDown size={16} />}
        label="Don't collect rent while in prison"
        description="Rent will not be collected when landing on properties whose owners are in prison"
        checked={settings.noRentInPrison}
        readOnly={readOnly}
        onChange={(v) => onUpdate({ noRentInPrison: v })}
      />

      <ToggleRow
        icon={<HandCoins size={16} />}
        label="Mortgage"
        description="Mortgage properties to earn 50% of their cost, but you won't get paid rent when players land on them"
        checked={settings.mortgage}
        readOnly={readOnly}
        onChange={(v) => onUpdate({ mortgage: v })}
      />

      <ToggleRow
        icon={<Home size={16} />}
        label="Even build"
        description="Houses and hotels must be built up and sold off evenly within a property set"
        checked={settings.evenBuild}
        readOnly={readOnly}
        onChange={(v) => onUpdate({ evenBuild: v })}
      />

      {/* Starting cash */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '9px 0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
          <Play size={16} style={{ color: '#8f81b0', marginTop: 2 }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#f2eefb' }}>Starting cash</div>
            <div style={{ fontSize: 11.5, color: '#8c7eae', marginTop: 2 }}>
              Adjust how much money players start the game with
            </div>
          </div>
        </div>
        <select
          disabled={readOnly}
          value={settings.startingCash}
          onChange={(e) => onUpdate({ startingCash: Number(e.target.value) })}
          style={{
            background: '#2a1d42',
            color: '#f2eefb',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 8,
            padding: '5px 10px',
            fontSize: 13,
            fontWeight: 600,
            cursor: readOnly ? 'default' : 'pointer',
          }}
        >
          {[500, 1000, 1500, 2000, 3000].map((amt) => (
            <option key={amt} value={amt}>
              ${amt}
            </option>
          ))}
        </select>
      </div>

      <ToggleRow
        icon={<Shuffle size={16} />}
        label="Randomize player order"
        description="Randomly reorder players at the beginning of the game"
        checked={settings.randomizeOrder}
        readOnly={readOnly}
        onChange={(v) => onUpdate({ randomizeOrder: v })}
      />
    </div>
  );
};
