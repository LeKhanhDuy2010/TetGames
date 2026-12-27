import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Gift, CheckCircle2, Coins, Flame, LogIn } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { CHECK_IN_REWARDS, USER_INITIAL_COINS, GUEST_INITIAL_COINS } from '../services/playerService';
import { soundEffects } from '../games/tet/soundEffects';

interface DailyCheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DailyCheckInModal: React.FC<DailyCheckInModalProps> = ({ isOpen, onClose }) => {
  const {
    player,
    hasCheckedInToday,
    nextCheckInReward,
    nextCheckInStreak,
    claimDailyCheckIn,
    signInWithGoogle,
  } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const currentStreak = player.checkInStreak || 0;

  const handleClaim = async () => {
    if (submitting || hasCheckedInToday) return;
    setSubmitting(true);
    setFeedback(null);
    const res = await claimDailyCheckIn();
    setSubmitting(false);

    if (res.ok && res.reward) {
      soundEffects.playWin();
      setFeedback({
        type: 'success',
        text: `🎉 Điểm danh thành công! Bạn nhận được +${res.reward.toLocaleString('vi-VN')} xu (chuỗi ${res.streak} ngày).`,
      });
    } else {
      setFeedback({
        type: 'error',
        text: res.error || 'Không thể điểm danh lúc này.',
      });
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto my-auto rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#3d0710] via-[#240308] to-[#140104] p-4 sm:p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-all z-10"
          aria-label="Đóng"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="text-center mb-4">
          <div className="w-12 h-12 mx-auto mb-2.5 rounded-2xl bg-gradient-to-br from-amber-400 to-red-600 flex items-center justify-center shadow-lg shadow-amber-900/40 text-2xl">
            🧧
          </div>
          <h2 className="text-lg sm:text-xl font-black text-amber-200 font-serif-elegant">
            Điểm Danh Nhận Lì Xì
          </h2>
          <p className="text-xs text-amber-100/70 mt-1">
            Đăng nhập mỗi ngày để nhận thưởng tăng dần theo chuỗi!
          </p>
        </div>

        {/* Streak Badge */}
        {!player.isGuest && (
          <div className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-amber-500/15 border border-amber-400/30 mb-4 text-xs">
            <span className="flex items-center gap-1.5 text-amber-200 font-semibold">
              <Flame className="w-4 h-4 text-orange-400" />
              Chuỗi hiện tại: <strong>{currentStreak} ngày</strong>
            </span>
            <span className="flex items-center gap-1 text-yellow-300 font-bold">
              <Coins className="w-3.5 h-3.5" />
              {player.coins.toLocaleString('vi-VN')} xu
            </span>
          </div>
        )}

        {/* 7-day grid */}
        <div className="grid grid-cols-4 gap-2 mb-5">
          {CHECK_IN_REWARDS.map((reward, i) => {
            const day = i + 1;
            const isCompleted =
              !player.isGuest &&
              (hasCheckedInToday
                ? day <= Math.min(currentStreak, 7)
                : day < Math.min(nextCheckInStreak, 7));
            const isTodayTarget =
              !player.isGuest && !hasCheckedInToday && day === Math.min(nextCheckInStreak, 7);

            return (
              <div
                key={day}
                className={`relative rounded-2xl p-2.5 text-center border transition-all ${
                  day === 7 ? 'col-span-2' : ''
                } ${
                  isCompleted
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-100'
                    : isTodayTarget
                    ? 'bg-amber-400/25 border-amber-300 ring-2 ring-amber-400/50 text-yellow-100 scale-[1.03]'
                    : 'bg-white/5 border-white/10 text-white/70'
                }`}
              >
                <p className="text-[10px] font-bold uppercase opacity-80">
                  {day === 7 ? 'Ngày 7+' : `Ngày ${day}`}
                </p>
                <p className="text-xs sm:text-sm font-black mt-1 text-amber-300">
                  +{reward.toLocaleString('vi-VN')}
                </p>
                {isCompleted && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-400 text-emerald-950 flex items-center justify-center shadow border border-[#240308]">
                    <CheckCircle2 className="w-3 h-3" />
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Feedback */}
        {feedback && (
          <div
            className={`mb-4 p-3 rounded-2xl text-xs font-semibold border ${
              feedback.type === 'success'
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-100'
                : 'bg-rose-500/20 border-rose-400/40 text-rose-100'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Action Button */}
        {player.isGuest ? (
          <div className="space-y-2.5">
            <div className="text-[11px] text-amber-100/75 text-center bg-black/30 rounded-xl p-2.5 border border-white/10">
              Chế độ Khách chỉ có <strong>{GUEST_INITIAL_COINS} xu</strong> mỗi lần vào (F5 sẽ reset).
              Đăng nhập Google để nhận ngay{' '}
              <strong className="text-yellow-300">{USER_INITIAL_COINS.toLocaleString('vi-VN')} xu</strong>{' '}
              + lưu xu + điểm danh mỗi ngày!
            </div>
            <button
              onClick={async () => {
                await signInWithGoogle();
              }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white text-gray-900 hover:bg-amber-50 font-black text-sm shadow-lg active:scale-95 transition-all"
            >
              <LogIn className="w-4 h-4 text-red-600" />
              <span>Đăng nhập Google nhận 10.000 xu</span>
            </button>
          </div>
        ) : hasCheckedInToday ? (
          <button
            disabled
            className="w-full flex items-center justify-center gap-2 px-3 py-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 font-bold text-xs sm:text-sm cursor-not-allowed text-center"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Đã điểm danh hôm nay • Hẹn ngày mai!</span>
          </button>
        ) : (
          <button
            onClick={handleClaim}
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-red-950 font-black text-sm shadow-lg shadow-amber-900/40 hover:brightness-110 active:scale-95 transition-all disabled:opacity-60"
          >
            <Gift className="w-4 h-4" />
            <span>
              {submitting
                ? 'Đang nhận thưởng...'
                : `Nhận ngay +${nextCheckInReward.toLocaleString('vi-VN')} xu`}
            </span>
          </button>
        )}
      </div>
    </div>,
    document.body
  );
};
