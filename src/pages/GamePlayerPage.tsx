import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Users } from 'lucide-react';
import { getGameById } from '../games/registry';
import { useAuth } from '../hooks/useAuth';
import { recordGameVisit } from '../services/playerService';
import BauCuaGame from '../games/tet/BauCuaGame';
import MultiplayerLobby from '../games/tet/MultiplayerLobby';
import MultiplayerBauCua from '../games/tet/MultiplayerBauCua';
import GieoQueGame from '../games/tet/GieoQueGame';
import VongQuayGame from '../games/tet/VongQuayGame';
import XiDachGame from '../games/xidach/XiDachGame';
import BocLiXiGame from '../games/lixi/BocLiXiGame';
import LoToGame from '../games/loto/LoToGame';
import CaoBaGame from '../games/caoba/CaoBaGame';
import XocDiaGame from '../games/xocdia/XocDiaGame';
import NemVongGame from '../games/nemvong/NemVongGame';
import DoVuiTetGame from '../games/dovui/DoVuiTetGame';
import CaNguaGame from '../games/cangua/CaNguaGame';
import NoPhaoGame from '../games/nophao/NoPhaoGame';
import type { Player } from '../games/tet/multiplayerTypes';

interface ActiveRoomSession {
  roomCode: string;
  currentPlayer: Player;
  isHost: boolean;
  mode: 'online' | 'local';
  initialPlayers?: Player[];
}

export const GamePlayerPage: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const { player } = useAuth();
  const [roomSession, setRoomSession] = useState<ActiveRoomSession | null>(null);

  const game = gameId ? getGameById(gameId) : undefined;

  useEffect(() => {
    setRoomSession(null);
    if (gameId === 'baucua-multiplayer') {
      navigate('/rooms?game=baucua', { replace: true });
      return;
    }
    if (game && game.status === 'available') {
      recordGameVisit(player.uid, game.id, player.isGuest);
    }
  }, [gameId]);

  if (!game || game.status !== 'available') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center relative z-10">
        <p className="text-5xl mb-4">{game ? game.emoji : '🎮'}</p>
        <h2 className="text-xl font-bold text-amber-200 mb-2">
          {game ? `${game.title} sắp ra mắt!` : 'Không tìm thấy game này'}
        </h2>
        <p className="text-sm text-white/60 mb-6">
          Hãy quay lại menu để chọn các trò chơi đang mở sẵn nhé.
        </p>
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-500 text-red-950 font-bold text-sm hover:bg-amber-400 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Về Menu Game</span>
        </button>
      </div>
    );
  }

  const handleJoinMultiplayerRoom = (roomCode: string, p: Player, isHost: boolean) => {
    setRoomSession({
      roomCode,
      currentPlayer: p,
      isHost,
      mode: 'online',
    });
  };

  const handleStartLocalParty = (players: Player[]) => {
    if (players.length === 0) return;
    setRoomSession({
      roomCode: 'PARTY-' + Math.floor(Math.random() * 900 + 100),
      currentPlayer: players[0],
      isHost: true,
      mode: 'local',
      initialPlayers: players,
    });
  };

  const roomGameMap: Record<string, string> = {
    baucua: 'baucua',
    xidach: 'xidach',
    xocdia: 'xocdia',
    loto: 'loto',
    caoba: 'caoba',
  };
  const roomTarget = roomGameMap[game.id];

  return (
    <div className="max-w-4xl mx-auto px-2 sm:px-4 py-2 sm:py-6 relative z-10 animate-fadeIn">
      {/* Single-line ultra-slim sub-header for current game (hidden for LoTo which renders its own unified bar) */}
      {game.id !== 'loto' && (
        <div className="flex items-center justify-between gap-1.5 mb-2 sm:mb-3 bg-black/45 border border-white/10 rounded-2xl px-2 py-1.5 sm:px-3 sm:py-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              onClick={() => navigate('/')}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 active:scale-95 shrink-0 border border-white/15 transition-all"
              aria-label="Về Menu Game"
              title="Menu Game"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300" />
            </button>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-base shrink-0">{game.emoji}</span>
              <span className="text-xs sm:text-sm font-black text-amber-200 truncate">{game.title}</span>
            </div>
          </div>

          {roomTarget && (
            <button
              onClick={() => navigate(`/rooms?game=${roomTarget}`)}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/35 active:scale-95 text-emerald-200 font-black text-[11px] sm:text-xs border border-emerald-400/50 transition-all"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Phòng</span>
            </button>
          )}
        </div>
      )}

      {/* Render active game */}
      {game.id === 'baucua' && <BauCuaGame />}

      {game.id === 'baucua-multiplayer' &&
        (roomSession ? (
          <MultiplayerBauCua
            initialRoomCode={roomSession.roomCode}
            currentPlayer={roomSession.currentPlayer}
            isHost={roomSession.isHost}
            initialMode={roomSession.mode}
            initialPlayers={roomSession.initialPlayers}
            onLeaveRoom={() => setRoomSession(null)}
          />
        ) : (
          <MultiplayerLobby
            onJoinRoom={handleJoinMultiplayerRoom}
            onStartLocalParty={handleStartLocalParty}
            onBack={() => navigate('/')}
          />
        ))}

      {game.id === 'gieoque' && <GieoQueGame />}

      {game.id === 'vongquay' && <VongQuayGame />}

      {game.id === 'xidach' && <XiDachGame />}

      {game.id === 'boc-lixi' && <BocLiXiGame />}

      {game.id === 'loto' && <LoToGame onBack={() => navigate('/')} />}

      {game.id === 'caoba' && <CaoBaGame />}

      {game.id === 'xocdia' && <XocDiaGame />}

      {game.id === 'nemvong' && <NemVongGame />}

      {game.id === 'dovui' && <DoVuiTetGame />}

      {game.id === 'cangua' && <CaNguaGame />}

      {game.id === 'nophao' && <NoPhaoGame />}
    </div>
  );
};

