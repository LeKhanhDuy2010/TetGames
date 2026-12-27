import React, { useState } from 'react';
import { Coins, RefreshCw, Sparkles, CheckCircle2, XCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { soundEffects } from '../tet/soundEffects';

interface Question {
  q: string;
  options: string[];
  answer: number;
  note: string;
}

const QUESTIONS: Question[] = [
  {
    q: 'Tết năm 2027 là năm con giáp nào?',
    options: ['Bính Ngọ (Ngựa)', 'Đinh Mùi (Dê)', 'Mậu Thân (Khỉ)', 'Ất Tỵ (Rắn)'],
    answer: 1,
    note: 'Năm 2027 là năm Đinh Mùi (con Dê) — chúc cả nhà an khang, hiền hòa & sung túc!',
  },
  {
    q: 'Mâm ngũ quả miền Nam thường đọc thành câu gì?',
    options: ['Cầu vừa đủ xài (Sung)', 'Phúc Lộc Thọ Khang', 'An Khang Thịnh Vượng', 'Mã Đáo Thành Công'],
    answer: 0,
    note: 'Mãng cầu, Dừa (vừa), Đu đủ, Xoài (xài), thêm quả Sung cho tròn câu!',
  },
  {
    q: 'Hoa đặc trưng của Tết miền Nam là hoa gì?',
    options: ['Hoa Đào', 'Hoa Mai Vàng', 'Hoa Tuy Lip', 'Hoa Phượng'],
    answer: 1,
    note: 'Hoa Mai Vàng nở rộ tượng trưng cho tài lộc, phú quý phương Nam.',
  },
  {
    q: 'Câu đối đỏ thường đi kèm với câu "Thịt mỡ, dưa hành, câu đối đỏ..." là gì?',
    options: ['Cây nêu, tràng pháo, bánh chưng xanh', 'Hoa đào, hoa mai, bánh tét ngon', 'Mâm cỗ, lì xì, tiếng cười vui', 'Đèn lồng, pháo hoa, rượu cần'],
    answer: 0,
    note: 'Câu ca dao quen thuộc mô tả trọn không khí Tết cổ truyền Việt Nam!',
  },
  {
    q: 'Ngày 23 tháng Chạp hằng năm là lễ gì?',
    options: ['Lễ Giao Thừa', 'Lễ cúng Ông Công Ông Táo', 'Tết Đoan Ngọ', 'Tết Trung Thu'],
    answer: 1,
    note: 'Ngày tiễn Ông Táo cưỡi cá chép về trời báo cáo việc nhà.',
  },
  {
    q: 'Bánh truyền thống hình trụ dài của Tết miền Nam & miền Trung gọi là gì?',
    options: ['Bánh chưng', 'Bánh dày', 'Bánh tét', 'Bánh giò'],
    answer: 2,
    note: 'Bánh tét gói bằng lá chuối, cắt thành từng khoanh tròn đẹp mắt.',
  },
  {
    q: 'Phong tục đi thăm nhà đầu năm để lấy vía tốt gọi là gì?',
    options: ['Chúc Tết', 'Xông đất (đạp đất)', 'Hái lộc', 'Mừng tuổi'],
    answer: 1,
    note: 'Người hợp tuổi đến xông đất đầu năm mang lại may mắn cả năm cho gia chủ.',
  },
  {
    q: 'Câu "Mùng 1 Tết cha, Mùng 2 Tết mẹ, Mùng 3..." là Tết ai?',
    options: ['Tết bạn', 'Tết cô', 'Tết thầy', 'Tết ông bà'],
    answer: 2,
    note: 'Thể hiện truyền thống "Tôn sư trọng đạo" của người Việt.',
  },
  {
    q: 'Màu sắc tượng trưng cho may mắn và tài lộc ngày Tết là?',
    options: ['Xanh & Đen', 'Đỏ & Vàng', 'Tím & Xám', 'Trắng & Nâu'],
    answer: 1,
    note: 'Đỏ xua điều xui, vàng tượng trưng cho phú quý sung túc!',
  },
  {
    q: 'Con số may mắn tượng trưng cho "Phát Lộc" là?',
    options: ['49', '53', '68', '13'],
    answer: 2,
    note: '6 = Lục (Lộc), 8 = Bát (Phát) → 68 đọc là Lộc Phát!',
  },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const DoVuiTetGame: React.FC = () => {
  const { player, updateCoins } = useAuth();
  const [deck, setDeck] = useState<Question[]>(() => shuffle(QUESTIONS).slice(0, 6));
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const current = deck[idx];

  const handleAnswer = (optIdx: number) => {
    if (picked !== null) return;
    setPicked(optIdx);
    if (optIdx === current.answer) {
      soundEffects.playWin();
      setScore((s) => s + 1);
      updateCoins(50);
    } else {
      soundEffects.play('click');
    }
  };

  const handleNext = () => {
    soundEffects.play('click');
    if (idx + 1 >= deck.length) {
      setDone(true);
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  };

  const handleRestart = () => {
    setDeck(shuffle(QUESTIONS).slice(0, 6));
    setIdx(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-red-950/60 p-3.5 rounded-2xl border border-amber-500/30">
        <div>
          <h2 className="text-sm sm:text-base font-black text-amber-200">🧠 Đố Vui Tết & Ca Dao</h2>
          <p className="text-[11px] text-white/60">Trả lời đúng nhận ngay +50 xu / câu!</p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-300 font-extrabold text-sm">
          <Coins size={16} />
          <span>{player.coins.toLocaleString('vi-VN')} xu</span>
        </div>
      </div>

      <div className="rounded-3xl border-2 border-amber-400/35 bg-gradient-to-b from-[#450a14] via-[#26050b] to-[#130205] p-5 sm:p-6 shadow-2xl space-y-5">
        {done ? (
          <div className="text-center space-y-4 py-4">
            <p className="text-5xl">🏆</p>
            <h3 className="text-2xl font-black text-amber-200 font-serif-elegant">
              Đúng {score} / {deck.length} câu!
            </h3>
            <p className="text-sm text-emerald-300 font-bold">
              Tổng thưởng: +{score * 50} xu đã cộng thẳng vào ví!
            </p>
            <button
              onClick={handleRestart}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-red-950 font-black text-sm shadow-lg"
            >
              <RefreshCw size={16} /> Chơi bộ câu hỏi mới
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between text-xs font-bold text-amber-200/80">
              <span>Câu {idx + 1} / {deck.length}</span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <Sparkles size={13} /> Đúng: {score}
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-extrabold text-white leading-snug">
              {current.q}
            </h3>

            <div className="space-y-2.5">
              {current.options.map((opt, oIdx) => {
                const isSelected = picked === oIdx;
                const isRight = oIdx === current.answer;
                let style = 'bg-white/5 border-white/15 text-white hover:bg-white/10';
                if (picked !== null) {
                  if (isRight) style = 'bg-emerald-500/30 border-emerald-400 text-emerald-100';
                  else if (isSelected) style = 'bg-rose-500/30 border-rose-400 text-rose-100';
                  else style = 'bg-white/5 border-white/10 text-white/45';
                }

                return (
                  <button
                    key={oIdx}
                    onClick={() => handleAnswer(oIdx)}
                    disabled={picked !== null}
                    className={`w-full text-left px-4 py-3 rounded-2xl border text-sm font-semibold flex items-center justify-between gap-2 transition-all active:scale-[0.99] ${style}`}
                  >
                    <span>{opt}</span>
                    {picked !== null && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />}
                    {picked !== null && isSelected && !isRight && <XCircle className="w-4 h-4 text-rose-300 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {picked !== null && (
              <div className="p-3.5 rounded-2xl bg-black/45 border border-amber-400/30 space-y-2 animate-fadeIn">
                <p className="text-xs font-bold text-amber-200">
                  {picked === current.answer ? '🎉 Chính xác! +50 xu' : '💡 Đáp án đúng đã tô xanh!'}
                </p>
                <p className="text-xs text-white/75">{current.note}</p>
                <button
                  onClick={handleNext}
                  className="w-full py-2.5 rounded-xl bg-amber-400 text-red-950 text-xs font-black hover:bg-amber-300"
                >
                  {idx + 1 >= deck.length ? 'Xem kết quả' : 'Câu tiếp theo →'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default DoVuiTetGame;
