import React, { useState } from 'react';
import { Sparkles, Scroll, Heart, Award, RefreshCw, Star } from 'lucide-react';
import { soundEffects } from './soundEffects';

interface FortuneStick {
  id: number;
  name: string;
  type: 'Đại Cát' | 'Thượng Cát' | 'Như Ý';
  poem: string[];
  loveForecast: string;
  fortuneForecast: string;
  advice: string;
}

const FORTUNES: FortuneStick[] = [
  {
    id: 1,
    name: 'Quẻ Số 1: Loan Phụng Hòa Minh (Đại Cát)',
    type: 'Đại Cát',
    poem: [
      'Gió xuân phơi phới rước lộc tài,',
      'Đôi lứa bên nhau trọn chữ say.',
      'Sóng gió qua đi ngày nắng ấm,',
      'Tình nồng thắm đượm mãi muôn mai.'
    ],
    loveForecast: 'Tình cảm đôi lứa năm nay ngọt ngào như mật, ngày càng thấu hiểu và gắn bó keo sơn. Có điềm hỷ sự hoặc một bước tiến lớn trong tương lai gần.',
    fortuneForecast: 'Tiền tài hanh thông, công việc có quý nhân nâng đỡ. Càng yêu thương nhau thì tài lộc càng rộn ràng kéo đến.',
    advice: 'Hãy trân trọng từng phút giây bên nhau và luôn mở lòng chia sẻ mọi buồn vui cùng người ấy nhé.'
  },
  {
    id: 2,
    name: 'Quẻ Số 2: Kim Ngọc Mãn Đường (Thượng Cát)',
    type: 'Thượng Cát',
    poem: [
      'Xuân sang mai nở rực cành vàng,',
      'Vận đỏ duyên may gõ cửa sang.',
      'Đồng lòng tát cạn biển đông rộng,',
      'Hạnh phúc tròn đầy ngập tấc gang.'
    ],
    loveForecast: 'Hai bạn là cặp bài trùng hoàn hảo, bổ khuyết cho nhau. Năm nay cùng nhau đi du lịch nhiều nơi để gom thêm thật nhiều kỷ niệm đẹp.',
    fortuneForecast: 'Tài chính rực rỡ, chi tiêu thoải mái nhưng vẫn có khoản tích lũy vững chắc cho tương lai của cả hai.',
    advice: 'Cùng nhau lập kế hoạch tài chính hoặc những dự định lớn trong năm, tỷ lệ thành công là 100%!'
  },
  {
    id: 3,
    name: 'Quẻ Số 3: Duyên Định Trời Ban (Đại Cát)',
    type: 'Đại Cát',
    poem: [
      'Trời se chỉ thắm nối đôi bờ,',
      'Gặp gỡ ngỡ ngàng đẹp tựa thơ.',
      'Nắm chặt tay nhau qua vạn dặm,',
      'Trọn đời gắn kết chẳng hề ngơ.'
    ],
    loveForecast: 'Định mệnh sinh ra là để dành cho nhau. Dù có đôi lúc hờn dỗi vu vơ thì đó chỉ là gia vị cho tình yêu thêm mặn nồng.',
    fortuneForecast: 'Năm mới phát đạt, làm gì cũng thuận buồm xuôi gió. Cả hai cùng là bùa may mắn của đối phương.',
    advice: 'Khi có chút bất đồng, chỉ cần một cái ôm thật chặt và lời nói ngọt ngào là mọi chuyện êm xuôi.'
  },
  {
    id: 4,
    name: 'Quẻ Số 4: Bách Niên Giai Lão (Như Ý)',
    type: 'Như Ý',
    poem: [
      'Cung chúc tân niên vạn sự lành,',
      'Tình duyên chớm nở tựa chồi xanh.',
      'Năm nay xây đắp tương lai vững,',
      'Hạnh phúc ngọt ngào mãi ngọt lành.'
    ],
    loveForecast: 'Tình yêu bước vào giai đoạn chín muồi, sâu sắc và bình yên. Cả hai luôn là chỗ dựa vững chãi nhất cho nhau.',
    fortuneForecast: 'Thu nhập tăng trưởng đều đặn, công danh thăng tiến, mua sắm được những món đồ ấp ủ từ lâu.',
    advice: 'Dành tặng cho người ấy những món quà bất ngờ nhỏ bé trong ngày thường để giữ lửa lãng mạn.'
  },
  {
    id: 5,
    name: 'Quẻ Số 5: Vạn Sự Hanh Thông (Đại Cát)',
    type: 'Đại Cát',
    poem: [
      'Én lượn trời xuân báo tin mừng,',
      'Lòng người rộn rã tiệc tưng bừng.',
      'Đường xa vạn dặm chung nhịp bước,',
      'Hạnh phúc đong đầy chẳng điểm dừng.'
    ],
    loveForecast: 'Một năm ngập tràn tiếng cười và niềm vui. Tình yêu nhận được sự ủng hộ, chúc phúc từ gia đình và bạn bè hai bên.',
    fortuneForecast: 'Có cơ hội bứt phá ngoạn mục trong sự nghiệp. Tiền vào như nước sông Đà, tiền ra nhỏ giọt như cà phê phin.',
    advice: 'Hãy cùng người ấy thưởng thức những món ăn ngon và tận hưởng trọn vẹn những chuyến đi đầu xuân.'
  }
];

const GieoQueGame: React.FC = () => {
  const [isShaking, setIsShaking] = useState(false);
  const [currentFortune, setCurrentFortune] = useState<FortuneStick | null>(null);

  const handleDrawFortune = () => {
    if (isShaking) return;
    setIsShaking(true);
    setCurrentFortune(null);
    soundEffects.playDiceShake();

    setTimeout(() => {
      const randomFortune = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
      setCurrentFortune(randomFortune);
      setIsShaking(false);
      soundEffects.playWin();
    }, 1500);
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-6">
      
      {/* Wooden Stick Tube Card */}
      <div className="bg-gradient-to-b from-red-950 via-stone-900 to-red-950 p-6 sm:p-8 rounded-3xl border-2 border-amber-500/40 text-center relative overflow-hidden shadow-2xl">
        
        {/* Glow & Lanterns */}
        <div className="absolute top-2 left-3 text-2xl select-none">🏮</div>
        <div className="absolute top-2 right-3 text-2xl select-none">🏮</div>

        <h3 className="font-romantic text-2xl sm:text-3xl font-bold text-amber-300 drop-shadow mb-1">
          Xin Xăm Đầu Xuân 🎋
        </h3>
        <p className="text-xs text-amber-200/70 mb-6">
          Thành tâm cầu nguyện tình duyên viên mãn & tài lộc hanh thông
        </p>

        {/* The Animated Stick Tube */}
        <div className="relative w-44 h-56 mx-auto my-4 flex items-center justify-center">
          
          {/* Bamboo Tube Base */}
          <div
            className={`relative w-28 h-44 rounded-b-3xl rounded-t-lg bg-gradient-to-r from-amber-800 via-amber-700 to-amber-900 border-4 border-amber-600 shadow-2xl flex flex-col items-center justify-between p-2 transition-transform duration-300 ${
              isShaking ? 'animate-bounce rotate-6' : ''
            }`}
          >
            {/* Bamboo rings */}
            <div className="w-full h-1 bg-amber-950/60 rounded-full" />
            <div className="w-full h-1 bg-amber-950/60 rounded-full" />

            {/* Tube Label */}
            <div className="bg-red-700 border-2 border-amber-300 px-3 py-1.5 rounded-lg shadow-md">
              <span className="font-romantic font-bold text-amber-200 text-sm tracking-wider">
                Quẻ Tết
              </span>
            </div>

            <div className="w-full h-1 bg-amber-950/60 rounded-full" />
          </div>

          {/* Stems inside tube */}
          <div className="absolute top-2 w-20 flex justify-center gap-1 z-10 pointer-events-none">
            <div className="w-2.5 h-14 bg-amber-200 rounded-t border border-amber-500 rotate-[-12deg]" />
            <div className={`w-3 h-18 bg-red-400 rounded-t border-2 border-amber-300 shadow-lg ${isShaking ? 'animate-pulse -translate-y-4' : ''}`} />
            <div className="w-2.5 h-12 bg-amber-200 rounded-t border border-amber-500 rotate-[10deg]" />
          </div>

        </div>

        {/* Shake Button */}
        <button
          onClick={handleDrawFortune}
          disabled={isShaking}
          className="mt-4 px-8 py-3.5 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-red-950 font-black text-sm uppercase tracking-wider shadow-[0_6px_20px_rgba(245,158,11,0.5)] hover:brightness-110 active:scale-95 transition-all disabled:opacity-50"
        >
          {isShaking ? 'Đang Lắc Ống Xăm...' : '🎋 Lắc Ống Xăm May Mắn'}
        </button>

      </div>

      {/* Revealed Fortune Scroll */}
      {currentFortune && (
        <div className="relative bg-[#fffdf5] text-slate-900 rounded-3xl p-6 sm:p-8 border-4 border-amber-500 shadow-2xl animate-scaleIn space-y-4">
          
          {/* Header Stamp */}
          <div className="flex items-center justify-between border-b-2 border-red-200 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-amber-300 font-bold text-xs shadow-md">
                吉
              </div>
              <div>
                <h4 className="font-romantic text-xl sm:text-2xl font-bold text-red-700">
                  {currentFortune.name}
                </h4>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-300">
                  {currentFortune.type}
                </span>
              </div>
            </div>
            <Sparkles className="text-amber-500 animate-spin-slow" size={24} />
          </div>

          {/* 4-Line Poem */}
          <div className="bg-red-50/70 p-4 rounded-2xl border border-red-200 text-center font-romantic text-lg sm:text-xl text-red-800 leading-relaxed font-bold shadow-inner">
            {currentFortune.poem.map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
          </div>

          {/* Detailed Interpretation */}
          <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <div className="p-3 rounded-xl bg-pink-50 border border-pink-200">
              <strong className="text-pink-700 flex items-center gap-1.5 mb-1">
                <Heart size={15} className="fill-pink-500 text-pink-500" /> Tình Duyên Đôi Lứa:
              </strong>
              <p>{currentFortune.loveForecast}</p>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <strong className="text-amber-800 flex items-center gap-1.5 mb-1">
                <Award size={15} className="text-amber-600" /> Tài Lộc & Công Danh:
              </strong>
              <p>{currentFortune.fortuneForecast}</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-100 border border-slate-200">
              <strong className="text-slate-800 flex items-center gap-1.5 mb-1">
                <Star size={15} className="text-yellow-600" /> Lời Khuyên Đầu Năm:
              </strong>
              <p className="italic">{currentFortune.advice}</p>
            </div>
          </div>

          {/* Footer re-draw button */}
          <button
            onClick={handleDrawFortune}
            className="w-full mt-2 py-3 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg transition-all active:scale-98"
          >
            Gieo Lại Quẻ Khác 🎋
          </button>

        </div>
      )}

    </div>
  );
};

export default GieoQueGame;
