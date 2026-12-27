import React, { useEffect, useRef, useState } from 'react';
import { Flame, Play, RefreshCw } from 'lucide-react';
import { soundEffects } from '../tet/soundEffects';

const PROMPTS = [
  '🍜 Kể tên 1 món ăn ngày Tết',
  '🧧 Nói 1 câu chúc Tết có chữ "Phát" hoặc "Tài"',
  '🌸 Kể tên 1 loại hoa / cây cảnh trưng Tết',
  '🎵 Hát 1 câu nhạc Xuân bất kỳ',
  '🎁 Thứ bạn mong nhất trong năm 2027',
  '😂 Kể 1 điều "hú hồn" trong năm vừa qua',
  '🥤 Kể tên 1 món nước uống / mứt Tết',
  '🏠 Một địa điểm đi chơi Tết ở quê bạn',
];

const DARES = [
  '🎤 Phạt vui: Hát 1 đoạn nhạc Xuân thật to!',
  '📸 Phạt vui: Chụp 1 tấm selfie mặt hài nhất cho cả nhóm!',
  '🙏 Phạt vui: Gửi lời chúc ngọt ngào nhất cho người bên phải!',
  '💪 Phạt vui: Làm 5 cái squat chào xuân mới!',
];

export const NoPhaoGame: React.FC = () => {
  const [status, setStatus] = useState<'idle' | 'running' | 'exploded'>('idle');
  const [prompt, setPrompt] = useState(PROMPTS[0]);
  const [dare, setDare] = useState(DARES[0]);
  const [elapsed, setElapsed] = useState(0);

  const bombTimeRef = useRef(15);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const handleStart = () => {
    const secret = 10 + Math.floor(Math.random() * 14); // 10..23 seconds
    bombTimeRef.current = secret;
    setPrompt(PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);
    setDare(DARES[Math.floor(Math.random() * DARES.length)]);
    setElapsed(0);
    setStatus('running');
    soundEffects.playCoin();

    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (next >= bombTimeRef.current) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          setStatus('exploded');
          soundEffects.playWin();
          return next;
        }
        soundEffects.playCountdownTick(next >= bombTimeRef.current - 3 ? 1 : 3);
        return next;
      });
    }, 1000);
  };

  const handleNextTopic = () => {
    soundEffects.play('click');
    setPrompt(PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-4">
      <div className="bg-red-950/60 p-3.5 rounded-2xl border border-amber-500/30">
        <h2 className="text-sm sm:text-base font-black text-amber-200">🧨 Nổ Pháo Đầu Năm (Pass-the-phone)</h2>
        <p className="text-[11px] text-white/60">
          Chuyền tay điện thoại, trả lời chủ đề trước khi dây pháo nổ!
        </p>
      </div>

      <div className="rounded-3xl border-2 border-amber-500/40 bg-gradient-to-b from-red-900/80 via-[#2a0409] to-[#120104] p-6 sm:p-8 text-center space-y-6 shadow-2xl">
        <div
          className={`w-28 h-28 mx-auto rounded-full flex items-center justify-center text-6xl border-4 shadow-2xl transition-all ${
            status === 'exploded'
              ? 'bg-amber-400 border-white scale-110 animate-bounce'
              : status === 'running'
              ? 'bg-red-600/80 border-amber-300 animate-pulse'
              : 'bg-black/45 border-amber-400/40'
          }`}
        >
          {status === 'exploded' ? '💥' : '🧨'}
        </div>

        {status === 'idle' && (
          <div className="space-y-3">
            <p className="text-sm text-amber-100/80">
              Ngồi quây quần cùng cả nhà, bấm <strong>Đốt Pháo</strong> rồi chuyền điện thoại theo vòng!
              Mỗi người nói 1 đáp án đúng chủ đề rồi chuyền nhanh — ai đang cầm lúc pháo nổ sẽ nhận thử thách vui!
            </p>
            <button
              onClick={handleStart}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-sm shadow-xl active:scale-95"
            >
              <Play size={18} /> Đốt Pháo Bắt Đầu!
            </button>
          </div>
        )}

        {status === 'running' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-black/45 border border-amber-400/35">
              <p className="text-[11px] font-bold uppercase text-amber-300 mb-1">Chủ đề hiện tại</p>
              <p className="text-lg sm:text-xl font-black text-white">{prompt}</p>
            </div>
            <p className="text-xs font-bold text-rose-300 flex items-center justify-center gap-1">
              <Flame size={14} className="animate-bounce" />
              Dây pháo đang cháy ({elapsed}s)... Chuyền nhanh lên!
            </p>
            <button
              onClick={handleNextTopic}
              className="px-6 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold border border-white/20"
            >
              Đổi chủ đề khác
            </button>
          </div>
        )}

        {status === 'exploded' && (
          <div className="space-y-4 animate-fadeIn">
            <h3 className="text-2xl font-black text-yellow-300">BÙM! HẾT GIỜ RỒI! 🎉</h3>
            <div className="p-4 rounded-2xl bg-rose-950/80 border border-rose-400/50 text-sm sm:text-base font-bold text-white">
              {dare}
            </div>
            <button
              onClick={handleStart}
              className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 text-emerald-950 font-black text-sm shadow-lg"
            >
              <RefreshCw size={16} /> Đốt dây pháo mới
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default NoPhaoGame;
