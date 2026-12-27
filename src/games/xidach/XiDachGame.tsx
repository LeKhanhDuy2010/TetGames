import React, { useState } from 'react';
import { showGameNotice } from '../../components/GameNoticePopup';
import { Coins, Gift, LogIn, RefreshCw, Sparkles } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { soundEffects } from '../tet/soundEffects';
import { DailyCheckInModal } from '../../components/DailyCheckInModal';

type Suit = '♠' | '♣' | '♦' | '♥';
type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

interface PlayingCard {
  suit: Suit;
  rank: Rank;
  id: string;
}

const SUITS: Suit[] = ['♠', '♣', '♦', '♥'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const BET_CHIPS = [50, 100, 200, 500, 1000];

function createShuffledDeck(): PlayingCard[] {
  const deck: PlayingCard[] = [];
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

function getCardValue(card: PlayingCard): number {
  if (card.rank === 'A') return 11;
  if (['J', 'Q', 'K'].includes(card.rank)) return 10;
  return parseInt(card.rank, 10);
}

function evaluateHand(hand: PlayingCard[]) {
  const isXiBang = hand.length === 2 && hand[0].rank === 'A' && hand[1].rank === 'A';
  const hasAce = hand.some((c) => c.rank === 'A');
  const hasTenOrFace = hand.some((c) => ['10', 'J', 'Q', 'K'].includes(c.rank));
  const isXiDach = hand.length === 2 && hasAce && hasTenOrFace;

  let total = hand.reduce((sum, c) => sum + getCardValue(c), 0);
  let aces = hand.filter((c) => c.rank === 'A').length;

  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }

  // In Vietnamese Xi Dach, 3+ cards with Ace can count as 1 if > 21 (handled above).
  const isBust = total > 21 && !isXiBang;
  const isNguLinh = hand.length === 5 && !isBust;

  return {
    total: isXiBang ? 21 : total,
    isXiBang,
    isXiDach,
    isNguLinh,
    isBust,
    isSpecial: isXiBang || isXiDach || isNguLinh,
  };
}

function handRankLabel(hand: PlayingCard[]): string {
  const e = evaluateHand(hand);
  if (e.isXiBang) return '🔥 XÌ BÀNG!';
  if (e.isXiDach) return '✨ XÌ DÁCH!';
  if (e.isNguLinh) return '🐉 NGŨ LINH!';
  if (e.isBust) return `💥 QUẮC (${e.total} điểm)`;
  return `${e.total} điểm`;
}

const CardView: React.FC<{ card: PlayingCard; hidden?: boolean }> = ({ card, hidden }) => {
  if (hidden) {
    return (
      <div className="w-14 h-20 sm:w-20 sm:h-28 rounded-xl border-2 border-amber-300/70 bg-gradient-to-br from-red-700 via-rose-800 to-red-950 shadow-lg flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-1.5 rounded-lg border border-amber-300/40 border-dashed" />
        <span className="text-xl sm:text-2xl select-none">🧧</span>
      </div>
    );
  }

  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <div className="w-14 h-20 sm:w-20 sm:h-28 rounded-xl border border-amber-200/80 bg-gradient-to-br from-white via-amber-50 to-orange-50 shadow-xl p-1 sm:p-2 flex flex-col justify-between select-none animate-fadeIn">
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

export const XiDachGame: React.FC = () => {
  const { player, updateCoins, hasCheckedInToday, nextCheckInReward, signInWithGoogle } = useAuth();
  const coins = player.coins;

  const [betAmount, setBetAmount] = useState(100);
  const [activeBet, setActiveBet] = useState(0);
  const [deck, setDeck] = useState<PlayingCard[]>([]);
  const [playerHand, setPlayerHand] = useState<PlayingCard[]>([]);
  const [dealerHand, setDealerHand] = useState<PlayingCard[]>([]);
  const [phase, setPhase] = useState<'betting' | 'playing' | 'result'>('betting');
  const [resultText, setResultText] = useState<string | null>(null);
  const [resultType, setResultType] = useState<'win' | 'lose' | 'push' | null>(null);
  const [checkInOpen, setCheckInOpen] = useState(false);

  const isOutOfCoins = phase === 'betting' && coins < 50;

  const finishRound = (pHand: PlayingCard[], dHand: PlayingCard[], currentDeck: PlayingCard[], wager: number) => {
    let nextDeck = [...currentDeck];
    let finalDealer = [...dHand];

    const pEval = evaluateHand(pHand);

    // Dealer draws unless player already has Xi Bang / Xi Dach or bust
    if (!pEval.isXiBang && !pEval.isXiDach) {
      let dEval = evaluateHand(finalDealer);
      while (!dEval.isXiBang && !dEval.isXiDach && !dEval.isBust && finalDealer.length < 5) {
        if (dEval.total < 16 || (dEval.total === 16 && Math.random() < 0.45)) {
          const nextCard = nextDeck.pop();
          if (!nextCard) break;
          finalDealer.push(nextCard);
          dEval = evaluateHand(finalDealer);
        } else {
          break;
        }
      }
    }

    setDealerHand(finalDealer);
    setDeck(nextDeck);
    setPhase('result');

    const dEval = evaluateHand(finalDealer);

    // Determine outcome & multiplier
    let outcome: 'win' | 'lose' | 'push' = 'push';
    let payoutMultiplier = 0; // total returned = wager * payoutMultiplier (1 = push, 2 = win x1)
    let reason = '';

    const specialScore = (e: ReturnType<typeof evaluateHand>) => {
      if (e.isXiBang) return 4;
      if (e.isXiDach) return 3;
      if (e.isNguLinh) return 2;
      if (e.isBust) return 0;
      return 1;
    };

    const pTier = specialScore(pEval);
    const dTier = specialScore(dEval);

    if (pTier === 0 && dTier === 0) {
      outcome = 'push';
      payoutMultiplier = 1;
      reason = 'Cả hai cùng QUẮC → Hòa tiền!';
    } else if (pTier > dTier) {
      outcome = 'win';
      const bonus = pEval.isXiBang || pEval.isNguLinh ? 2 : pEval.isXiDach ? 1.5 : 1;
      payoutMultiplier = 1 + bonus;
      reason = `Bạn thắng ${pEval.isXiBang ? 'Xì Bàng (x2)' : pEval.isNguLinh ? 'Ngũ Linh (x2)' : pEval.isXiDach ? 'Xì Dách (x1.5)' : `${pEval.total} vs ${dEval.isBust ? 'Quắc' : dEval.total}`}!`;
    } else if (pTier < dTier) {
      outcome = 'lose';
      payoutMultiplier = 0;
      reason = dEval.isXiBang
        ? 'Nhà Cái có Xì Bàng!'
        : dEval.isXiDach
        ? 'Nhà Cái có Xì Dách!'
        : dEval.isNguLinh
        ? 'Nhà Cái đạt Ngũ Linh!'
        : pEval.isBust
        ? `Bạn bị Quắc (${pEval.total} điểm)!`
        : `Nhà Cái thắng (${dEval.total} vs ${pEval.total})!`;
    } else {
      // Same tier
      if (pEval.isNguLinh && dEval.isNguLinh) {
        if (pEval.total < dEval.total) {
          outcome = 'win';
          payoutMultiplier = 3;
          reason = 'Cùng Ngũ Linh nhưng bạn ít điểm hơn → Thắng x2!';
        } else if (pEval.total > dEval.total) {
          outcome = 'lose';
          payoutMultiplier = 0;
          reason = 'Cùng Ngũ Linh nhưng Nhà Cái ít điểm hơn!';
        } else {
          outcome = 'push';
          payoutMultiplier = 1;
          reason = 'Hòa Ngũ Linh!';
        }
      } else if (pEval.total > dEval.total) {
        outcome = 'win';
        payoutMultiplier = 2;
        reason = `Bạn thắng (${pEval.total} vs ${dEval.total})!`;
      } else if (pEval.total < dEval.total) {
        outcome = 'lose';
        payoutMultiplier = 0;
        reason = `Nhà Cái thắng (${dEval.total} vs ${pEval.total})!`;
      } else {
        outcome = 'push';
        payoutMultiplier = 1;
        reason = `Hòa điểm (${pEval.total} vs ${dEval.total})!`;
      }
    }

    const totalReturn = Math.round(wager * payoutMultiplier);
    if (totalReturn > 0) {
      updateCoins(totalReturn);
    }

    setResultType(outcome);
    if (outcome === 'win') {
      soundEffects.playWin();
      setResultText(`🎉 ${reason} (+${(totalReturn - wager).toLocaleString('vi-VN')} xu)`);
    } else if (outcome === 'push') {
      soundEffects.playCoin();
      setResultText(`🤝 ${reason} (Hoàn ${wager.toLocaleString('vi-VN')} xu)`);
    } else {
      setResultText(`😢 ${reason} (-${wager.toLocaleString('vi-VN')} xu)`);
    }
  };

  const handleDeal = () => {
    if (coins < betAmount) {
      if (player.isGuest) {
        showGameNotice('Không đủ xu! Chế độ Khách có 500 xu — F5 để chơi lại hoặc đăng nhập Google nhận 10.000 xu.', 'error', 'Không đủ xu');
      } else {
        showGameNotice('Không đủ xu! Hãy giảm mức cược hoặc điểm danh nhận thưởng.', 'error', 'Không đủ xu');
      }
      return;
    }

    soundEffects.playCoin();
    updateCoins(-betAmount);
    setActiveBet(betAmount);
    setResultText(null);
    setResultType(null);

    const newDeck = createShuffledDeck();
    const pHand = [newDeck.pop()!, newDeck.pop()!];
    const dHand = [newDeck.pop()!, newDeck.pop()!];

    setDeck(newDeck);
    setPlayerHand(pHand);
    setDealerHand(dHand);
    setPhase('playing');

    const pEval = evaluateHand(pHand);
    const dEval = evaluateHand(dHand);
    if (pEval.isXiBang || pEval.isXiDach || dEval.isXiBang || dEval.isXiDach) {
      setTimeout(() => finishRound(pHand, dHand, newDeck, betAmount), 350);
    }
  };

  const handleHit = () => {
    if (phase !== 'playing' || playerHand.length >= 5) return;
    soundEffects.play('click');
    const nextDeck = [...deck];
    const card = nextDeck.pop();
    if (!card) return;
    const nextHand = [...playerHand, card];
    setDeck(nextDeck);
    setPlayerHand(nextHand);

    const e = evaluateHand(nextHand);
    if (e.isBust || e.isNguLinh) {
      finishRound(nextHand, dealerHand, nextDeck, activeBet);
    }
  };

  const handleStand = () => {
    if (phase !== 'playing') return;
    const e = evaluateHand(playerHand);
    if (e.total < 16 && !e.isSpecial) {
      showGameNotice('Chưa đủ tuổi! Theo luật Xì Dách, bạn cần ít nhất 16 điểm mới được dằn.', 'warning', 'Chưa đủ 16 điểm');
      return;
    }
    soundEffects.playOpenBowl();
    finishRound(playerHand, dealerHand, deck, activeBet);
  };

  const pEval = evaluateHand(playerHand);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-2 sm:space-y-4">
      {/* Slim wallet bar (no duplicate title on mobile) */}
      <div className="flex items-center justify-between gap-2 bg-red-950/80 md:backdrop-blur-md px-3 py-1.5 sm:p-3 rounded-2xl border border-amber-500/30">
        <p className="text-[10px] sm:text-xs font-bold text-amber-200/90 truncate">
          Xì Bàng x2 • Ngũ Linh x2 • Xì Dách x1.5
        </p>
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 px-2.5 py-0.5 sm:py-1 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-300 font-extrabold text-xs sm:text-sm">
            <Coins size={14} className="text-amber-400" />
            <span>{coins.toLocaleString('vi-VN')}</span>
          </div>
          {!player.isGuest && !hasCheckedInToday && (
            <button
              onClick={() => setCheckInOpen(true)}
              className="flex items-center gap-1 text-[10px] bg-amber-400 text-red-950 font-bold px-2 py-0.5 rounded-xl shadow"
            >
              <Gift size={11} /> +{nextCheckInReward}
            </button>
          )}
        </div>
      </div>

      {/* Felt table */}
      <div className="relative rounded-3xl border-2 border-amber-500/40 bg-gradient-to-b from-emerald-950 via-[#0d2e22] to-[#081c15] p-3 sm:p-7 shadow-2xl space-y-3 sm:space-y-6">
        {/* Dealer Area */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/40 border border-white/15 text-xs font-bold text-amber-200">
            <span>🎩 Nhà Cái</span>
            {phase === 'result' && dealerHand.length > 0 && (
              <span className="text-yellow-300">• {handRankLabel(dealerHand)}</span>
            )}
          </div>
          <div className="flex justify-center flex-wrap gap-2 min-h-[82px] sm:min-h-[112px] items-center">
            {dealerHand.length === 0 ? (
              <p className="text-xs text-emerald-200/40">Chờ chia bài...</p>
            ) : (
              dealerHand.map((card, idx) => (
                <CardView key={card.id} card={card} hidden={phase === 'playing' && idx === 1} />
              ))
            )}
          </div>
        </div>

        <div className="border-t border-amber-400/20" />

        {/* Player Area */}
        <div className="text-center space-y-1.5 sm:space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-0.5 sm:py-1 rounded-full bg-black/40 border border-amber-400/30 text-xs font-bold text-white">
            <span>🧑 {player.displayName}</span>
            {playerHand.length > 0 && (
              <span className={pEval.isBust ? 'text-rose-300' : 'text-yellow-300'}>
                • {handRankLabel(playerHand)}
              </span>
            )}
          </div>
          <div className="flex justify-center flex-wrap gap-2 min-h-[82px] sm:min-h-[112px] items-center">
            {playerHand.length === 0 ? (
              <p className="text-xs text-emerald-200/40">Chọn mức cược và nhấn Chia Bài</p>
            ) : (
              playerHand.map((card) => <CardView key={card.id} card={card} />)
            )}
          </div>
        </div>

        {/* Result banner */}
        {resultText && (
          <div
            className={`p-3.5 rounded-2xl text-center text-sm font-black border animate-fadeIn ${
              resultType === 'win'
                ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-100'
                : resultType === 'push'
                ? 'bg-amber-500/20 border-amber-400/40 text-amber-100'
                : 'bg-rose-500/25 border-rose-400/50 text-rose-100'
            }`}
          >
            {resultText}
          </div>
        )}

        {/* Out of coins notice */}
        {isOutOfCoins && (
          <div className="p-3.5 rounded-2xl bg-rose-950/85 border border-rose-400/40 text-center text-xs sm:text-sm text-rose-100 space-y-2">
            {player.isGuest ? (
              <>
                <p>😢 Bạn đã hết xu (Chế độ Khách)! Nhấn <strong>F5</strong> để nhận lại 500 xu.</p>
                <button
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-gray-900 font-bold text-xs shadow"
                >
                  <LogIn size={13} className="text-red-600" /> Đăng nhập Google nhận 10.000 xu
                </button>
              </>
            ) : (
              <>
                <p>😢 Bạn đã hết xu!</p>
                {!hasCheckedInToday ? (
                  <button
                    onClick={() => setCheckInOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-400 text-red-950 font-black text-xs"
                  >
                    <Gift size={13} /> Điểm danh nhận +{nextCheckInReward} xu
                  </button>
                ) : (
                  <p className="text-xs text-amber-200/75">Quay lại ngày mai điểm danh nhận lì xì nhé!</p>
                )}
              </>
            )}
          </div>
        )}

        {/* Controls */}
        {phase !== 'playing' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {BET_CHIPS.map((chip) => (
                <button
                  key={chip}
                  onClick={() => {
                    soundEffects.play('click');
                    setBetAmount(chip);
                  }}
                  disabled={coins < chip}
                  className={`px-3 py-1.5 rounded-full text-xs font-black border transition-all active:scale-95 disabled:opacity-35 ${
                    betAmount === chip
                      ? 'bg-amber-400 text-red-950 border-yellow-200 shadow'
                      : 'bg-black/40 text-amber-200 border-amber-400/30 hover:bg-black/60'
                  }`}
                >
                  {chip.toLocaleString('vi-VN')}
                </button>
              ))}
            </div>
            <div className="flex justify-center">
              <button
                onClick={handleDeal}
                disabled={isOutOfCoins || coins < betAmount}
                className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-red-950 font-black text-sm uppercase tracking-wider shadow-lg hover:brightness-110 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {phase === 'result' ? <RefreshCw size={16} /> : <Sparkles size={16} />}
                <span>
                  {isOutOfCoins
                    ? 'Hết xu'
                    : phase === 'result'
                    ? `Ván mới (${betAmount.toLocaleString('vi-VN')} xu)`
                    : `Chia bài (${betAmount.toLocaleString('vi-VN')} xu)`}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={handleHit}
              disabled={playerHand.length >= 5}
              className="px-6 py-3 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-sm shadow-lg hover:brightness-110 active:scale-95 transition-all disabled:opacity-40"
            >
              ➕ Rút bài
            </button>
            <button
              onClick={handleStand}
              className="px-6 py-3 rounded-full bg-gradient-to-r from-rose-500 to-red-600 text-white font-black text-sm shadow-lg hover:brightness-110 active:scale-95 transition-all"
            >
              ✋ Dằn bài
            </button>
          </div>
        )}
      </div>

      <DailyCheckInModal isOpen={checkInOpen} onClose={() => setCheckInOpen(false)} />
    </div>
  );
};

export default XiDachGame;

