import { useCallback, useEffect, useRef, useState } from 'react';
import {
  adaptServerGameState,
  buildLobbyGameState,
  roomSettingsToServerSettings,
} from './adapters/serverState';
import { DEFAULT_ROOM_SETTINGS } from './data/appearances';
import { getBoardDefinition } from './data/boards';
import { fetchPublicRooms, ServerClient } from './net/serverClient';
import type { ServerGameState, ServerRoomMessage } from './net/shared';
import type { GameState, RoomSettings, RoomSummary, TileDefinition } from './types/game';
import { sound } from './utils/sound';
import { AllRoomsModal } from './components/AllRoomsModal';
import { AppearancePicker } from './components/AppearancePicker';
import { GameBoard } from './components/GameBoard';
import {
  BankruptModal,
  ProfileModal,
  RoomSettingsModal,
  RulesModal,
  StoreModal,
  VictoryModal,
} from './components/GameModals';
import { HomeView } from './components/HomeView';
import { LeftSidebar } from './components/LeftSidebar';
import { MobileBottomDock, MobileTopPlayers } from './components/MobileChrome';
import { RightSidebar } from './components/RightSidebar';
import { TradeModal } from './components/TradeModal';

function getRoomIdFromHash(): string | null {
  const match = window.location.hash.match(/^#\/room\/([A-Za-z0-9_-]{5})/);
  return match ? match[1].toUpperCase() : null;
}

export function App() {
  const [playerName, setPlayerName] = useState<string>(
    () => localStorage.getItem('grandstreet_player_name') || 'Player'
  );

  const [roomMsg, setRoomMsg] = useState<ServerRoomMessage | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [connected, setConnected] = useState(false);
  const [toastError, setToastError] = useState<string | null>(null);

  const [pickingAppearance, setPickingAppearance] = useState<boolean>(false);
  const [selectedAppearanceId, setSelectedAppearanceId] = useState<string>('coral');

  const [showAllRooms, setShowAllRooms] = useState(false);
  const [publicRooms, setPublicRooms] = useState<RoomSummary[]>([]);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showBankruptModal, setShowBankruptModal] = useState(false);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [inspectingTradeId, setInspectingTradeId] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showStoreModal, setShowStoreModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedTile, setSelectedTile] = useState<TileDefinition | null>(null);

  const [muted, setMuted] = useState(() => sound.muted);
  const [volume, setVolume] = useState(() => sound.volume);
  const [chatMuted, setChatMuted] = useState(() => sound.chatMuted);
  const [zoomed, setZoomed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 900 : false
  );

  const [rolling, setRolling] = useState(false);
  const [glidingMove, setGlidingMove] = useState<{
    playerId: string;
    from: number;
    to: number;
    durationMs: number;
    flyDirect?: boolean;
  } | null>(null);

  const clientRef = useRef<ServerClient | null>(null);
  const roomRef = useRef<ServerRoomMessage | null>(null);
  const lastServerStateRef = useRef<ServerGameState | null>(null);
  const lastFxSeqRef = useRef<number>(0);
  const lastGameNoRef = useRef<number>(0);
  const prevPositionsRef = useRef<Record<string, number>>({});
  const glideTimerRef = useRef<number | null>(null);
  const rollTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const localRollStartedRef = useRef<boolean>(false);
  const pendingPostRollRef = useRef<{
    gameState: GameState;
    newCardPopup: GameState['activeCardPopup'];
  } | null>(null);
  const pendingJoinCodeRef = useRef<string | null>(getRoomIdFromHash());
  const prevSoundSnapRef = useRef<{
    roomId: string | null;
    phase: GameState['phase'];
    playerIds: string[];
    bankruptedIds: Set<string>;
    currentPlayerId: string | null;
    chatCount: number;
    urgentFiredForTurnKey: string | null;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastError(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastError(null), 4000);
  }, []);

  // Derive local player's ID (seat_N in lobby, p1..p8 during game)
  const localPlayerId = roomMsg
    ? roomMsg.started && roomMsg.you.pid
      ? roomMsg.you.pid
      : roomMsg.you.seat >= 0
      ? `seat_${roomMsg.you.seat}`
      : 'spectator'
    : 'spectator';

  const leaveToHome = useCallback(() => {
    if (rollTimerRef.current) {
      window.clearTimeout(rollTimerRef.current);
      rollTimerRef.current = null;
    }
    pendingPostRollRef.current = null;
    localRollStartedRef.current = false;
    setRolling(false);
    clientRef.current?.send({ t: 'leave' });
    roomRef.current = null;
    lastServerStateRef.current = null;
    lastFxSeqRef.current = 0;
    lastGameNoRef.current = 0;
    setRoomMsg(null);
    setGameState(null);
    setPickingAppearance(false);
    setSelectedTile(null);
    setShowTradeModal(false);
    setShowBankruptModal(false);
    setShowSettingsModal(false);
    window.location.hash = '';
  }, []);

  // Initialize single WebSocket connection to authoritative server
  useEffect(() => {
    const client = new ServerClient({
      onConnectionChange: (ok) => {
        setConnected(ok);
        if (ok && pendingJoinCodeRef.current) {
          const code = pendingJoinCodeRef.current;
          pendingJoinCodeRef.current = null;
          client.send({
            t: 'join',
            code,
            name: localStorage.getItem('grandstreet_player_name') || 'Player',
          });
        }
      },
      onRoom: (msg) => {
        roomRef.current = msg;
        setRoomMsg(msg);
        window.location.hash = `#/room/${msg.code}`;

        if (!msg.started) {
          setGameState(buildLobbyGameState(msg));
        } else if (lastServerStateRef.current) {
          setGameState((prev) =>
            prev
              ? {
                  ...prev,
                  settings: buildLobbyGameState(msg).settings,
                  chat: msg.chat ?? prev.chat,
                }
              : prev
          );
        }

        // Sync selected appearance to server-assigned seat
        const mySeat = msg.seats[msg.you.seat];
        if (mySeat?.appearanceId) {
          setSelectedAppearanceId(mySeat.appearanceId);
        }
      },
      onState: (msg) => {
        const room = roomRef.current;
        if (!room) return;
        if (msg.game !== lastGameNoRef.current) {
          lastGameNoRef.current = msg.game;
          lastFxSeqRef.current = 0;
        }
        lastServerStateRef.current = msg.state;

        setGameState((prev) => {
          const adapted = adaptServerGameState(
            room,
            msg.state,
            msg.now,
            lastFxSeqRef.current,
            prev?.cashDeltas ?? []
          );
          lastFxSeqRef.current = adapted.latestFxSeq;

          if (adapted.didRollDice && prev && prev.phase !== 'lobby') {
            const wasLocalRoll = localRollStartedRef.current;
            localRollStartedRef.current = false;
            const settleMs = wasLocalRoll ? 480 : 760;

            // Queue the full post-roll state so the player moves ONLY AFTER the dice finish rolling.
            pendingPostRollRef.current = {
              gameState: adapted.gameState,
              newCardPopup: adapted.newCardPopup,
            };
            setRolling(true);
            if (!wasLocalRoll) sound.playDiceRoll();

            if (rollTimerRef.current) window.clearTimeout(rollTimerRef.current);
            rollTimerRef.current = window.setTimeout(() => {
              rollTimerRef.current = null;
              setRolling(false);
              const queued = pendingPostRollRef.current;
              pendingPostRollRef.current = null;
              if (queued) {
                if (queued.newCardPopup) sound.playCard();
                setGameState((cur) => ({
                  ...queued.gameState,
                  activeCardPopup: queued.newCardPopup ?? cur?.activeCardPopup ?? null,
                }));
              }
            }, settleMs);

            // Show the target dice immediately so the 3D dice tumble toward the real server result,
            // while keeping tokens, cash, and landing controls frozen until the roll completes.
            return {
              ...prev,
              dice: adapted.gameState.dice,
            };
          }

          // If a newer server state arrives while the dice are still finishing, keep it queued
          // so the player still moves strictly after the dice settle.
          if (pendingPostRollRef.current) {
            pendingPostRollRef.current = {
              gameState: adapted.gameState,
              newCardPopup: adapted.newCardPopup ?? pendingPostRollRef.current.newCardPopup,
            };
            return prev;
          }

          if (adapted.newCardPopup) {
            sound.playCard();
          }

          return {
            ...adapted.gameState,
            activeCardPopup: adapted.newCardPopup ?? prev?.activeCardPopup ?? null,
          };
        });
      },
      onError: (errMsg) => {
        localRollStartedRef.current = false;
        setRolling(false);
        showToast(errMsg);
      },
      onKicked: () => {
        showToast('You were removed from the room by the host.');
        leaveToHome();
      },
      onLeft: () => {
        // already cleared locally
      },
    });
    clientRef.current = client;

    return () => {
      client.stop();
      clientRef.current = null;
    };
  }, [leaveToHome, showToast]);

  // Handle direct hash navigation
  useEffect(() => {
    const onHashChange = () => {
      const nextCode = getRoomIdFromHash();
      if (!nextCode) {
        if (roomRef.current) leaveToHome();
        return;
      }
      if (roomRef.current?.code === nextCode) return;
      clientRef.current?.send({ t: 'join', code: nextCode, name: playerName });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [leaveToHome, playerName]);

  // Window resize & fullscreen listeners
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 900);
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const sendAction = useCallback((action: Record<string, unknown>) => {
    clientRef.current?.send({ t: 'act', action });
  }, []);

  // Smooth token glide animation whenever a player's board position changes
  useEffect(() => {
    if (!gameState) {
      prevPositionsRef.current = {};
      return;
    }

    if (gameState.phase === 'lobby') {
      const reset: Record<string, number> = {};
      for (const p of gameState.players) reset[p.id] = p.position;
      prevPositionsRef.current = reset;
      setGlidingMove(null);
      return;
    }

    const prevMap = prevPositionsRef.current;
    let movedPlayer: { id: string; from: number; to: number; flyDirect: boolean } | null = null;

    for (const p of gameState.players) {
      const oldPos = prevMap[p.id];
      if (oldPos !== undefined && oldPos !== p.position && !p.bankrupted) {
        movedPlayer = { id: p.id, from: oldPos, to: p.position, flyDirect: p.inPrison };
      }
      prevMap[p.id] = p.position;
    }

    if (!movedPlayer) return;

    if (glideTimerRef.current) {
      window.clearTimeout(glideTimerRef.current);
      glideTimerRef.current = null;
    }

    const { id, from, to, flyDirect } = movedPlayer;
    const totalTiles = getBoardDefinition(gameState.settings.boardMap).tiles.length;
    const fwdSteps = (to - from + totalTiles) % totalTiles;
    const bwdSteps = (from - to + totalTiles) % totalTiles;
    const steps = bwdSteps > 0 && bwdSteps <= 5 ? bwdSteps : fwdSteps;
    const durationMs = flyDirect ? 380 : Math.min(540, Math.max(300, 240 + steps * 16));

    setGlidingMove({ playerId: id, from, to, durationMs, flyDirect });
    sound.playStep();

    glideTimerRef.current = window.setTimeout(() => {
      setGlidingMove(null);
      glideTimerRef.current = null;
    }, durationMs + 30);
  }, [gameState]);

  // Auto-dismiss card popup after 5.5s
  useEffect(() => {
    if (!gameState?.activeCardPopup) return;
    const cardId = gameState.activeCardPopup.id;
    const timer = window.setTimeout(() => {
      setGameState((prev) =>
        prev && prev.activeCardPopup?.id === cardId ? { ...prev, activeCardPopup: null } : prev
      );
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [gameState?.activeCardPopup?.id]);

  // Local display countdown smoothing between server state broadcasts
  useEffect(() => {
    if (!gameState || gameState.phase === 'lobby' || gameState.phase === 'game_over') return;
    const timer = window.setInterval(() => {
      setGameState((prev) => {
        if (!prev || prev.phase === 'lobby' || prev.phase === 'game_over') return prev;
        if (prev.turnSecondsLeft <= 0) return prev;
        return { ...prev, turnSecondsLeft: prev.turnSecondsLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameState?.phase]);

  // State-driven sound cues
  useEffect(() => {
    if (!gameState) {
      prevSoundSnapRef.current = null;
      return;
    }

    const currentPlayer = gameState.players[gameState.currentPlayerIndex] ?? null;
    const playerIds = gameState.players.map((p) => p.id);
    const bankruptedIds = new Set(gameState.players.filter((p) => p.bankrupted).map((p) => p.id));
    const turnKey = `${gameState.currentPlayerIndex}-${currentPlayer?.id ?? 'none'}-${gameState.hasRolledThisTurn}`;
    const prev = prevSoundSnapRef.current;

    if (!prev || prev.roomId !== gameState.roomId) {
      prevSoundSnapRef.current = {
        roomId: gameState.roomId,
        phase: gameState.phase,
        playerIds,
        bankruptedIds,
        currentPlayerId: currentPlayer?.id ?? null,
        chatCount: gameState.chat.length,
        urgentFiredForTurnKey: null,
      };
      return;
    }

    if (prev.phase === 'lobby' && gameState.phase !== 'lobby') {
      sound.playGameStart();
    } else if (prev.phase !== 'game_over' && gameState.phase === 'game_over') {
      const winnerPlayer = gameState.players.find((p) => !p.bankrupted);
      if (winnerPlayer?.id === localPlayerId) sound.playWin();
      else sound.playLose();
    }

    const joinedCount = playerIds.filter((id) => !prev.playerIds.includes(id)).length;
    const leftCount = prev.playerIds.filter((id) => !playerIds.includes(id)).length;
    if (joinedCount > 0) sound.playPlayerJoin();
    else if (leftCount > 0) sound.playPlayerLeave();

    for (const id of bankruptedIds) {
      if (!prev.bankruptedIds.has(id)) {
        sound.playBankrupt();
        break;
      }
    }

    if (
      gameState.phase !== 'lobby' &&
      gameState.phase !== 'game_over' &&
      currentPlayer?.id === localPlayerId &&
      prev.currentPlayerId !== localPlayerId
    ) {
      sound.playTurnStart();
    }

    let nextUrgentKey = prev.urgentFiredForTurnKey;
    if (
      gameState.phase !== 'lobby' &&
      gameState.phase !== 'game_over' &&
      gameState.turnSecondsLeft > 0 &&
      gameState.turnSecondsLeft <= 5 &&
      prev.urgentFiredForTurnKey !== turnKey
    ) {
      sound.playTimerUrgent();
      nextUrgentKey = turnKey;
    }

    if (gameState.chat.length > prev.chatCount) {
      const latest = gameState.chat[gameState.chat.length - 1];
      if (latest?.senderId === localPlayerId) sound.playChatOut();
      else sound.playChatIn();
    }

    prevSoundSnapRef.current = {
      roomId: gameState.roomId,
      phase: gameState.phase,
      playerIds,
      bankruptedIds,
      currentPlayerId: currentPlayer?.id ?? null,
      chatCount: gameState.chat.length,
      urgentFiredForTurnKey: nextUrgentKey,
    };
  }, [gameState, localPlayerId]);

  const handlePlayNow = () => {
    clientRef.current?.send({
      t: 'create',
      name: playerName,
      settings: roomSettingsToServerSettings({ ...DEFAULT_ROOM_SETTINGS, isPrivate: false }),
    });
  };

  const handleCreatePrivateGame = () => {
    clientRef.current?.send({
      t: 'create',
      name: playerName,
      settings: roomSettingsToServerSettings({ ...DEFAULT_ROOM_SETTINGS, isPrivate: true }),
    });
  };

  const handleJoinFromSummary = (summary: RoomSummary) => {
    setShowAllRooms(false);
    clientRef.current?.send({ t: 'join', code: summary.roomId, name: playerName });
  };

  const handleConfirmAppearance = () => {
    clientRef.current?.send({ t: 'appearance', appearanceId: selectedAppearanceId });
    setPickingAppearance(false);
  };

  const handleUpdateSettings = (patch: Partial<RoomSettings>) => {
    if (!gameState) return;
    const merged = { ...gameState.settings, ...patch };
    clientRef.current?.send({
      t: 'settings',
      settings: roomSettingsToServerSettings(merged),
    });
  };

  const handleSendChat = (text: string) => {
    clientRef.current?.send({ t: 'chat', text });
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    sound.muted = nextMuted;
    setMuted(nextMuted);
  };

  const handleVolumeChange = (nextVol: number) => {
    sound.volume = nextVol;
    setVolume(sound.volume);
    setMuted(sound.muted);
  };

  const handleToggleChatMute = () => {
    const nextChatMuted = !chatMuted;
    sound.chatMuted = nextChatMuted;
    setChatMuted(nextChatMuted);
  };

  const handleSaveProfileName = (name: string) => {
    setPlayerName(name);
    localStorage.setItem('grandstreet_player_name', name);
    clientRef.current?.send({ t: 'name', name });
  };

  const refreshPublicRooms = useCallback(async () => {
    const rooms = await fetchPublicRooms();
    setPublicRooms(rooms);
  }, []);

  // HOME SCREEN
  if (!roomMsg || !gameState) {
    return (
      <>
        <HomeView
          playerName={playerName}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPlayNow={handlePlayNow}
          onOpenAllRooms={() => {
            void refreshPublicRooms();
            setShowAllRooms(true);
          }}
          onCreatePrivateGame={handleCreatePrivateGame}
          onOpenStore={() => setShowStoreModal(true)}
          onOpenProfile={() => setShowProfileModal(true)}
          onOpenRules={() => setShowRulesModal(true)}
        />

        {toastError && (
          <div
            style={{
              position: 'fixed',
              bottom: 20,
              left: '50%',
              transform: 'translateX(-50%)',
              background: '#cf4842',
              color: '#fff',
              padding: '10px 18px',
              borderRadius: 10,
              fontWeight: 600,
              fontSize: 13,
              zIndex: 9999,
              boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            }}
          >
            {toastError}
          </div>
        )}

        {!connected && (
          <div
            style={{
              position: 'fixed',
              top: 12,
              right: 14,
              background: 'rgba(20, 12, 31, 0.88)',
              border: '1px solid rgba(255,255,255,0.16)',
              color: '#f59e0b',
              padding: '5px 10px',
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 600,
              zIndex: 9999,
            }}
          >
            Connecting to server…
          </div>
        )}

        {showAllRooms && (
          <AllRoomsModal
            rooms={publicRooms}
            onBack={() => setShowAllRooms(false)}
            onRefresh={() => void refreshPublicRooms()}
            onCreateNewRoom={handlePlayNow}
            onJoinRoom={handleJoinFromSummary}
          />
        )}

        {showStoreModal && <StoreModal onClose={() => setShowStoreModal(false)} />}
        {showProfileModal && (
          <ProfileModal
            currentName={playerName}
            onSave={handleSaveProfileName}
            onClose={() => setShowProfileModal(false)}
          />
        )}
        {showRulesModal && <RulesModal onClose={() => setShowRulesModal(false)} />}
      </>
    );
  }

  const joined = gameState.players.some((p) => p.id === localPlayerId);
  const takenAppearanceIds = gameState.players
    .filter((p) => p.id !== localPlayerId)
    .map((p) => p.appearanceId);
  const winner = gameState.winnerId
    ? gameState.players.find((p) => p.id === gameState.winnerId)
    : undefined;
  const inspectingTrade = inspectingTradeId
    ? gameState.trades.find((t) => t.id === inspectingTradeId) ?? null
    : null;

  return (
    <div
      className="ru-game-shell"
      style={{
        height: '100vh',
        width: '100vw',
        display: 'flex',
        alignItems: 'stretch',
        gap: 14,
        padding: '10px 14px',
        overflowX: 'auto',
        overflowY: 'hidden',
        background:
          'radial-gradient(circle at 50% 45%, #1d122d 0%, #140c1f 75%, #0e0716 100%)',
      }}
    >
      {toastError && (
        <div
          style={{
            position: 'fixed',
            bottom: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#cf4842',
            color: '#fff',
            padding: '10px 18px',
            borderRadius: 10,
            fontWeight: 600,
            fontSize: 13,
            zIndex: 9999,
            boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
          }}
        >
          {toastError}
        </div>
      )}

      {isMobile ? (
        <MobileTopPlayers
          state={gameState}
          localPlayerId={localPlayerId}
          muted={muted}
          isFullscreen={isFullscreen}
          onGoHome={leaveToHome}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onAddBot={() => clientRef.current?.send({ t: 'addBot' })}
          onChangeAppearance={() => setPickingAppearance(true)}
        />
      ) : (
        <LeftSidebar
          roomId={gameState.roomId}
          joined={joined}
          inActiveGame={gameState.phase !== 'lobby'}
          localPlayerId={localPlayerId}
          chat={gameState.chat}
          muted={muted}
          volume={volume}
          chatMuted={chatMuted}
          zoomed={zoomed}
          isFullscreen={isFullscreen}
          onGoHome={leaveToHome}
          onToggleMute={handleToggleMute}
          onVolumeChange={handleVolumeChange}
          onToggleChatMute={handleToggleChatMute}
          onToggleZoom={() => setZoomed(!zoomed)}
          onToggleFullscreen={handleToggleFullscreen}
          onOpenRules={() => setShowRulesModal(true)}
          onOpenSettingsModal={() => setShowSettingsModal(true)}
          onSendChat={handleSendChat}
        />
      )}

      {pickingAppearance ? (
        <AppearancePicker
          selectedId={selectedAppearanceId}
          takenIds={takenAppearanceIds}
          isAlreadyJoined={joined}
          onSelect={setSelectedAppearanceId}
          onConfirm={handleConfirmAppearance}
          onOpenStore={() => setShowStoreModal(true)}
        />
      ) : (
        <GameBoard
          state={gameState}
          localPlayerId={localPlayerId}
          rolling={rolling}
          isAnimatingMove={glidingMove !== null}
          glidingMove={glidingMove}
          zoomed={zoomed}
          selectedTile={selectedTile}
          onSelectTile={setSelectedTile}
          onStartGame={() => clientRef.current?.send({ t: 'start' })}
          onRollDice={() => {
            if (rolling) return;
            localRollStartedRef.current = true;
            setRolling(true);
            sound.playDiceRoll();
            if (rollTimerRef.current) window.clearTimeout(rollTimerRef.current);
            rollTimerRef.current = window.setTimeout(() => {
              localRollStartedRef.current = false;
              setRolling(false);
            }, 2500);
            sendAction({ type: 'roll' });
          }}
          onBuyProperty={() => {
            sound.playBuy();
            sendAction({ type: 'buy' });
          }}
          onSkipOrAuction={() => sendAction({ type: 'auction' })}
          onAuctionBid={(amt) => {
            sound.playBid();
            sendAction({ type: 'bid', amount: amt });
          }}
          onAuctionPass={() => sendAction({ type: 'endTurn' })}
          onPayPrison={() => {
            sound.playPrisonOut();
            sendAction({ type: 'payJail' });
          }}
          onUsePardon={() => {
            sound.playPrisonOut();
            sendAction({ type: 'usePardon' });
          }}
          onEndTurn={() => sendAction({ type: 'endTurn' })}
          onBuildHouse={(idx) => {
            sound.playUpgrade();
            sendAction({ type: 'build', index: idx });
          }}
          onSellHouse={(idx) => {
            sound.playDowngrade();
            sendAction({ type: 'sellBuilding', index: idx });
          }}
          onToggleMortgage={(idx) => {
            const wasMortgaged = Boolean(gameState.properties[idx]?.mortgaged);
            if (wasMortgaged) {
              sound.playUnmortgage();
              sendAction({ type: 'unmortgage', index: idx });
            } else {
              sound.playMortgage();
              sendAction({ type: 'mortgage', index: idx });
            }
          }}
          onResolveDebt={() => sendAction({ type: 'endTurn' })}
          onOpenBankruptModal={() => setShowBankruptModal(true)}
          onDismissCard={() =>
            setGameState((prev) => (prev ? { ...prev, activeCardPopup: null } : prev))
          }
        />
      )}

      {isMobile ? (
        <MobileBottomDock
          state={gameState}
          localPlayerId={localPlayerId}
          joined={joined}
          chat={gameState.chat}
          onOpenBankruptModal={() => setShowBankruptModal(true)}
          onOpenCreateTrade={() => {
            setInspectingTradeId(null);
            setShowTradeModal(true);
          }}
          onInspectTrade={(id) => {
            setInspectingTradeId(id);
            setShowTradeModal(true);
          }}
          onSelectProperty={(tile) => setSelectedTile(tile)}
          onUpdateSettings={handleUpdateSettings}
          onOpenRules={() => setShowRulesModal(true)}
          onSendChat={handleSendChat}
        />
      ) : (
        <RightSidebar
          state={gameState}
          localPlayerId={localPlayerId}
          joined={joined}
          onUpdateSettings={handleUpdateSettings}
          onChangeAppearance={() => setPickingAppearance(true)}
          onAddBot={() => clientRef.current?.send({ t: 'addBot' })}
          onOpenBankruptModal={() => setShowBankruptModal(true)}
          onOpenCreateTrade={() => {
            setInspectingTradeId(null);
            setShowTradeModal(true);
          }}
          onInspectTrade={(id) => {
            setInspectingTradeId(id);
            setShowTradeModal(true);
          }}
          onCancelTrade={(id) => {
            sound.playTradeDecline();
            const numId = Number(id);
            if (Number.isInteger(numId)) sendAction({ type: 'cancelTrade', tradeId: numId });
          }}
          onSelectProperty={(tile) => setSelectedTile(tile)}
        />
      )}

      {showSettingsModal && (
        <RoomSettingsModal
          settings={gameState.settings}
          readOnly={gameState.phase !== 'lobby' || !roomMsg.you.host}
          onUpdate={handleUpdateSettings}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showBankruptModal && (
        <BankruptModal
          onCancel={() => setShowBankruptModal(false)}
          onConfirm={() => {
            sound.playBankrupt();
            setShowBankruptModal(false);
            sendAction({ type: 'bankrupt' });
          }}
        />
      )}

      {showTradeModal && (
        <TradeModal
          state={gameState}
          localPlayerId={localPlayerId}
          inspectingTrade={inspectingTrade}
          onClose={() => {
            setShowTradeModal(false);
            setInspectingTradeId(null);
          }}
          onSendTrade={(params) => {
            if (params.toPlayerId === localPlayerId) sound.playTradeNew();
            else sound.playTradeNewOthers();
            sendAction({
              type: 'proposeTrade',
              toId: params.toPlayerId,
              give: { money: params.offerCash, tiles: params.offerProperties, pardons: [] },
              get: { money: params.requestCash, tiles: params.requestProperties, pardons: [] },
            });
          }}
          onRespondTrade={(tradeId, accept) => {
            if (accept) sound.playTradeAccept();
            else sound.playTradeDecline();
            const numId = Number(tradeId);
            if (Number.isInteger(numId)) {
              sendAction({ type: accept ? 'acceptTrade' : 'declineTrade', tradeId: numId });
            }
          }}
        />
      )}

      {showRulesModal && <RulesModal onClose={() => setShowRulesModal(false)} />}
      {showStoreModal && <StoreModal onClose={() => setShowStoreModal(false)} />}

      {gameState.phase === 'game_over' && winner && (
        <VictoryModal
          winner={winner}
          onPlayAgain={() => clientRef.current?.send({ t: 'rematch' })}
          onGoHome={leaveToHome}
        />
      )}
    </div>
  );
}

export default App;
