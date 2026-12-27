import React, { useState } from 'react';
import { showGameNotice } from '../../components/GameNoticePopup';
import { Coins, Gift, LogIn, RefreshCw, Sparkles, Users } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { soundEffects } from '../tet/soundEffects';
import { DailyCheckInModal } from '../../components/DailyCheckInModal';

type Suit = '♠' | '♣' | '♦' | '♥';
type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

interface Card {
  suit: Suit;
  rank: Rank;
  id: string;
}

const SUITS: Suit[] = ['♠', '♣', '♦', '♥'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const BET_CHIPS = [50, 100, 200, 500, 1000];

function makeDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank, id: `${rank}${suit}-${Math.random().toString(36).slice(2, 6)}` });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function rankOrder(r: Rank): number {
  const map: Record<Rank, number> = {
    A: 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, J: 11, Q: 12, K: 13,
  };
  return map[r];
}

function cardPoints(r: Rank): number {
  if (r === 'A') return 1;
  if (['10', 'J', 'Q', 'K'].includes(r)) return 0;
  return parseInt(r, 10);
}

function evalCao(hand: Card[]) {
  const orders = hand.map((c) => rankOrder(c.rank)).sort((a, b) => a - b);
  const isSap = orders[0] === orders[1] && orders[1] === orders[2];
  const isBaTay = hand.every((c) => ['J', 'Q', 'K'].includes(c.rank));
  const isLieng =
    (orders[0] + 1 === orders[1] && orders[1] + 1 === orders[2]) ||
    (orders[0] === 1 && orders[1] === 12 && orders[2] === 13);
  const nut = hand.reduce((s, c) => s + cardPoints(c.rank), 0) % 10;

  let tier = 0; // 0 = normal nut, 1 = Ba Tây, 2 = Liêng, 3 = Sáp
  let label = nut === 0 ? 'BÙ (0 nút)' : `${nut} nút`;
  let mult = 1;

  if (isSap) {
    tier = 3;
    label = `🔥 SÁP ${hand[0].rank}`;
    mult = 3;
  } else if (isLieng) {
    tier = 2;
    label = `⚡ LIÊNG (${orders.join('-')})`;
    mult = 2;
  } else if (isBaTay) {
    tier = 1;
    label = '👑 BA TÂY';
    mult = 2;
  }

  return { tier, nut, label, mult, highCard: orders[2] };
}

function compareCao(a: Card[], b: Card[]): number {
  const ea = evalCao(a);
  const eb = evalCao(b);
  if (ea.tier !== eb.tier) return ea.tier - eb.tier;
  if (ea.tier === 0 && ea.nut !== eb.nut) return ea.nut - eb.nut;
  return ea.highCard - eb.highCard;
}

const CardFace: React.FC<{ card: Card; hidden?: boolean }> = ({ card, hidden }) => {
  if (hidden) {
    return (
      <div className="w-16 h-24 sm:w-20 sm:h-28 rounded-xl border-2 border-amber-300/70 bg-gradient-to-br from-red-700 via-rose-800 to-red-950 shadow-lg flex items-center justify-center">
        <span className="text-2xl">🧧</span>
      </div>
    );
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <div className="w-16 h-24 sm:w-20 sm:h-28 rounded-xl border border-amber-200/80 bg-white shadow-xl p-1.5 sm:p-2 flex flex-col justify-between select-none animate-fadeIn">
      <div className={`text-left leading-none font-black ${isRed ? 'text-red-600' : 'text-zinc-900'}`}>
        <div className="text-sm sm:text-base">{card.rank}</div>
        <div className="text-xs sm:text-sm">{card.suit}</div>
      </div>
      <div className={`text-center text-2xl sm:text-3xl leading-none ${isRed ? 'text-red-500' : 'text-zinc-900'}`}>
        {card.suit}
      </div>
      <div className={`text-right leading-none font-black rotate-180 ${isRed ? 'text-red-600' : 'text-zinc-900'}`}>
        <div className="text-sm sm:text-base">{card.rank}</div>
        <div className="text-xs sm:text-sm">{card.suit}</div>
      </div>
    </div>
  );
};

interface CaoBaGameProps {
  initialPartyMode?: boolean;
}

export const CaoBaGame: React.FC<CaoBaGameProps> = ({ initialPartyMode = false }) => {
  const { player, updateCoins, hasCheckedInToday, nextCheckInReward, signInWithGoogle } = useAuth();
  const [partyMode, setPartyMode] = useState(initialPartyMode);
  const [betAmount, setBetAmount] = useState(100);
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [dealerHand, setDealerHand] = useState<Card[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [resultTone, setResultTone] = useState<'win' | 'lose' | 'push' | null>(null);
  const [checkInOpen, setCheckInOpen] = useState(false);

  // Party mode (2-4 local players)
  const [partyHands, setPartyHands] = useState<{ name: string; avatar: string; hand: Card[] }[]>([]);
  const [partyWinner, setPartyWinner] = useState<string | null>(null);

  const isOutOfCoins = !partyMode && player.coins < 50 && !playerHand.length;

  const handleDealSolo = () => {
    if (player.coins < betAmount) {
      showGameNotice(
        player.isGuest
          ? 'Không đủ xu! F5 để nhận lại 500 xu hoặc đăng nhập Google nhận 10.000 xu.'
          : 'Không đủ xu! Hãy giảm mức cược hoặc điểm danh nhận thưởng.',
        'error',
        'Không đủ xu'
      );
      return;
    }

    soundEffects.playCoin();
    updateCoins(-betAmount);
    const deck = makeDeck();
    const pHand = [deck.pop()!, deck.pop()!, deck.pop()!];
    const dHand = [deck.pop()!, deck.pop()!, deck.pop()!];

    setPlayerHand(pHand);
    setDealerHand(dHand);
    setRevealed(false);
    setResultMsg(null);
    setResultTone(null);
  };

  const handleRevealSolo = () => {
    setRevealed(true);
    const cmp = compareCao(playerHand, dealerHand);
    const pe = evalCao(playerHand);
    const de = evalCao(dealerHand);

    if (cmp > 0) {
      const totalReturn = betAmount + betAmount * pe.mult;
      updateCoins(totalReturn);
      soundEffects.playWin();
      setResultTone('win');
      setResultMsg(`🎉 Thắng lớn! ${pe.label} hạ ${de.label} (+${betAmount * pe.mult} xu)`);
    } else if (cmp < 0) {
      soundEffects.play('click');
      setResultTone('lose');
      setResultMsg(`😢 Thua rồi! Nhà Cái ${de.label} thắng ${pe.label} (-${betAmount} xu)`);
    } else {
      updateCoins(betAmount);
      soundEffects.playCoin();
      setResultTone('push');
      setResultMsg(`🤝 Hòa! Cùng ${pe.label} (Hoàn ${betAmount} xu)`);
    }
  };

  const handleDealParty = () => {
    soundEffects.playOpenBowl();
    const deck = makeDeck();
    const seats = [
      { name: player.isGuest ? 'Người 1' : player.displayName, avatar: '👨' },
      { name: 'Người 2', avatar: '👩' },
      { name: 'Người 3', avatar: '🐼' },
      { name: 'Người 4', avatar: '🦁' },
    ].map((s) => ({
      ...s,
      hand: [deck.pop()!, deck.pop()!, deck.pop()!],
    }));

    let bestIdx = 0;
    for (let i = 1; i < seats.length; i++) {
      if (compareCao(seats[i].hand, seats[bestIdx].hand) > 0) {
        bestIdx = i;
      }
    }
    setPartyHands(seats);
    setPartyWinner(`${seats[bestIdx].avatar} ${seats[bestIdx].name} (${evalCao(seats[bestIdx].hand).label})`);
    soundEffects.playWin();
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-2 sm:space-y-4">
      <div className="flex items-center justify-between gap-1.5 bg-red-950/80 md:backdrop-blur-md p-1.5 sm:p-3 rounded-2xl border border-amber-500/30">
        <div className="flex gap-1 bg-black/40 p-1 rounded-xl">
          <button
            onClick={() => {
              setPartyMode(false);
              setPlayerHand([]);
              setDealerHand([]);
              setResultMsg(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${!partyMode ? 'bg-amber-400 text-red-950 shadow' : 'text-amber-200/70'
              }`}
          >
            🎴 Đấu Cái
          </button>
          <button
            onClick={() => setPartyMode(true)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${partyMode ? 'bg-emerald-400 text-emerald-950 shadow' : 'text-emerald-200/70'
              }`}
          >
            <Users size={13} /> Party 4 người
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-300 font-extrabold text-sm">
            <Coins size={16} className="text-amber-400" />
            <span>{player.coins.toLocaleString('vi-VN')} xu</span>
          </div>
          {!player.isGuest && !hasCheckedInToday && (
            <button
              onClick={() => setCheckInOpen(true)}
              className="flex items-center gap-1 text-[11px] bg-amber-400 text-red-950 font-bold px-2.5 py-1 rounded-xl"
            >
              <Gift size={12} /> +{nextCheckInReward}
            </button>
          )}
        </div>
      </div>

      {!partyMode ? (
        <div className="rounded-3xl border-2 border-amber-500/40 bg-gradient-to-b from-rose-950 via-[#2a0710] to-[#140206] p-3 sm:p-7 shadow-2xl space-y-3 sm:space-y-5">
          <div className="text-center">
            <h2 className="hidden sm:block text-xl font-black text-amber-200 font-serif-elegant">🎴 Bài Cào 3 Lá</h2>
            <p className="text-[10px] sm:text-[11px] text-white/60">Sáp x3 • Liêng x2 • Ba Tây x2 • So nút 0–9</p>
          </div>

          {/* Dealer */}
          <div className="text-center space-y-1.5 sm:space-y-2">
            <p className="text-xs font-bold text-amber-200">
              🎩 Nhà Cái {revealed && dealerHand.length > 0 && `• ${evalCao(dealerHand).label}`}
            </p>
            <div className="flex justify-center gap-2 min-h-[84px] sm:min-h-[104px] items-center">
              {dealerHand.length === 0 ? (
                <p className="text-xs text-white/40">Chờ chia bài...</p>
              ) : (
                dealerHand.map((c) => <CardFace key={c.id} card={c} hidden={!revealed} />)
              )}
            </div>
          </div>

          <div className="border-t border-amber-400/20" />

          {/* Player */}
          <div className="text-center space-y-1.5 sm:space-y-2">
            <p className="text-xs font-bold text-white">
              🧑 {player.displayName} {playerHand.length > 0 && `• ${evalCao(playerHand).label}`}
            </p>
            <div className="flex justify-center gap-2 min-h-[84px] sm:min-h-[104px] items-center">
              {playerHand.length === 0 ? (
                <p className="text-xs text-white/40">Chọn mức cược & bấm Chia Bài</p>
              ) : (
                playerHand.map((c) => <CardFace key={c.id} card={c} />)
              )}
            </div>
          </div>

          {resultMsg && (
            <div
              className={`p-3.5 rounded-2xl text-center text-sm font-black border animate-fadeIn ${resultTone === 'win'
                ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-100'
                : resultTone === 'push'
                  ? 'bg-amber-500/20 border-amber-400/40 text-amber-100'
                  : 'bg-rose-500/25 border-rose-400/50 text-rose-100'
                }`}
            >
              {resultMsg}
            </div>
          )}

          {isOutOfCoins && (
            <div className="p-3 rounded-2xl bg-rose-950/85 border border-rose-400/40 text-center text-xs text-rose-100 space-y-2">
              {player.isGuest ? (
                <>
                  <p>Hết xu (Chế độ Khách)! Nhấn <strong>F5</strong> để nhận lại 500 xu.</p>
                  <button
                    onClick={signInWithGoogle}
                    className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-white text-gray-900 font-bold"
                  >
                    <LogIn size={13} className="text-red-600" /> Đăng nhập Google nhận 10k xu
                  </button>
                </>
              ) : (
                <p>Hết xu rồi! Điểm danh mỗi ngày để nhận thêm lì xì nha.</p>
              )}
            </div>
          )}

          {playerHand.length > 0 && !revealed ? (
            <div className="flex justify-center">
              <button
                onClick={handleRevealSolo}
                className="px-8 py-3 rounded-full bg-gradient-to-r from-rose-500 to-red-600 text-white font-black text-sm shadow-lg animate-pulse"
              >
                ✨ Nặn & So Bài Ngay!
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap justify-center gap-1.5">
                {BET_CHIPS.map((amt) => (
                  <button
                    key={amt}
                    onClick={() => {
                      soundEffects.play('click');
                      setBetAmount(amt);
                    }}
                    disabled={player.coins < amt}
                    className={`px-3 py-1.5 rounded-full text-xs font-black border disabled:opacity-35 ${betAmount === amt
                      ? 'bg-amber-400 text-red-950 border-yellow-200'
                      : 'bg-black/40 text-amber-200 border-amber-400/30'
                      }`}
                  >
                    {amt}
                  </button>
                ))}
              </div>
              <div className="flex justify-center">
                <button
                  onClick={handleDealSolo}
                  disabled={player.coins < betAmount}
                  className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-sm shadow-lg active:scale-95 disabled:opacity-40"
                >
                  {revealed ? <RefreshCw size={16} /> : <Sparkles size={16} />}
                  {revealed ? `Ván mới (${betAmount} xu)` : `Chia 3 lá (${betAmount} xu)`}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-3xl border-2 border-emerald-400/35 bg-gradient-to-b from-emerald-950 via-[#0d261d] to-[#081712] p-3 sm:p-5 shadow-2xl space-y-2.5 sm:space-y-4">
          <div className="text-center space-y-0.5">
            <h2 className="text-sm sm:text-xl font-black text-emerald-200 font-serif-elegant">
              🎉 Party 4 Người
            </h2>
            <p className="text-[10px] sm:text-xs text-white/65">Chia nhanh 4 tụ trên 1 máy!</p>
          </div>

          {partyWinner && (
            <div className="p-2 sm:p-3 rounded-2xl bg-amber-400/20 border border-amber-300/50 text-center text-xs sm:text-sm font-black text-yellow-200">
              🏆 Nhất bàn: {partyWinner}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5 sm:gap-3">
            {partyHands.map((seat, i) => (
              <div key={i} className="rounded-2xl bg-black/35 border border-white/15 p-2 sm:p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] sm:text-xs font-bold">
                  <span className="truncate">{seat.avatar} {seat.name}</span>
                  <span className="text-amber-300 shrink-0">{evalCao(seat.hand).label}</span>
                </div>
                <div className="flex justify-center gap-1 sm:gap-1.5 scale-90 sm:scale-100 origin-center">
                  {seat.hand.map((c) => (
                    <CardFace key={c.id} card={c} />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <button
              onClick={handleDealParty}
              className="px-8 py-3 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 text-emerald-950 font-black text-sm shadow-lg active:scale-95"
            >
              🎴 Chia bài 4 tụ
            </button>
          </div>
        </div>
      )}

      <DailyCheckInModal isOpen={checkInOpen} onClose={() => setCheckInOpen(false)} />
    </div>
  );
};

export default CaoBaGame;
