import React, { useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Gavel,
  HandCoins,
  Home,
  Map,
  Palmtree,
  Play,
  Plus,
  RefreshCw,
  TrendingDown,
  UserCheck,
} from 'lucide-react';
import type { RoomSummary } from '../types/game';

interface AllRoomsModalProps {
  rooms: RoomSummary[];
  onBack: () => void;
  onRefresh: () => void;
  onCreateNewRoom: () => void;
  onJoinRoom: (room: RoomSummary) => void;
}

export const AllRoomsModal: React.FC<AllRoomsModalProps> = ({
  rooms,
  onBack,
  onRefresh,
  onCreateNewRoom,
  onJoinRoom,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'standard' | 'auction'>('all');

  const standardCount = rooms.filter((r) => r.boardMap === 'classic').length;
  const auctionCount = rooms.filter((r) => r.settings.auction).length;

  const filtered = rooms.filter((r) => {
    if (filterMode === 'standard') return r.boardMap === 'classic';
    if (filterMode === 'auction') return r.settings.auction;
    return true;
  });

  return (
    <div className="ru-modal-backdrop" style={{ background: 'rgba(10, 5, 16, 0.55)' }}>
      <div
        className="ru-modal-card"
        style={{
          width: 495,
          maxWidth: '94vw',
          background: '#0f0817',
          borderRadius: 16,
          padding: 20,
          boxShadow: '0 28px 70px rgba(0, 0, 0, 0.85)',
        }}
      >
        {/* Top Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}
        >
          <button
            onClick={onBack}
            className="ru-btn-secondary"
            style={{
              padding: '7px 14px',
              fontSize: 13,
              background: '#221734',
              borderRadius: 8,
            }}
          >
            <ArrowLeft size={15} />
            <span>Back</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={onRefresh}
              title="Refresh rooms"
              className="ru-btn-secondary"
              style={{
                width: 34,
                height: 34,
                padding: 0,
                background: '#221734',
                borderRadius: 8,
              }}
            >
              <RefreshCw size={15} />
            </button>
            <button
              onClick={onCreateNewRoom}
              className="ru-btn-primary"
              style={{ padding: '7px 14px', fontSize: 13, borderRadius: 8 }}
            >
              <Plus size={15} />
              <span>New room</span>
            </button>
          </div>
        </div>

        {/* Filter Chips */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 14,
            fontSize: 12,
            color: '#9e90be',
            flexWrap: 'wrap',
          }}
        >
          <span>Show only</span>
          <button
            onClick={() => setFilterMode(filterMode === 'standard' ? 'all' : 'standard')}
            style={{
              background: filterMode === 'standard' ? '#5838b5' : '#231736',
              color: '#e6dff6',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 999,
              padding: '5px 11px',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span>Standard rules</span>
            <span style={{ color: '#9c8ec0', fontWeight: 700 }}>{standardCount}</span>
          </button>

          <button
            onClick={() => setFilterMode(filterMode === 'auction' ? 'all' : 'auction')}
            style={{
              background: filterMode === 'auction' ? '#5838b5' : '#231736',
              color: '#e6dff6',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 999,
              padding: '5px 11px',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Gavel size={12} />
            <span>Auction</span>
            <span style={{ color: '#9c8ec0', fontWeight: 700 }}>{auctionCount}</span>
          </button>

          <button
            onClick={() => setFilterMode('all')}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#9e90be',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            +8 more
          </button>
        </div>

        {/* Rooms List */}
        <div
          style={{
            maxHeight: 330,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            paddingRight: 4,
          }}
        >
          {filtered.map((room) => (
            <button
              key={room.roomId}
              onClick={() => onJoinRoom(room)}
              style={{
                width: '100%',
                background: '#221735',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 10,
                padding: '13px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#2b1e42';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#221735';
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                  {Array.from({ length: room.maxPlayers }).map((_, idx) => {
                    const filled = idx < room.playerCount;
                    return (
                      <span
                        key={idx}
                        style={{
                          width: 11,
                          height: 11,
                          borderRadius: '50%',
                          background: filled ? (idx === 0 ? room.hostColor : '#7c52f2') : '#4a3c63',
                          display: 'inline-block',
                        }}
                      />
                    );
                  })}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
                  <span style={{ color: '#8f81b0', fontWeight: 500 }}>{room.roomId}</span>
                  {room.settings.onlyLoggedIn && (
                    <span
                      style={{
                        color: '#4ade80',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11,
                      }}
                    >
                      <UserCheck size={12} />
                      <span>Accounts only</span>
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    color: '#a89bc4',
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                >
                  <Map size={13} />
                  <span>{room.boardMap === 'worldwide' ? 'Mr. Worldwide' : 'Classic'}</span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    color: '#d8d0ec',
                    fontSize: 12,
                  }}
                >
                  <Coins size={14} style={{ opacity: room.settings.doubleFullSetRent ? 0.95 : 0.25 }} />
                  <Palmtree size={14} style={{ opacity: room.settings.vacationCash ? 0.95 : 0.25 }} />
                  <Gavel size={14} style={{ opacity: room.settings.auction ? 0.95 : 0.25 }} />
                  <TrendingDown size={14} style={{ opacity: room.settings.noRentInPrison ? 0.95 : 0.25 }} />
                  <HandCoins size={14} style={{ opacity: room.settings.mortgage ? 0.95 : 0.25 }} />
                  <Home size={14} style={{ opacity: room.settings.evenBuild ? 0.95 : 0.25 }} />
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 600 }}>
                    <Play size={11} />
                    <span>{room.settings.startingCash}</span>
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
