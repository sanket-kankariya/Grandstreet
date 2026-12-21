import React from 'react';
import {
  Check,
  ChevronsRight,
  Dices,
  Gavel,
  Play,
  ShoppingCart,
  SkipForward,
  X,
} from 'lucide-react';
import { getBoardDefinition } from '../data/boards';
import type { GameState, Player, TileDefinition } from '../types/game';
import { BlobAvatar } from './BlobAvatar';
import { CountryFlag } from './CountryFlag';
import { Dice3D } from './Dice3D';
import { PropertyPopover } from './PropertyPopover';
import { TileIcon } from './TileIcon';

interface GameBoardProps {
  state: GameState;
  localPlayerId: string;
  rolling: boolean;
  isAnimatingMove?: boolean;
  glidingMove?: {
    playerId: string;
    from: number;
    to: number;
    durationMs: number;
    flyDirect?: boolean;
  } | null;
  zoomed: boolean;
  selectedTile: TileDefinition | null;
  onSelectTile: (tile: TileDefinition | null) => void;
  onStartGame: () => void;
  onRollDice: () => void;
  onBuyProperty: () => void;
  onSkipOrAuction: () => void;
  onAuctionBid: (amount: number) => void;
  onAuctionPass: () => void;
  onPayPrison: () => void;
  onUsePardon: () => void;
  onEndTurn: () => void;
  onBuildHouse: (tileIndex: number) => void;
  onSellHouse: (tileIndex: number) => void;
  onToggleMortgage: (tileIndex: number) => void;
  onResolveDebt: () => void;
  onOpenBankruptModal: () => void;
  onDismissCard: () => void;
}

type EdgePlacement =
  | 'corner-tl'
  | 'corner-tr'
  | 'corner-br'
  | 'corner-bl'
  | 'top'
  | 'right'
  | 'bottom'
  | 'left';

function getTilePlacement(index: number, sideCount: number): {
  row: number;
  col: number;
  edge: EdgePlacement;
} {
  const span = sideCount + 2;
  const c1 = sideCount + 1;
  const c2 = 2 * sideCount + 2;
  const c3 = 3 * sideCount + 3;

  if (index === 0) return { row: 1, col: 1, edge: 'corner-tl' };
  if (index < c1) return { row: 1, col: index + 1, edge: 'top' };
  if (index === c1) return { row: 1, col: span, edge: 'corner-tr' };
  if (index < c2) return { row: index - c1 + 1, col: span, edge: 'right' };
  if (index === c2) return { row: span, col: span, edge: 'corner-br' };
  if (index < c3) return { row: span, col: span - (index - c2), edge: 'bottom' };
  if (index === c3) return { row: span, col: 1, edge: 'corner-bl' };
  return { row: span - (index - c3), col: 1, edge: 'left' };
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function getTileCenterCoords(
  tileIndex: number,
  sideCount: number,
  inPrison = false
): { x: number; y: number } {
  const { row, col, edge } = getTilePlacement(tileIndex, sideCount);
  const total = sideCount + 2.96;
  const centerOfTrack = (track: number) => {
    if (track === 1) return 0.74;
    if (track === sideCount + 2) return total - 0.74;
    return 1.48 + (track - 2) + 0.5;
  };
  if (edge === 'corner-tr') {
    if (inPrison) {
      return {
        x: ((total - 0.53) / total) * 100,
        y: (0.94 / total) * 100,
      };
    }
    return {
      x: ((total - 0.74) / total) * 100,
      y: (0.24 / total) * 100,
    };
  }
  return {
    x: (centerOfTrack(col) / total) * 100,
    y: (centerOfTrack(row) / total) * 100,
  };
}

function getTileCenterPercent(
  tileIndex: number,
  sideCount: number,
  inPrison = false
): { left: string; top: string } {
  const { x, y } = getTileCenterCoords(tileIndex, sideCount, inPrison);
  return { left: `${x}%`, top: `${y}%` };
}

function getBoardPathWaypoints(
  from: number,
  to: number,
  sideCount: number
): Array<{ x: number; y: number }> {
  const sideSpan = sideCount + 1;
  const totalTiles = sideSpan * 4;
  const fwdSteps = (to - from + totalTiles) % totalTiles;
  const bwdSteps = (from - to + totalTiles) % totalTiles;

  if (fwdSteps === 0) {
    return [getTileCenterCoords(from, sideCount)];
  }

  const isBackward = bwdSteps > 0 && bwdSteps <= 5;
  const steps = isBackward ? bwdSteps : fwdSteps;
  const dir = isBackward ? -1 : 1;

  const indices: number[] = [from];
  for (let s = 1; s < steps; s++) {
    const idx = (from + dir * s + totalTiles) % totalTiles;
    if (idx % sideSpan === 0) {
      indices.push(idx);
    }
  }
  indices.push(to);

  return indices.map((idx) => getTileCenterCoords(idx, sideCount));
}

function getTilePathDirection(tileIndex: number, sideCount: number): { x: number; y: number } {
  const c1 = sideCount + 1;
  const c2 = 2 * (sideCount + 1);
  const c3 = 3 * (sideCount + 1);
  if (tileIndex < c1) return { x: 1, y: 0 };
  if (tileIndex < c2) return { x: 0, y: 1 };
  if (tileIndex < c3) return { x: -1, y: 0 };
  return { x: 0, y: -1 };
}

function getTileAnchorStyle(
  tileIndex: number,
  sideCount: number,
  isCenterArena: boolean
): React.CSSProperties {
  const { row, col, edge } = getTilePlacement(tileIndex, sideCount);

  if (isCenterArena) {
    const xPct = ((col - 1.5) / sideCount) * 100;
    const yPct = ((row - 1.5) / sideCount) * 100;
    const left = `${Math.max(2, Math.min(64, xPct - 12))}%`;
    const top = `${Math.max(2, Math.min(72, yPct - 8))}%`;

    if (edge === 'top') return { top: '1.4cqw', left };
    if (edge === 'bottom') return { bottom: '1.4cqw', left };
    if (edge === 'left') return { left: '1.4cqw', top };
    if (edge === 'right') return { right: '1.4cqw', top };
    return { top: '2cqw', left: '2cqw' };
  }

  const totalTracks = sideCount + 2.88;
  const colPct = ((col - 0.56) / totalTracks) * 100;
  const rowPct = ((row - 0.56) / totalTracks) * 100;
  const clampX = Math.max(4, Math.min(62, colPct - 14));
  const clampY = Math.max(4, Math.min(44, rowPct - 18));

  if (edge === 'top') return { top: '13%', left: `${clampX}%` };
  if (edge === 'bottom') return { bottom: '13%', left: `${clampX}%` };
  if (edge === 'left') return { left: '13%', top: `${clampY}%` };
  if (edge === 'right') return { right: '13%', top: `${clampY}%` };
  return { top: '16%', left: '16%' };
}

function getNonCityBackdrop(tile: TileDefinition): string {
  if (tile.kind === 'airport') {
    return 'radial-gradient(circle at 50% 45%, rgba(56, 134, 174, 0.42) 0%, #2a1d42 88%)';
  }
  if (tile.kind === 'utility') {
    if (tile.utilityKind === 'power') {
      return 'radial-gradient(circle at 50% 45%, rgba(24, 165, 185, 0.48) 0%, #2a1d42 88%)';
    }
    if (tile.utilityKind === 'gas') {
      return 'radial-gradient(circle at 50% 45%, rgba(64, 142, 198, 0.46) 0%, #2a1d42 88%)';
    }
    return 'radial-gradient(circle at 50% 45%, rgba(30, 155, 195, 0.48) 0%, #2a1d42 88%)';
  }
  if (tile.kind === 'treasure') {
    return 'radial-gradient(circle at 50% 56%, rgba(234, 150, 12, 0.3) 0%, #2a1c40 86%)';
  }
  if (tile.kind === 'surprise') {
    return 'radial-gradient(circle at 50% 56%, rgba(236, 72, 153, 0.28) 0%, #2a1c40 86%)';
  }
  return '#2a1d42';
}

function getOwnedStripRadius(edge: EdgePlacement): string {
  if (edge === 'top') return '0.9cqw 0.9cqw 0.3cqw 0.3cqw';
  if (edge === 'bottom') return '0.3cqw 0.3cqw 0.9cqw 0.9cqw';
  if (edge === 'left') return '0.9cqw 0.3cqw 0.3cqw 0.9cqw';
  return '0.3cqw 0.9cqw 0.9cqw 0.3cqw';
}

export const GameBoard: React.FC<GameBoardProps> = ({
  state,
  localPlayerId,
  rolling,
  isAnimatingMove = false,
  glidingMove = null,
  zoomed,
  selectedTile,
  onSelectTile,
  onStartGame,
  onRollDice,
  onBuyProperty,
  onSkipOrAuction,
  onAuctionBid,
  onAuctionPass,
  onPayPrison,
  onUsePardon,
  onEndTurn,
  onBuildHouse,
  onSellHouse,
  onToggleMortgage,
  onResolveDebt,
  onOpenBankruptModal,
  onDismissCard,
}) => {
  const board = getBoardDefinition(state.settings.boardMap);
  const gridSpan = board.sideCount + 2;
  const isWorldwide = board.sideCount > 9;
  const currentTurnPlayer = state.players[state.currentPlayerIndex];
  const localPlayer = state.players.find((p) => p.id === localPlayerId);
  const isMyTurn = currentTurnPlayer?.id === localPlayerId && !currentTurnPlayer?.isBot;

  const glidingTokenRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!glidingMove || !glidingTokenRef.current) return;
    const el = glidingTokenRef.current;
    const waypoints = glidingMove.flyDirect
      ? [
          getTileCenterCoords(glidingMove.from, board.sideCount, false),
          getTileCenterCoords(glidingMove.to, board.sideCount, true),
        ]
      : getBoardPathWaypoints(glidingMove.from, glidingMove.to, board.sideCount);
    if (waypoints.length < 2) return;

    const segLens: number[] = [];
    let totalLen = 0;
    for (let i = 0; i < waypoints.length - 1; i++) {
      const dx = waypoints[i + 1].x - waypoints[i].x;
      const dy = waypoints[i + 1].y - waypoints[i].y;
      const len = Math.hypot(dx, dy);
      segLens.push(len);
      totalLen += len;
    }

    if (totalLen === 0) return;

    let rafId = 0;
    const startTime = performance.now();
    const duration = Math.max(120, glidingMove.durationMs);
    const faceEl = el.querySelector<HTMLElement>('[data-face="true"]');
    const initialDir = getTilePathDirection(glidingMove.from, board.sideCount);
    let currentAngle = (Math.atan2(initialDir.y, initialDir.x) * 180) / Math.PI - 90;

    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration);
      // Smooth ease-out "zoop" following the board's perimeter path
      const u = 1 - Math.pow(1 - p, 3);
      let targetDist = u * totalLen;

      let x = waypoints[waypoints.length - 1].x;
      let y = waypoints[waypoints.length - 1].y;
      let dx = 0;
      let dy = 0;
      for (let i = 0; i < segLens.length; i++) {
        const len = segLens[i];
        if (targetDist <= len || i === segLens.length - 1) {
          dx = waypoints[i + 1].x - waypoints[i].x;
          dy = waypoints[i + 1].y - waypoints[i].y;
          const t = len > 0 ? Math.min(1, Math.max(0, targetDist / len)) : 1;
          x = waypoints[i].x + dx * t;
          y = waypoints[i].y + dy * t;
          break;
        }
        targetDist -= len;
      }

      el.style.left = `${x}%`;
      el.style.top = `${y}%`;
      if (faceEl && (dx !== 0 || dy !== 0)) {
        const targetAngle = (Math.atan2(dy, dx) * 180) / Math.PI - 90;
        const delta = ((targetAngle - currentAngle + 540) % 360) - 180;
        currentAngle += delta;
        faceEl.style.transform = `rotate(${currentAngle.toFixed(1)}deg)`;
      }

      if (p < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [glidingMove, board.sideCount]);
  const isHost = localPlayer?.isHost ?? false;

  const activePlayers = state.players.filter((p) => !p.bankrupted);

  // Proportional container-query units (100cqw = full square board width/height)
  // Every tile, font, flag, pill, and icon remains invariant across any browser zoom level.
  const flagNum = isWorldwide ? 2.95 : 3.55;
  const flagSize = `${flagNum}cqw`;
  const flagHalfNeg = `${-flagNum / 2}cqw`;
  const flagPad = `${flagNum / 2 + 0.45}cqw`;
  const fontScale = isWorldwide ? '1.28cqw' : '1.46cqw';
  const pillFont = isWorldwide ? '1.24cqw' : '1.42cqw';
  const pillThickness = isWorldwide ? '2.35cqw' : '2.65cqw';
  const iconBig = isWorldwide ? '3.4cqw' : '4.2cqw';
  const iconMed = isWorldwide ? '2.45cqw' : '3.0cqw';
  const sideLabelLen = isWorldwide ? '6.0cqw' : '7.0cqw';
  const tokenSize = isWorldwide ? '2.7cqw' : '3.15cqw';

  const renderPlayersOnTile = (
    tileIndex: number,
    inPrisonBox?: boolean,
    containerStyle?: React.CSSProperties,
    zIndex = 12
  ) => {
    const tokens = activePlayers.filter((p) => {
      if (glidingMove?.playerId === p.id) return false;
      if (p.position !== tileIndex) return false;
      if (inPrisonBox !== undefined) {
        return p.inPrison === inPrisonBox;
      }
      return true;
    });
    if (tokens.length === 0) return null;

    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: '0.25cqw',
          pointerEvents: 'none',
          zIndex,
          ...containerStyle,
        }}
      >
        {tokens.map((p) => (
          <BlobAvatar
            key={p.id}
            color={p.color}
            size={tokenSize}
            glow={currentTurnPlayer?.id === p.id}
            lookDirection={getTilePathDirection(tileIndex, board.sideCount)}
            trackMouse={p.id === localPlayerId}
          />
        ))}
      </div>
    );
  };

  const renderBuildingBadge = (houses: number) => {
    if (houses <= 0) return null;
    if (houses === 5) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg style={{ width: '1.75cqw', height: '1.75cqw', display: 'block' }} viewBox="0 0 24 24" fill="none">
            <rect x="4" y="3" width="16" height="18" rx="2.2" fill="#181226" />
            <rect x="7.5" y="6.5" width="3" height="2.6" rx="0.5" fill="rgba(255,255,255,0.78)" />
            <rect x="13.5" y="6.5" width="3" height="2.6" rx="0.5" fill="rgba(255,255,255,0.78)" />
            <rect x="7.5" y="11" width="3" height="2.6" rx="0.5" fill="rgba(255,255,255,0.78)" />
            <rect x="13.5" y="11" width="3" height="2.6" rx="0.5" fill="rgba(255,255,255,0.78)" />
            <rect x="10.2" y="16" width="3.6" height="5" rx="0.6" fill="rgba(255,255,255,0.78)" />
          </svg>
        </span>
      );
    }
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.28cqw',
          color: '#ffffff',
          fontWeight: 800,
          fontSize: '1.2cqw',
          textShadow: '0 1px 2px rgba(0,0,0,0.35)',
        }}
      >
        <svg style={{ width: '1.5cqw', height: '1.5cqw', display: 'block' }} viewBox="0 0 24 24" fill="none">
          <path d="M3 11.5L12 4l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20v-8.5z" fill="#ffffff" />
        </svg>
        {houses > 1 && <span>× {houses}</span>}
      </span>
    );
  };

  const renderTile = (tile: TileDefinition) => {
    const { row, col, edge } = getTilePlacement(tile.index, board.sideCount);
    const prop = state.properties[tile.index];
    const owner: Player | undefined = prop?.ownerId
      ? state.players.find((p) => p.id === prop.ownerId)
      : undefined;
    const isBuyable = tile.kind === 'property' || tile.kind === 'airport' || tile.kind === 'utility';
    const isHighlighted = state.lastHighlightedTile === tile.index;
    const isSelected = selectedTile?.index === tile.index;
    const isVertical = edge === 'left' || edge === 'right';

    if (edge === 'corner-tl') {
      return (
        <div
          key={tile.id}
          style={{
            gridRow: row,
            gridColumn: col,
            minWidth: 0,
            minHeight: 0,
            position: 'relative',
            background: 'radial-gradient(circle at 50% 50%, rgba(163, 230, 53, 0.12) 0%, #2a1d42 80%)',
            borderRadius: '1.1cqw',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0.5cqw',
            zIndex: 4,
          }}
        >
          <span style={{ color: '#a3e635', fontWeight: 900, fontSize: '2.1cqw', letterSpacing: '0.03em' }}>
            START
          </span>
          <ChevronsRight style={{ width: '3.1cqw', height: '3.1cqw' }} color="#a3e635" strokeWidth={3.2} />
          {renderPlayersOnTile(tile.index)}
        </div>
      );
    }

    if (edge === 'corner-tr') {
      return (
        <div
          key={tile.id}
          style={{
            gridRow: row,
            gridColumn: col,
            minWidth: 0,
            minHeight: 0,
            position: 'relative',
            background: '#2a1d42',
            borderRadius: '1.1cqw',
            overflow: 'hidden',
            zIndex: 4,
          }}
        >
          {/* Passing By outer strip above the prison cell */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '28%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <span
              style={{
                fontSize: '0.95cqw',
                color: '#b8abd2',
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                opacity: 0.85,
              }}
            >
              Passing by
            </span>
          </div>
          {renderPlayersOnTile(
            tile.index,
            false,
            {
              top: 0,
              left: 0,
              right: 0,
              bottom: 'auto',
              height: '29%',
              padding: '0.15cqw 0.35cqw',
              gap: '0.18cqw',
              alignItems: 'center',
              justifyContent: 'center',
              flexWrap: 'nowrap',
            },
            14
          )}

          {/* Prison Cell: jailed tokens render behind the vertical bars overlay */}
          <div
            style={{
              position: 'absolute',
              right: 0,
              bottom: 0,
              width: '72%',
              height: '72%',
              borderTop: '1px solid rgba(255,255,255,0.12)',
              borderLeft: '1px solid rgba(255,255,255,0.12)',
              borderTopLeftRadius: '0.5cqw',
              background: 'linear-gradient(180deg, #1b132e 0%, #24193c 100%)',
              boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.45)',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              paddingBottom: '0.35cqw',
              overflow: 'hidden',
            }}
          >
            {renderPlayersOnTile(
              tile.index,
              true,
              {
                inset: '0.15cqw 0.25cqw 1.4cqw 0.25cqw',
              },
              11
            )}
            {/* Vertical jail bars drawn OVER jailed players */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                zIndex: 13,
                background:
                  'repeating-linear-gradient(90deg, transparent 0 0.8cqw, rgba(196, 212, 238, 0.78) 0.8cqw 1.12cqw)',
              }}
            />
            <span
              style={{
                position: 'relative',
                zIndex: 14,
                fontSize: '1.05cqw',
                fontWeight: 700,
                color: '#f1f5f9',
                textShadow: '0 1px 4px rgba(0,0,0,0.95)',
              }}
            >
              In Prison
            </span>
          </div>
        </div>
      );
    }

    if (edge === 'corner-br') {
      return (
        <div
          key={tile.id}
          style={{
            gridRow: row,
            gridColumn: col,
            minWidth: 0,
            minHeight: 0,
            position: 'relative',
            background: '#2a1d42',
            borderRadius: '1.1cqw',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.3cqw',
            padding: '0.5cqw',
            zIndex: 4,
          }}
        >
          <TileIcon tile={tile} size="4.1cqw" />
          <span style={{ fontSize: '1.3cqw', fontWeight: 600, color: '#efeafc' }}>Vacation</span>
          <span style={{ fontSize: '1.08cqw', color: '#9c8ec0', textAlign: 'center' }}>
            ${state.vacationPool} on hold
          </span>
          {renderPlayersOnTile(tile.index)}
        </div>
      );
    }

    if (edge === 'corner-bl') {
      return (
        <div
          key={tile.id}
          style={{
            gridRow: row,
            gridColumn: col,
            minWidth: 0,
            minHeight: 0,
            position: 'relative',
            background: '#2a1d42',
            borderRadius: '1.1cqw',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.4cqw',
            padding: '0.5cqw',
            zIndex: 4,
          }}
        >
          <TileIcon tile={tile} size="3.6cqw" />
          <span style={{ fontSize: '1.25cqw', fontWeight: 600, color: '#efeafc', textAlign: 'center' }}>
            Go to prison
          </span>
          {renderPlayersOnTile(tile.index)}
        </div>
      );
    }

    const outerBadge = isBuyable ? (
      owner ? (
        <div
          className="owner-bar-reveal"
          style={{
            ...(isVertical
              ? { width: '31%', height: '100%' }
              : { width: '100%', height: '31%' }),
            background: owner.color,
            borderRadius: getOwnedStripRadius(edge),
            opacity: prop?.mortgaged ? 0.45 : 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            zIndex: 2,
          }}
        >
          <div style={{ transform: isVertical ? 'rotate(90deg)' : 'none' }}>
            {renderBuildingBadge(prop?.houses ?? 0)}
          </div>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            zIndex: 2,
            ...(isVertical
              ? { padding: '0 0.5cqw', height: '100%' }
              : { padding: '0.5cqw 0', width: '100%' }),
          }}
        >
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.17)',
              borderRadius: '0.6cqw',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              ...(isVertical
                ? { width: pillThickness, minHeight: '76%', padding: '0.5cqw 0' }
                : { height: pillThickness, minWidth: '78%', padding: '0 0.6cqw' }),
            }}
          >
            <span
              style={{
                fontSize: pillFont,
                fontWeight: 600,
                color: '#ffffff',
                whiteSpace: 'nowrap',
                display: 'inline-block',
                transform: isVertical ? 'rotate(90deg)' : 'none',
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '-0.01em',
              }}
            >
              {tile.price}
              <span style={{ opacity: 0.72, marginLeft: '0.25cqw' }}>$</span>
            </span>
          </div>
        </div>
      )
    ) : null;

    const renderProtrudingFlag = () => {
      if (tile.kind !== 'property' || !tile.country) return null;
      const posStyle: React.CSSProperties =
        edge === 'top'
          ? { bottom: flagHalfNeg, left: '50%', transform: 'translateX(-50%)' }
          : edge === 'bottom'
            ? { top: flagHalfNeg, left: '50%', transform: 'translateX(-50%)' }
            : edge === 'left'
              ? { right: flagHalfNeg, top: '50%', transform: 'translateY(-50%) rotate(90deg)' }
              : { left: flagHalfNeg, top: '50%', transform: 'translateY(-50%) rotate(-90deg)' };

      return (
        <div
          style={{
            position: 'absolute',
            ...posStyle,
            zIndex: 8,
            pointerEvents: 'none',
            filter: 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.45))',
          }}
        >
          <CountryFlag code={tile.country} size={flagSize} />
        </div>
      );
    };

    const renderCityLabel = () => (
      <div
        style={{
          flex: 1,
          width: '100%',
          height: '100%',
          minWidth: 0,
          minHeight: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent:
            edge === 'top' || edge === 'left' ? 'flex-end' : 'flex-start',
          flexDirection: isVertical ? 'row' : 'column',
          overflow: 'visible',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            ...(isVertical ? { width: '2.5cqw', height: '100%' } : { width: '100%' }),
          }}
        >
          <span
            style={{
              fontSize: fontScale,
              fontWeight: 600,
              color: '#ffffff',
              textAlign: 'center',
              lineHeight: 1.06,
              letterSpacing: '-0.02em',
              textShadow: '0 1px 3px rgba(0,0,0,0.6)',
              display: 'inline-block',
              ...(isVertical
                ? {
                    width: sideLabelLen,
                    flexShrink: 0,
                    transform: 'rotate(90deg)',
                  }
                : {
                    width: '100%',
                    maxWidth: '100%',
                  }),
              whiteSpace: 'normal',
              wordBreak: 'normal',
            }}
          >
            {tile.name}
          </span>
        </div>
      </div>
    );

    const specialIconSize =
      tile.kind === 'treasure' || tile.kind === 'surprise' ? iconBig : iconMed;

    const innerContent = (
      <div
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          display: 'flex',
          flexDirection: isVertical ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: tile.kind === 'property' ? 'flex-start' : 'space-between',
          padding:
            tile.kind === 'property'
              ? edge === 'top'
                ? `0.3cqw 0.3cqw ${flagPad}`
                : edge === 'bottom'
                  ? `${flagPad} 0.3cqw 0.3cqw`
                  : edge === 'left'
                    ? `0.3cqw ${flagPad} 0.3cqw 0.3cqw`
                    : `0.3cqw 0.3cqw 0.3cqw ${flagPad}`
              : isVertical
                ? '0.6cqw 0.5cqw'
                : '0.6cqw 0.35cqw',
          position: 'relative',
          zIndex: 2,
        }}
      >
        {tile.kind === 'property' ? (
          renderCityLabel()
        ) : (
          <>
            {(edge === 'top' || edge === 'left') && (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    ...(isVertical ? { width: '2.5cqw', height: '100%' } : { width: '100%' }),
                  }}
                >
                  <span
                    style={{
                      fontSize:
                        tile.name.length > 10
                          ? isWorldwide
                            ? '1.1cqw'
                            : '1.26cqw'
                          : fontScale,
                      fontWeight: 600,
                      color:
                        tile.kind === 'treasure'
                          ? '#eab308'
                          : tile.kind === 'surprise'
                            ? '#f472b6'
                            : '#f1edf9',
                      textAlign: 'center',
                      lineHeight: 1.05,
                      letterSpacing: '-0.02em',
                      display: 'inline-block',
                      ...(isVertical
                        ? {
                            width: sideLabelLen,
                            flexShrink: 0,
                            transform: 'rotate(90deg)',
                          }
                        : {
                            width: '100%',
                            maxWidth: '100%',
                          }),
                      whiteSpace: 'normal',
                    }}
                  >
                    {tile.name}
                  </span>
                </div>
                <div style={{ transform: isVertical ? 'rotate(90deg)' : 'none', display: 'flex' }}>
                  <TileIcon tile={tile} size={specialIconSize} />
                </div>
                {tile.kind === 'tax' && (
                  <span
                    style={{
                      fontSize: pillFont,
                      color: '#d8d0ec',
                      fontWeight: 700,
                      display: 'inline-block',
                      transform: isVertical ? 'rotate(90deg)' : 'none',
                    }}
                  >
                    {tile.taxPercent ? `%${tile.taxPercent}` : `$${tile.taxAmount}`}
                  </span>
                )}
              </>
            )}

            {(edge === 'bottom' || edge === 'right') && (
              <>
                <div style={{ transform: isVertical ? 'rotate(90deg)' : 'none', display: 'flex' }}>
                  <TileIcon tile={tile} size={specialIconSize} />
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    ...(isVertical ? { width: '2.5cqw', height: '100%' } : { width: '100%' }),
                  }}
                >
                  <span
                    style={{
                      fontSize:
                        tile.name.length > 10
                          ? isWorldwide
                            ? '1.1cqw'
                            : '1.26cqw'
                          : fontScale,
                      fontWeight: 600,
                      color:
                        tile.kind === 'treasure'
                          ? '#eab308'
                          : tile.kind === 'surprise'
                            ? '#f472b6'
                            : '#f1edf9',
                      textAlign: 'center',
                      lineHeight: 1.05,
                      letterSpacing: '-0.02em',
                      display: 'inline-block',
                      ...(isVertical
                        ? {
                            width: sideLabelLen,
                            flexShrink: 0,
                            transform: 'rotate(90deg)',
                          }
                        : {
                            width: '100%',
                            maxWidth: '100%',
                          }),
                      whiteSpace: 'normal',
                    }}
                  >
                    {tile.name}
                  </span>
                </div>
              </>
            )}
          </>
        )}
      </div>
    );

    return (
      <div
        key={tile.id}
        onClick={(e) => {
          e.stopPropagation();
          if (isBuyable) onSelectTile(isSelected ? null : tile);
        }}
        style={{
          gridRow: row,
          gridColumn: col,
          minWidth: 0,
          minHeight: 0,
          position: 'relative',
          borderRadius: '0.9cqw',
          background: getNonCityBackdrop(tile),
          boxShadow: isSelected
            ? '0 0 0 1.5px #a78bfa, 0 0 18px rgba(139, 92, 246, 0.5)'
            : isHighlighted
              ? '0 0 0 1.5px rgba(167, 139, 250, 0.65), 0 0 14px rgba(139, 92, 246, 0.3)'
              : 'none',
          display: 'flex',
          flexDirection: isVertical ? 'row' : 'column',
          cursor: isBuyable ? 'pointer' : 'default',
          overflow: 'visible',
          zIndex: isSelected ? 9 : 4,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '0.9cqw',
            overflow: 'hidden',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        >
          {tile.kind === 'property' && tile.country && (
            <>
              <div
                style={{
                  position: 'absolute',
                  inset: '-0.8cqw',
                  transform:
                    edge === 'left'
                      ? 'rotate(90deg) scale(1.22)'
                      : edge === 'right'
                        ? 'rotate(-90deg) scale(1.22)'
                        : 'scale(1.22)',
                  filter: 'blur(6px) saturate(1.1) brightness(0.78)',
                  opacity: owner ? 0.22 : 0.36,
                }}
              >
                <CountryFlag code={tile.country} size="100%" square />
              </div>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(19, 13, 31, 0.16)',
                }}
              />
            </>
          )}
        </div>

        {(edge === 'top' || edge === 'left') && outerBadge}
        {innerContent}
        {(edge === 'bottom' || edge === 'right') && outerBadge}
        {renderProtrudingFlag()}
        {renderPlayersOnTile(tile.index)}
      </div>
    );
  };

  const activeTile = currentTurnPlayer ? board.tiles[currentTurnPlayer.position] : null;
  const auctionTile = state.auction ? board.tiles[state.auction.tileIndex] : null;
  const auctionBidder = state.auction ? state.players[state.auction.activeBidderIndex] : null;
  const auctionHighestPlayer = state.auction?.highestBidderId
    ? state.players.find((p) => p.id === state.auction!.highestBidderId)
    : null;

  const timerPct = Math.max(0, Math.min(100, (state.turnSecondsLeft / 120) * 100));
  const ringRadius = 13;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - timerPct / 100);

  return (
    <div
      style={{
        flex: 1,
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 0,
      }}
    >
      <div
        className="ru-board-wrap"
        onClick={() => selectedTile && onSelectTile(null)}
        style={{
          position: 'relative',
          transform: zoomed ? 'scale(1.04)' : 'scale(1)',
          transition: 'transform 0.2s ease',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'grid',
            gridTemplateColumns: `minmax(0, 1.48fr) repeat(${board.sideCount}, minmax(0, 1fr)) minmax(0, 1.48fr)`,
            gridTemplateRows: `minmax(0, 1.48fr) repeat(${board.sideCount}, minmax(0, 1fr)) minmax(0, 1.48fr)`,
            gap: '0.24cqw',
            padding: '0.22cqw',
            borderRadius: '1.6cqw',
            background: '#130b1e',
            boxShadow: '0 20px 55px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.05)',
          }}
        >
          {board.tiles.map(renderTile)}

          {/* Center Dark Arena */}
          <div
            style={{
              gridColumn: `2 / ${gridSpan}`,
              gridRow: `2 / ${gridSpan}`,
              minWidth: 0,
              minHeight: 0,
              background: 'radial-gradient(circle at 50% 42%, #291a40 0%, #1c112d 78%)',
              borderRadius: '1cqw',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2.5cqw 3.2cqw 1.6cqw',
              overflow: 'hidden',
              zIndex: 1,
            }}
          >
            {/* Card Drawn Toast Popup anchored next to its source tile */}
            {state.activeCardPopup && !isAnimatingMove && (
              <div
                className="card-toast-in"
                style={{
                  position: 'absolute',
                  ...getTileAnchorStyle(state.activeCardPopup.tileIndex, board.sideCount, true),
                  width: '25cqw',
                  padding: '1.5cqw 3cqw 1.5cqw 1.6cqw',
                  borderRadius: '1.1cqw',
                  background:
                    state.activeCardPopup.deck === 'treasure'
                      ? 'linear-gradient(135deg, #eab308 0%, #b45309 100%)'
                      : state.activeCardPopup.variant === 'pardon'
                        ? 'linear-gradient(135deg, #60a5fa 0%, #6366f1 100%)'
                        : 'linear-gradient(135deg, #60a5fa 0%, #c026d3 100%)',
                  color: '#ffffff',
                  fontSize: '1.55cqw',
                  fontWeight: 500,
                  lineHeight: 1.35,
                  textAlign: 'center',
                  boxShadow: '0 14px 32px rgba(0,0,0,0.55)',
                  zIndex: 20,
                }}
              >
                <button
                  type="button"
                  onClick={onDismissCard}
                  style={{
                    position: 'absolute',
                    top: '0.7cqw',
                    right: '0.7cqw',
                    background: 'transparent',
                    border: 'none',
                    color: 'rgba(255,255,255,0.85)',
                    cursor: 'pointer',
                    padding: 2,
                  }}
                >
                  <X size={14} />
                </button>
                {state.activeCardPopup.text}
              </div>
            )}

            {/* Turn Timer Ring */}
            {state.phase !== 'lobby' && state.phase !== 'game_over' && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.7cqw',
                  marginBottom: '1.4cqw',
                  color: '#c9bedf',
                  fontSize: '1.65cqw',
                  fontWeight: 600,
                }}
              >
                <svg style={{ width: '3.8cqw', height: '3.8cqw', transform: 'rotate(-90deg)' }} viewBox="0 0 34 34">
                  <circle
                    cx="17"
                    cy="17"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="3.2"
                  />
                  <circle
                    cx="17"
                    cy="17"
                    r={ringRadius}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatTimer(state.turnSecondsLeft)}
                </span>
              </div>
            )}

            {/* Large Glossy 3D Dice Pair */}
            <div style={{ marginBottom: '1.5cqw' }}>
              <Dice3D
                dice={state.dice}
                rolling={rolling}
                size="17.1cqw"
                clickable={
                  isMyTurn &&
                  !rolling &&
                  !isAnimatingMove &&
                  (state.phase === 'awaiting_roll' ||
                    (state.phase === 'turn_complete' && state.canRollAgain))
                }
                onClick={onRollDice}
              />
            </div>

            {/* Contextual Action Buttons */}
            <div
              className="ru-center-actions-slot"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '5.4cqw',
                gap: '1.2cqw',
                marginBottom: '1.8cqw',
                zIndex: 4,
              }}
            >
              {isAnimatingMove && !isMyTurn && currentTurnPlayer && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '1cqw', fontSize: '1.8cqw', color: '#dcd5ee' }}>
                  <BlobAvatar color={currentTurnPlayer.color} size="2.3cqw" />
                  <span>
                    <strong>{currentTurnPlayer.name}</strong> is playing...
                  </span>
                </div>
              )}
              {state.phase === 'lobby' && (
                <button
                  type="button"
                  disabled={!isHost || (state.players.length < 2 && !state.settings.allowBots)}
                  onClick={onStartGame}
                  className="ru-btn-primary"
                  style={{ padding: '1.2cqw 2.4cqw', fontSize: '1.85cqw' }}
                >
                  <Play size={15} fill="currentColor" />
                  <span>Start Game</span>
                </button>
              )}

              {state.phase === 'awaiting_roll' && !rolling && (
                <>
                  {isMyTurn ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1.1cqw' }}>
                      {currentTurnPlayer.inPrison && (
                        <button
                          type="button"
                          disabled={currentTurnPlayer.cash < 50}
                          onClick={onPayPrison}
                          className="ru-btn-primary"
                          style={{ padding: '1.15cqw 1.9cqw', fontSize: '1.65cqw' }}
                        >
                          <span>Get free for $50</span>
                        </button>
                      )}
                      {currentTurnPlayer.inPrison && currentTurnPlayer.pardonCards > 0 && (
                        <button
                          type="button"
                          onClick={onUsePardon}
                          className="ru-btn-secondary"
                          style={{ padding: '1.15cqw 1.8cqw', fontSize: '1.65cqw' }}
                        >
                          <span>Use Pardon ({currentTurnPlayer.pardonCards})</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={rolling}
                        onClick={onRollDice}
                        className="ru-btn-primary"
                        style={{
                          padding: '1.2cqw 2.4cqw',
                          fontSize: '1.8cqw',
                          ...(currentTurnPlayer.inPrison
                            ? {
                                background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                                boxShadow: '0 4px 14px rgba(34, 197, 94, 0.35)',
                              }
                            : {}),
                        }}
                      >
                        <Dices size={17} />
                        <span>{currentTurnPlayer.inPrison ? 'Roll for doubles' : 'Roll the dice'}</span>
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '1cqw', fontSize: '1.8cqw', color: '#dcd5ee' }}>
                      {currentTurnPlayer && <BlobAvatar color={currentTurnPlayer.color} size="2.3cqw" />}
                      <span>
                        <strong>{currentTurnPlayer?.name}</strong> is playing...
                      </span>
                    </div>
                  )}
                </>
              )}

              {state.phase === 'awaiting_buy_or_auction' && activeTile && !isAnimatingMove && (
                <>
                  {isMyTurn ? (
                    <div style={{ display: 'flex', gap: '1.2cqw' }}>
                      <button
                        type="button"
                        onClick={onSkipOrAuction}
                        className="ru-btn-secondary"
                        style={{ padding: '1.1cqw 2cqw', fontSize: '1.7cqw', background: '#5b3dad' }}
                      >
                        {state.settings.auction ? <Gavel size={15} /> : <SkipForward size={15} />}
                        <span>{state.settings.auction ? 'Auction' : 'Skip'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={(localPlayer?.cash ?? 0) < (activeTile.price ?? 0)}
                        onClick={onBuyProperty}
                        className="ru-btn-primary"
                        style={{ padding: '1.1cqw 2.2cqw', fontSize: '1.7cqw' }}
                      >
                        <ShoppingCart size={15} />
                        <span>Buy for ${activeTile.price}</span>
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '1cqw', fontSize: '1.8cqw', color: '#dcd5ee' }}>
                      {currentTurnPlayer && <BlobAvatar color={currentTurnPlayer.color} size="2.3cqw" />}
                      <span>
                        <strong>{currentTurnPlayer?.name}</strong> is deciding on {activeTile.name}...
                      </span>
                    </div>
                  )}
                </>
              )}

              {state.phase === 'auction' && state.auction && auctionTile && (
                <div
                  style={{
                    background: '#241838',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '1.4cqw',
                    padding: '1.5cqw 2.2cqw',
                    textAlign: 'center',
                    minWidth: '32cqw',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1cqw', fontWeight: 700, marginBottom: '0.8cqw', fontSize: '1.8cqw' }}>
                    <TileIcon tile={auctionTile} size="2.2cqw" />
                    <span>Auction: {auctionTile.name}</span>
                  </div>
                  <div style={{ fontSize: '1.6cqw', color: '#bfb4da', marginBottom: '1.2cqw' }}>
                    {auctionHighestPlayer ? (
                      <>
                        Highest bid: <strong style={{ color: '#4ade80' }}>${state.auction.currentBid}</strong> by{' '}
                        {auctionHighestPlayer.name}
                      </>
                    ) : (
                      'No bids yet (Price: $' + auctionTile.price + ')'
                    )}
                  </div>
                  {auctionBidder?.id === localPlayerId ? (
                    <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0.8cqw' }}>
                      {[2, 10, 100].map((inc) => (
                        <button
                          key={inc}
                          type="button"
                          disabled={(localPlayer?.cash ?? 0) < state.auction!.currentBid + inc}
                          onClick={() => onAuctionBid(state.auction!.currentBid + inc)}
                          className="ru-btn-primary"
                          style={{ padding: '0.9cqw 1.35cqw', fontSize: '1.5cqw' }}
                        >
                          +${inc}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={onAuctionPass}
                        className="ru-btn-coral"
                        style={{ padding: '0.9cqw 1.35cqw', fontSize: '1.5cqw' }}
                      >
                        Pass
                      </button>
                    </div>
                  ) : (
                    <div style={{ fontSize: '1.5cqw', color: '#9c8ec0' }}>
                      Waiting for {auctionBidder?.name} to bid...
                    </div>
                  )}
                </div>
              )}

              {state.phase === 'awaiting_debt_resolution' && (
                <div
                  style={{
                    background: 'rgba(239, 100, 100, 0.14)',
                    border: '1px solid rgba(239, 100, 100, 0.35)',
                    borderRadius: '1.2cqw',
                    padding: '1.2cqw 1.8cqw',
                    textAlign: 'center',
                    maxWidth: '38cqw',
                  }}
                >
                  <div style={{ fontSize: '1.55cqw', color: '#fca5a5', marginBottom: '1cqw' }}>
                    Negative balance (${localPlayer?.cash}). Sell houses, mortgage properties, or declare bankruptcy.
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '1cqw' }}>
                    {(localPlayer?.cash ?? -1) >= 0 ? (
                      <button
                        type="button"
                        onClick={onResolveDebt}
                        className="ru-btn-primary"
                        style={{ padding: '0.9cqw 1.8cqw', fontSize: '1.55cqw' }}
                      >
                        Continue
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenBankruptModal}
                        className="ru-btn-coral"
                        style={{ padding: '0.9cqw 1.8cqw', fontSize: '1.55cqw' }}
                      >
                        File Bankruptcy
                      </button>
                    )}
                  </div>
                </div>
              )}

              {state.phase === 'turn_complete' && !isAnimatingMove && !rolling && (
                <>
                  {isMyTurn ? (
                    state.canRollAgain ? (
                      <button
                        type="button"
                        disabled={rolling}
                        onClick={onRollDice}
                        className="ru-btn-primary"
                        style={{
                          padding: '1.2cqw 2.4cqw',
                          fontSize: '1.8cqw',
                          background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)',
                          boxShadow: '0 4px 16px rgba(139, 92, 246, 0.38)',
                        }}
                      >
                        <Dices size={16} />
                        <span>Roll again</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onEndTurn}
                        className="ru-btn-primary"
                        style={{ padding: '1.2cqw 2.4cqw', fontSize: '1.8cqw' }}
                      >
                        <Check size={16} />
                        <span>End turn</span>
                      </button>
                    )
                  ) : (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '1cqw', fontSize: '1.8cqw', color: '#dcd5ee' }}>
                      {currentTurnPlayer && <BlobAvatar color={currentTurnPlayer.color} size="2.3cqw" />}
                      <span>
                        <strong>{currentTurnPlayer?.name}</strong> is playing...
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Scrollable Fading Activity Log with Inline Tile Icons */}
            <div
              className="ru-activity-log"
              style={{
                width: '100%',
                maxWidth: '58cqw',
                maxHeight: '22cqh',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.85cqw',
                padding: '0.5cqw 1.4cqw 2.6cqw',
                maskImage: 'linear-gradient(to bottom, black 58%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to bottom, black 58%, transparent 100%)',
              }}
            >
              {state.logs.map((entry) => {
                const actor = entry.actorId
                  ? state.players.find((p) => p.id === entry.actorId)
                  : undefined;
                const logTile =
                  entry.tileIndex !== undefined ? board.tiles[entry.tileIndex] : undefined;
                return (
                  <div
                    key={entry.id}
                    style={{
                      fontSize: '1.55cqw',
                      color: '#b8abd2',
                      textAlign: 'center',
                      lineHeight: 1.45,
                    }}
                  >
                    {actor && (
                      <span style={{ display: 'inline-flex', verticalAlign: 'middle', marginRight: '0.55cqw' }}>
                        <BlobAvatar color={actor.color} size="1.7cqw" />
                      </span>
                    )}
                    {logTile && entry.text.includes(logTile.name) ? (() => {
                      const idx = entry.text.lastIndexOf(logTile.name);
                      const before = entry.text.slice(0, idx);
                      const match = entry.text.slice(idx);
                      return (
                        <span style={{ verticalAlign: 'middle' }}>
                          {before}
                          <span style={{ display: 'inline-flex', verticalAlign: 'middle', margin: '0 0.35cqw 0 0.15cqw' }}>
                            <TileIcon tile={logTile} size="1.6cqw" />
                          </span>
                          {match}
                        </span>
                      );
                    })() : (
                      <>
                        <span style={{ verticalAlign: 'middle' }}>{entry.text}</span>
                        {logTile && (
                          <span style={{ display: 'inline-flex', verticalAlign: 'middle', marginLeft: '0.45cqw' }}>
                            <TileIcon tile={logTile} size="1.6cqw" />
                          </span>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Smooth Path-Following ("Zoop") Moving Token Overlay */}
        {glidingMove && (() => {
          const movingPlayer = state.players.find((p) => p.id === glidingMove.playerId);
          if (!movingPlayer) return null;
          const startPos = getTileCenterPercent(glidingMove.from, board.sideCount);
          return (
            <div
              ref={glidingTokenRef}
              className="token-gliding"
              style={{
                position: 'absolute',
                left: startPos.left,
                top: startPos.top,
                transform: 'translate(-50%, -50%)',
                zIndex: 30,
                pointerEvents: 'none',
              }}
            >
              <BlobAvatar
                color={movingPlayer.color}
                size={tokenSize}
                glow
                lookDirection={getTilePathDirection(glidingMove.from, board.sideCount)}
                trackMouse={movingPlayer.id === localPlayerId}
              />
            </div>
          );
        })()}

        {/* Property Popover Overlay anchored next to the selected tile */}
        {selectedTile && (
          <div
            style={{
              position: 'absolute',
              ...getTileAnchorStyle(selectedTile.index, board.sideCount, false),
              zIndex: 40,
            }}
          >
            <PropertyPopover
              tile={selectedTile}
              state={state}
              localPlayerId={localPlayerId}
              onClose={() => onSelectTile(null)}
              onBuildHouse={onBuildHouse}
              onSellHouse={onSellHouse}
              onToggleMortgage={onToggleMortgage}
            />
          </div>
        )}
      </div>
    </div>
  );
};
