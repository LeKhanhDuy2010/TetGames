export interface VocalTetTrack {
  id: string;
  title: string;
  artist: string;
  emoji: string;
  youtubeId: string;
  mood: string;
}

export interface SynthTrack {
  id: string;
  title: string;
  mood: string;
  bpm: number;
  melody: number[];
  bass: number[];
}

export interface CustomMp3Track {
  id: string;
  title: string;
  artist: string;
  url: string;
}

// Kho nhạc Tết CÓ LỜI sôi động (nhúng trực tiếp YouTube Official MVs — 1 click phát ngay trong app!)
export const VOCAL_TET_SONGS: VocalTetTrack[] = [
  {
    id: 'tet-dong-day',
    title: 'Tết Đong Đầy',
    artist: 'KHOA x Krik x Duck V',
    emoji: '🧧',
    youtubeId: 'yWzYj_BuVPE',
    mood: 'Sôi động • Quốc dân',
  },
  {
    id: 'di-ve-nha',
    title: 'Đi Về Nhà',
    artist: 'Đen x JustaTee',
    emoji: '🏡',
    youtubeId: 'vTJdVE_gjI0',
    mood: 'Ấm áp • Ý nghĩa',
  },
  {
    id: 'lam-gi-phai-hot',
    title: 'Làm Gì Phải Hốt',
    artist: 'JustaTee x Hoàng Thùy Linh x Đen',
    emoji: '🔥',
    youtubeId: 'aErHx73jPq4',
    mood: 'Cực cháy • Quẩy Tết',
  },
  {
    id: 'chuyen-cu-bo-qua',
    title: 'Chuyện Cũ Bỏ Qua',
    artist: 'Bích Phương',
    emoji: '💃',
    youtubeId: 'kDmOOj5Y0DI',
    mood: 'Vui nhộn • Bắt tai',
  },
  {
    id: 'bao-gio-lay-chong',
    title: 'Bao Giờ Lấy Chồng',
    artist: 'Bích Phương',
    emoji: '😂',
    youtubeId: 'Hzbr4jMxvBk',
    mood: 'Hài hước • Đúng mood Tết',
  },
  {
    id: 'mot-nam-moi-binh-an',
    title: 'Một Năm Mới Bình An',
    artist: 'Sơn Tùng M-TP',
    emoji: '🌸',
    youtubeId: 'Thf6-faRGI4',
    mood: 'Tươi sáng • Rộn ràng',
  },
  {
    id: 'tet-nay-con-se-ve',
    title: 'Tết Này Con Sẽ Về',
    artist: 'Bùi Công Nam',
    emoji: '🚗',
    youtubeId: 'YGhE2HZ8g8M',
    mood: 'Vui tươi • Đoàn viên',
  },
  {
    id: 'long-phung-sum-vay',
    title: 'Ngày Xuân Long Phụng Sum Vầy',
    artist: 'Bích Phương',
    emoji: '🐉',
    youtubeId: 'b4b2w849w7U',
    mood: 'Kinh điển • Hội xuân',
  },
];

// Nhạc nền không lời offline (dự phòng khi mất mạng)
export const SYNTH_TET_TRACKS: SynthTrack[] = [
  {
    id: 'xuan-ve',
    title: 'Xuân Về Trên Phố',
    mood: 'Vui tươi • Offline',
    bpm: 128,
    melody: [
      523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 587.33, 0,
      783.99, 880, 1046.5, 880, 783.99, 659.25, 587.33, 659.25,
      783.99, 659.25, 587.33, 523.25, 587.33, 523.25, 523.25, 0,
    ],
    bass: [
      261.63, 0, 196, 0, 220, 0, 196, 0,
      261.63, 0, 196, 0, 261.63, 0, 196, 0,
      261.63, 0, 220, 0, 196, 0, 174.61, 0,
      196, 0, 196, 0, 261.63, 0, 261.63, 0,
    ],
  },
  {
    id: 'ruoc-loc',
    title: 'Rước Lộc Đầu Năm',
    mood: 'Chuông vàng • Offline',
    bpm: 112,
    melody: [
      659.25, 783.99, 1046.5, 880, 783.99, 0, 659.25, 587.33,
      523.25, 659.25, 783.99, 659.25, 587.33, 0, 523.25, 0,
      880, 1046.5, 880, 783.99, 659.25, 783.99, 880, 0,
      783.99, 659.25, 587.33, 659.25, 523.25, 0, 0, 0,
    ],
    bass: [
      261.63, 0, 261.63, 0, 220, 0, 196, 0,
      261.63, 0, 196, 0, 196, 0, 261.63, 0,
      220, 0, 261.63, 0, 196, 0, 220, 0,
      196, 0, 196, 0, 261.63, 0, 0, 0,
    ],
  },
];

export const CUSTOM_MP3_TRACKS: CustomMp3Track[] = [];
