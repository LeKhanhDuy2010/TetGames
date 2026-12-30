import React, { useEffect, useRef, useState } from 'react';
import {
  Users,
  Plus,
  LogIn,
  Copy,
  Check,
  ArrowLeft,
  Crown,
  Coins,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  clearRoomSession,
  loadRoomSession,
  saveRoomSession,
  type StoredRoomSession,
} from '../../services/roomSession';
import { soundEffects } from '../tet/soundEffects';

declare global {
  interface Window {
    Peer?: any;
  }
}

type BetKey = 'chan' | 'le' | '3do' | '3trang' | '4do' | '4trang';

interface XocDiaPlayer {
  id: string;
  name: string;
  avatar: string;
  coins: number;
  bets: Partial<Record<BetKey, number>>;
  isHost?: boolean;
  lastProfit?: number;
}

interface XocDiaRoomState {
  roomCode: string;
  phase: 'betting' | 'shaking' | 'open';
  hostId: string;
  players: XocDiaPlayer[];
  coinsResult: ('red' | 'white')[];
  history: ('C' | 'L')[];
  roundMessage?: string;
}

const BET_OPTIONS: { key: BetKey; label: string; odds: number; sub: string }[] = [
  { key: 'chan', label: 'CHẴN', odds: 1, sub: '1:1' },
  { key: 'le', label: 'LẺ', odds: 1, sub: '1:1' },
  { key: '3do', label: '3 ĐỎ', odds: 3, sub: '1:3' },
  { key: '3trang', label: '3 TRẮNG', odds: 3, sub: '1:3' },
  { key: '4do', label: '4 ĐỎ', odds: 10, sub: '1:10' },
  { key: '4trang', label: '4 TRẮNG', odds: 10, sub: '1:10' },
];

const CHIPS = [50, 100, 200, 500];
const AVATARS = ['👨', '👩', '🦁', '🐱', '🐼', '🦊', '🐰', '🐸', '🐯', '🦄'];

const genCode = () => {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
};

interface MultiplayerXocDiaProps {
  onBack: () => void;
}

export const MultiplayerXocDia: React.FC<MultiplayerXocDiaProps> = ({ onBack }) => {
  const { player: authPlayer, setCoinsBalance } = useAuth();

  const [inRoom, setInRoom] = useState(false);
  const [lobbyTab, setLobbyTab] = useState<'create' | 'join'>('create');
  const [playerName, setPlayerName] = useState(() =>
    !authPlayer.isGuest ? authPlayer.displayName : localStorage.getItem('player_nickname') || 'Người Chơi'
  );
  const [avatar, setAvatar] = useState('👨');
  const [roomCode, setRoomCode] = useState(genCode);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [connStatus, setConnStatus] = useState('');
  const [lastRoom, setLastRoom] = useState<StoredRoomSession | null>(() => loadRoomSession('xocdia'));
  const [chip, setChip] = useState(100);

  const [room, setRoom] = useState<XocDiaRoomState | null>(null);
  const [myId, setMyId] = useState('');
  const [isHost, setIsHost] = useState(false);

  const peerRef = useRef<any>(null);
  const connsRef = useRef<any[]>([]);
  const hostConnRef = useRef<any>(null);

  const cleanupPeer = () => {
    try {
      connsRef.current.forEach((c) => c.close());
      connsRef.current = [];
      hostConnRef.current?.close();
      hostConnRef.current = null;
      peerRef.current?.destroy();
      peerRef.current = null;
    } catch {
      // ignore
    }
  };

  useEffect(() => () => cleanupPeer(), []);

  useEffect(() => {
    if (inRoom && room?.phase === 'open') {
      const me = room.players.find((p) => p.id === myId);
      if (me) setCoinsBalance(me.coins);
    }
  }, [room?.phase, inRoom, myId]);

  const broadcast = (next: XocDiaRoomState) => {
    connsRef.current.forEach((c) => {
      if (c.open) c.send({ type: 'XD_UPDATE', state: next });
    });
  };

  const updateAsHost = (fn: (prev: XocDiaRoomState) => XocDiaRoomState) => {
    setRoom((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      broadcast(next);
      return next;
    });
  };

  const handleAction = (msg: { type: string; playerId: string; key?: BetKey; amount?: number }) => {
    if (!isHost) {
      hostConnRef.current?.send(msg);
      return;
    }

    updateAsHost((prev) => {
      if (msg.type === 'BET' && prev.phase === 'betting' && msg.key && msg.amount) {
        return {
          ...prev,
          players: prev.players.map((p) => {
            if (p.id !== msg.playerId || p.isHost || p.coins < msg.amount!) return p;
            return {
              ...p,
              coins: p.coins - msg.amount!,
              bets: { ...p.bets, [msg.key!]: (p.bets[msg.key!] || 0) + msg.amount! },
            };
          }),
        };
      }

      if (msg.type === 'CLEAR_BET' && prev.phase === 'betting') {
        return {
          ...prev,
          players: prev.players.map((p) => {
            if (p.id !== msg.playerId || p.isHost) return p;
            const refund = (Object.values(p.bets) as number[]).reduce((a, b) => a + (b || 0), 0);
            return { ...p, coins: p.coins + refund, bets: {} };
          }),
        };
      }

      if (msg.type === 'NEXT_ROUND') {
        return {
          ...prev,
          phase: 'betting',
          roundMessage: undefined,
          players: prev.players.map((p) => ({ ...p, bets: {}, lastProfit: undefined })),
        };
      }

      return prev;
    });
  };

  const handleHostShake = () => {
    if (!isHost || !room || room.phase !== 'betting') return;
    soundEffects.playDiceShake(1600);
    updateAsHost((prev) => ({ ...prev, phase: 'shaking', roundMessage: undefined }));

    setTimeout(() => {
      const nextCoins: ('red' | 'white')[] = Array.from({ length: 4 }, () =>
        Math.random() < 0.5 ? 'red' : 'white'
      );
      const redCount = nextCoins.filter((c) => c === 'red').length;
      const isEven = redCount % 2 === 0;
      soundEffects.playOpenBowl();

      updateAsHost((prev) => {
        let hostDelta = 0;
        const players = prev.players.map((p) => {
          if (p.isHost) return p;
          const totalBet = (Object.values(p.bets) as number[]).reduce((a, b) => a + (b || 0), 0);
          let totalReturn = 0;

          BET_OPTIONS.forEach((opt) => {
            const wager = p.bets[opt.key] || 0;
            if (!wager) return;
            const hit =
              (opt.key === 'chan' && isEven) ||
              (opt.key === 'le' && !isEven) ||
              (opt.key === '3do' && redCount === 3) ||
              (opt.key === '3trang' && redCount === 1) ||
              (opt.key === '4do' && redCount === 4) ||
              (opt.key === '4trang' && redCount === 0);
            if (hit) totalReturn += wager + wager * opt.odds;
          });

          const profit = totalReturn - totalBet;
          hostDelta -= profit;
          return { ...p, coins: p.coins + totalReturn, lastProfit: profit };
        });

        const updated = players.map((p) =>
          p.isHost ? { ...p, coins: Math.max(0, p.coins + hostDelta), lastProfit: hostDelta } : p
        );

        return {
          ...prev,
          phase: 'open',
          coinsResult: nextCoins,
          history: [isEven ? 'C' : 'L', ...prev.history].slice(0, 10) as ('C' | 'L')[],
          players: updated,
          roundMessage: `Kết quả: ${redCount} Đỏ ${4 - redCount} Trắng (${isEven ? 'CHẴN' : 'LẺ'}) • Nhà Cái ${hostDelta >= 0 ? `+${hostDelta}` : hostDelta} xu`,
        };
      });
    }, 1600);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;
    localStorage.setItem('player_nickname', playerName.trim());

    const hostId = `xdc_host_${Date.now()}`;
    const initial: XocDiaRoomState = {
      roomCode,
      phase: 'betting',
      hostId,
      players: [
        { id: hostId, name: playerName.trim(), avatar, coins: authPlayer.coins, bets: {}, isHost: true },
      ],
      coinsResult: ['red', 'white', 'red', 'white'],
      history: [],
    };
    setMyId(hostId);
    setIsHost(true);
    setRoom(initial);
    setInRoom(true);
    setConnStatus('Đang mở phòng Xóc Đĩa...');
    soundEffects.playCoin();

    if (typeof window !== 'undefined' && window.Peer) {
      cleanupPeer();
      const peer = new window.Peer(`tet-room-xocdia-${roomCode.toLowerCase()}`, {
        config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
      });
      peerRef.current = peer;
      peer.on('open', () => setConnStatus(`Sẵn sàng • Mã: ${roomCode}`));
      peer.on('connection', (conn: any) => {
        connsRef.current.push(conn);
        conn.on('data', (msg: any) => {
          if (msg?.type === 'JOIN' && msg.player) {
            updateAsHost((prev) => {
              // Keep coins & bets if player is reconnecting with the same id!
              if (prev.players.some((p) => p.id === msg.player.id)) {
                return {
                  ...prev,
                  players: prev.players.map((p) =>
                    p.id === msg.player.id ? { ...p, name: msg.player.name, avatar: msg.player.avatar } : p
                  ),
                };
              }
              return { ...prev, players: [...prev.players, msg.player] };
            });
          } else if (msg?.type && msg.playerId) {
            handleAction(msg);
          }
        });
        conn.on('close', () => {
          connsRef.current = connsRef.current.filter((c) => c !== conn);
        });
      });
      peer.on('error', () => setConnStatus('Lỗi kết nối P2P'));
    }
  };

  const connectGuest = (code: string, name: string, av: string, reuseId?: string) => {
    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();
    if (!cleanName || !cleanCode) return;
    localStorage.setItem('player_nickname', cleanName);

    const clientId = reuseId || `xdc_p_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    saveRoomSession({
      game: 'xocdia',
      roomCode: cleanCode,
      playerId: clientId,
      playerName: cleanName,
      avatar: av,
      isHost: false,
    });
    setLastRoom(loadRoomSession('xocdia'));

    setRoomCode(cleanCode);
    setMyId(clientId);
    setPlayerName(cleanName);
    setAvatar(av);
    setIsHost(false);
    setInRoom(true);
    setConnStatus(`Đang vào phòng ${cleanCode}...`);
    soundEffects.playCoin();

    if (typeof window !== 'undefined' && window.Peer) {
      cleanupPeer();
      const peer = new window.Peer({
        config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
      });
      peerRef.current = peer;
      peer.on('open', () => {
        const conn = peer.connect(`tet-room-xocdia-${cleanCode.toLowerCase()}`);
        hostConnRef.current = conn;
        conn.on('open', () => {
          setConnStatus(`Đã vào phòng ${cleanCode}`);
          conn.send({
            type: 'JOIN',
            player: { id: clientId, name: cleanName, avatar: av, coins: authPlayer.coins, bets: {}, isHost: false },
          });
        });
        conn.on('data', (msg: any) => {
          if (msg?.type === 'XD_UPDATE' && msg.state) {
            setRoom(msg.state);
          }
        });
        conn.on('error', () => setConnStatus('Không tìm thấy phòng'));
        conn.on('close', () => setConnStatus('Mất kết nối — rời rồi bấm Vào lại'));
      });
    }
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = roomCodeInput.trim().toUpperCase();
    const reuseId = lastRoom && lastRoom.roomCode === code && !lastRoom.isHost ? lastRoom.playerId : undefined;
    connectGuest(code, playerName, avatar, reuseId);
  };

  if (!inRoom || !room) {
    return (
      <div className="max-w-xl mx-auto space-y-2.5 sm:space-y-4">
        <div className="flex items-center justify-between bg-black/45 border border-white/10 rounded-2xl px-2 py-1.5">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold border border-white/15"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
            Chọn game
          </button>
          <span className="text-xs font-black text-amber-300 pr-1.5">🪙 Phòng Xóc Đĩa</span>
        </div>

        {lastRoom && !lastRoom.isHost && (
          <div className="flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-2xl bg-emerald-950/85 border border-emerald-400/50 shadow-lg animate-fadeIn">
            <div className="min-w-0">
              <p className="text-[11px] font-black text-emerald-200 truncate">
                🔄 Phòng gần đây: <span className="tracking-widest text-yellow-300">{lastRoom.roomCode}</span>
              </p>
              <p className="text-[10px] text-emerald-100/75 truncate">
                Tự giữ cược & xu nếu ván cũ đang diễn ra
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => connectGuest(lastRoom.roomCode, lastRoom.playerName, lastRoom.avatar, lastRoom.playerId)}
                className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-xs font-black active:scale-95"
              >
                Vào lại
              </button>
              <button
                type="button"
                onClick={() => {
                  clearRoomSession('xocdia');
                  setLastRoom(null);
                }}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/60 text-xs"
                title="Bỏ qua phòng cũ"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        <div className="rounded-3xl border border-amber-400/30 bg-black/75 md:backdrop-blur-xl p-3.5 sm:p-5 space-y-3 shadow-2xl">
          <div className="grid grid-cols-2 gap-1 bg-black/40 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setLobbyTab('create')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 ${
                lobbyTab === 'create' ? 'bg-amber-400 text-red-950' : 'text-white/70'
              }`}
            >
              <Plus className="w-3.5 h-3.5" /> Tạo phòng (Làm Cái)
            </button>
            <button
              onClick={() => setLobbyTab('join')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 ${
                lobbyTab === 'join' ? 'bg-amber-400 text-red-950' : 'text-white/70'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" /> Vào phòng
            </button>
          </div>

          <form onSubmit={lobbyTab === 'create' ? handleCreate : handleJoin} className="space-y-3">
            <input
              required
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Tên của bạn..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/45 border border-amber-400/35 text-sm text-white outline-none"
            />
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setAvatar(av)}
                  className={`w-9 h-9 rounded-xl text-lg shrink-0 border ${
                    avatar === av ? 'bg-amber-400/30 border-amber-300' : 'bg-white/5 border-white/10'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
            {lobbyTab === 'create' ? (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-amber-200/75">Mã phòng Xóc Đĩa</p>
                  <p className="text-lg font-black tracking-widest text-yellow-300">{roomCode}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(roomCode);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 text-red-950 text-xs font-black"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Đã copy' : 'Copy mã'}
                </button>
              </div>
            ) : (
              <input
                required
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                placeholder="Nhập mã phòng..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/45 border border-amber-400/35 text-sm font-black tracking-widest text-yellow-300 uppercase outline-none"
              />
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-sm shadow-lg"
            >
              {lobbyTab === 'create' ? 'Tạo phòng Xóc Đĩa' : 'Vào phòng ngay'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const me = room.players.find((p) => p.id === myId);
  const myTotalBet = me
    ? (Object.values(me.bets) as number[]).reduce((a, b) => a + (b || 0), 0)
    : 0;

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-black/50 border border-amber-400/30 rounded-2xl p-3">
        <button
          onClick={() => {
            cleanupPeer();
            setInRoom(false);
            setRoom(null);
          }}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 text-xs font-bold"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-amber-300" /> Rời
        </button>
        <div className="text-center">
          <p className="text-sm font-black text-yellow-300 flex items-center gap-1.5 justify-center">
            <Users className="w-4 h-4" /> Phòng {room.roomCode}
          </p>
          <p className="text-[10px] text-emerald-300">{connStatus}</p>
        </div>
        <div className="flex items-center gap-1 text-xs font-black text-amber-300">
          <Coins className="w-3.5 h-3.5" /> {(me?.coins ?? 0).toLocaleString('vi-VN')}
        </div>
      </div>

      <div className="rounded-3xl border-2 border-amber-500/40 bg-gradient-to-b from-red-900/75 via-[#26050a] to-[#120104] p-5 text-center space-y-4 shadow-2xl">
        <div className="mx-auto w-56 h-32 rounded-[50%] border-4 border-amber-400/70 bg-black/60 flex items-center justify-center">
          {room.phase === 'shaking' ? (
            <div className="w-40 h-28 rounded-[50%] bg-gradient-to-b from-amber-200 via-amber-500 to-amber-800 border-2 border-yellow-100 flex items-center justify-center animate-bounce">
              <span className="text-red-950 font-black text-sm">ĐANG XÓC...</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {room.coinsResult.map((c, idx) => (
                <div
                  key={idx}
                  className={`w-11 h-11 rounded-full border-2 flex items-center justify-center font-black text-xs ${
                    c === 'red'
                      ? 'bg-gradient-to-br from-rose-400 to-red-700 border-amber-200 text-white'
                      : 'bg-gradient-to-br from-white to-stone-200 border-amber-400 text-red-900'
                  }`}
                >
                  {c === 'red' ? 'ĐỎ' : 'TR'}
                </div>
              ))}
            </div>
          )}
        </div>

        {room.roundMessage && (
          <div className="p-3 rounded-2xl bg-black/50 border border-amber-400/40 text-xs sm:text-sm font-bold text-amber-200">
            {room.roundMessage}
          </div>
        )}

        {/* Bet Board (for Tay Con) */}
        {!isHost && room.phase === 'betting' && (
          <div className="space-y-3">
            <div className="flex justify-center gap-1.5">
              {CHIPS.map((c) => (
                <button
                  key={c}
                  onClick={() => setChip(c)}
                  className={`px-3 py-1 rounded-full text-xs font-black border ${
                    chip === c ? 'bg-amber-400 text-red-950 border-white' : 'bg-black/40 text-amber-200 border-white/15'
                  }`}
                >
                  +{c}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BET_OPTIONS.map((opt) => {
                const placed = me?.bets[opt.key] || 0;
                return (
                  <button
                    key={opt.key}
                    onClick={() => {
                      soundEffects.playCoin();
                      handleAction({ type: 'BET', playerId: myId, key: opt.key, amount: chip });
                    }}
                    className={`relative p-2.5 rounded-2xl border ${
                      placed > 0 ? 'bg-amber-500/25 border-amber-300' : 'bg-black/35 border-white/15'
                    }`}
                  >
                    <p className="text-sm font-black">{opt.label}</p>
                    <p className="text-[10px] text-amber-200/70">{opt.sub}</p>
                    {placed > 0 && (
                      <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-amber-400 text-red-950 text-[10px] font-black">
                        {placed}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {myTotalBet > 0 && (
              <button
                onClick={() => handleAction({ type: 'CLEAR_BET', playerId: myId })}
                className="px-4 py-1.5 rounded-full bg-white/10 text-xs font-bold"
              >
                Hủy cược ({myTotalBet})
              </button>
            )}
          </div>
        )}

        {/* Host Buttons */}
        {isHost && (
          <div className="flex justify-center gap-3">
            {room.phase === 'betting' && (
              <button
                onClick={handleHostShake}
                className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-sm shadow-lg"
              >
                <Sparkles size={16} /> Xóc & Mở Bát
              </button>
            )}
            {room.phase === 'open' && (
              <button
                onClick={() => handleAction({ type: 'NEXT_ROUND', playerId: myId })}
                className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 text-emerald-950 font-black text-sm shadow-lg"
              >
                <RefreshCw size={16} /> Ván mới
              </button>
            )}
          </div>
        )}
      </div>

      {/* Players List */}
      <div className="rounded-2xl bg-black/40 border border-white/10 p-3 space-y-1.5">
        {room.players.map((p) => (
          <div key={p.id} className="flex items-center justify-between text-xs px-2 py-1.5 rounded-xl bg-white/5">
            <span className="flex items-center gap-1.5 font-bold">
              <span>{p.avatar}</span>
              <span>{p.name}</span>
              {p.isHost && <Crown className="w-3.5 h-3.5 text-yellow-300" />}
            </span>
            <span className="font-bold text-amber-300">
              {p.coins.toLocaleString('vi-VN')} xu
              {typeof p.lastProfit === 'number' && (
                <span className={`ml-2 ${p.lastProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                  ({p.lastProfit >= 0 ? '+' : ''}{p.lastProfit})
                </span>
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MultiplayerXocDia;

