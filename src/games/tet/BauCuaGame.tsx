import React, { useState } from 'react';
import { showGameNotice } from '../../components/GameNoticePopup';
import { Sparkles, Coins, RefreshCw, Trophy, Volume2, Flame, Heart, Gift, LogIn } from 'lucide-react';
import { soundEffects } from './soundEffects';
import CreatureRevealEffects from './CreatureRevealEffects';
import BauCuaArena3D from './BauCuaArena3D';
import { useAuth } from '../../hooks/useAuth';
import { DailyCheckInModal } from '../../components/DailyCheckInModal';

interface BauCuaItem {
  id: string;
  name: string;
  icon: string;
  color: string;
  bg: string;
}

const ITEMS: BauCuaItem[] = [
  { id: 'nai', name: 'Nai', icon: '🦌', color: 'text-amber-500', bg: 'bg-amber-500/20' },
  { id: 'bau', name: 'Bầu', icon: '🍐', color: 'text-green-500', bg: 'bg-green-500/20' },
  { id: 'ga', name: 'Gà', icon: '🐓', color: 'text-red-500', bg: 'bg-red-500/20' },
  { id: 'ca', name: 'Cá', icon: '🐟', color: 'text-blue-500', bg: 'bg-blue-500/20' },
  { id: 'cua', name: 'Cua', icon: '🦀', color: 'text-rose-500', bg: 'bg-rose-500/20' },
  { id: 'tom', name: 'Tôm', icon: '🦐', color: 'text-orange-500', bg: 'bg-orange-500/20' },
];

const DARES = [
  'Rửa chén 1 ngày mùng 1 🍽️',
  'Hôn má 3 cái thật kêu 💋',
  'Lì xì cho đối phương 20.000đ 🧧',
  'Mát xa vai lưng 10 phút 💆',
  'Dắt đi ăn kem / trà sữa 🍨',
  'Đăng ảnh đối phương lên story 📸',
  'Hát tặng 1 bài nhạc xuân 🎤',
  'Ngoan ngoãn nghe lời 1 ngày 😇'
];

const BET_AMOUNTS = [50, 100, 200, 500];

const BauCuaGame: React.FC = () => {
  const { player, updateCoins, hasCheckedInToday, nextCheckInReward, signInWithGoogle } = useAuth();
  const coins = player.coins;
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [mode, setMode] = useState<'coins' | 'couple'>('coins');
  const [selectedBetAmount, setSelectedBetAmount] = useState(50);
  const [bets, setBets] = useState<Record<string, number>>({});

  // Couple mode picks
  const [person1Pick, setPerson1Pick] = useState('cua');
  const [person2Pick, setPerson2Pick] = useState('bau');
  const [selectedDare, setSelectedDare] = useState(DARES[0]);

  // Dice state
  const [dices, setDices] = useState<BauCuaItem[]>([ITEMS[0], ITEMS[1], ITEMS[2]]);
  const [bowlState, setBowlState] = useState<'idle' | 'shaking' | 'closed' | 'open'>('idle');
  const [shakeCountdown, setShakeCountdown] = useState<number>(0);
  const [showRevealEffects, setShowRevealEffects] = useState<boolean>(false);
  const [history, setHistory] = useState<BauCuaItem[][]>([]);
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  const totalActiveBets = (Object.values(bets) as number[]).reduce((a, b) => a + b, 0);
  const isOutOfCoins = mode === 'coins' && coins < 50 && totalActiveBets === 0;

  // Add bet (Chưa dở bát vẫn cho đặt cược thêm!)
  const handlePlaceBet = (itemId: string) => {
    if (bowlState === 'open') return;
    if (coins < selectedBetAmount) {
      if (player.isGuest) {
        showGameNotice('Bạn không đủ xu! Chế độ Khách chỉ có 500 xu — F5 để chơi lại hoặc đăng nhập Google nhận 10.000 xu.', 'error', 'Không đủ xu');
      } else {
        showGameNotice('Bạn không đủ xu! Hãy điểm danh nhận thưởng mỗi ngày hoặc chọn mức cược nhỏ hơn.', 'error', 'Không đủ xu');
      }
      return;
    }
    soundEffects.playCoin();
    updateCoins(-selectedBetAmount);
    setBets(prev => ({
      ...prev,
      [itemId]: (prev[itemId] || 0) + selectedBetAmount
    }));
  };

  // Clear bets
  const handleClearBets = () => {
    if (bowlState === 'open') return;
    const totalRefund = (Object.values(bets) as number[]).reduce((a, b) => a + b, 0);
    if (totalRefund > 0) {
      updateCoins(totalRefund);
    }
    setBets({});
  };

  // Shake the bowl (3 giây có đếm ngược)
  const handleShake = () => {
    setBowlState('shaking');
    setResultMessage(null);
    setShakeCountdown(3);
    soundEffects.playCountdownTick(3);
    soundEffects.playDiceShake(3000);

    setTimeout(() => {
      setShakeCountdown(2);
      soundEffects.playCountdownTick(2);
    }, 1000);

    setTimeout(() => {
      setShakeCountdown(1);
      soundEffects.playCountdownTick(1);
    }, 2000);

    // Thời gian lắc chính xác 3 giây (3000ms)
    setTimeout(() => {
      setShakeCountdown(0);
      // Pick 3 random dices
      const newDices = [
        ITEMS[Math.floor(Math.random() * ITEMS.length)],
        ITEMS[Math.floor(Math.random() * ITEMS.length)],
        ITEMS[Math.floor(Math.random() * ITEMS.length)]
      ];
      setDices(newDices);
      setBowlState('closed');
    }, 3000);
  };

  // Open the bowl
  const handleOpen = () => {
    setBowlState('open');
    soundEffects.playOpenBowl();
    setShowRevealEffects(true);

    setHistory(prev => [dices, ...prev.slice(0, 4)]);

    if (mode === 'coins') {
      const betItems = (Object.entries(bets) as [string, number][]).filter(([_, val]) => val > 0);
      const totalBetAmount = betItems.reduce((acc, [_, val]) => acc + val, 0);
      let returnAmount = 0;
      const wonDetails: string[] = [];

      if (totalBetAmount > 0) {
        // Luật chuẩn dân gian Bầu Cua Tôm Cá:
        // Từng ô cược được tính độc lập:
        // - Trúng con nào N lần (N >= 1): Hoàn lại tiền cược con đó + ăn N lần tiền cược!
        // - Con nào không ra (N = 0): Mất tiền cược con đó.
        betItems.forEach(([itemId, betVal]) => {
          const matchCount = dices.filter(d => d.id === itemId).length;
          const item = ITEMS.find(i => i.id === itemId);
          const itemName = item ? `${item.icon} ${item.name}` : itemId;
          if (matchCount > 0) {
            returnAmount += betVal + matchCount * betVal;
            wonDetails.push(`${itemName} x${matchCount} (+${matchCount * betVal})`);
          }
        });
      }

      if (returnAmount > 0) {
        updateCoins(returnAmount);
        const netProfit = returnAmount - totalBetAmount;
        if (netProfit > 0) {
          soundEffects.playWin();
          setResultMessage(`🎉 Thắng lớn! Trúng ${wonDetails.join(', ')}: Lãi +${netProfit} Xu Lộc Tết!`);
        } else if (netProfit === 0) {
          setResultMessage(`🤝 Hòa vốn! Trúng ${wonDetails.join(', ')}: Hoàn lại đủ ${returnAmount} xu.`);
        } else {
          setResultMessage(`🙂 Trúng ${wonDetails.join(', ')} gỡ lại được ${returnAmount} xu (âm ${Math.abs(netProfit)} xu).`);
        }
      } else {
        setResultMessage(
          totalBetAmount > 0
            ? `😅 Tiếc quá! Các con bạn đặt không xuất hiện. Bạn mất ${totalBetAmount} xu.`
            : `Đã mở bát!`
        );
      }
      setBets({});
    } else {
      // Couple mode results
      const p1Count = dices.filter(d => d.id === person1Pick).length;
      const p2Count = dices.filter(d => d.id === person2Pick).length;

      if (p1Count > p2Count) {
        soundEffects.playWin();
        setResultMessage(`🏆 Chàng Trai thắng (${p1Count} vs ${p2Count})! Cô Gái phải: "${selectedDare}"!`);
      } else if (p2Count > p1Count) {
        soundEffects.playWin();
        setResultMessage(`🏆 Cô Gái thắng (${p2Count} vs ${p1Count})! Chàng Trai phải: "${selectedDare}"!`);
      } else {
        setResultMessage(`🤝 Hòa nhau (${p1Count} đều)! Cả hai cùng cụng ly hoặc ôm nhau 1 cái! 💕`);
      }
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 relative">

      {/* Hiệu Ứng Khui Từng Con Sống Động (Cua bò, Gà gáy, Bầu bay...) */}
      <CreatureRevealEffects
        dices={dices}
        active={showRevealEffects}
        onFinished={() => setShowRevealEffects(false)}
      />

      {/* Game Mode Switcher & Coin Counter */}
      <div className="flex items-center justify-between gap-1.5 bg-red-950/80 md:backdrop-blur-md p-1.5 sm:p-3 rounded-2xl border border-amber-500/30">
        <div className="flex gap-1 bg-black/40 p-0.5 sm:p-1 rounded-xl">
          <button
            onClick={() => {
              setMode('coins');
              setBets({});
            }}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all ${mode === 'coins' ? 'bg-amber-500 text-red-950 shadow-md' : 'text-amber-200/70 hover:text-white'
              }`}
          >
            💰 Cược Xu
          </button>
          <button
            onClick={() => {
              setMode('couple');
              setBets({});
            }}
            className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all ${mode === 'couple' ? 'bg-pink-500 text-white shadow-md' : 'text-pink-200/70 hover:text-white'
              }`}
          >
            💑 Kèo Đôi
          </button>
        </div>

        {mode === 'coins' ? (
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-300 font-extrabold text-xs sm:text-sm">
              <Coins size={14} className="text-amber-400" />
              <span>{coins.toLocaleString('vi-VN')}</span>
            </div>
            {player.isGuest ? (
              <button
                onClick={signInWithGoogle}
                className="flex items-center gap-1 text-[10px] sm:text-[11px] bg-white hover:bg-amber-50 text-gray-900 font-bold px-2 py-1 rounded-xl shadow transition-all active:scale-95"
                title="Đăng nhập Google nhận 10.000 xu và lưu vĩnh viễn"
              >
                <LogIn size={11} className="text-red-600" />
                <span>+10k</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  soundEffects.play('click');
                  setCheckInOpen(true);
                }}
                className={`flex items-center gap-1 text-[10px] sm:text-[11px] font-bold px-2 py-1 rounded-xl shadow transition-all active:scale-95 ${
                  !hasCheckedInToday
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-red-950'
                    : 'bg-white/10 text-amber-200 border border-amber-400/30'
                }`}
                title="Điểm danh nhận lì xì mỗi ngày"
              >
                <Gift size={11} />
                <span className="hidden xs:inline">{hasCheckedInToday ? 'Đã nhận' : `+${nextCheckInReward}`}</span>
              </button>
            )}
          </div>
        ) : (
          <span className="text-[11px] sm:text-xs font-bold text-pink-300 flex items-center gap-1">
            <Heart size={13} className="fill-pink-400" /> <span className="hidden sm:inline">Vui Tết Cùng Người Yêu</span>
          </span>
        )}
      </div>

      {/* Main Plate & Bowl Arena */}
      <div className="relative bg-gradient-to-b from-red-900/80 via-red-950/90 to-stone-950 rounded-3xl p-3 sm:p-7 border-2 border-amber-500/40 shadow-[0_15px_35px_rgba(185,28,28,0.3)] text-center overflow-hidden">

        {/* Decorative corner patterns */}
        <div className="absolute top-2 left-2 text-amber-500/30 text-xl font-bold select-none">❖</div>
        <div className="absolute top-2 right-2 text-amber-500/30 text-xl font-bold select-none">❖</div>
        <div className="absolute bottom-2 left-2 text-amber-500/30 text-xl font-bold select-none">❖</div>
        <div className="absolute bottom-2 right-2 text-amber-500/30 text-xl font-bold select-none">❖</div>

        {/* 3D Interactive Arena */}
        <BauCuaArena3D
          dices={dices}
          status={bowlState}
          countdown={shakeCountdown}
          label={
            bowlState === 'closed'
              ? 'Chưa Dở (Vẫn cược được!)'
              : 'Bầu Cua Tết'
          }
        />

        {/* Out of coins notice */}
        {isOutOfCoins && (
          <div className="mt-4 p-3.5 bg-rose-950/80 border border-rose-400/40 rounded-2xl text-rose-100 text-xs sm:text-sm font-semibold animate-fadeIn space-y-2 relative z-30">
            {player.isGuest ? (
              <>
                <p>😢 Bạn đã dùng hết 500 xu (Chế độ Khách) và không thể tiếp tục cược.</p>
                <p className="text-xs text-amber-200/80">
                  Nhấn <strong>F5</strong> để nhận lại 500 xu, hoặc đăng nhập Google để nhận <strong>10.000 xu</strong> và lưu xu vĩnh viễn!
                </p>
                <button
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-gray-900 font-bold text-xs shadow hover:bg-amber-50 transition-all"
                >
                  <LogIn size={13} className="text-red-600" />
                  <span>Đăng nhập Google</span>
                </button>
              </>
            ) : (
              <>
                <p>😢 Bạn đã hết xu để cược!</p>
                {!hasCheckedInToday ? (
                  <button
                    onClick={() => setCheckInOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-400 text-red-950 font-black text-xs shadow hover:bg-amber-300 transition-all"
                  >
                    <Gift size={13} />
                    <span>Điểm danh nhận +{nextCheckInReward.toLocaleString('vi-VN')} xu</span>
                  </button>
                ) : (
                  <p className="text-xs text-amber-200/80">
                    Hôm nay bạn đã điểm danh rồi. Quay lại ngày mai nhận lì xì nhé!
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-3 sm:mt-6 flex flex-wrap items-center justify-center gap-2 sm:gap-3 relative z-30">
          {bowlState !== 'closed' ? (
            <button
              onClick={handleShake}
              disabled={bowlState === 'shaking' || isOutOfCoins}
              className="px-6 py-2.5 sm:px-8 sm:py-3.5 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-red-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_6px_20px_rgba(245,158,11,0.5)] hover:brightness-110 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {bowlState === 'shaking'
                ? '🎲 Đang Lắc...'
                : isOutOfCoins
                ? '🔒 Hết Xu'
                : '🎲 Lắc Bầu Cua'}
            </button>
          ) : (
            <button
              onClick={handleOpen}
              className="px-6 py-2.5 sm:px-8 sm:py-3.5 rounded-full bg-gradient-to-r from-red-500 via-rose-500 to-pink-500 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_6px_20px_rgba(239,68,68,0.5)] hover:brightness-110 active:scale-95 transition-all animate-pulse"
            >
              ✨ Mở Bát Ngay!
            </button>
          )}

          {mode === 'coins' && Object.keys(bets).length > 0 && bowlState !== 'open' && (
            <button
              onClick={handleClearBets}
              className="px-3.5 py-2 sm:px-4 sm:py-3 rounded-full bg-white/10 hover:bg-white/20 text-white/80 text-xs font-bold transition-all border border-white/20"
            >
              Hủy Cược
            </button>
          )}
        </div>

        {/* Result Announcement */}
        {resultMessage && (
          <div className="mt-2.5 sm:mt-4 p-2.5 sm:p-3.5 bg-black/50 border border-amber-400/40 rounded-2xl text-amber-200 text-xs sm:text-sm font-bold animate-fadeIn">
            {resultMessage}
          </div>
        )}

      </div>

      {/* Mode Specific Controls */}
      {mode === 'coins' ? (
        /* BETTING BOARD (6 LINH VẬT) */
        <div className="space-y-2 sm:space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] sm:text-xs font-bold text-amber-300 uppercase tracking-wide">
              Mức cược
            </span>
            <div className="flex gap-1.5">
              {BET_AMOUNTS.map(amt => (
                <button
                  key={amt}
                  onClick={() => setSelectedBetAmount(amt)}
                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${selectedBetAmount === amt
                      ? 'bg-amber-400 text-red-950 shadow-md'
                      : 'bg-white/10 text-white/70 hover:bg-white/20'
                    }`}
                >
                  {amt}
                </button>
              ))}
            </div>
          </div>

          {/* 6 Betting Boxes Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-3">
            {ITEMS.map(item => {
              const currentBet = bets[item.id] || 0;
              return (
                <button
                  key={item.id}
                  onClick={() => handlePlaceBet(item.id)}
                  disabled={bowlState === 'open'}
                  className={`relative p-2 sm:p-3 rounded-2xl border-2 flex flex-col items-center justify-between h-20 sm:h-28 transition-all active:scale-95 shadow-md ${currentBet > 0
                      ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/40'
                      : 'bg-red-950/40 border-amber-500/25 hover:border-amber-400/50'
                    }`}
                >
                  <span className="text-2xl sm:text-3xl select-none">{item.icon}</span>
                  <span className="text-[11px] sm:text-xs font-bold text-white uppercase">{item.name}</span>

                  {currentBet > 0 ? (
                    <span className="text-[9px] sm:text-[10px] font-extrabold text-amber-300 bg-black/60 px-1.5 py-0.5 rounded-full border border-amber-400/40">
                      {currentBet}
                    </span>
                  ) : (
                    <span className="text-[9px] sm:text-[10px] text-white/40">Cược</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* COUPLE DARE BOARD */
        <div className="bg-red-950/75 md:backdrop-blur-md p-3.5 sm:p-5 rounded-3xl border border-pink-500/30 space-y-3 sm:space-y-4">
          <h4 className="text-sm font-bold text-pink-300 flex items-center gap-1.5 border-b border-pink-500/20 pb-2">
            <Heart size={16} className="text-pink-400 fill-pink-400" />
            Cài Đặt Kèo Đôi Ngày Tết
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Person 1 Selection */}
            <div>
              <label className="block text-xs font-bold text-blue-300 mb-1.5">
                Chàng Trai Chọn Linh Vật
              </label>
              <select
                value={person1Pick}
                onChange={e => setPerson1Pick(e.target.value)}
                className="w-full bg-black/40 border border-blue-400/40 rounded-xl p-2.5 text-xs font-bold text-white outline-none"
              >
                {ITEMS.map(i => (
                  <option key={i.id} value={i.id} className="bg-slate-900">
                    {i.icon} {i.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Person 2 Selection */}
            <div>
              <label className="block text-xs font-bold text-pink-300 mb-1.5">
                Cô Gái Chọn Linh Vật
              </label>
              <select
                value={person2Pick}
                onChange={e => setPerson2Pick(e.target.value)}
                className="w-full bg-black/40 border border-pink-400/40 rounded-xl p-2.5 text-xs font-bold text-white outline-none"
              >
                {ITEMS.map(i => (
                  <option key={i.id} value={i.id} className="bg-slate-900">
                    {i.icon} {i.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-amber-300 mb-1.5">
              Hình Phạt Dành Cho Người Thua
            </label>
            <select
              value={selectedDare}
              onChange={e => setSelectedDare(e.target.value)}
              className="w-full bg-black/40 border border-amber-400/40 rounded-xl p-2.5 text-xs font-bold text-amber-200 outline-none"
            >
              {DARES.map((dare, i) => (
                <option key={i} value={dare} className="bg-slate-900">
                  {dare}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Recent History */}
      {history.length > 0 && (
        <div className="bg-black/40 p-3 rounded-2xl border border-white/10 flex items-center justify-between text-xs text-white/70">
          <span className="font-bold text-amber-300">Lịch sử ra:</span>
          <div className="flex gap-3">
            {history.map((round, rIdx) => (
              <div key={rIdx} className="flex gap-0.5 bg-white/5 px-2 py-1 rounded-lg">
                {round.map((d, dIdx) => (
                  <span key={dIdx} className="text-base">{d.icon}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <DailyCheckInModal isOpen={checkInOpen} onClose={() => setCheckInOpen(false)} />
    </div>
  );
};

export default BauCuaGame;
