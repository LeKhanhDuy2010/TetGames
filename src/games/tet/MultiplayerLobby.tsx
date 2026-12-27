import React, { useState, useEffect } from 'react';
import { showGameNotice } from '../../components/GameNoticePopup';
import { Users, Plus, LogIn, QrCode, Copy, Check, Smartphone, Sparkles, ArrowLeft, ShieldAlert } from 'lucide-react';
import { Player, RoomState } from './multiplayerTypes';
import { soundEffects } from './soundEffects';
import { useAuth } from '../../hooks/useAuth';

interface MultiplayerLobbyProps {
  onJoinRoom: (roomCode: string, player: Player, isHost: boolean) => void;
  onStartLocalParty: (players: Player[]) => void;
  onBack: () => void;
}

const AVATARS = ['👨', '👩', '🦁', '🐱', '🐼', '🦊', '🐰', '🐸', '🐯', '🦄'];

const generateRoomCode = () => {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
};

const MultiplayerLobby: React.FC<MultiplayerLobbyProps> = ({
  onJoinRoom,
  onStartLocalParty,
  onBack
}) => {
  const { player: authPlayer } = useAuth();
  const [tab, setTab] = useState<'create' | 'join' | 'local'>('create');
  const [playerName, setPlayerName] = useState(() => {
    if (!authPlayer.isGuest && authPlayer.displayName) return authPlayer.displayName;
    return localStorage.getItem('player_nickname') || 'Người Chơi ' + Math.floor(Math.random() * 90 + 10);
  });
  const [selectedAvatar, setSelectedAvatar] = useState('👨');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [createdRoomCode] = useState(generateRoomCode);
  const [copied, setCopied] = useState(false);

  // Local party players
  const [localPlayers, setLocalPlayers] = useState<Player[]>([
    { id: 'p1', name: 'Người Chơi 1', avatar: '👨', coins: 1000, bets: {} },
    { id: 'p2', name: 'Người Chơi 2', avatar: '👩', coins: 1000, bets: {} }
  ]);
  const [newLocalName, setNewLocalName] = useState('');

  // Auto-fill room code from URL query param if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get('room');
    if (urlRoom) {
      setRoomCodeInput(urlRoom.toUpperCase());
      setTab('join');
    }
  }, []);

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;
    localStorage.setItem('player_nickname', playerName.trim());
    soundEffects.playCoin();

    const hostPlayer: Player = {
      id: `host_${Date.now()}`,
      name: playerName.trim(),
      avatar: selectedAvatar,
      coins: authPlayer.coins,
      bets: {},
      isHost: true
    };

    onJoinRoom(createdRoomCode, hostPlayer, true);
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim() || !roomCodeInput.trim()) return;
    localStorage.setItem('player_nickname', playerName.trim());
    soundEffects.playCoin();

    const clientPlayer: Player = {
      id: `p_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: playerName.trim(),
      avatar: selectedAvatar,
      coins: authPlayer.coins,
      bets: {},
      isHost: false
    };

    onJoinRoom(roomCodeInput.trim().toUpperCase(), clientPlayer, false);
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}${window.location.pathname}#/rooms?game=baucua&room=${createdRoomCode}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Local Party handlers
  const handleAddLocalPlayer = () => {
    if (!newLocalName.trim()) return;
    const newP: Player = {
      id: `local_${Date.now()}`,
      name: newLocalName.trim(),
      avatar: AVATARS[localPlayers.length % AVATARS.length],
      coins: 1000,
      bets: {}
    };
    setLocalPlayers(prev => [...prev, newP]);
    setNewLocalName('');
  };

  const handleRemoveLocalPlayer = (id: string) => {
    if (localPlayers.length <= 2) {
      showGameNotice('Cần ít nhất 2 người chơi!', 'warning', 'Thiếu người chơi');
      return;
    }
    setLocalPlayers(prev => prev.filter(p => p.id !== id));
  };

  return (
    <div className="w-full max-w-lg mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/40 hover:bg-black/60 text-white text-xs font-bold border border-amber-500/30 transition-all"
        >
          <ArrowLeft size={16} className="text-amber-400" />
          <span>Quay lại</span>
        </button>

        <span className="text-xs font-bold text-amber-300 flex items-center gap-1 bg-amber-500/20 px-3 py-1 rounded-full border border-amber-500/40">
          <Users size={14} /> Sảnh Nhiều Người Chơi
        </span>
      </div>

      {/* Mode Tabs */}
      <div className="bg-black/50 p-1.5 rounded-2xl border border-amber-500/30 flex text-xs font-bold shadow-xl">
        <button
          onClick={() => setTab('create')}
          className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 ${tab === 'create'
            ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-red-950 font-black shadow-md'
            : 'text-amber-200/70 hover:text-white'
            }`}
        >
          <Plus size={15} /> Tạo Phòng Online
        </button>

        <button
          onClick={() => setTab('join')}
          className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 ${tab === 'join'
            ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-red-950 font-black shadow-md'
            : 'text-amber-200/70 hover:text-white'
            }`}
        >
          <LogIn size={15} /> Vào Phòng
        </button>

        <button
          onClick={() => setTab('local')}
          className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 ${tab === 'local'
            ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-red-950 font-black shadow-md'
            : 'text-amber-200/70 hover:text-white'
            }`}
        >
          <Smartphone size={15} /> Gom 1 Máy
        </button>
      </div>

      {/* TAB 1: CREATE ROOM (HOST) */}
      {tab === 'create' && (
        <form
          onSubmit={handleCreateRoom}
          className="bg-gradient-to-b from-red-950/90 to-stone-950 p-6 rounded-3xl border-2 border-amber-500/40 shadow-2xl space-y-4 animate-fadeIn"
        >
          <div className="text-center space-y-1">
            <span className="text-[11px] font-bold text-amber-300 uppercase tracking-widest">
              Làm Nhà Cái (Chủ Phòng)
            </span>
            <h3 className="font-romantic text-2xl font-bold text-white">
              Tạo Sới Bầu Cua Tết 🏮
            </h3>
            <p className="text-xs text-amber-200/70">
              Bạn sẽ là người cầm bát đĩa lắc xúc xắc cho bạn bè & người thân đặt cược
            </p>
          </div>

          {/* Room Code Display */}
          <div className="p-4 rounded-2xl bg-black/60 border border-amber-400/40 text-center space-y-2">
            <span className="text-[10px] text-white/60 uppercase tracking-wider">Mã Phòng Của Bạn</span>
            <div className="text-4xl font-black text-amber-400 tracking-widest font-mono drop-shadow-[0_2px_10px_rgba(251,191,36,0.5)]">
              {createdRoomCode}
            </div>

            <div className="flex gap-2 justify-center pt-1">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/15 transition-all"
              >
                {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                <span>{copied ? 'Đã sao chép link!' : 'Sao chép link mời'}</span>
              </button>
            </div>
          </div>

          {/* Player Name & Avatar */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-amber-200 mb-1">Tên của bạn (Nhà Cái)</label>
              <input
                type="text"
                required
                maxLength={20}
                placeholder="Ví dụ: Minh Tuấn..."
                value={playerName}
                onChange={e => setPlayerName(e.target.value)}
                className="w-full bg-black/40 border border-amber-400/40 rounded-xl p-3 text-white text-sm outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-200 mb-1">Chọn biểu tượng đại diện</label>
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {AVATARS.map(av => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setSelectedAvatar(av)}
                    className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center flex-shrink-0 transition-transform ${selectedAvatar === av
                      ? 'bg-amber-400 text-slate-900 scale-110 shadow-lg'
                      : 'bg-white/10 hover:bg-white/20'
                      }`}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-red-950 font-black text-sm uppercase tracking-wider shadow-[0_6px_20px_rgba(245,158,11,0.5)] hover:brightness-110 active:scale-95 transition-all"
          >
            Mở Phòng Bầu Cua Ngay 🎲
          </button>
        </form>
      )}

      {/* TAB 2: JOIN ROOM (CLIENT) */}
      {tab === 'join' && (
        <form
          onSubmit={handleJoinRoom}
          className="bg-gradient-to-b from-red-950/90 to-stone-950 p-6 rounded-3xl border-2 border-amber-500/40 shadow-2xl space-y-4 animate-fadeIn"
        >
          <div className="text-center space-y-1">
            <span className="text-[11px] font-bold text-amber-300 uppercase tracking-widest">
              Làm Người Chơi (Tay Con)
            </span>
            <h3 className="font-romantic text-2xl font-bold text-white">
              Vào Sới Bầu Cua Của Bạn Bè 🧧
            </h3>
            <p className="text-xs text-amber-200/70">
              Nhập mã phòng 4 chữ cái do Chủ phòng chia sẻ để tham gia đặt cược
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-amber-200 mb-1">Mã Phòng (4 ký tự)</label>
              <input
                type="text"
                required
                maxLength={8}
                placeholder="VD: 8888 hoặc TET9"
                value={roomCodeInput}
                onChange={e => setRoomCodeInput(e.target.value.toUpperCase())}
                className="w-full bg-black/40 border border-amber-400/40 rounded-xl p-3 text-amber-300 text-center font-mono font-black text-2xl tracking-widest outline-none focus:ring-2 focus:ring-amber-400 uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-200 mb-1">Tên của bạn</label>
              <input
                type="text"
                required
                maxLength={20}
                placeholder="Ví dụ: Bé Cưng..."
                value={playerName}
                onChange={e => setPlayerName(e.target.value)}
                className="w-full bg-black/40 border border-amber-400/40 rounded-xl p-3 text-white text-sm outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-200 mb-1">Chọn biểu tượng đại diện</label>
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {AVATARS.map(av => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setSelectedAvatar(av)}
                    className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center flex-shrink-0 transition-transform ${selectedAvatar === av
                      ? 'bg-amber-400 text-slate-900 scale-110 shadow-lg'
                      : 'bg-white/10 hover:bg-white/20'
                      }`}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 text-white font-black text-sm uppercase tracking-wider shadow-[0_6px_20px_rgba(239,68,68,0.5)] hover:brightness-110 active:scale-95 transition-all"
          >
            Vào Phòng Đặt Cược 🎲
          </button>
        </form>
      )}

      {/* TAB 3: LOCAL PARTY (GOM 1 MÁY) */}
      {tab === 'local' && (
        <div className="bg-gradient-to-b from-red-950/90 to-stone-950 p-6 rounded-3xl border-2 border-amber-500/40 shadow-2xl space-y-4 animate-fadeIn">
          <div className="text-center space-y-1">
            <span className="text-[11px] font-bold text-amber-300 uppercase tracking-widest">
              Ngồi Quây Quần Cùng Nhau
            </span>
            <h3 className="font-romantic text-2xl font-bold text-white">
              Gom Hội Chơi Chung 1 Máy 📱
            </h3>
            <p className="text-xs text-amber-200/70">
              Không cần kết nối mạng! 2 đến 8 người chơi cùng chia lượt đặt cược trên 1 thiết bị
            </p>
          </div>

          {/* Player list */}
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {localPlayers.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between p-2.5 rounded-2xl bg-black/40 border border-white/10 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{p.avatar}</span>
                  <div>
                    <span className="font-bold text-white">{p.name}</span>
                    <span className="text-[10px] text-amber-300 block">{p.coins} xu</span>
                  </div>
                </div>

                {localPlayers.length > 2 && (
                  <button
                    onClick={() => handleRemoveLocalPlayer(p.id)}
                    className="text-red-400 hover:text-red-300 text-xs px-2 py-1 rounded-lg hover:bg-white/10"
                  >
                    Xóa
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Add more players */}
          {localPlayers.length < 8 && (
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Tên người chơi mới..."
                value={newLocalName}
                onChange={e => setNewLocalName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddLocalPlayer()}
                className="flex-1 bg-black/40 border border-white/20 rounded-xl p-2.5 text-xs text-white outline-none"
              />
              <button
                type="button"
                onClick={handleAddLocalPlayer}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-amber-300 text-xs font-bold rounded-xl border border-white/15"
              >
                + Thêm
              </button>
            </div>
          )}

          <button
            onClick={() => onStartLocalParty(localPlayers)}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-red-950 font-black text-sm uppercase tracking-wider shadow-[0_6px_20px_rgba(245,158,11,0.5)] hover:brightness-110 active:scale-95 transition-all mt-2"
          >
            Bắt Đầu Chơi Chung Ngay 🎲
          </button>
        </div>
      )}

    </div>
  );
};

export default MultiplayerLobby;
