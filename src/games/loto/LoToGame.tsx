import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  RefreshCw,
  ArrowLeft,
  Copy,
  Check,
  Users,
  Sparkles,
  Trophy,
  Plus,
  LogIn,
  Coins,
  Trash2,
  Ticket,
  Gift,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { soundEffects } from '../tet/soundEffects';
import { DailyCheckInModal } from '../../components/DailyCheckInModal';
import { LoToCage } from './LoToCage';

declare global {
  interface Window {
    Peer?: any;
  }
}

export type LoToCell = number | null;
export type LoToTicket = LoToCell[][]; // 3 rows x 9 cols (5 numbers per row)

const TICKET_PRICE = 100;
const MAX_TICKETS = 2;

interface TicketColorTheme {
  id: string;
  label: string;
  swatch: string;
  cardBg: string;
  cardBorder: string;
  titleText: string;
  blankCell: string;
  numberCell: string;
  calledCell: string;
}

const TICKET_COLORS: TicketColorTheme[] = [
  {
    id: 'pink',
    label: 'Hồng Đào',
    swatch: 'bg-pink-400',
    cardBg: 'from-pink-950/85 via-rose-950/80 to-[#240512]',
    cardBorder: 'border-pink-400/50',
    titleText: 'text-pink-200',
    blankCell: 'bg-pink-900/55 border-pink-400/15',
    numberCell: 'bg-pink-50 text-pink-950 border-pink-200 hover:bg-pink-100',
    calledCell: 'bg-pink-300/30 text-pink-100 border-pink-300/80',
  },
  {
    id: 'yellow',
    label: 'Vàng Mai',
    swatch: 'bg-amber-400',
    cardBg: 'from-amber-950/85 via-yellow-950/75 to-[#241604]',
    cardBorder: 'border-amber-400/55',
    titleText: 'text-amber-200',
    blankCell: 'bg-amber-900/50 border-amber-400/15',
    numberCell: 'bg-amber-50 text-amber-950 border-amber-200 hover:bg-amber-100',
    calledCell: 'bg-amber-300/30 text-amber-100 border-amber-300/80',
  },
  {
    id: 'green',
    label: 'Xanh Lá',
    swatch: 'bg-emerald-400',
    cardBg: 'from-emerald-950/85 via-green-950/80 to-[#062115]',
    cardBorder: 'border-emerald-400/50',
    titleText: 'text-emerald-200',
    blankCell: 'bg-emerald-900/55 border-emerald-400/15',
    numberCell: 'bg-emerald-50 text-emerald-950 border-emerald-200 hover:bg-emerald-100',
    calledCell: 'bg-emerald-300/30 text-emerald-100 border-emerald-300/80',
  },
  {
    id: 'blue',
    label: 'Xanh Dương',
    swatch: 'bg-sky-400',
    cardBg: 'from-sky-950/85 via-blue-950/80 to-[#061828]',
    cardBorder: 'border-sky-400/50',
    titleText: 'text-sky-200',
    blankCell: 'bg-sky-900/55 border-sky-400/15',
    numberCell: 'bg-sky-50 text-sky-950 border-sky-200 hover:bg-sky-100',
    calledCell: 'bg-sky-300/30 text-sky-100 border-sky-300/80',
  },
  {
    id: 'purple',
    label: 'Tím Xuân',
    swatch: 'bg-purple-400',
    cardBg: 'from-purple-950/85 via-fuchsia-950/75 to-[#1c0726]',
    cardBorder: 'border-purple-400/50',
    titleText: 'text-purple-200',
    blankCell: 'bg-purple-900/55 border-purple-400/15',
    numberCell: 'bg-purple-50 text-purple-950 border-purple-200 hover:bg-purple-100',
    calledCell: 'bg-purple-300/30 text-purple-100 border-purple-300/80',
  },
  {
    id: 'orange',
    label: 'Cam Lì Xì',
    swatch: 'bg-orange-400',
    cardBg: 'from-orange-950/85 via-red-950/80 to-[#260d04]',
    cardBorder: 'border-orange-400/50',
    titleText: 'text-orange-200',
    blankCell: 'bg-orange-900/55 border-orange-400/15',
    numberCell: 'bg-orange-50 text-orange-950 border-orange-200 hover:bg-orange-100',
    calledCell: 'bg-orange-300/30 text-orange-100 border-orange-300/80',
  },
];

interface OwnedTicket {
  id: string;
  colorId: string;
  grid: LoToTicket;
  marked: number[];
}

function getTicketTheme(colorId: string): TicketColorTheme {
  return TICKET_COLORS.find((c) => c.id === colorId) || TICKET_COLORS[1];
}

interface LoToRoomState {
  roomCode: string;
  called: number[];
  lastNumber: number | null;
  isSpinning?: boolean;
  players: { id: string; name: string; avatar: string }[];
  winner: { name: string; rowIndex: number; ticketColor?: string } | null;
}

const AVATARS = ['👨', '👩', '🦁', '🐱', '🐼', '🦊', '🐰', '🐸', '🐯', '🦄'];

const FUN_CALLS: Record<number, string> = {
  1: 'Số 1 — Nhất tâm đoàn viên, cả nhà vui vẻ!',
  2: 'Số 2 — Song hỷ lâm môn!',
  3: 'Số 3 — Ba tài lộc vượng!',
  4: 'Số 4 — Tứ quý bình an!',
  5: 'Số 5 — Ngũ phúc đầy nhà!',
  6: 'Số 6 — Lục lộc phát tài!',
  7: 'Số 7 — Thất tinh chiếu mệnh!',
  8: 'Số 8 — Phát tài phát lộc!',
  9: 'Số 9 — Cửu đỉnh trường tồn!',
  10: 'Số 10 — Mười phân vẹn mười!',
  11: 'Số 11 — Hai cây trúc xuân!',
  12: 'Số 12 — Mười hai con giáp đón xuân!',
  15: 'Số 15 — Trăng rằm sáng tỏ!',
  16: 'Số 16 — Trăng rằm tròn trịa!',
  18: 'Số 18 — Tuổi xuân phơi phới!',
  20: 'Số 20 — Đôi mươi rạng rỡ!',
  22: 'Số 22 — Đôi thiên nga đẹp đôi!',
  24: 'Số 24 — Hai bốn giờ may mắn!',
  27: 'Số 27 — Xuân Đinh Mùi 2027!',
  30: 'Số 30 — Ba mươi Tết sum vầy!',
  33: 'Số 33 — Mùa xuân rực rỡ!',
  36: 'Số 36 — Vạn sự hanh thông!',
  38: 'Số 38 — Ông Địa phát tài!',
  39: 'Số 39 — Thần Tài nhỏ ghé thăm!',
  40: 'Số 40 — Bốn mươi sung túc!',
  45: 'Số 45 — Cờ bay phấp phới!',
  50: 'Số 50 — Năm mươi đại cát!',
  55: 'Số 55 — Đôi năm may mắn!',
  60: 'Số 60 — Sáu mươi trọn vẹn cả bộ!',
};

interface VoicePreset {
  id: string;
  label: string;
  rate: number;
  pitch: number;
}

const VOICE_PRESETS: VoicePreset[] = [
  { id: 'co-tu', label: '🎪 Cô Tư Hội Chợ', rate: 0.92, pitch: 1.18 },
  { id: 'chu-ba', label: '🎩 Chú Ba Trầm Ấm', rate: 0.88, pitch: 0.84 },
  { id: 'mc', label: '🎙️ Chuẩn MC', rate: 0.98, pitch: 1.0 },
  { id: 'fast', label: '⚡ Siêu Tốc', rate: 1.22, pitch: 1.08 },
];

function getCallText(n: number): string {
  return FUN_CALLS[n] || `Con số ${n}, số ${n}!`;
}

// Try playing pre-generated Hoài My MP3 (works identically on Chrome, Safari, iPhone, Android, Edge)
// and seamlessly fall back to browser speechSynthesis if the MP3 isn't generated yet.
let activeCallAudio: HTMLAudioElement | null = null;

function playLoToCall(
  num: number,
  enabled: boolean,
  preset: VoicePreset = VOICE_PRESETS[0],
  voiceURI?: string
) {
  if (!enabled || typeof window === 'undefined') return;
  const text = getCallText(num);

  try {
    if (activeCallAudio) {
      activeCallAudio.pause();
      activeCallAudio = null;
    }
    const audio = new Audio(`./loto-voice/${num}.mp3`);
    audio.playbackRate = preset.rate;
    activeCallAudio = audio;
    audio.play().catch(() => {
      // Fallback to browser TTS if MP3 file hasn't been generated yet
      speakVietnamese(text, enabled, preset, voiceURI);
    });
  } catch {
    speakVietnamese(text, enabled, preset, voiceURI);
  }
}

function speakVietnamese(
  text: string,
  enabled: boolean,
  preset: VoicePreset = VOICE_PRESETS[0],
  voiceURI?: string
) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'vi-VN';
    u.rate = preset.rate;
    u.pitch = preset.pitch;

    const voices = window.speechSynthesis.getVoices();
    const chosen =
      (voiceURI && voices.find((v) => v.voiceURI === voiceURI)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('vi') && /hoaimy|hoài my/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('vi') && /google|linh|namminh/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (chosen) u.voice = chosen;

    window.speechSynthesis.speak(u);
  } catch {
    // ignore speech errors
  }
}

const MAX_NUMBER = 60;

interface ChalkStyle {
  id: string;
  label: string;
  swatch: string;
  markClass: string;
  symbol: string;
}

const CHALK_STYLES: ChalkStyle[] = [
  {
    id: 'red',
    label: 'Phấn Đỏ',
    swatch: 'bg-red-500',
    markClass: 'bg-red-500/85 text-white border-red-200 ring-2 ring-red-300/60',
    symbol: '✕',
  },
  {
    id: 'blue',
    label: 'Phấn Xanh',
    swatch: 'bg-blue-500',
    markClass: 'bg-blue-500/85 text-white border-blue-200 ring-2 ring-blue-300/60',
    symbol: '✕',
  },
  {
    id: 'gold',
    label: 'Phấn Vàng',
    swatch: 'bg-amber-400',
    markClass: 'bg-amber-400/90 text-red-950 border-yellow-100 ring-2 ring-yellow-200/70',
    symbol: '✕',
  },
  {
    id: 'bean',
    label: 'Hạt Đậu',
    swatch: 'bg-amber-800',
    markClass: 'bg-amber-900/90 text-amber-100 border-amber-400/80 ring-2 ring-amber-300/50',
    symbol: '●',
  },
];

function generateTicket(excludeNumbers: Set<number> = new Set()): LoToTicket {
  // Classic Vietnamese Lô Tô tens-digit columns (1–60):
  // Col 0: 1–9 (9 số)  — NO 10 in first column!
  // Col 1: 10–19 (10 số)
  // Col 2: 20–29 (10 số)
  // Col 3: 30–39 (10 số)
  // Col 4: 40–49 (10 số)
  // Col 5: 50–60 (11 số)
  // Total = 9 + 10 + 10 + 10 + 10 + 11 = 60 numbers.
  // Each ticket = 6 rows x 6 cols, EVERY row has EXACTLY 5 numbers + 1 blank cell (30 numbers/ticket).
  // Ticket #1 takes 5 from col 0 (1–9) and 5 from col 5 (50–60).
  // Ticket #2 gets the remaining 4 from col 0 (1–9) and 6 from col 5 (50–60)!
  // Result: Ticket #1 + Ticket #2 = EXACTLY all 60 numbers (zero missing, zero duplicates)!
  const colRanges: [number, number][] = [
    [1, 9],
    [10, 19],
    [20, 29],
    [30, 39],
    [40, 49],
    [50, 60],
  ];

  const ROWS = 6;
  const COLS = 6;
  const grid: LoToTicket = Array.from({ length: ROWS }, () => Array(COLS).fill(null));

  const isSecondTicket = excludeNumbers.size > 0;
  // Numbers needed per column so EVERY ticket totals 30 numbers (6 rows * 5 numbers)
  const colNeeds = isSecondTicket ? [4, 5, 5, 5, 5, 6] : [5, 5, 5, 5, 5, 5];

  // Assign blank positions: exactly 1 blank per row, matching (ROWS - colNeeds[c]) blanks per column
  const blankColForRow: number[] = [];
  for (let c = 0; c < COLS; c++) {
    const blanks = ROWS - colNeeds[c];
    for (let k = 0; k < blanks; k++) {
      blankColForRow.push(c);
    }
  }
  blankColForRow.sort(() => Math.random() - 0.5);

  for (let c = 0; c < COLS; c++) {
    const need = colNeeds[c];
    const [min, max] = colRanges[c];
    const available: number[] = [];
    const fallback: number[] = [];
    for (let n = min; n <= max; n++) {
      if (excludeNumbers.has(n)) fallback.push(n);
      else available.push(n);
    }
    available.sort(() => Math.random() - 0.5);
    fallback.sort(() => Math.random() - 0.5);
    const chosen = [...available, ...fallback].slice(0, need).sort((a, b) => a - b);

    let idx = 0;
    for (let r = 0; r < ROWS; r++) {
      if (blankColForRow[r] === c) {
        grid[r][c] = null;
      } else {
        grid[r][c] = chosen[idx++];
      }
    }
  }

  return grid;
}

function genCode(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

interface LoToGameProps {
  initialRoomMode?: boolean;
  onBack?: () => void;
}

export const LoToGame: React.FC<LoToGameProps> = ({ initialRoomMode = false, onBack }) => {
  const { player: authPlayer, updateCoins, hasCheckedInToday, nextCheckInReward, signInWithGoogle } = useAuth();
  const [checkInOpen, setCheckInOpen] = useState(false);

  // Room vs Solo
  const [showRoomLobby, setShowRoomLobby] = useState(initialRoomMode);
  const [roomMode, setRoomMode] = useState<'solo' | 'create' | 'join'>(
    initialRoomMode ? 'create' : 'create'
  );
  const [inOnlineRoom, setInOnlineRoom] = useState(false);
  const [isHost, setIsHost] = useState(true);
  const [roomCode, setRoomCode] = useState(genCode);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [playerName, setPlayerName] = useState(() =>
    !authPlayer.isGuest ? authPlayer.displayName : localStorage.getItem('player_nickname') || 'Người Chơi'
  );
  const [avatar, setAvatar] = useState('👨');
  const [copied, setCopied] = useState(false);
  const [connStatus, setConnStatus] = useState('');

  // Game state
  const [called, setCalled] = useState<number[]>([]);
  const [lastNumber, setLastNumber] = useState<number | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [intervalSec, setIntervalSec] = useState(4);
  const [voiceOn, setVoiceOn] = useState(true);
  const [voicePresetId, setVoicePresetId] = useState<string>('co-tu');
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [selectedColorId, setSelectedColorId] = useState<string>('pink');

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const vi = window.speechSynthesis
        .getVoices()
        .filter((v) => v.lang.toLowerCase().startsWith('vi'));
      setAvailableVoices(vi);
      const hoaiMy = vi.find((v) => /hoaimy|hoài my/i.test(v.name));
      if (hoaiMy) {
        setSelectedVoiceURI((curr) => curr || hoaiMy.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  const currentVoicePreset =
    VOICE_PRESETS.find((v) => v.id === voicePresetId) || VOICE_PRESETS[0];
  const [chalkId, setChalkId] = useState<string>('red');
  const [tickets, setTickets] = useState<OwnedTicket[]>([]);
  const [roomPlayers, setRoomPlayers] = useState<{ id: string; name: string; avatar: string }[]>([]);
  const [winner, setWinner] = useState<{ name: string; rowIndex: number; ticketColor?: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const peerRef = useRef<any>(null);
  const connsRef = useRef<any[]>([]);
  const hostConnRef = useRef<any>(null);
  const calledRef = useRef<number[]>(called);
  const autoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    calledRef.current = called;
  }, [called]);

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
    return () => {
      cleanupPeer();
      if (autoTimerRef.current) window.clearInterval(autoTimerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const broadcastState = (next: LoToRoomState) => {
    connsRef.current.forEach((c) => {
      if (c.open) c.send({ type: 'LOTO_STATE', state: next });
    });
  };

  const drawNextNumber = () => {
    if (winner || isSpinning) {
      if (winner) setAutoPlay(false);
      return;
    }
    const current = calledRef.current;
    if (current.length >= MAX_NUMBER) {
      setAutoPlay(false);
      return;
    }
    const calledSet = new Set(current);
    const remaining: number[] = [];
    for (let n = 1; n <= MAX_NUMBER; n++) {
      if (!calledSet.has(n)) remaining.push(n);
    }
    const pick = remaining[Math.floor(Math.random() * remaining.length)];

    // Start spinning the lồng cầu (sync live to all players in room!)
    setIsSpinning(true);
    soundEffects.playDiceShake(1500);
    if (inOnlineRoom && isHost) {
      broadcastState({
        roomCode,
        called: current,
        lastNumber,
        isSpinning: true,
        players: roomPlayers,
        winner,
      });
    }

    window.setTimeout(() => {
      const nextCalled = [...calledRef.current, pick];
      setIsSpinning(false);
      setCalled(nextCalled);
      setLastNumber(pick);
      soundEffects.playOpenBowl();
      playLoToCall(pick, voiceOn, currentVoicePreset, selectedVoiceURI);

      if (inOnlineRoom && isHost) {
        broadcastState({
          roomCode,
          called: nextCalled,
          lastNumber: pick,
          isSpinning: false,
          players: roomPlayers,
          winner,
        });
      }
    }, 1500);
  };

  // Auto draw timer
  useEffect(() => {
    if (autoTimerRef.current) {
      window.clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (autoPlay && (!inOnlineRoom || isHost) && !winner) {
      autoTimerRef.current = window.setInterval(drawNextNumber, intervalSec * 1000);
    }
    return () => {
      if (autoTimerRef.current) window.clearInterval(autoTimerRef.current);
    };
  }, [autoPlay, intervalSec, inOnlineRoom, isHost, winner, voiceOn, roomPlayers]);

  const winningTicketInfo = useMemo(() => {
    const calledSet = new Set(called);
    for (const t of tickets) {
      const markedSet = new Set(t.marked);
      for (let r = 0; r < t.grid.length; r++) {
        const nums = t.grid[r].filter((v): v is number => v !== null);
        if (nums.length > 0 && nums.every((n) => calledSet.has(n) && markedSet.has(n))) {
          return { ticketId: t.id, colorId: t.colorId, rowIndex: r };
        }
      }
    }
    return null;
  }, [tickets, called]);

  const handleBuyTicket = () => {
    setErrorMsg(null);
    if (tickets.length >= MAX_TICKETS) {
      setErrorMsg(`Mỗi người chỉ được mua tối đa ${MAX_TICKETS} vé!`);
      return;
    }
    if (called.length > 0) {
      setErrorMsg('Ván đã bắt đầu kêu số — hãy đợi ván mới để mua vé nhé!');
      return;
    }
    if (authPlayer.coins < TICKET_PRICE) {
      if (authPlayer.isGuest) {
        setErrorMsg('Không đủ 100 xu! Chế độ Khách có 500 xu — F5 để chơi lại hoặc đăng nhập Google nhận 10.000 xu.');
      } else {
        setErrorMsg('Không đủ 100 xu! Hãy điểm danh nhận thưởng mỗi ngày nhé.');
      }
      return;
    }

    soundEffects.playCoin();
    updateCoins(-TICKET_PRICE);
    const existingNums = new Set<number>();
    tickets.forEach((t) =>
      t.grid.forEach((row) =>
        row.forEach((cell) => {
          if (cell !== null) existingNums.add(cell);
        })
      )
    );
    const newTicket: OwnedTicket = {
      id: `tk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      colorId: selectedColorId,
      grid: generateTicket(existingNums),
      marked: [],
    };
    setTickets((prev) => [...prev, newTicket]);
  };

  const handleRefundTicket = (ticketId: string) => {
    if (called.length > 0) return;
    soundEffects.playCoin();
    updateCoins(TICKET_PRICE);
    setTickets((prev) => prev.filter((t) => t.id !== ticketId));
  };

  const handleChangeTicketColor = (ticketId: string, newColorId: string) => {
    soundEffects.play('click');
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, colorId: newColorId } : t)));
  };

  const handleToggleMark = (ticketId: string, num: number) => {
    soundEffects.play('click');
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== ticketId) return t;
        const has = t.marked.includes(num);
        return {
          ...t,
          marked: has ? t.marked.filter((n) => n !== num) : [...t.marked, num],
        };
      })
    );
  };

  const handleClaimKinh = () => {
    setErrorMsg(null);
    if (!winningTicketInfo) {
      // Check if player marked a full row that includes uncalled numbers (playful real-life check!)
      const calledSet = new Set(called);
      for (const t of tickets) {
        const markedSet = new Set(t.marked);
        for (let r = 0; r < t.grid.length; r++) {
          const nums = t.grid[r].filter((v): v is number => v !== null);
          if (nums.length > 0 && nums.every((n) => markedSet.has(n))) {
            const wrong = nums.filter((n) => !calledSet.has(n));
            if (wrong.length > 0) {
              setErrorMsg(`Khoan đã! Số ${wrong.join(', ')} chưa được kêu đâu nha 😄`);
              return;
            }
          }
        }
      }
      setErrorMsg('Chưa đủ 1 hàng ngang (5 số đã kêu & tự đánh dấu) — dò kỹ lại nha!');
      return;
    }

    const theme = getTicketTheme(winningTicketInfo.colorId);
    const winInfo = {
      name: playerName.trim() || 'Bạn',
      rowIndex: winningTicketInfo.rowIndex,
      ticketColor: theme.label,
    };
    setWinner(winInfo);
    setAutoPlay(false);
    soundEffects.playWin();
    speakVietnamese(`Chúc mừng ${winInfo.name} trúng vé màu ${theme.label} đã Kinh rồi!`, voiceOn);

    // Prize payout to winner's wallet
    const prize = TICKET_PRICE * 3;
    updateCoins(prize);

    if (inOnlineRoom) {
      if (isHost) {
        broadcastState({
          roomCode,
          called,
          lastNumber,
          players: roomPlayers,
          winner: winInfo,
        });
      } else {
        hostConnRef.current?.send({ type: 'CLAIM_KINH', winner: winInfo });
      }
    }
  };

  const handleNewRound = () => {
    setAutoPlay(false);
    setCalled([]);
    setLastNumber(null);
    setWinner(null);
    setErrorMsg(null);
    // Keep current ticket count & colors? Better clear so players buy fresh tickets for the new round!
    setTickets([]);

    if (inOnlineRoom && isHost) {
      broadcastState({
        roomCode,
        called: [],
        lastNumber: null,
        players: roomPlayers,
        winner: null,
      });
    }
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;
    localStorage.setItem('player_nickname', playerName.trim());

    const host = { id: `lt_host_${Date.now()}`, name: playerName.trim(), avatar };
    setRoomPlayers([host]);
    setIsHost(true);
    setInOnlineRoom(true);
    setCalled([]);
    setLastNumber(null);
    setWinner(null);
    setTickets([]);
    setConnStatus('Đang mở phòng Lô Tô...');

    if (typeof window !== 'undefined' && window.Peer) {
      cleanupPeer();
      const peer = new window.Peer(`tet-room-loto-${roomCode.toLowerCase()}`, {
        config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
      });
      peerRef.current = peer;

      peer.on('open', () => setConnStatus(`Phòng sẵn sàng • Mã: ${roomCode}`));
      peer.on('connection', (conn: any) => {
        connsRef.current.push(conn);
        conn.on('data', (msg: any) => {
          if (msg?.type === 'JOIN' && msg.player) {
            setRoomPlayers((prev) => {
              if (prev.some((p) => p.id === msg.player.id)) return prev;
              const next = [...prev, msg.player];
              conn.send({
                type: 'LOTO_STATE',
                state: { roomCode, called: calledRef.current, lastNumber, players: next, winner },
              });
              broadcastState({ roomCode, called: calledRef.current, lastNumber, players: next, winner });
              return next;
            });
          } else if (msg?.type === 'CLAIM_KINH' && msg.winner) {
            setWinner(msg.winner);
            setAutoPlay(false);
            soundEffects.playWin();
            speakVietnamese(`Chúc mừng ${msg.winner.name} đã Kinh rồi!`, voiceOn);
            broadcastState({
              roomCode,
              called: calledRef.current,
              lastNumber,
              players: roomPlayers,
              winner: msg.winner,
            });
          }
        });
        conn.on('close', () => {
          connsRef.current = connsRef.current.filter((c) => c !== conn);
        });
      });
      peer.on('error', () => setConnStatus('Lỗi kết nối P2P'));
    }
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const code = roomCodeInput.trim().toUpperCase();
    if (!playerName.trim() || !code) return;
    localStorage.setItem('player_nickname', playerName.trim());

    const me = { id: `lt_p_${Date.now()}_${Math.floor(Math.random() * 999)}`, name: playerName.trim(), avatar };
    setRoomCode(code);
    setIsHost(false);
    setInOnlineRoom(true);
    setCalled([]);
    setLastNumber(null);
    setWinner(null);
    setTickets([]);
    setConnStatus(`Đang vào phòng ${code}...`);

    if (typeof window !== 'undefined' && window.Peer) {
      cleanupPeer();
      const peer = new window.Peer({
        config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
      });
      peerRef.current = peer;

      peer.on('open', () => {
        const conn = peer.connect(`tet-room-loto-${code.toLowerCase()}`);
        hostConnRef.current = conn;
        conn.on('open', () => {
          setConnStatus(`Đã vào phòng ${code}`);
          conn.send({ type: 'JOIN', player: me });
        });
        conn.on('data', (msg: any) => {
          if (msg?.type === 'LOTO_STATE' && msg.state) {
            const st: LoToRoomState = msg.state;
            setRoomPlayers(st.players || []);
            setWinner(st.winner || null);
            setIsSpinning(Boolean(st.isSpinning));
            if (st.isSpinning) {
              soundEffects.playDiceShake(1500);
            } else if (st.lastNumber && st.lastNumber !== calledRef.current[calledRef.current.length - 1]) {
              soundEffects.playOpenBowl();
              playLoToCall(st.lastNumber, voiceOn, currentVoicePreset, selectedVoiceURI);
            }
            setCalled(st.called || []);
            setLastNumber(st.lastNumber ?? null);
          }
        });
        conn.on('error', () => setConnStatus('Không tìm thấy phòng'));
      });
    }
  };

  const calledSet = useMemo(() => new Set(called), [called]);

  // If in Room Lobby mode and hasn't created/joined yet -> show Room Lobby
  if (showRoomLobby && !inOnlineRoom) {
    return (
      <div className="max-w-xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              if (initialRoomMode && onBack) {
                onBack();
              } else {
                setShowRoomLobby(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold border border-white/15"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            {initialRoomMode && onBack ? 'Chọn game khác' : 'Về chế độ tự chơi'}
          </button>
          <span className="text-xs font-bold text-amber-300">🎟️ Phòng Lô Tô</span>
        </div>

        <div className="rounded-3xl border border-amber-400/30 bg-black/45 backdrop-blur-xl p-5 space-y-4 shadow-2xl">
          <div className="grid grid-cols-2 gap-1 bg-black/40 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setRoomMode('create')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 ${roomMode === 'create' ? 'bg-amber-400 text-red-950' : 'text-white/70'
                }`}
            >
              <Plus className="w-3.5 h-3.5" /> Mở phòng (Kêu số)
            </button>
            <button
              onClick={() => setRoomMode('join')}
              className={`py-2 rounded-lg flex items-center justify-center gap-1 ${roomMode === 'join' ? 'bg-amber-400 text-red-950' : 'text-white/70'
                }`}
            >
              <LogIn className="w-3.5 h-3.5" /> Vào phòng (Dò vé)
            </button>
          </div>

          <form onSubmit={roomMode === 'create' ? handleCreateRoom : handleJoinRoom} className="space-y-3">
            <div>
              <label className="text-xs font-bold text-amber-200 block mb-1">Tên của bạn</label>
              <input
                required
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/45 border border-amber-400/35 text-sm text-white outline-none"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setAvatar(av)}
                  className={`w-9 h-9 rounded-xl text-lg shrink-0 border ${avatar === av ? 'bg-amber-400/30 border-amber-300' : 'bg-white/5 border-white/10'
                    }`}
                >
                  {av}
                </button>
              ))}
            </div>

            {roomMode === 'create' ? (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-amber-200/75">Mã phòng Lô Tô</p>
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
                placeholder="Nhập mã phòng (VD: AB12CD)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/45 border border-amber-400/35 text-sm font-black tracking-widest text-yellow-300 uppercase outline-none"
              />
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-sm shadow-lg"
            >
              {roomMode === 'create' ? 'Tạo phòng Lô Tô ngay' : 'Tham gia dò vé'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-3xl mx-auto space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-red-950/60 backdrop-blur-md p-3.5 rounded-2xl border border-amber-500/30">
        <div className="flex items-center gap-2">
          {inOnlineRoom && (
            <button
              onClick={() => {
                cleanupPeer();
                setInOnlineRoom(false);
                if (onBack) onBack();
              }}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20"
              title="Rời phòng"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300" />
            </button>
          )}
          <div>
            <h2 className="text-sm sm:text-base font-black text-amber-200 flex items-center gap-1.5">
              🎟️ Kêu Lô Tô Đầu Xuân
              {inOnlineRoom && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  {roomCode}
                </span>
              )}
              {inOnlineRoom && isHost && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/25 text-yellow-200 border border-amber-300/40">
                  🎩 Nhà Cái
                </span>
              )}
            </h2>
            <p className="text-[11px] text-white/60">
              {inOnlineRoom
                ? `${connStatus} • ${roomPlayers.length} người`
                : 'Đọc số tự động giọng Việt • Bộ 60 số (1–60)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {!inOnlineRoom && (
            <button
              onClick={() => {
                soundEffects.play('click');
                setAutoPlay(false);
                setShowRoomLobby(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 active:scale-95 transition-all"
              title="Tạo hoặc vào phòng chơi chung nhiều người"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Chơi chung</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-300 font-extrabold text-xs">
            <Coins className="w-3.5 h-3.5" />
            <span>{authPlayer.coins.toLocaleString('vi-VN')} xu</span>
          </div>

          <button
            onClick={() => setVoiceOn((v) => !v)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border ${voiceOn
              ? 'bg-amber-400/20 border-amber-400/40 text-amber-200'
              : 'bg-white/5 border-white/15 text-white/50'
              }`}
          >
            {voiceOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{voiceOn ? 'Giọng đọc Bật' : 'Tắt giọng'}</span>
          </button>

          {inOnlineRoom && (
            <button
              onClick={() => {
                navigator.clipboard.writeText(roomCode);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 text-xs font-bold"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden xs:inline">Mã</span>
            </button>
          )}
        </div>
      </div>

      {/* Winner Banner */}
      {winner && (
        <div className="p-4 rounded-3xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-red-950 text-center shadow-2xl animate-fadeIn space-y-1">
          <div className="flex items-center justify-center gap-2 text-xl sm:text-2xl font-black">
            <Trophy className="w-6 h-6" />
            <span>KINH RỒI!!! 🎉</span>
          </div>
          <p className="text-sm font-bold">
            Chúc mừng <strong>{winner.name}</strong> đã chiến thắng
            {winner.ticketColor ? ` (vé màu ${winner.ticketColor}, hàng ${winner.rowIndex + 1})` : ` (hàng ${winner.rowIndex + 1})`}!
          </p>
        </div>
      )}

      {/* Announcer Spinning Lồng Cầu Card */}
      <div className="rounded-3xl border-2 border-amber-500/40 bg-gradient-to-b from-[#4a0610] via-[#2a0309] to-[#160104] p-5 sm:p-6 shadow-2xl text-center space-y-4">
        <LoToCage
          lastNumber={lastNumber}
          isSpinning={isSpinning}
          calledCount={called.length}
          maxNumber={MAX_NUMBER}
          callText={lastNumber ? getCallText(lastNumber) : 'Sẵn sàng quay lồng cầu số đầu tiên!'}
        />

        {/* Announcer Controls (Solo or Nhà Cái) */}
        {(!inOnlineRoom || isHost) ? (
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              onClick={drawNextNumber}
              disabled={called.length >= MAX_NUMBER || !!winner || isSpinning}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-sm shadow-lg hover:brightness-110 active:scale-95 disabled:opacity-40"
            >
              <Sparkles className="w-4 h-4" />
              {isSpinning ? 'Đang quay...' : '🎡 Quay Lồng Cầu'}
            </button>

            <button
              onClick={() => setAutoPlay((a) => !a)}
              disabled={called.length >= MAX_NUMBER || !!winner}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-bold text-xs border transition-all disabled:opacity-40 ${autoPlay
                ? 'bg-rose-600 text-white border-rose-400'
                : 'bg-white/10 hover:bg-white/20 text-amber-200 border-amber-400/30'
                }`}
            >
              {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {autoPlay ? 'Dừng tự động' : `Tự quay (${intervalSec}s)`}
            </button>

            <select
              value={intervalSec}
              onChange={(e) => setIntervalSec(Number(e.target.value))}
              className="px-2.5 py-2 rounded-full bg-black/50 border border-white/15 text-xs text-amber-200 font-bold outline-none"
            >
              <option value={3}>3 giây</option>
              <option value={4}>4 giây</option>
              <option value={6}>6 giây</option>
              <option value={8}>8 giây</option>
            </select>

            <button
              onClick={handleNewRound}
              className="inline-flex items-center gap-1 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white/85 text-xs font-bold border border-white/15"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Ván mới
            </button>
          </div>
        ) : (
          <p className="text-xs font-semibold text-emerald-200/80">
            🎩 Chờ Nhà Cái quay lồng cầu và lắng nghe số được kêu...
          </p>
        )}

        {/* Voice Style Selector */}
        {voiceOn && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 border-t border-white/10">
            <select
              value={voicePresetId}
              onChange={(e) => {
                setVoicePresetId(e.target.value);
                const preset = VOICE_PRESETS.find((v) => v.id === e.target.value) || VOICE_PRESETS[0];
                speakVietnamese('Bà con ơi chuẩn bị dò vé nha!', true, preset, selectedVoiceURI);
              }}
              className="px-2.5 py-1.5 rounded-full bg-black/50 border border-amber-400/30 text-[11px] text-amber-200 font-bold outline-none"
              title="Chọn kiểu giọng rao Lô Tô"
            >
              {VOICE_PRESETS.map((vp) => (
                <option key={vp.id} value={vp.id}>
                  {vp.label}
                </option>
              ))}
            </select>

            {availableVoices.length > 1 && (
              <select
                value={selectedVoiceURI}
                onChange={(e) => {
                  setSelectedVoiceURI(e.target.value);
                  speakVietnamese('Xin chào cả nhà, chúc mừng năm mới!', true, currentVoicePreset, e.target.value);
                }}
                className="px-2.5 py-1.5 rounded-full bg-black/50 border border-white/15 text-[11px] text-white/85 font-semibold outline-none max-w-[170px]"
                title="Chọn giọng đọc tiếng Việt có sẵn trên máy"
              >
                <option value="">Giọng tự động (Tốt nhất)</option>
                {availableVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name.replace(/Microsoft |Google |Online \(Natural\) - /g, '')}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() =>
                speakVietnamese(
                  lastNumber ? getCallText(lastNumber) : 'Số 27 — Xuân Đinh Mùi 2027!',
                  true,
                  currentVoicePreset,
                  selectedVoiceURI
                )
              }
              className="px-2.5 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-[11px] font-bold text-amber-200"
            >
              🔊 Nghe thử
            </button>
          </div>
        )}

        {/* Recent called numbers */}
        {called.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5 pt-2 border-t border-white/10">
            {[...called]
              .reverse()
              .slice(0, 12)
              .map((num, idx) => (
                <span
                  key={num}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black border ${idx === 0
                    ? 'bg-amber-400 text-red-950 border-yellow-100 scale-110 shadow'
                    : 'bg-white/10 text-amber-100 border-white/15'
                    }`}
                >
                  {num}
                </span>
              ))}
          </div>
        )}
      </div>

      {/* Ticket Shop (Max 2 tickets, independent colors) — hidden for Nhà Cái in room mode & once calling starts */}
      {!(inOnlineRoom && isHost) && called.length === 0 && (
        <div className="rounded-3xl border border-amber-400/35 bg-black/45 backdrop-blur-md p-4 sm:p-5 shadow-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Ticket className="w-4 h-4 text-amber-300" />
              <h3 className="text-sm font-black text-amber-200">
                Quầy Mua Vé ({tickets.length}/{MAX_TICKETS} vé)
              </h3>
            </div>
            <span className="text-[11px] font-bold text-yellow-300">
              {TICKET_PRICE} xu / vé • Trúng KINH +{TICKET_PRICE * 3} xu
            </span>
          </div>

          {/* Color Swatches */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-white/65 font-semibold">Chọn màu vé:</span>
            {TICKET_COLORS.map((c) => {
              const active = selectedColorId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    soundEffects.play('click');
                    setSelectedColorId(c.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all active:scale-95 ${active
                    ? 'bg-white/20 border-white text-white ring-2 ring-amber-400/70'
                    : 'bg-white/5 border-white/15 text-white/75 hover:bg-white/10'
                    }`}
                >
                  <span className={`w-3 h-3 rounded-full ${c.swatch} border border-white/50`} />
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              onClick={handleBuyTicket}
              disabled={tickets.length >= MAX_TICKETS || called.length > 0 || authPlayer.coins < TICKET_PRICE}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-xs sm:text-sm shadow-lg hover:brightness-110 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              {tickets.length >= MAX_TICKETS
                ? 'Đã đủ tối đa 2 vé'
                : called.length > 0
                  ? 'Đang quay số (chờ ván mới)'
                  : `Mua vé ${getTicketTheme(selectedColorId).label} (${TICKET_PRICE} xu)`}
            </button>

            {authPlayer.coins < TICKET_PRICE && tickets.length === 0 && (
              authPlayer.isGuest ? (
                <button
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-gray-900 text-[11px] font-bold shadow"
                >
                  <LogIn className="w-3 h-3 text-red-600" />
                  Đăng nhập Google nhận 10k xu
                </button>
              ) : !hasCheckedInToday ? (
                <button
                  onClick={() => setCheckInOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-400 text-red-950 text-[11px] font-black"
                >
                  <Gift className="w-3 h-3" />
                  Điểm danh +{nextCheckInReward} xu
                </button>
              ) : null
            )}
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-300 font-semibold">{errorMsg}</p>
          )}
        </div>
      )}

      {/* Nhà Cái Master Board (1–60) in online room mode, OR Player Owned Tickets */}
      {inOnlineRoom && isHost ? (
        <div className="rounded-3xl border border-amber-400/35 bg-black/45 backdrop-blur-md p-4 sm:p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-amber-200">
              🎩 Bảng Số Nhà Cái (1–60)
            </h3>
            <span className="text-[11px] font-bold text-emerald-300">
              Đã ra {called.length} / {MAX_NUMBER}
            </span>
          </div>
          <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
            {Array.from({ length: MAX_NUMBER }, (_, i) => i + 1).map((num) => {
              const hit = calledSet.has(num);
              const isLast = num === lastNumber;
              return (
                <div
                  key={num}
                  className={`h-8 sm:h-9 rounded-lg flex items-center justify-center text-[11px] sm:text-xs font-black border transition-all ${isLast
                      ? 'bg-yellow-300 text-red-950 border-white scale-110 shadow-md z-10'
                      : hit
                        ? 'bg-emerald-500/80 text-emerald-950 border-emerald-300'
                        : 'bg-white/5 text-white/35 border-white/10'
                    }`}
                >
                  {num}
                </div>
              );
            })}
          </div>
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-amber-400/30 bg-white/[0.03] p-8 text-center space-y-1">
          <p className="text-3xl">🎟️</p>
          <p className="text-sm font-bold text-amber-200">Bạn chưa mua vé nào!</p>
          <p className="text-xs text-white/55">
            Chọn màu vé ở quầy bên trên và mua tối đa <strong>2 vé</strong> (có thể chọn khác màu nhau) trước khi bắt đầu kêu số.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Player Chalk / Marker Selector */}
          <div className="flex flex-wrap items-center justify-center gap-2 bg-black/40 border border-white/10 rounded-2xl px-3 py-2">
            <span className="text-[11px] font-bold text-amber-200">🖍️ Cục phấn của bạn:</span>
            {CHALK_STYLES.map((cs) => (
              <button
                key={cs.id}
                type="button"
                onClick={() => {
                  soundEffects.play('click');
                  setChalkId(cs.id);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all active:scale-95 ${chalkId === cs.id
                    ? 'bg-white/20 border-white text-white ring-1 ring-amber-300'
                    : 'bg-white/5 border-white/10 text-white/65 hover:bg-white/10'
                  }`}
              >
                <span className={`w-3 h-3 rounded-full ${cs.swatch} border border-white/60`} />
                <span>{cs.label}</span>
              </button>
            ))}
          </div>

          {tickets.map((t, tIdx) => {
            const theme = getTicketTheme(t.colorId);
            const activeChalk = CHALK_STYLES.find((c) => c.id === chalkId) || CHALK_STYLES[0];
            const markedSet = new Set(t.marked);

            return (
              <div
                key={t.id}
                className={`rounded-3xl border-2 ${theme.cardBorder} bg-gradient-to-b ${theme.cardBg} p-4 sm:p-5 shadow-xl space-y-3`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`w-3.5 h-3.5 rounded-full ${theme.swatch} border border-white/60`} />
                    <h3 className={`text-sm font-black ${theme.titleText}`}>
                      Vé #{tIdx + 1} • {theme.label}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Quick color switch per ticket */}
                    {TICKET_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleChangeTicketColor(t.id, c.id)}
                        className={`w-4 h-4 rounded-full ${c.swatch} border ${c.id === t.colorId ? 'border-white scale-125' : 'border-white/30 opacity-60 hover:opacity-100'
                          } transition-all`}
                        title={`Đổi sang màu ${c.label}`}
                      />
                    ))}

                    {called.length === 0 && (
                      <button
                        onClick={() => handleRefundTicket(t.id)}
                        className="ml-2 p-1.5 rounded-full bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-400/30"
                        title="Trả vé (hoàn 100 xu)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <div className="w-full space-y-1">
                    {t.grid.map((row, rIdx) => (
                      <div
                        key={rIdx}
                        className="grid grid-cols-6 gap-1.5 sm:gap-2 p-1 sm:p-1.5 rounded-xl border border-white/10 bg-black/25"
                      >
                        {row.map((cell, cIdx) => {
                          if (cell === null) {
                            return (
                              <div
                                key={cIdx}
                                className={`h-12 sm:h-14 rounded-lg sm:rounded-xl border ${theme.blankCell}`}
                              />
                            );
                          }
                          const isMarked = markedSet.has(cell);

                          return (
                            <button
                              key={cIdx}
                              onClick={() => handleToggleMark(t.id, cell)}
                              className={`relative h-12 sm:h-14 rounded-lg sm:rounded-xl font-black text-base sm:text-lg border transition-all active:scale-95 ${isMarked ? activeChalk.markClass : theme.numberCell
                                }`}
                            >
                              <span className="relative z-10">{cell}</span>
                              {isMarked && (
                                <span className="absolute top-0.5 right-1 text-[11px] leading-none font-black opacity-95 pointer-events-none select-none">
                                  {activeChalk.symbol}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}

          {called.length > 0 && errorMsg && (
            <p className="text-xs text-rose-300 text-center font-semibold">{errorMsg}</p>
          )}

          <div className="flex justify-center pt-1">
            <button
              onClick={handleClaimKinh}
              disabled={!!winner}
              className="px-8 py-3 rounded-full font-black text-sm uppercase tracking-wider shadow-lg transition-all active:scale-95 bg-gradient-to-r from-rose-600 to-red-600 text-white hover:brightness-110 disabled:opacity-40"
            >
              🎉 Hô KINH!
            </button>
          </div>
        </div>
      )}

      {/* Room players list */}
      {inOnlineRoom && roomPlayers.length > 0 && (
        <div className="rounded-2xl bg-black/35 border border-white/10 p-3 flex flex-wrap items-center gap-2 text-xs">
          <Users className="w-4 h-4 text-emerald-300" />
          <span className="font-bold text-white/70">Trong phòng:</span>
          {roomPlayers.map((p) => (
            <span
              key={p.id}
              className="px-2.5 py-1 rounded-full bg-white/10 text-amber-100 font-semibold"
            >
              {p.avatar} {p.name}
            </span>
          ))}
        </div>
      )}

      <DailyCheckInModal isOpen={checkInOpen} onClose={() => setCheckInOpen(false)} />
    </div>
  );
};

export default LoToGame;
