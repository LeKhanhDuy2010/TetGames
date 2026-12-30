import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Users, ArrowLeft, Sparkles, Clock } from 'lucide-react';
import MultiplayerLobby from '../games/tet/MultiplayerLobby';
import MultiplayerBauCua from '../games/tet/MultiplayerBauCua';
import MultiplayerXiDach from '../games/xidach/MultiplayerXiDach';
import LoToGame from '../games/loto/LoToGame';
import CaoBaGame from '../games/caoba/CaoBaGame';
import MultiplayerXocDia from '../games/xocdia/MultiplayerXocDia';
import type { Player } from '../games/tet/multiplayerTypes';
import { soundEffects } from '../games/tet/soundEffects';
import { getGameById } from '../games/registry';
import { Tilt3DCard } from '../components/Tilt3DCard';

type RoomGameId = 'baucua' | 'xidach' | 'loto' | 'caoba' | 'xocdia';

interface RoomGameOption {
  id: RoomGameId;
  title: string;
  subtitle: string;
  emoji: string;
  players: string;
  available: boolean;
  gradient: string;
  border: string;
}

const ROOM_GAMES: RoomGameOption[] = [
  {
    id: 'loto',
    title: 'Lô Tô Đầu Xuân',
    subtitle: 'Kêu số giọng Việt & dò vé hô KINH',
    emoji: '🎟️',
    players: '2 - 20 người',
    available: true,
    gradient: 'from-amber-700/90 via-orange-800/80 to-red-950/75',
    border: 'border-amber-400/45 hover:border-amber-300',
  },
  {
    id: 'xidach',
    title: 'Xì Dách Đấu Phòng',
    subtitle: 'Nhà Cái đấu cả phòng online / chung máy',
    emoji: '🃏',
    players: '2 - 8 người',
    available: true,
    gradient: 'from-emerald-800/90 via-teal-900/80 to-amber-950/70',
    border: 'border-emerald-400/45 hover:border-emerald-300',
  },
  {
    id: 'baucua',
    title: 'Bầu Cua Đấu Phòng',
    subtitle: 'Online P2P + Chat/Voice + Party',
    emoji: '🎲',
    players: '2 - 12 người',
    available: true,
    gradient: 'from-red-700/90 via-rose-800/80 to-amber-900/70',
    border: 'border-amber-400/45 hover:border-amber-300',
  },
  {
    id: 'caoba',
    title: 'Bài Cào 3 Lá',
    subtitle: 'Party 4 tụ trên 1 máy so nút nhanh',
    emoji: '🎴',
    players: '2 - 4 người',
    available: true,
    gradient: 'from-rose-800/90 via-red-900/80 to-amber-950/75',
    border: 'border-rose-400/45 hover:border-rose-300',
  },
  {
    id: 'xocdia',
    title: 'Xóc Đĩa / Tài Xỉu',
    subtitle: 'Mở phòng online đặt Chẵn/Lẻ, Tứ Tử',
    emoji: '🪙',
    players: '2 - 12 người',
    available: true,
    gradient: 'from-amber-800/90 via-red-900/80 to-stone-950/80',
    border: 'border-amber-400/45 hover:border-amber-300',
  },
];

interface BauCuaSession {
  roomCode: string;
  currentPlayer: Player;
  isHost: boolean;
  mode: 'online' | 'local';
  initialPlayers?: Player[];
}

export const RoomsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialGame = searchParams.get('game');
  const [selectedGame, setSelectedGame] = useState<RoomGameId | null>(
    initialGame === 'baucua' ||
      initialGame === 'xidach' ||
      initialGame === 'loto' ||
      initialGame === 'caoba' ||
      initialGame === 'xocdia'
      ? initialGame
      : null
  );
  const [bauCuaSession, setBauCuaSession] = useState<BauCuaSession | null>(null);

  const handleSelectGame = (id: RoomGameId) => {
    soundEffects.play('click');
    setSelectedGame(id);
    setBauCuaSession(null);
    setSearchParams({ game: id });
  };

  const handleBackToPicker = () => {
    setSelectedGame(null);
    setBauCuaSession(null);
    setSearchParams({});
  };

  return (
    <div className="max-w-5xl mx-auto px-2.5 sm:px-6 py-2.5 sm:py-7 relative z-10 animate-fadeIn space-y-3 sm:space-y-6">
      {/* Picker View */}
      {!selectedGame && (
        <>
          <div className="flex items-center justify-between gap-2 bg-black/45 border border-white/10 rounded-2xl px-2 py-1.5 sm:bg-transparent sm:border-0 sm:p-0">
            <button
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-semibold border border-white/15 active:scale-95"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300" />
              <span>Kho Game</span>
            </button>
            <span className="sm:hidden text-xs font-black text-emerald-200 pr-1">👥 Chơi Phòng</span>
          </div>

          <section className="rounded-2xl sm:rounded-3xl border border-emerald-400/30 bg-gradient-to-br from-emerald-950/85 via-[#11231b] to-[#1a0206] p-3.5 sm:p-6 shadow-2xl space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-[10px] sm:text-[11px] font-bold">
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>P2P Online & Party Chung Máy</span>
            </div>
            <h1 className="hidden sm:block text-2xl sm:text-3xl font-black text-amber-200 font-serif-elegant">
              👥 Chơi Phòng Nhiều Game
            </h1>
            <p className="text-[11px] sm:text-sm text-emerald-100/80 max-w-2xl">
              Tạo mã phòng gửi bạn bè chơi online P2P — có hỗ trợ vào lại phòng cũ & chờ hết ván!
            </p>
          </section>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            {ROOM_GAMES.map((g) => {
              const reg = getGameById(g.id);
              return (
                <Tilt3DCard
                  key={g.id}
                  maxTilt={g.available ? 8 : 0}
                  glare={g.available}
                  onClick={() => {
                    if (g.available) {
                      handleSelectGame(g.id);
                    }
                  }}
                  className={`group rounded-2xl sm:rounded-3xl border p-3 sm:p-5 bg-[#24060c] bg-gradient-to-br ${g.gradient} ${g.border} transition-all active:scale-95 ${
                    g.available
                      ? 'cursor-pointer hover:shadow-2xl hover:shadow-amber-950/60'
                      : 'opacity-65 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2 sm:mb-3">
                    <div className="z-pop-lg w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-black/25 border border-white/15 flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-300 shrink-0">
                      {reg?.icon3d ? (
                        <img
                          src={reg.icon3d}
                          alt={g.title}
                          loading="eager"
                          decoding="sync"
                          className="w-9 h-9 sm:w-12 sm:h-12 object-contain pointer-events-none select-none"
                        />
                      ) : (
                        <span className="text-2xl sm:text-3xl">{g.emoji}</span>
                      )}
                    </div>
                    <span
                      className={`z-pop-md text-[9px] sm:text-[10px] font-black px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full border shrink-0 ${
                        g.available
                          ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/40'
                          : 'bg-white/10 text-white/60 border-white/15'
                      }`}
                    >
                      {g.available ? 'PHÒNG' : 'SẮP CÓ'}
                    </span>
                  </div>
                  <h2 className="z-pop-md text-xs sm:text-lg font-extrabold text-white leading-tight truncate">
                    {g.title}
                  </h2>
                  <p className="hidden sm:block text-xs text-white/70 mt-1 mb-4">{g.subtitle}</p>
                  <div className="z-pop-sm flex items-center justify-between pt-2 mt-2 sm:pt-3 sm:mt-0 border-t border-white/10 text-[10px] sm:text-xs">
                    <span className="flex items-center gap-1 text-white/75 truncate">
                      {g.available ? (
                        <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-300 shrink-0" />
                      ) : (
                        <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white/50 shrink-0" />
                      )}
                      <span className="truncate">{g.players}</span>
                    </span>
                    {g.available && (
                      <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-amber-400 text-red-950 font-black">
                        Vào phòng →
                      </span>
                    )}
                  </div>
                </Tilt3DCard>
              );
            })}
          </div>
        </>
      )}

      {/* Bầu Cua Room */}
      {selectedGame === 'baucua' && (
        <div className="space-y-4">
          {!bauCuaSession ? (
            <MultiplayerLobby
              onJoinRoom={(roomCode, player, isHost) =>
                setBauCuaSession({ roomCode, currentPlayer: player, isHost, mode: 'online' })
              }
              onStartLocalParty={(players) => {
                if (!players.length) return;
                setBauCuaSession({
                  roomCode: 'PARTY-' + Math.floor(Math.random() * 900 + 100),
                  currentPlayer: players[0],
                  isHost: true,
                  mode: 'local',
                  initialPlayers: players,
                });
              }}
              onBack={handleBackToPicker}
            />
          ) : (
            <MultiplayerBauCua
              initialRoomCode={bauCuaSession.roomCode}
              currentPlayer={bauCuaSession.currentPlayer}
              isHost={bauCuaSession.isHost}
              initialMode={bauCuaSession.mode}
              initialPlayers={bauCuaSession.initialPlayers}
              onLeaveRoom={() => setBauCuaSession(null)}
            />
          )}
        </div>
      )}

      {/* Xì Dách Room */}
      {selectedGame === 'xidach' && <MultiplayerXiDach onBack={handleBackToPicker} />}

      {/* Lô Tô Room */}
      {selectedGame === 'loto' && <LoToGame initialRoomMode onBack={handleBackToPicker} />}

      {/* Xóc Đĩa / Tài Xỉu Room */}
      {selectedGame === 'xocdia' && <MultiplayerXocDia onBack={handleBackToPicker} />}

      {/* Bài Cào Party */}
      {selectedGame === 'caoba' && (
        <div className="space-y-4">
          <button
            onClick={handleBackToPicker}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold border border-white/15"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            <span>Chọn game khác</span>
          </button>
          <CaoBaGame initialPartyMode />
        </div>
      )}
    </div>
  );
};

