import React, { useEffect, useRef, useState } from 'react';
import {
  Users,
  Plus,
  LogIn,
  Copy,
  Check,
  Smartphone,
  ArrowLeft,
  Crown,
  Trash2,
  Coins,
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

type Suit = '♠' | '♣' | '♦' | '♥';
type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

interface Card {
  suit: Suit;
  rank: Rank;
  id: string;
}

interface SeatPlayer {
  id: string;
  name: string;
  avatar: string;
  coins: number;
  bet: number;
  hand: Card[];
  status: 'waiting' | 'betting' | 'playing' | 'stood' | 'bust' | 'special';
  isHost?: boolean;
  lastResult?: string;
}

interface RoomSnapshot {
  roomCode: string;
  phase: 'lobby' | 'betting' | 'playing' | 'settled';
  hostId: string;
  players: SeatPlayer[];
  deck: Card[];
  activeSeatIndex: number;
  roundMessage?: string;
}

const SUITS: Suit[] = ['♠', '♣', '♦', '♥'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const AVATARS = ['👨', '👩', '🦁', '🐱', '🐼', '🦊', '🐰', '🐸', '🐯', '🦄'];
const BET_OPTIONS = [50, 100, 200, 500];

const genCode = () => {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
};

function makeDeck(): Card[] {
  const d: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      d.push({ suit, rank, id: `${rank}${suit}-${Math.random().toString(36).slice(2, 6)}` });
    }
  }
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

function cardVal(c: Card): number {
  if (c.rank === 'A') return 11;
  if (['J', 'Q', 'K'].includes(c.rank)) return 10;
  return parseInt(c.rank, 10);
}

function evalHand(hand: Card[]) {
  const isXiBang = hand.length === 2 && hand[0].rank === 'A' && hand[1].rank === 'A';
  const hasA = hand.some((c) => c.rank === 'A');
  const has10 = hand.some((c) => ['10', 'J', 'Q', 'K'].includes(c.rank));
  const isXiDach = hand.length === 2 && hasA && has10;

  let total = hand.reduce((s, c) => s + cardVal(c), 0);
  let aces = hand.filter((c) => c.rank === 'A').length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }

  const isBust = total > 21 && !isXiBang;
  const isNguLinh = hand.length === 5 && !isBust;
  const tier = isXiBang ? 4 : isXiDach ? 3 : isNguLinh ? 2 : isBust ? 0 : 1;

  return {
    total: isXiBang ? 21 : total,
    isXiBang,
    isXiDach,
    isNguLinh,
    isBust,
    isSpecial: isXiBang || isXiDach || isNguLinh,
    tier,
  };
}

function handText(hand: Card[], isPlayer = false): string {
  const e = evalHand(hand);
  if (e.isXiBang) return '🔥 XÌ BÀN';
  if (e.isXiDach) return '✨ XÌ DÁCH';
  if (e.isNguLinh) return '🐉 NGŨ LINH';
  if (e.isBust) {
    if (isPlayer && e.total > 28) return `💥 ĐỀN (${e.total})`;
    return `💥 QUẮC (${e.total})`;
  }
  return `${e.total} điểm`;
}

function settleHands(playerHand: Card[], dealerHand: Card[], bet: number): { delta: number; label: string } {
  const p = evalHand(playerHand);
  const d = evalHand(dealerHand);

  if (p.isBust && p.total > 28) {
    return { delta: -bet * 2, label: `Đền bài >28 điểm (-${bet * 2})` };
  }
  if (p.tier === 0 && d.tier === 0) return { delta: 0, label: 'Hòa (cùng Quắc)' };
  if (p.tier > d.tier) {
    const mult = p.isXiBang || p.isNguLinh ? 2 : p.isXiDach ? 1.5 : 1;
    const win = Math.round(bet * mult);
    return { delta: win, label: `Thắng +${win} (${handText(playerHand)})` };
  }
  if (p.tier < d.tier) {
    return { delta: -bet, label: `Thua -${bet}` };
  }
  if (p.isNguLinh && d.isNguLinh) {
    if (p.total < d.total) return { delta: bet * 2, label: `Thắng Ngũ Linh +${bet * 2}` };
    if (p.total > d.total) return { delta: -bet, label: `Thua Ngũ Linh -${bet}` };
    return { delta: 0, label: 'Hòa Ngũ Linh' };
  }
  if (p.total > d.total) return { delta: bet, label: `Thắng +${bet}` };
  if (p.total < d.total) return { delta: -bet, label: `Thua -${bet}` };
  return { delta: 0, label: 'Hòa điểm' };
}

const MiniCard: React.FC<{ card: Card; hidden?: boolean }> = ({ card, hidden }) => {
  if (hidden) {
    return (
      <div className="w-11 h-16 sm:w-14 sm:h-20 rounded-lg border border-amber-300/70 bg-gradient-to-br from-red-700 to-red-950 flex items-center justify-center shadow">
        <span className="text-base">🧧</span>
      </div>
    );
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <div className="w-11 h-16 sm:w-14 sm:h-20 rounded-lg border border-amber-200/80 bg-white shadow p-1 flex flex-col justify-between overflow-hidden select-none">
      <div className={`text-[10px] sm:text-xs font-black leading-none ${isRed ? 'text-red-600' : 'text-zinc-900'}`}>
        {card.rank}{card.suit}
      </div>
      <div className={`text-center text-base sm:text-lg leading-none my-auto ${isRed ? 'text-red-500' : 'text-zinc-900'}`}>
        {card.suit}
      </div>
    </div>
  );
};

interface MultiplayerXiDachProps {
  onBack: () => void;
}

export const MultiplayerXiDach: React.FC<MultiplayerXiDachProps> = ({ onBack }) => {
  const { player: authPlayer, setCoinsBalance } = useAuth();

  // Lobby state
  const [mode, setMode] = useState<'none' | 'online' | 'local'>('none');
  const [lobbyTab, setLobbyTab] = useState<'create' | 'join' | 'local'>('create');
  const [playerName, setPlayerName] = useState(() =>
    !authPlayer.isGuest ? authPlayer.displayName : localStorage.getItem('player_nickname') || 'Người Chơi'
  );
  const [avatar, setAvatar] = useState('👨');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [createdCode] = useState(genCode);
  const [copied, setCopied] = useState(false);

  const [localDraft, setLocalDraft] = useState<{ name: string; avatar: string }[]>([
    { name: !authPlayer.isGuest ? authPlayer.displayName : 'Nhà Cái', avatar: '🎩' },
    { name: 'Người Chơi 2', avatar: '👩' },
    { name: 'Người Chơi 3', avatar: '🐼' },
  ]);
  const [newLocalName, setNewLocalName] = useState('');

  // Room session state
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [myId, setMyId] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [connStatus, setConnStatus] = useState('');
  const [peekCards, setPeekCards] = useState(false);
  const [lastRoom, setLastRoom] = useState<StoredRoomSession | null>(() => loadRoomSession('xidach'));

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

  useEffect(() => {
    return () => cleanupPeer();
  }, []);

  // Sync online balance back to wallet when round settles
  useEffect(() => {
    if (mode === 'online' && room?.phase === 'settled') {
      const me = room.players.find((p) => p.id === myId);
      if (me) setCoinsBalance(me.coins);
    }
  }, [room?.phase, mode, myId]);

  const broadcastRoom = (next: RoomSnapshot) => {
    connsRef.current.forEach((conn) => {
      if (conn.open) {
        conn.send({ type: 'ROOM_UPDATE', room: next });
      }
    });
  };

  const updateRoomAsHost = (updater: (prev: RoomSnapshot) => RoomSnapshot) => {
    setRoom((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      if (mode === 'online') {
        broadcastRoom(next);
      }
      return next;
    });
  };

  const handleAction = (action: { type: string; playerId: string; bet?: number }) => {
    if (mode === 'online' && !isHost) {
      hostConnRef.current?.send(action);
      return;
    }

    updateRoomAsHost((prev) => {
      if (action.type === 'SET_BET' && prev.phase === 'betting') {
        return {
          ...prev,
          players: prev.players.map((p) =>
            p.id === action.playerId ? { ...p, bet: Math.min(action.bet || 100, Math.max(50, p.coins)) } : p
          ),
        };
      }

      if (action.type === 'DEAL' && prev.phase === 'betting') {
        const deck = makeDeck();
        const players: SeatPlayer[] = prev.players.map((p) => {
          const hand = [deck.pop()!, deck.pop()!];
          const e = evalHand(hand);
          return {
            ...p,
            hand,
            lastResult: undefined,
            status: e.isSpecial ? 'special' : 'playing',
            bet: p.isHost ? 0 : Math.min(p.bet || 100, p.coins),
          };
        });
        return {
          ...prev,
          phase: 'playing',
          deck,
          players,
          activeSeatIndex: players.length > 1 ? 1 : 0,
          roundMessage: undefined,
        };
      }

      if (action.type === 'HIT' && prev.phase === 'playing') {
        const deck = [...prev.deck];
        const card = deck.pop();
        if (!card) return prev;
        const players = prev.players.map((p) => {
          if (p.id !== action.playerId || p.hand.length >= 5) return p;
          const hand = [...p.hand, card];
          const e = evalHand(hand);
          return {
            ...p,
            hand,
            status: e.isBust ? 'bust' : e.isNguLinh ? 'special' : 'playing',
          } as SeatPlayer;
        });
        return { ...prev, deck, players };
      }

      if (action.type === 'STAND' && prev.phase === 'playing') {
        const players = prev.players.map((p) =>
          p.id === action.playerId ? { ...p, status: 'stood' as const } : p
        );
        return { ...prev, players };
      }

      if (action.type === 'SETTLE' && prev.phase === 'playing') {
        const hostPlayer = prev.players.find((p) => p.isHost) || prev.players[0];
        let dealerDelta = 0;

        const players = prev.players.map((p) => {
          if (p.isHost) return p;
          const res = settleHands(p.hand, hostPlayer.hand, p.bet);
          dealerDelta -= res.delta;
          return {
            ...p,
            coins: Math.max(0, p.coins + res.delta),
            lastResult: res.label,
          };
        });

        const updatedPlayers = players.map((p) =>
          p.isHost
            ? {
              ...p,
              coins: Math.max(0, p.coins + dealerDelta),
              lastResult: dealerDelta >= 0 ? `Nhà Cái lãi +${dealerDelta}` : `Nhà Cái lỗ ${dealerDelta}`,
            }
            : p
        );

        return {
          ...prev,
          phase: 'settled',
          players: updatedPlayers,
          roundMessage: `Đã khui bài! ${dealerDelta >= 0 ? `Nhà Cái thắng +${dealerDelta} xu` : `Nhà Cái thua ${dealerDelta} xu`}`,
        };
      }

      if (action.type === 'NEXT_ROUND') {
        return {
          ...prev,
          phase: 'betting',
          deck: [],
          roundMessage: undefined,
          players: prev.players.map((p) => ({
            ...p,
            hand: [],
            status: 'waiting',
            lastResult: undefined,
            bet: p.isHost ? 0 : Math.min(100, p.coins),
          })),
        };
      }

      return prev;
    });
  };

  // Start Online Host
  const handleCreateOnline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;
    localStorage.setItem('player_nickname', playerName.trim());

    const hostId = `xd_host_${Date.now()}`;
    const hostPlayer: SeatPlayer = {
      id: hostId,
      name: playerName.trim(),
      avatar,
      coins: authPlayer.coins,
      bet: 0,
      hand: [],
      status: 'waiting',
      isHost: true,
    };

    const initialRoom: RoomSnapshot = {
      roomCode: createdCode,
      phase: 'betting',
      hostId,
      players: [hostPlayer],
      deck: [],
      activeSeatIndex: 0,
    };

    setMode('online');
    setMyId(hostId);
    setIsHost(true);
    setRoom(initialRoom);
    setConnStatus('Đang mở phòng P2P...');
    soundEffects.playCoin();

    if (typeof window !== 'undefined' && window.Peer) {
      cleanupPeer();
      const peer = new window.Peer(`tet-room-xidach-${createdCode.toLowerCase()}`, {
        config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
      });
      peerRef.current = peer;

      peer.on('open', () => setConnStatus(`Phòng sẵn sàng • Mã: ${createdCode}`));
      peer.on('connection', (conn: any) => {
        connsRef.current.push(conn);
        conn.on('data', (msg: any) => {
          if (msg?.type === 'JOIN' && msg.player) {
            updateRoomAsHost((prev) => {
              // If player is reconnecting with the same id, keep their hand, bet, coins & status!
              if (prev.players.some((p) => p.id === msg.player.id)) {
                return {
                  ...prev,
                  players: prev.players.map((p) =>
                    p.id === msg.player.id ? { ...p, name: msg.player.name, avatar: msg.player.avatar } : p
                  ),
                };
              }
              // New player joining mid-round waits until next round
              const newSeat: SeatPlayer = {
                ...msg.player,
                hand: [],
                status: prev.phase === 'playing' ? 'waiting' : 'waiting',
              };
              return { ...prev, players: [...prev.players, newSeat] };
            });
          } else if (msg?.type && msg.playerId) {
            handleAction(msg);
          }
        });
        conn.on('close', () => {
          connsRef.current = connsRef.current.filter((c) => c !== conn);
        });
      });
      peer.on('error', () => setConnStatus('Lỗi kết nối P2P, thử tạo lại phòng'));
    } else {
      setConnStatus('PeerJS chưa tải xong');
    }
  };

  const connectOnlineGuest = (code: string, name: string, av: string, reuseId?: string) => {
    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();
    if (!cleanName || !cleanCode) return;
    localStorage.setItem('player_nickname', cleanName);

    const clientId = reuseId || `xd_p_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    const clientPlayer: SeatPlayer = {
      id: clientId,
      name: cleanName,
      avatar: av,
      coins: authPlayer.coins,
      bet: 100,
      hand: [],
      status: 'waiting',
      isHost: false,
    };

    saveRoomSession({
      game: 'xidach',
      roomCode: cleanCode,
      playerId: clientId,
      playerName: cleanName,
      avatar: av,
      isHost: false,
    });
    setLastRoom(loadRoomSession('xidach'));

    setMode('online');
    setMyId(clientId);
    setPlayerName(cleanName);
    setAvatar(av);
    setIsHost(false);
    setConnStatus(`Đang vào phòng ${cleanCode}...`);
    soundEffects.playCoin();

    if (typeof window !== 'undefined' && window.Peer) {
      cleanupPeer();
      const peer = new window.Peer({
        config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
      });
      peerRef.current = peer;

      peer.on('open', () => {
        const conn = peer.connect(`tet-room-xidach-${cleanCode.toLowerCase()}`);
        hostConnRef.current = conn;
        conn.on('open', () => {
          setConnStatus(`Đã vào phòng ${cleanCode}`);
          conn.send({ type: 'JOIN', player: clientPlayer });
        });
        conn.on('data', (msg: any) => {
          if (msg?.type === 'ROOM_UPDATE' && msg.room) {
            setRoom(msg.room);
          }
        });
        conn.on('error', () => setConnStatus('Không tìm thấy phòng này'));
        conn.on('close', () => setConnStatus('Mất kết nối — rời rồi bấm Vào lại'));
      });
      peer.on('error', () => setConnStatus('Không kết nối được tới phòng'));
    }
  };

  // Join Online Client
  const handleJoinOnline = (e: React.FormEvent) => {
    e.preventDefault();
    const code = roomCodeInput.trim().toUpperCase();
    const reuseId = lastRoom && lastRoom.roomCode === code && !lastRoom.isHost ? lastRoom.playerId : undefined;
    connectOnlineGuest(code, playerName, avatar, reuseId);
  };

  // Start Local Party
  const handleStartLocal = () => {
    if (localDraft.length < 2) return;
    const players: SeatPlayer[] = localDraft.map((p, idx) => ({
      id: `local_${idx}`,
      name: p.name,
      avatar: p.avatar,
      coins: idx === 0 ? 5000 : 1000,
      bet: idx === 0 ? 0 : 100,
      hand: [],
      status: 'waiting',
      isHost: idx === 0,
    }));

    setMode('local');
    setIsHost(true);
    setMyId('local_0');
    setPeekCards(true);
    setRoom({
      roomCode: 'PARTY-XD',
      phase: 'betting',
      hostId: 'local_0',
      players,
      deck: [],
      activeSeatIndex: 1,
    });
    soundEffects.playCoin();
  };

  const handleLeave = () => {
    cleanupPeer();
    setRoom(null);
    setMode('none');
  };

  // Render Lobby
  if (mode === 'none' || !room) {
    return (
      <div className="max-w-xl mx-auto space-y-2.5 sm:space-y-4">
        <div className="flex items-center justify-between bg-black/45 border border-white/10 rounded-2xl px-2 py-1.5">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold border border-white/15"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
            <span>Chọn game</span>
          </button>
          <span className="text-xs font-black text-emerald-300 pr-1.5">🃏 Phòng Xì Dách</span>
        </div>

        {lastRoom && !lastRoom.isHost && (
          <div className="flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-2xl bg-emerald-950/85 border border-emerald-400/50 shadow-lg animate-fadeIn">
            <div className="min-w-0">
              <p className="text-[11px] font-black text-emerald-200 truncate">
                🔄 Phòng gần đây: <span className="tracking-widest text-yellow-300">{lastRoom.roomCode}</span>
              </p>
              <p className="text-[10px] text-emerald-100/75 truncate">
                Tự giữ bài & xu nếu ván cũ đang chơi
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => connectOnlineGuest(lastRoom.roomCode, lastRoom.playerName, lastRoom.avatar, lastRoom.playerId)}
                className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-xs font-black active:scale-95"
              >
                Vào lại
              </button>
              <button
                type="button"
                onClick={() => {
                  clearRoomSession('xidach');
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
          <div className="grid grid-cols-3 gap-1 bg-black/40 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setLobbyTab('create')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 transition-all ${lobbyTab === 'create' ? 'bg-amber-400 text-red-950 shadow' : 'text-white/70 hover:text-white'
                }`}
            >
              <Plus className="w-3.5 h-3.5" /> Tạo phòng
            </button>
            <button
              onClick={() => setLobbyTab('join')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 transition-all ${lobbyTab === 'join' ? 'bg-amber-400 text-red-950 shadow' : 'text-white/70 hover:text-white'
                }`}
            >
              <LogIn className="w-3.5 h-3.5" /> Vào phòng
            </button>
            <button
              onClick={() => setLobbyTab('local')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 transition-all ${lobbyTab === 'local' ? 'bg-emerald-400 text-emerald-950 shadow' : 'text-white/70 hover:text-white'
                }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> Chung máy
            </button>
          </div>

          {lobbyTab !== 'local' ? (
            <form
              onSubmit={lobbyTab === 'create' ? handleCreateOnline : handleJoinOnline}
              className="space-y-3"
            >
              <div>
                <label className="text-xs font-bold text-amber-200 block mb-1">
                  Tên của bạn {lobbyTab === 'create' ? '(Nhà Cái)' : '(Tay con)'}
                </label>
                <input
                  required
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/45 border border-amber-400/35 text-sm text-white outline-none focus:border-amber-300"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-amber-200 block mb-1">Avatar</label>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {AVATARS.map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => setAvatar(av)}
                      className={`w-9 h-9 rounded-xl text-lg shrink-0 border transition-all ${avatar === av ? 'bg-amber-400/30 border-amber-300 scale-110' : 'bg-white/5 border-white/10'
                        }`}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>

              {lobbyTab === 'create' ? (
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-amber-200/75">Mã phòng của bạn</p>
                    <p className="text-lg font-black tracking-widest text-yellow-300">{createdCode}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(createdCode);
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
                <div>
                  <label className="text-xs font-bold text-amber-200 block mb-1">Mã phòng 6 ký tự</label>
                  <input
                    required
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    placeholder="VD: AB12CD"
                    maxLength={8}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/45 border border-amber-400/35 text-sm font-black tracking-widest text-yellow-300 uppercase outline-none focus:border-amber-300"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-sm shadow-lg hover:brightness-110 active:scale-95 transition-all"
              >
                {lobbyTab === 'create' ? 'Tạo phòng Xì Dách ngay' : 'Tham gia phòng'}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-white/70">
                Chơi cùng nhau trên 1 máy (người đầu tiên làm <strong>Nhà Cái</strong>):
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {localDraft.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 border border-white/10"
                  >
                    <span className="text-sm font-bold flex items-center gap-2">
                      <span>{p.avatar}</span>
                      <span>{p.name}</span>
                      {idx === 0 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300">
                          Nhà Cái
                        </span>
                      )}
                    </span>
                    {idx > 1 && (
                      <button
                        onClick={() => setLocalDraft((d) => d.filter((_, i) => i !== idx))}
                        className="text-rose-300 hover:text-rose-200 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  value={newLocalName}
                  onChange={(e) => setNewLocalName(e.target.value)}
                  placeholder="Thêm tên người chơi..."
                  className="flex-1 px-3 py-2 rounded-xl bg-black/45 border border-white/15 text-xs text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newLocalName.trim() || localDraft.length >= 8) return;
                    setLocalDraft((d) => [
                      ...d,
                      {
                        name: newLocalName.trim(),
                        avatar: AVATARS[d.length % AVATARS.length],
                      },
                    ]);
                    setNewLocalName('');
                  }}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
                >
                  + Thêm
                </button>
              </div>

              <button
                onClick={handleStartLocal}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-emerald-950 font-black text-sm shadow-lg active:scale-95 transition-all"
              >
                Bắt đầu bàn Xì Dách ({localDraft.length} người)
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Render Active Room
  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-black/50 border border-amber-400/30 rounded-2xl p-3">
        <button
          onClick={handleLeave}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
          Rời phòng
        </button>

        <div className="text-center">
          <div className="flex items-center justify-center gap-2 text-sm font-black text-yellow-300">
            <Users className="w-4 h-4" />
            <span>{mode === 'online' ? `Phòng ${room.roomCode}` : 'Party Chung Máy'}</span>
          </div>
          {connStatus && mode === 'online' && (
            <p className="text-[10px] text-emerald-300">{connStatus}</p>
          )}
        </div>

        <button
          onClick={() => setPeekCards((p) => !p)}
          className="text-[11px] px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-200 font-bold"
        >
          {peekCards ? 'Ẩn bài khác' : 'Hiện bài'}
        </button>
      </div>

      {room.roundMessage && (
        <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-center text-sm font-black text-yellow-200">
          {room.roundMessage}
        </div>
      )}

      {/* Players Table */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {room.players.map((p) => {
          const isMe = mode === 'online' ? p.id === myId : true;
          const canSeeHand =
            room.phase === 'settled' || p.id === myId || (mode === 'local' && peekCards);
          const e = evalHand(p.hand);

          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-4 space-y-3 ${p.isHost
                  ? 'bg-gradient-to-br from-amber-950/80 to-red-950/70 border-amber-400/50'
                  : 'bg-gradient-to-br from-emerald-950/80 to-stone-950/70 border-emerald-400/30'
                }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xl">{p.avatar}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-white flex items-center gap-1 truncate">
                      {p.name}
                      {p.isHost && <Crown className="w-3.5 h-3.5 text-yellow-300 shrink-0" />}
                    </p>
                    <p className="text-[11px] text-amber-300 flex items-center gap-1">
                      <Coins className="w-3 h-3" /> {p.coins.toLocaleString('vi-VN')} xu
                      {!p.isHost && <span>• Cược {p.bet}</span>}
                    </p>
                  </div>
                </div>
                {p.hand.length > 0 && canSeeHand && (
                  <span className={`text-[11px] font-black ${e.isBust ? 'text-rose-300' : 'text-yellow-300'}`}>
                    {handText(p.hand)}
                  </span>
                )}
              </div>

              {/* Cards */}
              <div className="flex flex-wrap gap-1.5 min-h-[68px] items-center">
                {p.hand.length === 0 ? (
                  <span className="text-xs text-white/40">Đang chờ chia bài...</span>
                ) : (
                  p.hand.map((c) => <MiniCard key={c.id} card={c} hidden={!canSeeHand} />)
                )}
              </div>

              {p.lastResult && (
                <p className="text-xs font-bold text-amber-200 bg-black/35 rounded-xl px-2.5 py-1.5">
                  {p.lastResult}
                </p>
              )}

              {/* Betting chips */}
              {room.phase === 'betting' && !p.isHost && isMe && (
                <div className="flex flex-wrap gap-1">
                  {BET_OPTIONS.map((amt) => (
                    <button
                      key={amt}
                      onClick={() => handleAction({ type: 'SET_BET', playerId: p.id, bet: amt })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${p.bet === amt
                          ? 'bg-amber-400 text-red-950 border-yellow-200'
                          : 'bg-black/40 text-amber-200 border-amber-400/25'
                        }`}
                    >
                      {amt}
                    </button>
                  ))}
                </div>
              )}

              {/* Playing actions */}
              {room.phase === 'playing' && isMe && p.status === 'playing' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAction({ type: 'HIT', playerId: p.id })}
                    className="flex-1 py-2 rounded-xl bg-amber-400 text-red-950 text-xs font-black hover:bg-amber-300"
                  >
                    + Rút bài
                  </button>
                  <button
                    onClick={() => handleAction({ type: 'STAND', playerId: p.id })}
                    className="flex-1 py-2 rounded-xl bg-rose-600 text-white text-xs font-black hover:bg-rose-500"
                  >
                    ✋ Dằn bài
                  </button>
                </div>
              )}

              {room.phase === 'playing' && p.status === 'stood' && (
                <span className="inline-block text-[11px] font-bold text-emerald-300">
                  ✅ Đã dằn bài
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Host Controls */}
      {isHost && (
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {room.phase === 'betting' && (
            <button
              onClick={() => handleAction({ type: 'DEAL', playerId: myId })}
              disabled={room.players.length < 2}
              className="px-8 py-3 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-sm shadow-lg hover:brightness-110 active:scale-95 disabled:opacity-40"
            >
              {room.players.length < 2 ? 'Chờ thêm người chơi...' : '🃏 Chia bài cho cả phòng'}
            </button>
          )}
          {room.phase === 'playing' && (
            <button
              onClick={() => handleAction({ type: 'SETTLE', playerId: myId })}
              className="px-8 py-3 rounded-full bg-gradient-to-r from-rose-500 to-red-600 text-white font-black text-sm shadow-lg hover:brightness-110 active:scale-95"
            >
              ✨ Khui bài & Tính tiền
            </button>
          )}
          {room.phase === 'settled' && (
            <button
              onClick={() => handleAction({ type: 'NEXT_ROUND', playerId: myId })}
              className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 text-emerald-950 font-black text-sm shadow-lg hover:brightness-110 active:scale-95"
            >
              <RefreshCw className="w-4 h-4" /> Ván mới
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default MultiplayerXiDach;

