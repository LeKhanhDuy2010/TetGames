import React, { useState, useEffect, useRef } from 'react';
import { showGameNotice } from '../../components/GameNoticePopup';
import { 
  Users, 
  Coins, 
  Trophy, 
  Sparkles, 
  RefreshCw, 
  LogOut, 
  Crown, 
  Heart, 
  Send, 
  ShieldCheck, 
  AlertCircle,
  Mic,
  MicOff,
  MessageCircle,
  Volume2,
  VolumeX,
  Radio
} from 'lucide-react';
import { Player, BauCuaDice, RoomState, WinnerSummary, ChatMessage } from './multiplayerTypes';
import { multiplayerManager } from './multiplayerManager';
import { soundEffects } from './soundEffects';
import CreatureRevealEffects from './CreatureRevealEffects';
import BauCuaArena3D from './BauCuaArena3D';
import { useAuth } from '../../hooks/useAuth';

interface MultiplayerBauCuaProps {
  initialRoomCode: string;
  currentPlayer: Player;
  isHost: boolean;
  initialMode: 'online' | 'local';
  initialPlayers?: Player[];
  onLeaveRoom: () => void;
}

const ITEMS: BauCuaDice[] = [
  { id: 'nai', name: 'Nai', icon: '🦌', color: 'text-amber-500' },
  { id: 'bau', name: 'Bầu', icon: '🍐', color: 'text-green-500' },
  { id: 'ga', name: 'Gà', icon: '🐓', color: 'text-red-500' },
  { id: 'ca', name: 'Cá', icon: '🐟', color: 'text-blue-500' },
  { id: 'cua', name: 'Cua', icon: '🦀', color: 'text-rose-500' },
  { id: 'tom', name: 'Tôm', icon: '🦐', color: 'text-orange-500' }
];

const BET_AMOUNTS = [50, 100, 200, 500];
const REACTION_EMOJIS = ['🎉', '🧧', '🤣', '😭', '💖', '🍻', '🔥'];

// 8 Câu Châm Ngôn / Khẩu Hiệu Sòng Bài Tết (Bấm 1 chạm cực tiện trên điện thoại)
const QUICK_CHAT_PRESETS = [
  'Mở bát đi cái ơi! 🎲',
  'Tất tay con Cua! 🦀',
  'Gà gáy ó o o rồi! 🐓',
  'Nhà cái hôm nay đỏ thế! 👑',
  'Cháy túi rồi cứu cứu! 💸',
  'Bầu ơi thương lấy bí cùng! 🍐',
  'Ván này gỡ lại tất cả! 🔥',
  'Lì xì cho em ít xu đi sếp! 🧧'
];

const MultiplayerBauCua: React.FC<MultiplayerBauCuaProps> = ({
  initialRoomCode,
  currentPlayer,
  isHost,
  initialMode,
  initialPlayers = [],
  onLeaveRoom
}) => {
  const [roomState, setRoomState] = useState<RoomState>(() => {
    const playersList =
      initialMode === 'local'
        ? initialPlayers.map((p, idx) => ({ ...p, isHost: idx === 0 }))
        : [currentPlayer];

    return {
      roomCode: initialRoomCode,
      roomName: `Sới Tết ${initialRoomCode}`,
      hostId: currentPlayer.id,
      hostName: currentPlayer.name,
      players: playersList,
      status: 'betting',
      dices: [ITEMS[0], ITEMS[1], ITEMS[2]],
      history: [],
      lastWinners: [],
      hostRoundProfit: 0,
      mode: initialMode,
      chatMessages: []
    };
  });

  const [activePlayerId, setActivePlayerId] = useState<string>(() => {
    if (initialMode === 'local' && initialPlayers.length > 1) {
      return initialPlayers[1].id;
    }
    return currentPlayer.id;
  });

  const [selectedBetAmount, setSelectedBetAmount] = useState(100);
  const [floatingEmojis, setFloatingEmojis] = useState<{ id: number; emoji: string; sender: string; left: number }[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<string>('Đang kết nối...');
  const [shakeCountdown, setShakeCountdown] = useState<number>(0);
  const [showRevealEffects, setShowRevealEffects] = useState<boolean>(false);

  // Real-time Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputChatText, setInputChatText] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Voice Chat (WebRTC P2P Walkie-Talkie) state
  const [voiceActive, setVoiceActive] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(true);
  const [isSpeakingLocal, setIsSpeakingLocal] = useState(false);

  // Current active player object
  const { setCoinsBalance } = useAuth();
  const me = roomState.players.find(p => p.id === activePlayerId) || currentPlayer;

  // Sync online multiplayer balance back to player wallet when each round finishes
  useEffect(() => {
    if (initialMode === 'online' && roomState.status === 'open' && me) {
      setCoinsBalance(me.coins);
    }
  }, [roomState.status, initialMode]);

  // Determine if active user is currently the Nhà Cái
  const isCurrentlyBanker =
    (initialMode === 'local' && activePlayerId === roomState.hostId) ||
    (initialMode === 'online' && isHost);

  // Host info
  const hostPlayer = roomState.players.find(p => p.id === roomState.hostId) || roomState.players[0];

  // Auto scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // NETWORK SETUP FOR ONLINE MODE
  useEffect(() => {
    if (initialMode !== 'online') {
      setConnectionStatus('Chơi Chung 1 Máy');
      return;
    }

    if (isHost) {
      setConnectionStatus('Đang mở phòng Host...');
      multiplayerManager.initHost(
        initialRoomCode,
        handleNetworkMessage,
        () => setConnectionStatus('Sẵn sàng! Chờ người chơi vào...'),
        err => setConnectionStatus('Lỗi kết nối P2P (chuyển sang nội bộ)')
      );
    } else {
      setConnectionStatus('Đang kết nối tới Chủ Phòng...');
      multiplayerManager.initClient(
        initialRoomCode,
        currentPlayer,
        handleNetworkMessage,
        () => setConnectionStatus('Đã vào phòng!'),
        err => setConnectionStatus('Không kết nối được chủ phòng')
      );
    }

    return () => {
      multiplayerManager.cleanUp();
    };
  }, [initialRoomCode, isHost, initialMode]);

  // Speech bubble display helper
  const showSpeechBubble = (senderId: string, text: string) => {
    setRoomState(prev => ({
      ...prev,
      players: prev.players.map(p =>
        p.id === senderId
          ? { ...p, lastChat: text, lastChatTime: Date.now() }
          : p
      )
    }));

    // Auto-clear bubble after 4.5 seconds
    setTimeout(() => {
      setRoomState(prev => ({
        ...prev,
        players: prev.players.map(p =>
          p.id === senderId ? { ...p, lastChat: undefined } : p
        )
      }));
    }, 4500);
  };

  // HANDLE INCOMING NETWORK MESSAGES
  const handleNetworkMessage = (msg: any) => {
    if (msg.type === 'JOIN') {
      if (isHost) {
        setRoomState(prev => {
          if (prev.players.some(p => p.id === msg.player.id)) return prev;
          const updatedPlayers = [...prev.players, msg.player];
          const newState = { ...prev, players: updatedPlayers };
          multiplayerManager.broadcastToAll({ type: 'ROOM_UPDATE', state: newState });
          
          // System chat message: player joined
          const sysMsg: ChatMessage = {
            id: Date.now().toString(),
            senderId: 'system',
            senderName: 'Hệ thống',
            senderAvatar: '🧧',
            text: `🎉 ${msg.player.name} vừa tham gia sới bạc!`,
            time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
            isSystem: true
          };
          setChatMessages(c => [...c, sysMsg]);
          multiplayerManager.broadcastToAll({ type: 'CHAT', message: sysMsg });

          return newState;
        });
      }
    } else if (msg.type === 'ROOM_UPDATE') {
      setRoomState(msg.state);
    } else if (msg.type === 'BET') {
      if (isHost) {
        setRoomState(prev => {
          const updated = prev.players.map(p => {
            if (p.id === msg.playerId) {
              const currentItemBet = p.bets[msg.itemId] || 0;
              const nextCoins = p.coins - msg.amount;
              return {
                ...p,
                coins: Math.max(0, nextCoins),
                bets: { ...p.bets, [msg.itemId]: currentItemBet + msg.amount }
              };
            }
            return p;
          });
          const newState = { ...prev, players: updated };
          multiplayerManager.broadcastToAll({ type: 'ROOM_UPDATE', state: newState });
          return newState;
        });
      }
    } else if (msg.type === 'CLEAR_BET') {
      if (isHost) {
        setRoomState(prev => {
          const updated = prev.players.map(p => {
            if (p.id === msg.playerId) {
              const refundedAmount = (Object.values(p.bets) as number[]).reduce((a, b) => a + b, 0);
              return {
                ...p,
                coins: p.coins + refundedAmount,
                bets: {}
              };
            }
            return p;
          });
          const newState = { ...prev, players: updated };
          multiplayerManager.broadcastToAll({ type: 'ROOM_UPDATE', state: newState });
          return newState;
        });
      }
    } else if (msg.type === 'SHAKE') {
      soundEffects.playDiceShake(3000);
      setShakeCountdown(3);
      setRoomState(prev => ({ ...prev, status: 'shaking' }));

      let count = 3;
      const interval = setInterval(() => {
        count--;
        if (count > 0) {
          setShakeCountdown(count);
          soundEffects.playCountdownTick(count);
        } else {
          clearInterval(interval);
          setShakeCountdown(0);
          setRoomState(prev => ({ ...prev, status: 'closed' }));
        }
      }, 1000);
    } else if (msg.type === 'OPEN') {
      soundEffects.playOpenBowl();
      setShowRevealEffects(true);
      setRoomState(prev => ({
        ...prev,
        status: 'open',
        dices: msg.dices,
        lastWinners: msg.winners,
        hostRoundProfit: msg.hostRoundProfit,
        history: [msg.dices, ...prev.history.slice(0, 4)]
      }));
    } else if (msg.type === 'NEXT_ROUND') {
      setRoomState(prev => ({
        ...prev,
        status: 'betting',
        lastWinners: [],
        hostRoundProfit: 0
      }));
    } else if (msg.type === 'EMOJI') {
      triggerFloatingEmoji(msg.emoji, msg.sender);
    } else if (msg.type === 'REQUEST_COINS') {
      if (isHost) {
        setRoomState(prev => {
          const updated = prev.players.map(p =>
            p.id === msg.playerId ? { ...p, coins: p.coins + 500 } : p
          );
          const newState = { ...prev, players: updated };
          multiplayerManager.broadcastToAll({ type: 'ROOM_UPDATE', state: newState });
          return newState;
        });
      }
    } else if (msg.type === 'CHAT') {
      setChatMessages(prev => [...prev.slice(-30), msg.message]);
      showSpeechBubble(msg.message.senderId, msg.message.text);
      soundEffects.play('click');
      if (!isChatOpen) {
        setUnreadCount(c => c + 1);
      }
      // If host, forward to all other peers
      if (isHost) {
        multiplayerManager.broadcastToAll(msg);
      }
    } else if (msg.type === 'USER_SPEAKING') {
      setRoomState(prev => ({
        ...prev,
        players: prev.players.map(p =>
          p.id === msg.playerId
            ? { ...p, isSpeaking: msg.isSpeaking, isMicOn: msg.isMicOn }
            : p
        )
      }));
      if (isHost) {
        multiplayerManager.broadcastToAll(msg);
      }
    }
  };

  const triggerFloatingEmoji = (emoji: string, sender: string) => {
    const id = Date.now() + Math.random();
    const left = Math.random() * 70 + 15;
    setFloatingEmojis(prev => [...prev, { id, emoji, sender, left }]);
    setTimeout(() => {
      setFloatingEmojis(prev => prev.filter(e => e.id !== id));
    }, 2500);
  };

  const sendEmoji = (emoji: string) => {
    triggerFloatingEmoji(emoji, me.name);
    if (initialMode === 'online') {
      if (isHost) {
        multiplayerManager.broadcastToAll({ type: 'EMOJI', emoji, sender: me.name });
      } else {
        multiplayerManager.sendToHost({ type: 'EMOJI', emoji, sender: me.name });
      }
    }
  };

  // ===================== REAL-TIME CHAT & BANTER =====================
  const handleSendChat = (text: string) => {
    if (!text.trim()) return;

    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      senderId: me.id,
      senderName: me.name,
      senderAvatar: me.avatar,
      text: text.trim(),
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev.slice(-30), newMsg]);
    showSpeechBubble(me.id, newMsg.text);
    setInputChatText('');
    soundEffects.play('click');

    if (initialMode === 'online') {
      if (isHost) {
        multiplayerManager.broadcastToAll({ type: 'CHAT', message: newMsg });
      } else {
        multiplayerManager.sendToHost({ type: 'CHAT', message: newMsg });
      }
    }
  };

  // ===================== WEBRTC VOICE WALKIE-TALKIE =====================
  const handleToggleVoice = async () => {
    if (!voiceActive) {
      // First time enabling: request mic permission
      const success = await multiplayerManager.enableVoiceChat((speaking) => {
        setIsSpeakingLocal(speaking);
        const msg = {
          type: 'USER_SPEAKING' as const,
          playerId: me.id,
          isSpeaking: speaking,
          isMicOn: true
        };
        if (initialMode === 'online') {
          if (isHost) multiplayerManager.broadcastToAll(msg);
          else multiplayerManager.sendToHost(msg);
        }
      });

      if (success) {
        setVoiceActive(true);
        setIsMicMuted(false);
        soundEffects.play('coin');
      } else {
        showGameNotice('Trình duyệt chưa được cấp quyền Micro! Bạn hãy cấp quyền Microphone để nói chuyện cùng phòng nhé.', 'warning', 'Chưa cấp quyền Mic');
      }
    } else {
      // Toggle mute/unmute
      const nextMuted = multiplayerManager.toggleMicrophone();
      setIsMicMuted(nextMuted);
      const msg = {
        type: 'USER_SPEAKING' as const,
        playerId: me.id,
        isSpeaking: false,
        isMicOn: !nextMuted
      };
      if (initialMode === 'online') {
        if (isHost) multiplayerManager.broadcastToAll(msg);
        else multiplayerManager.sendToHost(msg);
      }
    }
  };

  // BETTING ACTION
  const handlePlaceBet = (itemId: string) => {
    if (roomState.status === 'open') return;

    if (isCurrentlyBanker) {
      showGameNotice('Bạn đang là Nhà Cái (người giữ sới)! Nhà Cái không cần đặt cược vì tiền cược của các tay con thua sẽ tự động cộng vào túi bạn khi mở bát.', 'info', '👑 Đang làm Nhà Cái');
      return;
    }

    if (me.coins < selectedBetAmount) {
      showGameNotice('Bạn không đủ xu để đặt! Bấm nút "+ Lì Xì" để nhận thêm xu may mắn nhé.', 'error', 'Không đủ xu');
      return;
    }

    soundEffects.play('coin');

    if (initialMode === 'local' || isHost) {
      setRoomState(prev => {
        const updated = prev.players.map(p => {
          if (p.id === activePlayerId) {
            const currentItemBet = p.bets[itemId] || 0;
            return {
              ...p,
              coins: p.coins - selectedBetAmount,
              bets: { ...p.bets, [itemId]: currentItemBet + selectedBetAmount }
            };
          }
          return p;
        });
        const newState = { ...prev, players: updated };
        if (isHost && initialMode === 'online') {
          multiplayerManager.broadcastToAll({ type: 'ROOM_UPDATE', state: newState });
        }
        return newState;
      });
    } else {
      setRoomState(prev => {
        const updated = prev.players.map(p => {
          if (p.id === me.id) {
            const currentItemBet = p.bets[itemId] || 0;
            return {
              ...p,
              coins: p.coins - selectedBetAmount,
              bets: { ...p.bets, [itemId]: currentItemBet + selectedBetAmount }
            };
          }
          return p;
        });
        return { ...prev, players: updated };
      });

      multiplayerManager.sendToHost({
        type: 'BET',
        playerId: me.id,
        itemId,
        amount: selectedBetAmount
      });
    }
  };

  // CLEAR BETS
  const handleClearBets = () => {
    if (roomState.status !== 'betting') return;
    soundEffects.play('coin');

    if (initialMode === 'local' || isHost) {
      setRoomState(prev => {
        const updated = prev.players.map(p => {
          if (p.id === activePlayerId) {
            const refund = (Object.values(p.bets) as number[]).reduce((a, b) => a + b, 0);
            return { ...p, coins: p.coins + refund, bets: {} };
          }
          return p;
        });
        const newState = { ...prev, players: updated };
        if (isHost && initialMode === 'online') {
          multiplayerManager.broadcastToAll({ type: 'ROOM_UPDATE', state: newState });
        }
        return newState;
      });
    } else {
      multiplayerManager.sendToHost({
        type: 'CLEAR_BET',
        playerId: me.id
      });
    }
  };

  // HOST SHAKE ACTION
  const handleHostShake = () => {
    if (!isHost && initialMode !== 'local') return;

    soundEffects.playDiceShake(3000);
    setShakeCountdown(3);
    setShowRevealEffects(false);

    const randomDices: BauCuaDice[] = [
      ITEMS[Math.floor(Math.random() * ITEMS.length)],
      ITEMS[Math.floor(Math.random() * ITEMS.length)],
      ITEMS[Math.floor(Math.random() * ITEMS.length)]
    ];

    setRoomState(prev => ({
      ...prev,
      status: 'shaking',
      dices: randomDices
    }));

    if (isHost && initialMode === 'online') {
      multiplayerManager.broadcastToAll({ type: 'SHAKE' });
    }

    let count = 3;
    const interval = setInterval(() => {
      count--;
      if (count > 0) {
        setShakeCountdown(count);
        soundEffects.playCountdownTick(count);
      } else {
        clearInterval(interval);
        setShakeCountdown(0);
        setRoomState(prev => ({ ...prev, status: 'closed' }));
      }
    }, 1000);
  };

  // HOST OPEN BOWL ACTION
  const handleHostOpen = () => {
    if (!isHost && initialMode !== 'local') return;

    soundEffects.playOpenBowl();
    setShowRevealEffects(true);

    const winners: WinnerSummary[] = [];

    setRoomState(prev => {
      const hostId = prev.hostId;
      let hostNetProfit = 0;

      // 1. Process all Tay Con
      const updatedPlayers = prev.players.map(player => {
        if (player.id === hostId) return player;

        const betItems = (Object.entries(player.bets) as [string, number][]).filter(([_, val]) => val > 0);
        const totalBet = betItems.reduce((acc, [_, val]) => acc + val, 0);
        let winCoins = 0;

        if (totalBet > 0) {
          // Luật chuẩn dân gian Bầu Cua Tôm Cá:
          // Mỗi con cược được tính độc lập:
          // - Xuất hiện N lần (N >= 1): Hoàn lại tiền cược con đó + ăn N lần tiền cược con đó!
          // - Không xuất hiện (N = 0): Mất tiền cược con đó.
          betItems.forEach(([itemId, betVal]) => {
            const matchCount = prev.dices.filter(d => d.id === itemId).length;
            if (matchCount > 0) {
              winCoins += betVal + matchCount * betVal;
            }
          });
        }

        const playerNet = winCoins - totalBet;
        hostNetProfit -= playerNet;

        if (playerNet > 0) {
          winners.push({
            name: player.name,
            avatar: player.avatar,
            profit: playerNet
          });
        }

        return {
          ...player,
          coins: player.coins + winCoins,
          bets: {}
        };
      });

      // 2. Update Nhà Cái (Host) with net profit
      const finalPlayers = updatedPlayers.map(player => {
        if (player.id === hostId) {
          if (hostNetProfit > 0) {
            winners.push({
              name: `${player.name} (Nhà Cái 👑)`,
              avatar: player.avatar,
              profit: hostNetProfit,
              isHost: true
            });
          }
          return {
            ...player,
            coins: Math.max(0, player.coins + hostNetProfit),
            bets: {}
          };
        }
        return player;
      });

      winners.sort((a, b) => b.profit - a.profit);
      if (winners.length > 0 || hostNetProfit > 0) {
        soundEffects.playWin();
      }

      const newState: RoomState = {
        ...prev,
        status: 'open',
        players: finalPlayers,
        lastWinners: winners,
        hostRoundProfit: hostNetProfit,
        history: [prev.dices, ...prev.history.slice(0, 4)]
      };

      if (isHost && initialMode === 'online') {
        multiplayerManager.broadcastToAll({
          type: 'OPEN',
          dices: prev.dices,
          winners,
          hostRoundProfit: hostNetProfit
        });
        multiplayerManager.broadcastToAll({ type: 'ROOM_UPDATE', state: newState });
      }

      return newState;
    });
  };

  // NEXT ROUND
  const handleNextRound = () => {
    setRoomState(prev => {
      const newState: RoomState = {
        ...prev,
        status: 'betting',
        lastWinners: [],
        hostRoundProfit: 0
      };
      if (isHost && initialMode === 'online') {
        multiplayerManager.broadcastToAll({ type: 'NEXT_ROUND' });
        multiplayerManager.broadcastToAll({ type: 'ROOM_UPDATE', state: newState });
      }
      return newState;
    });
  };

  // CHANGE HOST
  const handleChangeHost = (newHostId: string) => {
    const newHost = roomState.players.find(p => p.id === newHostId);
    if (!newHost) return;

    setRoomState(prev => {
      const updatedPlayers = prev.players.map(p => ({
        ...p,
        isHost: p.id === newHostId
      }));
      return {
        ...prev,
        hostId: newHostId,
        hostName: newHost.name,
        players: updatedPlayers
      };
    });
  };

  // REQUEST FREE COINS
  const handleRequestCoins = () => {
    soundEffects.playCoin();
    if (initialMode === 'local' || isHost) {
      setRoomState(prev => {
        const updated = prev.players.map(p =>
          p.id === activePlayerId ? { ...p, coins: p.coins + 500 } : p
        );
        const newState = { ...prev, players: updated };
        if (isHost && initialMode === 'online') {
          multiplayerManager.broadcastToAll({ type: 'ROOM_UPDATE', state: newState });
        }
        return newState;
      });
    } else {
      multiplayerManager.sendToHost({
        type: 'REQUEST_COINS',
        playerId: me.id
      });
    }
  };

  // Aggregate bets
  const aggregateBets: Record<string, { total: number; players: { name: string; amount: number }[] }> = {};
  ITEMS.forEach(i => {
    aggregateBets[i.id] = { total: 0, players: [] };
  });

  roomState.players.forEach(p => {
    (Object.entries(p.bets) as [string, number][]).forEach(([itemId, amount]) => {
      if (amount > 0 && aggregateBets[itemId]) {
        aggregateBets[itemId].total += amount;
        aggregateBets[itemId].players.push({ name: p.name, amount });
      }
    });
  });

  const totalPot = Object.values(aggregateBets).reduce((acc, curr) => acc + curr.total, 0);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4 sm:space-y-5 relative">
      
      {/* Hiệu Ứng Khui Từng Con Sống Động */}
      <CreatureRevealEffects
        dices={roomState.dices}
        active={showRevealEffects}
        onFinished={() => setShowRevealEffects(false)}
      />

      {/* Floating Emojis */}
      {floatingEmojis.map(e => (
        <div
          key={e.id}
          className="fixed pointer-events-none z-50 animate-float flex flex-col items-center"
          style={{ bottom: '18%', left: `${e.left}%` }}
        >
          <span className="text-4xl sm:text-5xl drop-shadow-lg">{e.emoji}</span>
          <span className="text-[10px] bg-black/80 text-white px-2 py-0.5 rounded-full font-bold">
            {e.sender}
          </span>
        </div>
      ))}

      {/* Top Bar: Room Code, Voice Walkie-Talkie & Live Chat */}
      <div className="bg-red-950/90 md:backdrop-blur-md p-2.5 sm:p-3 rounded-2xl border border-amber-500/30 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={onLeaveRoom}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Rời phòng"
          >
            <LogOut size={16} />
          </button>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black text-amber-300 uppercase tracking-wider font-mono">
                Phòng: {roomState.roomCode}
              </span>
              <span className="text-[9px] bg-amber-500 text-red-950 font-black px-1.5 py-0.2 rounded-full flex items-center gap-0.5">
                <Crown size={10} /> Cái: {hostPlayer.name}
              </span>
            </div>
            <span className="text-[10px] text-white/60 block">{connectionStatus}</span>
          </div>
        </div>

        {/* Action Controls: Voice Chat, Text Chat & Coins */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* WebRTC Voice Chat Walkie-Talkie Toggle */}
          <button
            onClick={handleToggleVoice}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bold text-[11px] sm:text-xs transition-all border shadow ${
              voiceActive
                ? isMicMuted
                  ? 'bg-rose-950/80 border-rose-500/60 text-rose-300'
                  : 'bg-emerald-600 border-emerald-400 text-white shadow-[0_0_12px_rgba(16,185,129,0.6)] animate-pulse'
                : 'bg-white/10 border-white/20 text-white/80 hover:bg-white/20'
            }`}
            title={voiceActive ? (isMicMuted ? 'Bấm để BẬT Micro nói chuyện' : 'Bấm để TẮT Micro') : 'Bật đàm thoại giọng nói P2P'}
          >
            {voiceActive ? (
              isMicMuted ? (
                <>
                  <MicOff size={14} className="text-rose-400" />
                  <span className="hidden xs:inline">Mic Tắt</span>
                </>
              ) : (
                <>
                  <Mic size={14} className="text-white animate-bounce" />
                  <span className="hidden xs:inline">Đang Nói</span>
                </>
              )
            ) : (
              <>
                <Volume2 size={14} className="text-amber-300" />
                <span>Bật Voice</span>
              </>
            )}
          </button>

          {/* Toggle Live Chat Panel */}
          <button
            onClick={() => {
              setIsChatOpen(!isChatOpen);
              setUnreadCount(0);
            }}
            className={`relative flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bold text-[11px] sm:text-xs border transition-all ${
              isChatOpen
                ? 'bg-amber-500 text-red-950 border-amber-300 font-black shadow-md'
                : 'bg-white/10 text-white/80 border-white/20 hover:bg-white/20'
            }`}
            title="Đóng / Mở khung chat sòng bài"
          >
            <MessageCircle size={14} />
            <span className="hidden xs:inline">Chat</span>
            {unreadCount > 0 && !isChatOpen && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white rounded-full text-[9px] font-black flex items-center justify-center animate-bounce">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Coins Badge */}
          <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-300 font-extrabold text-xs">
            <Coins size={13} className="text-amber-400 animate-pulse" />
            <span>{me.coins}</span>
          </div>

          <button
            onClick={handleRequestCoins}
            className="text-[10px] bg-red-600 hover:bg-red-500 text-white font-bold px-2 py-1 rounded-xl shadow active:scale-95 transition-all"
            title="Nhận thêm 500 xu lì xì"
          >
            + Lì Xì
          </button>
        </div>
      </div>

      {/* Local Pass-The-Phone Player Switcher */}
      {initialMode === 'local' && (
        <div className="bg-black/50 p-2.5 rounded-2xl border border-white/10 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] text-white/70 font-bold">Chọn người đang cầm máy:</span>
            <div className="flex items-center gap-1 text-[10px] text-amber-300 font-bold">
              <span>👑 Nhà Cái:</span>
              <select
                value={roomState.hostId}
                onChange={e => handleChangeHost(e.target.value)}
                className="bg-black/60 border border-amber-400/40 text-amber-300 rounded-lg px-2 py-0.5 text-[10px] outline-none"
              >
                {roomState.players.map(p => (
                  <option key={p.id} value={p.id} className="bg-slate-900">
                    {p.name} {p.id === roomState.hostId ? '(Đang làm Cái)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {roomState.players.map(p => {
              const isPlayerHost = p.id === roomState.hostId;
              const isSelected = activePlayerId === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setActivePlayerId(p.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex-shrink-0 border relative ${
                    isSelected
                      ? 'bg-amber-400 text-red-950 border-amber-300 shadow-md scale-102 font-black'
                      : 'bg-white/10 text-white border-white/10 hover:bg-white/20'
                  }`}
                >
                  <span>{p.avatar}</span>
                  <span>{p.name}</span>
                  {isPlayerHost && <Crown size={12} className="text-amber-600 fill-amber-500" />}
                  <span className="text-[10px] opacity-75">({p.coins}x)</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3D ARENA: ĐĨA GỐM & BÁT LẮC BẦU CUA 3D */}
      <div className="relative">
        <BauCuaArena3D
          dices={roomState.dices}
          status={roomState.status}
          countdown={shakeCountdown}
          label={
            roomState.status === 'betting'
              ? 'Đặt cược tự do! (Nhà cái lắc vẫn đặt được)'
              : roomState.status === 'shaking'
              ? 'Đang lắc... Chưa dở bát vẫn đặt thêm được!'
              : roomState.status === 'closed'
              ? 'Đã lắc xong! Nhà cái mở bát để tính tiền.'
              : 'Đã mở bát!'
          }
        />

        {/* Total Pot in Round */}
        <div className="absolute top-2 right-2 bg-amber-500/25 border border-amber-400/40 md:backdrop-blur-md px-3 py-1 rounded-full text-xs font-extrabold text-amber-300 flex items-center gap-1 shadow">
          <span>Tổng tiền cược sới:</span>
          <span className="text-yellow-400">{totalPot} xu</span>
        </div>
      </div>

      {/* Host Round Profit Announcement */}
      {roomState.status === 'open' && roomState.hostRoundProfit !== undefined && (
        <div className={`p-3 rounded-2xl border text-center font-bold text-sm shadow-lg transition-all animate-fadeIn ${
          roomState.hostRoundProfit > 0
            ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
            : roomState.hostRoundProfit < 0
            ? 'bg-rose-950/80 border-rose-500/50 text-rose-300'
            : 'bg-black/60 border-white/20 text-white/80'
        }`}>
          <span>👑 Nhà Cái ({hostPlayer.name}): </span>
          {roomState.hostRoundProfit > 0 ? (
            <span className="text-emerald-400 font-extrabold">Ăn trọn +{roomState.hostRoundProfit} xu từ các tay con thua! 🎉</span>
          ) : roomState.hostRoundProfit < 0 ? (
            <span className="text-rose-400 font-extrabold">Đền làng {roomState.hostRoundProfit} xu cho tay con thắng! 💸</span>
          ) : (
            <span>Hòa vốn ván này!</span>
          )}
        </div>
      )}

      {/* Round Winners Banner */}
      {roomState.status === 'open' && roomState.lastWinners.length > 0 && (
        <div className="bg-gradient-to-r from-amber-500/20 via-yellow-500/30 to-amber-500/20 p-3 rounded-2xl border border-amber-400/40 text-center animate-fadeIn">
          <div className="flex items-center justify-center gap-1.5 text-amber-300 font-bold text-xs uppercase tracking-wide mb-1">
            <Trophy size={14} className="text-yellow-400 animate-bounce" /> Thần Tài Ván Này
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {roomState.lastWinners.map((w, idx) => (
              <span key={idx} className="bg-black/40 px-2.5 py-1 rounded-xl text-xs text-white border border-white/10 font-medium">
                {w.avatar} {w.name}: <strong className="text-emerald-400">+{w.profit} xu</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Personal Win Toast for Tay Con */}
      {roomState.status === 'open' && !isCurrentlyBanker && (() => {
        const myWin = roomState.lastWinners.find(w => w.name === me.name);
        if (!myWin) return null;
        return (
          <div className="bg-emerald-950/90 border-2 border-emerald-400 text-emerald-300 p-2.5 rounded-2xl text-center font-bold text-xs sm:text-sm shadow-lg animate-fadeIn flex items-center justify-center gap-2">
            <span className="text-base">🎉</span>
            <span>Chúc mừng <strong>{me.name}</strong>! Ván này bạn ăn lộc <strong className="text-yellow-300 text-sm sm:text-base">+{myWin.profit} xu</strong>!</span>
          </div>
        );
      })()}

      {/* HOST ACTION CONTROLS */}
      {isCurrentlyBanker && (
        <div className="bg-gradient-to-r from-red-950 via-red-900 to-amber-950 p-3 sm:p-4 rounded-2xl border-2 border-amber-500/50 shadow-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-black text-amber-300">
            <span className="flex items-center gap-1">
              <Crown size={14} /> Bảng Điều Khiển Nhà Cái
            </span>
            <span className="text-[10px] text-amber-200/70 font-normal">
              (Người giữ sới)
            </span>
          </div>

          <div className="flex gap-2">
            {roomState.status === 'betting' && (
              <button
                onClick={handleHostShake}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-red-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-1.5"
              >
                <span>🎲 Bắt Đầu Lắc Bát</span>
              </button>
            )}

            {roomState.status === 'shaking' && (
              <div className="flex-1 py-3 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 font-black text-center text-xs sm:text-sm animate-pulse">
                Đang Lắc ({shakeCountdown}s)... Vẫn cho đặt thêm!
              </div>
            )}

            {roomState.status === 'closed' && (
              <button
                onClick={handleHostOpen}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-600 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-1.5"
              >
                <span>✨ Mở Bát Thu Tiền / Trả Thưởng</span>
              </button>
            )}

            {roomState.status === 'open' && (
              <button
                onClick={handleNextRound}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-1.5"
              >
                <RefreshCw size={14} /> Ván Mới
              </button>
            )}
          </div>
        </div>
      )}

      {/* BETTING BOARD (BÀN ĐẶT CƯỢC 6 CỬA) */}
      <div className="bg-red-950/80 md:backdrop-blur-md p-2.5 sm:p-4 rounded-3xl border border-amber-500/30 space-y-2.5 sm:space-y-3">
        
        {/* Chip Selection & Clear Button */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-amber-200/80 mr-1">Mức cược:</span>
            {BET_AMOUNTS.map(amount => (
              <button
                key={amount}
                onClick={() => setSelectedBetAmount(amount)}
                disabled={roomState.status === 'open'}
                className={`px-2.5 py-1 rounded-xl text-xs font-black transition-all ${
                  selectedBetAmount === amount
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-red-950 shadow-md scale-105'
                    : 'bg-black/40 text-amber-300/80 hover:bg-black/60'
                }`}
              >
                {amount}
              </button>
            ))}
          </div>

          <button
            onClick={handleClearBets}
            disabled={roomState.status !== 'betting'}
            className="text-[11px] px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 font-semibold transition-all disabled:opacity-40"
          >
            Hủy Cược
          </button>
        </div>

        {/* 6 Betting Boxes */}
        <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
          {ITEMS.map(item => {
            const myBet = me.bets[item.id] || 0;
            const totalRoomBet = aggregateBets[item.id]?.total || 0;
            const playersBet = aggregateBets[item.id]?.players || [];

            return (
              <button
                key={item.id}
                onClick={() => handlePlaceBet(item.id)}
                disabled={roomState.status === 'open'}
                className={`relative p-3 rounded-2xl border-2 transition-all flex flex-col items-center justify-center min-h-[96px] sm:min-h-[110px] select-none active:scale-95 ${
                  myBet > 0
                    ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)] scale-102'
                    : 'bg-black/40 border-amber-500/20 hover:border-amber-400/50 hover:bg-black/50'
                }`}
              >
                <span className="text-3xl sm:text-4xl mb-1 filter drop-shadow">
                  {item.icon}
                </span>
                <span className="text-xs sm:text-sm font-bold text-white tracking-wide">
                  {item.name}
                </span>

                {/* My Bet Chip on this item */}
                {myBet > 0 && (
                  <div className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-amber-400 text-red-950 text-[10px] font-black shadow-md">
                    +{myBet}
                  </div>
                )}

                {/* Room Total Bet Indicator */}
                <div className="mt-1">
                  {totalRoomBet > 0 && (
                    <span className="text-[10px] text-amber-300 font-extrabold bg-black/60 px-2 py-0.5 rounded-full">
                      Sới: {totalRoomBet}x
                    </span>
                  )}
                  {myBet === 0 && totalRoomBet === 0 && (
                    <span className="text-[9px] text-white/30">Cược</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* REAL-TIME CHAT & BANTER DRAWER */}
      {isChatOpen && (
        <div className="bg-red-950/92 md:backdrop-blur-md p-2.5 sm:p-4 rounded-3xl border border-amber-500/30 space-y-2.5 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <MessageCircle size={14} />
              <span>Khung Chat Sòng Bài (Thời Gian Thực P2P)</span>
            </div>
            <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Trực tiếp
            </span>
          </div>

          {/* Quick Chat Chips (1-tap banter presets) */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {QUICK_CHAT_PRESETS.map((phrase, idx) => (
              <button
                key={idx}
                onClick={() => handleSendChat(phrase)}
                className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white/90 text-[10px] sm:text-[11px] font-medium whitespace-nowrap border border-white/10 transition-all"
              >
                {phrase}
              </button>
            ))}
          </div>

          {/* Chat Messages Stream */}
          <div className="h-28 sm:h-32 overflow-y-auto space-y-1.5 pr-1 no-scrollbar text-xs">
            {chatMessages.length === 0 ? (
              <div className="text-center py-6 text-white/40 italic text-xs">
                Chưa có tin nhắn nào. Hãy gửi lời chúc Tết hoặc châm chọc nhau nhé! 💬
              </div>
            ) : (
              chatMessages.map(m => (
                <div
                  key={m.id}
                  className={`flex items-start gap-1.5 ${
                    m.isSystem
                      ? 'justify-center text-amber-300/80 text-[10px] italic py-0.5'
                      : m.senderId === me.id
                      ? 'justify-end'
                      : 'justify-start'
                  }`}
                >
                  {!m.isSystem && m.senderId !== me.id && (
                    <span className="text-base flex-shrink-0">{m.senderAvatar}</span>
                  )}
                  <div
                    className={`max-w-[75%] px-2.5 py-1 rounded-2xl text-[11px] leading-tight ${
                      m.isSystem
                        ? 'bg-transparent'
                        : m.senderId === me.id
                        ? 'bg-amber-400 text-red-950 font-medium rounded-br-none shadow'
                        : 'bg-white/15 text-white rounded-bl-none border border-white/10'
                    }`}
                  >
                    {!m.isSystem && m.senderId !== me.id && (
                      <span className="block font-bold text-[9px] text-amber-300 mb-0.5">
                        {m.senderName}
                      </span>
                    )}
                    <span>{m.text}</span>
                  </div>
                </div>
              ))
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Chat Input Box */}
          <form
            onSubmit={e => {
              e.preventDefault();
              handleSendChat(inputChatText);
            }}
            className="flex items-center gap-2 pt-1 border-t border-white/10"
          >
            <input
              type="text"
              value={inputChatText}
              onChange={e => setInputChatText(e.target.value)}
              placeholder="Nhập tin nhắn châm chọc sới bạc..."
              className="flex-1 bg-black/50 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white placeholder-white/40 outline-none focus:border-amber-400 transition-colors"
            />
            <button
              type="submit"
              disabled={!inputChatText.trim()}
              className="p-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-red-950 font-bold disabled:opacity-40 active:scale-95 transition-all shadow"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}

      {/* PLAYERS LEADERBOARD & SPEECH BUBBLES */}
      <div className="bg-black/50 p-3.5 rounded-2xl border border-white/10 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-amber-300 border-b border-white/10 pb-1.5">
          <span className="flex items-center gap-1.5">
            <Trophy size={14} className="text-amber-400" /> Bảng Xếp Hạng & Micro Sòng Bạc ({roomState.players.length} người)
          </span>
          <span className="text-[10px] text-white/50">Đại gia giàu nhất</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {[...roomState.players]
            .sort((a, b) => b.coins - a.coins)
            .map((p, idx) => {
              const isPBanker = p.id === roomState.hostId;
              const isSpeaking = p.id === me.id ? isSpeakingLocal : p.isSpeaking;

              return (
                <div
                  key={p.id}
                  className={`p-2 rounded-xl flex items-center justify-between gap-1.5 text-xs relative transition-all ${
                    isSpeaking
                      ? 'bg-emerald-950/70 border border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.5)] scale-102'
                      : p.id === me.id
                      ? 'bg-amber-500/20 border border-amber-400/40'
                      : 'bg-white/5 border border-white/5'
                  }`}
                >
                  {/* Floating Comic Speech Bubble when Player speaks or chats */}
                  {p.lastChat && (
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-white text-red-950 text-[10px] font-bold px-2 py-0.5 rounded-lg shadow-lg whitespace-nowrap z-30 animate-bounce border border-rose-300 pointer-events-none">
                      {p.lastChat}
                      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-white rotate-45 border-r border-b border-rose-300" />
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-bold text-[10px] text-amber-400">#{idx + 1}</span>
                    
                    {/* Avatar with speaking wave */}
                    <div className="relative flex-shrink-0">
                      <span className="text-base">{p.avatar}</span>
                      {isSpeaking && (
                        <span className="absolute -inset-1 rounded-full border-2 border-emerald-400 animate-ping pointer-events-none" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-semibold text-white truncate text-[11px] block">
                          {p.name}
                        </span>
                        {p.isMicOn && (
                          <Mic size={10} className={isSpeaking ? 'text-emerald-400' : 'text-white/60'} />
                        )}
                      </div>
                      {isPBanker && (
                        <span className="text-[9px] text-amber-300 font-bold flex items-center gap-0.5">
                          <Crown size={9} /> Nhà Cái
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="font-extrabold text-amber-300 flex-shrink-0 text-[11px]">
                    {p.coins}x
                  </span>
                </div>
              );
            })}
        </div>
      </div>

      {/* Quick Reaction Emojis */}
      <div className="flex items-center justify-center gap-2 pt-1">
        <span className="text-[10px] text-white/50 mr-1 font-semibold">Cổ vũ:</span>
        {REACTION_EMOJIS.map(emoji => (
          <button
            key={emoji}
            onClick={() => sendEmoji(emoji)}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 active:scale-125 transition-all flex items-center justify-center text-lg shadow"
          >
            {emoji}
          </button>
        ))}
      </div>

    </div>
  );
};

export default MultiplayerBauCua;
