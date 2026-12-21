import React from 'react';
import {
  Building2,
  ChevronDown,
  ChevronsRight,
  CreditCard,
  Gem,
  HelpCircle,
  KeyRound,
  Lightbulb,
  Percent,
  Plane,
  ShoppingCart,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  Zap,
} from 'lucide-react';
import { Dice3D } from './Dice3D';

interface HomeViewProps {
  playerName: string;
  muted: boolean;
  onToggleMute: () => void;
  onPlayNow: () => void;
  onOpenAllRooms: () => void;
  onCreatePrivateGame: () => void;
  onOpenStore: () => void;
  onOpenProfile: () => void;
  onOpenRules: () => void;
}

const DiscordMark: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.01.06.02.09.01 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02zM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12z" />
  </svg>
);

export const HomeView: React.FC<HomeViewProps> = ({
  playerName,
  muted,
  onToggleMute,
  onPlayNow,
  onOpenAllRooms,
  onCreatePrivateGame,
  onOpenStore,
  onOpenProfile,
  onOpenRules,
}) => {
  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        overflow: 'hidden',
        padding: '20px 28px 20px',
        background:
          'radial-gradient(circle at 50% 42%, rgba(92, 53, 155, 0.14) 0%, rgba(21, 13, 32, 0.96) 58%, #100818 100%)',
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 5,
        }}
      >
        <button
          onClick={onToggleMute}
          title={muted ? 'Unmute sounds' : 'Mute sounds'}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#9e91be',
            cursor: 'pointer',
            padding: 8,
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            onClick={onOpenAllRooms}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#a89bc4',
              borderRadius: 999,
              padding: '7px 14px',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            <Users size={15} />
            <span>0 friends online</span>
          </button>

          <button
            onClick={onOpenStore}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              background: 'transparent',
              border: 'none',
              color: '#c4b8df',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
              padding: '6px 10px',
            }}
          >
            <ShoppingCart size={16} />
            <span>Store</span>
          </button>

          <button
            onClick={onOpenProfile}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: 'transparent',
              border: 'none',
              color: '#c4b8df',
              cursor: 'pointer',
              padding: 4,
            }}
            title="Edit player name"
          >
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                background: 'linear-gradient(135deg, #60a5fa 0%, #8b5cf6 100%)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: 700,
                fontSize: 13,
                boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
              }}
            >
              {playerName.slice(0, 1).toUpperCase()}
            </span>
            <ChevronDown size={14} />
          </button>
        </div>
      </div>

      {/* Center Hero */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          zIndex: 5,
          marginTop: -12,
        }}
      >
        <div style={{ marginBottom: 10 }}>
          <Dice3D dice={[6, 5]} single size={84} />
        </div>

        <div className="grandstreet-wordmark" style={{ fontSize: 'clamp(28px, 8.5vw, 48px)' }}>
          <span className="brand-main">GRANDSTREET</span>
          <span className="brand-io">.IO</span>
        </div>

        <p
          style={{
            margin: '8px 0 36px',
            color: '#9183b4',
            fontSize: 15,
            fontWeight: 500,
          }}
        >
          Rule the economy
        </p>

        {/* Playing as badge */}
        <button
          onClick={onOpenProfile}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            marginBottom: 16,
            padding: '4px 10px',
            borderRadius: 10,
          }}
          title="Click to change name"
        >
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #60a5fa 0%, #a855f7 100%)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 700,
              fontSize: 14,
              boxShadow: '0 2px 10px rgba(0,0,0,0.4)',
            }}
          >
            {playerName.slice(0, 1).toUpperCase()}
          </span>
          <span style={{ textAlign: 'left' }}>
            <span style={{ display: 'block', fontSize: 11, color: '#8f81b0', fontWeight: 500 }}>
              Playing as
            </span>
            <span style={{ display: 'block', fontSize: 14, color: '#f3effb', fontWeight: 600 }}>
              {playerName}
            </span>
          </span>
        </button>

        {/* Main Play CTA - taller, narrower matching Screenshot 5 */}
        <button
          onClick={onPlayNow}
          className="ru-btn-primary"
          style={{
            width: 192,
            height: 62,
            fontSize: 21,
            fontWeight: 700,
            borderRadius: 12,
            marginBottom: 14,
            boxShadow: '0 8px 26px rgba(124, 82, 242, 0.45), inset 0 1px 0 rgba(255,255,255,0.22)',
          }}
        >
          <ChevronsRight size={22} />
          <span>Play</span>
        </button>

        {/* Secondary room buttons */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={onOpenAllRooms}
            style={{
              background: '#483082',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#ede8f8',
              borderRadius: 8,
              padding: '9px 15px',
              fontSize: 13,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              cursor: 'pointer',
            }}
          >
            <Users size={15} />
            <span>All rooms</span>
          </button>

          <button
            onClick={onCreatePrivateGame}
            style={{
              background: '#483082',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#ede8f8',
              borderRadius: 8,
              padding: '9px 15px',
              fontSize: 13,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              cursor: 'pointer',
            }}
          >
            <KeyRound size={15} />
            <span>Create a private game</span>
          </button>
        </div>
      </div>

      {/* Decorative Floating Bottom Board Icons matching Screenshot 5 */}
      <div
        aria-hidden="true"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 980,
          height: 165,
          pointerEvents: 'none',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            position: 'absolute',
            bottom: -10,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 390,
            height: 140,
            background:
              'radial-gradient(circle at 30% 62%, rgba(245, 158, 11, 0.32), transparent 55%), radial-gradient(circle at 70% 62%, rgba(240, 86, 156, 0.28), transparent 55%), radial-gradient(circle at 50% 45%, rgba(56, 189, 248, 0.16), transparent 55%)',
            filter: 'blur(20px)',
          }}
        />
        <Percent size={34} style={{ position: 'absolute', left: '16%', bottom: 118, color: 'rgba(130,115,165,0.16)', transform: 'rotate(-20deg)' }} />
        <Lightbulb size={36} style={{ position: 'absolute', left: '5%', bottom: 64, color: 'rgba(130,115,165,0.12)', transform: 'rotate(-16deg)' }} />
        <Building2 size={46} style={{ position: 'absolute', left: '30%', bottom: 98, color: 'rgba(130,115,165,0.14)', transform: 'rotate(-10deg)' }} />
        <Wallet size={42} style={{ position: 'absolute', left: '24%', bottom: 38, color: 'rgba(130,115,165,0.18)', transform: 'rotate(-14deg)' }} />
        <Gem size={34} style={{ position: 'absolute', left: '22%', bottom: -6, color: 'rgba(130,115,165,0.15)', transform: 'rotate(18deg)' }} />

        <Plane size={50} style={{ position: 'absolute', left: '38%', bottom: 58, color: '#cbd5e1', opacity: 0.78, transform: 'rotate(-24deg)' }} />
        <div
          style={{
            position: 'absolute',
            left: '34%',
            bottom: -14,
            width: 78,
            height: 62,
            borderRadius: 13,
            background: 'linear-gradient(180deg, #f59e0b 0%, #b45309 100%)',
            border: '3px solid #78350f',
            boxShadow: '0 0 34px rgba(245, 158, 11, 0.55)',
            transform: 'rotate(-12deg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div style={{ width: 14, height: 22, borderRadius: 3, background: '#fde047' }} />
        </div>

        <Zap size={50} fill="#facc15" color="#eab308" style={{ position: 'absolute', left: '47%', bottom: 64, transform: 'rotate(14deg)', filter: 'drop-shadow(0 0 18px rgba(250,204,21,0.65))' }} />

        <svg
          width="66"
          height="66"
          viewBox="0 0 24 24"
          fill="none"
          style={{
            position: 'absolute',
            left: '44%',
            bottom: -12,
            transform: 'rotate(-14deg)',
            filter: 'drop-shadow(0 0 16px rgba(56,189,248,0.5))',
          }}
        >
          <path d="M4 10h9.5a3.5 3.5 0 0 1 3.5 3.5V16h-3.5v-2.5H4V10zm5-5.5h5v2.2H9V4.5zm1.5 2.2h2V10h-2V6.7z" fill="#60a5fa" />
          <path d="M16 17.6c1 1.4 1.6 2.3 1.6 3.1a1.6 1.6 0 1 1-3.2 0c0-.8.6-1.7 1.6-3.1z" fill="#38bdf8" />
        </svg>

        <HelpCircle size={76} color="#f0569c" style={{ position: 'absolute', left: '54%', bottom: -10, transform: 'rotate(14deg)', filter: 'drop-shadow(0 0 24px rgba(240,86,156,0.55))' }} />

        <CreditCard size={40} style={{ position: 'absolute', right: '26%', bottom: 72, color: 'rgba(130,115,165,0.18)', transform: 'rotate(15deg)' }} />
        <CreditCard size={44} style={{ position: 'absolute', right: '18%', bottom: 42, color: 'rgba(130,115,165,0.15)', transform: 'rotate(18deg)' }} />
        <ShoppingCart size={34} style={{ position: 'absolute', right: '8%', bottom: 2, color: 'rgba(130,115,165,0.14)', transform: 'rotate(-10deg)' }} />
      </div>

      {/* Bottom right Discord/Rules button */}
      <button
        onClick={onOpenRules}
        title="Community & Game Rules"
        style={{
          position: 'fixed',
          right: 22,
          bottom: 18,
          background: 'transparent',
          border: 'none',
          color: '#8f83af',
          cursor: 'pointer',
          padding: 8,
          zIndex: 6,
        }}
      >
        <DiscordMark size={22} />
      </button>
    </div>
  );
};
