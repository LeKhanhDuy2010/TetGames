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
    id: 'baucua',
    title: 'Bầu Cua Đấu Phòng',
    subtitle: 'Online P2P + Chat/Voice + Party chung máy',
    emoji: '🎲',
    players: '2 - 12 người',
    available: true,
    gradient: 'from-red-700/90 via-rose-800/80 to-amber-900/70',
    border: 'border-amber-400/45 hover:border-amber-300',
  },
  {
    id: 'xidach',
    title: 'Xì Dách Đấu Phòng',
    subtitle: 'Nhà Cái đấu cả phòng online hoặc chung máy',
    emoji: '🃏',
    players: '2 - 8 người',
    available: true,
    gradient: 'from-emerald-800/90 via-teal-900/80 to-amber-950/70',
    border: 'border-emerald-400/45 hover:border-emerald-300',
  },
  {
    id: 'loto',
    title: 'Lô Tô Đầu Xuân',
    subtitle: 'Mở phòng kêu số giọng Việt & dò vé hô KINH',
    emoji: '🎟️',
    players: '2 - 20 người',
    available: true,
    gradient: 'from-amber-700/90 via-orange-800/80 to-red-950/75',
    border: 'border-amber-400/45 hover:border-amber-300',
  },
  {
    id: 'xocdia',
    title: 'Xóc Đĩa / Tài Xỉu',
    subtitle: 'Mở phòng online P2P đặt Chẵn/Lẻ, Tứ Tử cùng cả nhóm',
    emoji: '🪙',
    players: '2 - 12 người',
    available: true,
    gradient: 'from-amber-800/90 via-red-900/80 to-stone-950/80',
    border: 'border-amber-400/45 hover:border-amber-300',
  },
  {
    id: 'caoba',
    title: 'Bài Cào 3 Lá',
    subtitle: 'Party 4 tụ trên 1 máy so nút nhanh cực vui',
    emoji: '🎴',
    players: '2 - 4 người',
    available: true,
    gradient: 'from-rose-800/90 via-red-900/80 to-amber-950/75',
    border: 'border-rose-400/45 hover:border-rose-300',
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
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8 relative z-10 animate-fadeIn space-y-6">
      {/* Picker View */}
      {!selectedGame && (
        <>
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-semibold border border-white/15"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300" />
              <span>Kho Game</span>
            </button>
          </div>

          <section className="rounded-3xl border border-emerald-400/30 bg-gradient-to-br from-emerald-950/80 via-[#11231b] to-[#1a0206] p-5 sm:p-7 shadow-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sảnh Chơi Phòng • P2P Online & Party Chung Máy</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-amber-200 font-serif-elegant">
              👥 Chơi Phòng Nhiều Game
            </h1>
            <p className="text-sm text-emerald-100/75 max-w-2xl">
              Chọn game bạn muốn mở phòng chơi cùng bạn bè và gia đình. Tạo mã phòng gửi cho mọi người vào online qua P2P, hoặc chuyền tay nhau trên cùng 1 máy!
            </p>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  className={`group rounded-3xl border p-5 bg-gradient-to-br ${g.gradient} ${g.border} transition-shadow ${
                    g.available
                      ? 'cursor-pointer hover:shadow-2xl hover:shadow-amber-950/60'
                      : 'opacity-65 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div
                      className="w-16 h-16 rounded-2xl bg-black/25 border border-white/15 flex items-center justify-center shadow-[0_14px_24px_rgba(0,0,0,0.45)] group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-300"
                      style={{ transform: 'translateZ(36px)' }}
                    >
                      {reg?.icon3d ? (
                        <img
                          src={reg.icon3d}
                          alt={g.title}
                          loading="lazy"
                          className="w-12 h-12 object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.6)] pointer-events-none select-none"
                        />
                      ) : (
                        <span className="text-3xl">{g.emoji}</span>
                      )}
                    </div>
                    <span
                      style={{ transform: 'translateZ(20px)' }}
                      className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
                        g.available
                          ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/40'
                          : 'bg-white/10 text-white/60 border-white/15'
                      }`}
                    >
                      {g.available ? 'MỞ PHÒNG' : 'SẮP CÓ'}
                    </span>
                  </div>
                  <h2 className="text-lg font-extrabold text-white" style={{ transform: 'translateZ(18px)' }}>
                    {g.title}
                  </h2>
                  <p className="text-xs text-white/70 mt-1 mb-4">{g.subtitle}</p>
                  <div
                    className="flex items-center justify-between pt-3 border-t border-white/10 text-xs"
                    style={{ transform: 'translateZ(16px)' }}
                  >
                    <span className="flex items-center gap-1 text-white/75">
                      {g.available ? (
                        <Users className="w-3.5 h-3.5 text-emerald-300" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-white/50" />
                      )}
                      {g.players}
                    </span>
                    {g.available && (
                      <span className="px-3 py-1 rounded-full bg-amber-400 text-red-950 font-black">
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

