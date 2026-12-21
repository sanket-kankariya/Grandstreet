import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APPEARANCES, DEFAULT_ROOM_SETTINGS } from './data/appearances';
import { getBoardDefinition } from './data/boards';
import { evaluateTradeForBot, stepBotAuctionAction, stepBotTurnAction } from './engine/botAi';
import {
  createRoomBroadcaster,
  generateRoomId,
  listPublicRooms,
  loadRoomState,
  saveRoomState,
} from './engine/roomSync';
import {
  addBotPlayers,
  addChatMessage,
  applyDiceRoll,
  buildHouse,
  buyCurrentProperty,
  cancelTradeOffer,
  createInitialGameState,
  createTradeOffer,
  declareBankruptcy,
  endTurn,
  joinPlayer,
  passAuction,
  payOutOfPrison,
  placeAuctionBid,
  resolvePendingDebt,
  respondToTrade,
  sellHouse,
  skipBuyOrStartAuction,
  startGame,
  toggleMortgage,
  updatePlayerAppearance,
  updateRoomSettings,
  usePardonCard,
} from './engine/rules';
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

function getOrCreateLocalPlayerId(): string {
  const key = 'grandstreet_local_player_id';
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = `player_${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem(key, id);
  }
  return id;
}

function getRoomIdFromHash(): string | null {
  const match = window.location.hash.match(/^#\/room\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

export function App() {
  const localPlayerId = useMemo(() => getOrCreateLocalPlayerId(), []);
  const [playerName, setPlayerName] = useState<string>(
    () => localStorage.getItem('grandstreet_player_name') || 'Player'
  );

  const [roomId, setRoomId] = useState<string | null>(() => getRoomIdFromHash());
  const [gameState, setGameState] = useState<GameState | null>(() => {
    const initialRoom = getRoomIdFromHash();
    if (!initialRoom) return null;
    return loadRoomState(initialRoom) ?? createInitialGameState(initialRoom, DEFAULT_ROOM_SETTINGS);
  });

  const [pickingAppearance, setPickingAppearance] = useState<boolean>(false);
  const [selectedAppearanceId, setSelectedAppearanceId] = useState<string>('coral');

  const [showAllRooms, setShowAllRooms] = useState(false);
  const [publicRooms, setPublicRooms] = useState<RoomSummary[]>(() => listPublicRooms());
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
  const [rolling, setRolling] = useState(false);
  const [rollingDice, setRollingDice] = useState<[number, number] | null>(null);
  const [glidingMove, setGlidingMove] = useState<{
    playerId: string;
    from: number;
    to: number;
    durationMs: number;
    flyDirect?: boolean;
  } | null>(null);

  const broadcasterRef = useRef<ReturnType<typeof createRoomBroadcaster> | null>(null);
  const prevPositionsRef = useRef<Record<string, number>>({});
  const glideTimerRef = useRef<number | null>(null);
  const prevSoundSnapRef = useRef<{
    roomId: string | null;
    phase: GameState['phase'];
    playerIds: string[];
    bankruptedIds: Set<string>;
    prisonIds: Set<string>;
    currentPlayerId: string | null;
    chatCount: number;
    urgentFiredForTurnKey: string | null;
  } | null>(null);

  // Sync URL hash changes
  useEffect(() => {
    const onHashChange = () => {
      const nextRoom = getRoomIdFromHash();
      if (!nextRoom) {
        setRoomId(null);
        setGameState(null);
        return;
      }
      setRoomId(nextRoom);
      const existing = loadRoomState(nextRoom);
      const nextState = existing ?? createInitialGameState(nextRoom, DEFAULT_ROOM_SETTINGS);
      setGameState(nextState);
      const alreadyIn = nextState.players.some((p) => p.id === localPlayerId);
      setPickingAppearance(!alreadyIn && nextState.phase === 'lobby');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [localPlayerId]);

  // Set up BroadcastChannel per active room
  useEffect(() => {
    if (!roomId) {
      broadcasterRef.current?.close();
      broadcasterRef.current = null;
      return;
    }
    const bc = createRoomBroadcaster(roomId, (remote) => {
      setGameState((prev) => (!prev || remote.updatedAt >= prev.updatedAt ? remote : prev));
    });
    broadcasterRef.current = bc;
    return () => bc.close();
  }, [roomId]);

  const commitState = useCallback((updater: (prev: GameState) => GameState) => {
    setGameState((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      if (next !== prev) {
        saveRoomState(next);
        broadcasterRef.current?.broadcast(next);
      }
      return next;
    });
  }, []);

  const enterRoom = useCallback(
    (targetRoomId: string, presetSettings?: RoomSettings, skipPicker = false) => {
      const existing = loadRoomState(targetRoomId);
      const initial =
        existing ?? createInitialGameState(targetRoomId, presetSettings ?? DEFAULT_ROOM_SETTINGS);

      const used = new Set(initial.players.map((p) => p.appearanceId));
      const freeApp = APPEARANCES.find((a) => !used.has(a.id)) ?? APPEARANCES[3];
      setSelectedAppearanceId(freeApp.id);

      let readyState = initial;
      const alreadyIn = readyState.players.some((p) => p.id === localPlayerId);

      if (skipPicker && !alreadyIn && readyState.phase === 'lobby') {
        readyState = joinPlayer(readyState, {
          id: localPlayerId,
          name: playerName,
          color: freeApp.color,
          appearanceId: freeApp.id,
          isBot: false,
          isHost: readyState.players.length === 0,
        });
      }

      saveRoomState(readyState);
      setRoomId(targetRoomId);
      setGameState(readyState);
      setPickingAppearance(!skipPicker && !readyState.players.some((p) => p.id === localPlayerId));
      setShowAllRooms(false);
      setSelectedTile(null);
      window.location.hash = `#/room/${targetRoomId}`;
    },
    [localPlayerId, playerName]
  );

  const handlePlayNow = () => {
    const id = generateRoomId();
    enterRoom(id, { ...DEFAULT_ROOM_SETTINGS, isPrivate: false }, false);
  };

  const handleCreatePrivateGame = () => {
    const id = generateRoomId();
    enterRoom(id, { ...DEFAULT_ROOM_SETTINGS, isPrivate: true }, false);
  };

  const handleJoinFromSummary = (summary: RoomSummary) => {
    enterRoom(summary.roomId, summary.settings, false);
  };

  const handleConfirmAppearance = () => {
    const opt = APPEARANCES.find((a) => a.id === selectedAppearanceId) ?? APPEARANCES[3];
    commitState((prev) => {
      const exists = prev.players.some((p) => p.id === localPlayerId);
      if (exists) {
        return updatePlayerAppearance(prev, localPlayerId, opt.id);
      }
      return joinPlayer(prev, {
        id: localPlayerId,
        name: playerName,
        color: opt.color,
        appearanceId: opt.id,
        isBot: false,
        isHost: prev.players.length === 0,
      });
    });
    setPickingAppearance(false);
  };

  const handleRollDice = useCallback(() => {
    if (rolling) return;
    const forced: [number, number] = [
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1,
    ];
    setRollingDice(forced);
    setRolling(true);
    sound.playDiceRoll();
    setTimeout(() => {
      setRolling(false);
      setRollingDice(null);
      commitState((prev) => {
        const prevPlayer = prev.players[prev.currentPlayerIndex];
        const prevCash = prevPlayer?.cash ?? 0;
        const wasInPrison = Boolean(prevPlayer?.inPrison);
        const next = applyDiceRoll(prev, forced);
        const nextPlayer = next.players.find((p) => p.id === prevPlayer?.id);
        const cashDelta = (nextPlayer?.cash ?? 0) - prevCash;

        // Play landing outcome sound 300ms after dice settle (matching aspal.io)
        window.setTimeout(() => {
          if (next.activeCardPopup) {
            sound.playCard();
          } else if (next.pendingDebt || (!wasInPrison && nextPlayer?.inPrison)) {
            sound.playPrisonIn();
          } else if (wasInPrison && nextPlayer && !nextPlayer.inPrison) {
            sound.playPrisonOut();
          } else if (cashDelta > 0) {
            sound.playPassGo();
          } else if (cashDelta < 0) {
            sound.playPayment();
          }
        }, 300);
        return next;
      });
    }, 840);
  }, [commitState, rolling]);

  // Smooth single-glide ("zoop") movement whenever a player's board position changes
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

  // Turn countdown timer
  useEffect(() => {
    if (!gameState || gameState.phase === 'lobby' || gameState.phase === 'game_over' || glidingMove) return;
    const timer = window.setInterval(() => {
      setGameState((prev) => {
        if (!prev || prev.phase === 'lobby' || prev.phase === 'game_over') return prev;
        if (prev.turnSecondsLeft <= 1) {
          if (prev.phase === 'awaiting_roll') return applyDiceRoll(prev);
          if (prev.phase === 'awaiting_buy_or_auction') return skipBuyOrStartAuction(prev);
          if (prev.phase === 'turn_complete') return endTurn(prev);
          return { ...prev, turnSecondsLeft: 120 };
        }
        return { ...prev, turnSecondsLeft: prev.turnSecondsLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameState?.phase, glidingMove]);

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

  // Automated AI Bot turn + auction + trade responses
  useEffect(() => {
    if (!gameState || glidingMove || rolling) return;
    const localPlayer = gameState.players.find((p) => p.id === localPlayerId);
    const shouldDriveBots = localPlayer?.isHost || !gameState.players.some((p) => !p.isBot && !p.bankrupted);
    if (!shouldDriveBots) return;

    // Bot responds to pending trades directed to it
    const pendingBotTrade = gameState.trades.find((t) => {
      if (t.status !== 'pending') return false;
      const recipient = gameState.players.find((p) => p.id === t.toPlayerId);
      return recipient?.isBot;
    });

    if (pendingBotTrade) {
      const timer = window.setTimeout(() => {
        commitState((prev) => {
          const t = prev.trades.find((x) => x.id === pendingBotTrade.id && x.status === 'pending');
          if (!t) return prev;
          const accept = evaluateTradeForBot(prev, t);
          if (accept) sound.playCash();
          return respondToTrade(prev, t.id, accept);
        });
      }, 950);
      return () => window.clearTimeout(timer);
    }

    if (gameState.phase === 'auction' && gameState.auction) {
      const bidder = gameState.players[gameState.auction.activeBidderIndex];
      if (bidder?.isBot) {
        const timer = window.setTimeout(() => {
          commitState((prev) => stepBotAuctionAction(prev));
        }, 700);
        return () => window.clearTimeout(timer);
      }
      return;
    }

    const activePlayer = gameState.players[gameState.currentPlayerIndex];
    if (
      activePlayer?.isBot &&
      !activePlayer.bankrupted &&
      gameState.phase !== 'lobby' &&
      gameState.phase !== 'game_over'
    ) {
      const needsRollTumble =
        gameState.phase === 'awaiting_roll' ||
        (gameState.phase === 'turn_complete' && gameState.canRollAgain);
      const delay = needsRollTumble ? 620 : 680;
      const botWillPayPrison =
        activePlayer.inPrison && activePlayer.prisonTurns >= 1 && activePlayer.cash >= 350;
      const timer = window.setTimeout(() => {
        if (needsRollTumble && !botWillPayPrison) {
          const forced: [number, number] = [
            Math.floor(Math.random() * 6) + 1,
            Math.floor(Math.random() * 6) + 1,
          ];
          setRollingDice(forced);
          setRolling(true);
          sound.playDiceRoll();
          window.setTimeout(() => {
            setRolling(false);
            setRollingDice(null);
            commitState((prev) => stepBotTurnAction(prev, forced));
          }, 760);
          return;
        }
        commitState((prev) => {
          const beforePhase = prev.phase;
          const next = stepBotTurnAction(prev);
          if (beforePhase === 'awaiting_buy_or_auction' && next.phase === 'turn_complete') {
            sound.playBuy();
          }
          return next;
        });
      }, delay);
      return () => window.clearTimeout(timer);
    }
  }, [gameState, localPlayerId, commitState, glidingMove, rolling]);

  // State-driven audio cues matching aspal.io (join/leave, start, win/lose, turn, timer<5s, bankrupt, prison, chat)
  useEffect(() => {
    if (!gameState) {
      prevSoundSnapRef.current = null;
      return;
    }

    const currentPlayer = gameState.players[gameState.currentPlayerIndex] ?? null;
    const playerIds = gameState.players.map((p) => p.id);
    const bankruptedIds = new Set(gameState.players.filter((p) => p.bankrupted).map((p) => p.id));
    const prisonIds = new Set(gameState.players.filter((p) => p.inPrison).map((p) => p.id));
    const turnKey = `${gameState.currentPlayerIndex}-${currentPlayer?.id ?? 'none'}-${gameState.hasRolledThisTurn}`;
    const prev = prevSoundSnapRef.current;

    if (!prev || prev.roomId !== gameState.roomId) {
      prevSoundSnapRef.current = {
        roomId: gameState.roomId,
        phase: gameState.phase,
        playerIds,
        bankruptedIds,
        prisonIds,
        currentPlayerId: currentPlayer?.id ?? null,
        chatCount: gameState.chat.length,
        urgentFiredForTurnKey: null,
      };
      return;
    }

    // Lobby / game lifecycle
    if (prev.phase === 'lobby' && gameState.phase !== 'lobby') {
      sound.playGameStart();
    } else if (prev.phase !== 'game_over' && gameState.phase === 'game_over') {
      const winnerPlayer = gameState.players.find((p) => !p.bankrupted);
      if (winnerPlayer?.id === localPlayerId) sound.playWin();
      else sound.playLose();
    }

    // Player join / leave
    const joinedCount = playerIds.filter((id) => !prev.playerIds.includes(id)).length;
    const leftCount = prev.playerIds.filter((id) => !playerIds.includes(id)).length;
    if (joinedCount > 0) sound.playPlayerJoin();
    else if (leftCount > 0) sound.playPlayerLeave();

    // Newly bankrupted player
    for (const id of bankruptedIds) {
      if (!prev.bankruptedIds.has(id)) {
        sound.playBankrupt();
        break;
      }
    }

    // Turn switched to local player
    if (
      gameState.phase !== 'lobby' &&
      gameState.phase !== 'game_over' &&
      currentPlayer?.id === localPlayerId &&
      prev.currentPlayerId !== localPlayerId
    ) {
      sound.playTurnStart();
    }

    // Turn timer urgent warning (< 5s, once per turn)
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

    // Incoming / outgoing chat messages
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
      prisonIds,
      currentPlayerId: currentPlayer?.id ?? null,
      chatCount: gameState.chat.length,
      urgentFiredForTurnKey: nextUrgentKey,
    };
  }, [gameState, localPlayerId]);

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
    if (gameState) {
      commitState((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === localPlayerId ? { ...p, name } : p)),
      }));
    }
  };

  // HOME SCREEN
  if (!roomId || !gameState) {
    return (
      <>
        <HomeView
          playerName={playerName}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPlayNow={handlePlayNow}
          onOpenAllRooms={() => {
            setPublicRooms(listPublicRooms());
            setShowAllRooms(true);
          }}
          onCreatePrivateGame={handleCreatePrivateGame}
          onOpenStore={() => setShowStoreModal(true)}
          onOpenProfile={() => setShowProfileModal(true)}
          onOpenRules={() => setShowRulesModal(true)}
        />

        {showAllRooms && (
          <AllRoomsModal
            rooms={publicRooms}
            onBack={() => setShowAllRooms(false)}
            onRefresh={() => setPublicRooms(listPublicRooms())}
            onCreateNewRoom={() => enterRoom(generateRoomId(), { ...DEFAULT_ROOM_SETTINGS, isPrivate: false }, false)}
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
  const localPlayer = gameState.players.find((p) => p.id === localPlayerId);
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
      {isMobile ? (
        <MobileTopPlayers
          state={gameState}
          localPlayerId={localPlayerId}
          muted={muted}
          isFullscreen={isFullscreen}
          onGoHome={() => {
            window.location.hash = '';
            setRoomId(null);
            setGameState(null);
          }}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onAddBot={() =>
            commitState((prev) => addBotPlayers(prev, Math.min(prev.settings.maxPlayers, prev.players.length + 1)))
          }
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
          onGoHome={() => {
            window.location.hash = '';
            setRoomId(null);
            setGameState(null);
          }}
          onToggleMute={handleToggleMute}
          onVolumeChange={handleVolumeChange}
          onToggleChatMute={handleToggleChatMute}
          onToggleZoom={() => setZoomed(!zoomed)}
          onToggleFullscreen={handleToggleFullscreen}
          onOpenRules={() => setShowRulesModal(true)}
          onOpenSettingsModal={() => setShowSettingsModal(true)}
          onSendChat={(text) => commitState((prev) => addChatMessage(prev, localPlayerId, text))}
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
          state={rollingDice ? { ...gameState, dice: rollingDice } : gameState}
          localPlayerId={localPlayerId}
          rolling={rolling}
          isAnimatingMove={glidingMove !== null}
          glidingMove={glidingMove}
          zoomed={zoomed}
          selectedTile={selectedTile}
          onSelectTile={setSelectedTile}
          onStartGame={() => {
            commitState((prev) => startGame(prev));
          }}
          onRollDice={handleRollDice}
          onBuyProperty={() => {
            sound.playBuy();
            commitState((prev) => buyCurrentProperty(prev));
          }}
          onSkipOrAuction={() => commitState((prev) => skipBuyOrStartAuction(prev))}
          onAuctionBid={(amt) => {
            sound.playBid();
            commitState((prev) => placeAuctionBid(prev, localPlayerId, amt));
          }}
          onAuctionPass={() => commitState((prev) => passAuction(prev, localPlayerId))}
          onPayPrison={() => {
            sound.playPrisonOut();
            commitState((prev) => payOutOfPrison(prev));
          }}
          onUsePardon={() => {
            sound.playPrisonOut();
            commitState((prev) => usePardonCard(prev));
          }}
          onEndTurn={() => commitState((prev) => endTurn(prev))}
          onBuildHouse={(idx) => {
            sound.playUpgrade();
            commitState((prev) => buildHouse(prev, idx, localPlayerId));
          }}
          onSellHouse={(idx) => {
            sound.playDowngrade();
            commitState((prev) => sellHouse(prev, idx, localPlayerId));
          }}
          onToggleMortgage={(idx) => {
            const wasMortgaged = Boolean(gameState.properties[idx]?.mortgaged);
            if (wasMortgaged) sound.playUnmortgage();
            else sound.playMortgage();
            commitState((prev) => toggleMortgage(prev, idx, localPlayerId));
          }}
          onResolveDebt={() => commitState((prev) => resolvePendingDebt(prev))}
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
          onUpdateSettings={(patch) => commitState((prev) => updateRoomSettings(prev, patch))}
          onOpenRules={() => setShowRulesModal(true)}
          onSendChat={(text) => commitState((prev) => addChatMessage(prev, localPlayerId, text))}
        />
      ) : (
        <RightSidebar
          state={gameState}
          localPlayerId={localPlayerId}
          joined={joined}
          onUpdateSettings={(patch) => commitState((prev) => updateRoomSettings(prev, patch))}
          onChangeAppearance={() => setPickingAppearance(true)}
          onAddBot={() =>
            commitState((prev) => addBotPlayers(prev, Math.min(prev.settings.maxPlayers, prev.players.length + 1)))
          }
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
            commitState((prev) => cancelTradeOffer(prev, id));
          }}
          onSelectProperty={(tile) => setSelectedTile(tile)}
        />
      )}

      {showSettingsModal && (
        <RoomSettingsModal
          settings={gameState.settings}
          readOnly={gameState.phase !== 'lobby' || !localPlayer?.isHost}
          onUpdate={(patch) => commitState((prev) => updateRoomSettings(prev, patch))}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showBankruptModal && (
        <BankruptModal
          onCancel={() => setShowBankruptModal(false)}
          onConfirm={() => {
            sound.playBankrupt();
            setShowBankruptModal(false);
            commitState((prev) => declareBankruptcy(prev, localPlayerId));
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
            commitState((prev) =>
              createTradeOffer(prev, {
                fromPlayerId: localPlayerId,
                toPlayerId: params.toPlayerId,
                offer: { cash: params.offerCash, propertyIndices: params.offerProperties },
                request: { cash: params.requestCash, propertyIndices: params.requestProperties },
                note: params.note,
              })
            );
          }}
          onRespondTrade={(tradeId, accept) => {
            if (accept) sound.playTradeAccept();
            else sound.playTradeDecline();
            commitState((prev) => respondToTrade(prev, tradeId, accept));
          }}
        />
      )}

      {showRulesModal && <RulesModal onClose={() => setShowRulesModal(false)} />}
      {showStoreModal && <StoreModal onClose={() => setShowStoreModal(false)} />}

      {gameState.phase === 'game_over' && winner && (
        <VictoryModal
          winner={winner}
          onPlayAgain={() => {
            const fresh = createInitialGameState(gameState.roomId, gameState.settings);
            const reset = joinPlayer(fresh, {
              id: localPlayerId,
              name: playerName,
              color: localPlayer?.color ?? APPEARANCES[3].color,
              appearanceId: localPlayer?.appearanceId ?? 'coral',
              isBot: false,
              isHost: true,
            });
            saveRoomState(reset);
            setGameState(reset);
          }}
          onGoHome={() => {
            window.location.hash = '';
            setRoomId(null);
            setGameState(null);
          }}
        />
      )}
    </div>
  );
}

export default App;
