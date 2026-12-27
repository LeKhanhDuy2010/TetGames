export type GameCategory = 'all' | 'dangian' | 'multiplayer' | 'mayman' | 'bai';

export interface GameDefinition {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  emoji: string;
  icon3d: string;
  category: Exclude<GameCategory, 'all'>;
  playersLabel: string;
  badge?: string;
  status: 'available' | 'coming-soon';
  gradient: string;
  accentBorder: string;
  tags: string[];
}

export const GAME_CATEGORIES: { id: GameCategory; label: string; emoji: string }[] = [
  { id: 'all', label: 'Tất cả', emoji: '✨' },
  { id: 'dangian', label: 'Dân gian', emoji: '🎲' },
  { id: 'multiplayer', label: 'Chơi chung', emoji: '👥' },
  { id: 'mayman', label: 'May mắn', emoji: '🧧' },
  { id: 'bai', label: 'Game bài', emoji: '🃏' },
];

/**
 * Danh sách game trong TetGames.
 * Để thêm game mới:
 *   1. Tạo component trong `src/games/<ten-game>/`
 *   2. Khai báo metadata tại mảng `GAMES` bên dưới (status: 'available')
 *   3. Gắn component trong `src/pages/GamePlayerPage.tsx`
 */
export const GAMES: GameDefinition[] = [
  {
    id: 'baucua',
    title: 'Bầu Cua 3D',
    subtitle: 'Solo & Chơi Phòng P2P',
    description: 'Xúc xắc 3D chân thực, hiệu ứng linh vật sống động — hỗ trợ mở phòng online P2P có chat & voice mic!',
    emoji: '🎲',
    icon3d: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Game%20die/3D/game_die_3d.png',
    category: 'dangian',
    playersLabel: '1 - 12 người',
    badge: 'HOT',
    status: 'available',
    gradient: 'from-red-700/90 via-rose-800/80 to-amber-900/70',
    accentBorder: 'border-amber-400/40 hover:border-amber-300',
    tags: ['3D', 'Dân gian', 'Online', 'P2P'],
  },
  {
    id: 'gieoque',
    title: 'Xin Quẻ Đầu Năm',
    subtitle: 'Gieo quẻ cầu may & tình duyên',
    description: 'Lắc ống xăm đầu xuân để nhận lời chúc, thơ quẻ đại cát, tài lộc và tình duyên cho cả năm.',
    emoji: '📜',
    icon3d: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Scroll/3D/scroll_3d.png',
    category: 'mayman',
    playersLabel: '1 người chơi',
    badge: 'TẾT',
    status: 'available',
    gradient: 'from-amber-800/90 via-orange-900/80 to-red-950/80',
    accentBorder: 'border-yellow-400/40 hover:border-yellow-300',
    tags: ['Phong thủy', 'Đầu năm'],
  },
  {
    id: 'vongquay',
    title: 'Vòng Quay May Mắn',
    subtitle: 'Quay số nhận lì xì & thử thách',
    description: 'Vòng quay rực rỡ với nhiều phần thưởng, bao lì xì và thử thách vui cùng gia đình, bạn bè.',
    emoji: '🎡',
    icon3d: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Ferris%20wheel/3D/ferris_wheel_3d.png',
    category: 'mayman',
    playersLabel: '1 - nhiều người',
    badge: 'VUI',
    status: 'available',
    gradient: 'from-purple-800/90 via-fuchsia-900/80 to-rose-950/80',
    accentBorder: 'border-pink-400/40 hover:border-pink-300',
    tags: ['Lì xì', 'Party'],
  },
  {
    id: 'xidach',
    title: 'Xì Dách (21 Điểm)',
    subtitle: 'Solo & Chơi Phòng P2P',
    description: 'Trò bài quốc dân mỗi dịp Tết về. Rút bài đạt Xì Bàng, Xì Dách hoặc Ngũ Linh — hỗ trợ mở phòng đấu cả bàn!',
    emoji: '🃏',
    icon3d: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Joker/3D/joker_3d.png',
    category: 'bai',
    playersLabel: '1 - 8 người',
    badge: 'ONLINE',
    status: 'available',
    gradient: 'from-emerald-900/90 via-green-900/80 to-amber-950/70',
    accentBorder: 'border-emerald-400/40 hover:border-emerald-300',
    tags: ['Bài Tây', 'Online', 'P2P', 'Chơi chung'],
  },
  {
    id: 'loto',
    title: 'Lô Tô Đầu Xuân',
    subtitle: 'Solo & Chơi Phòng P2P',
    description: 'Kêu lô tô giọng Việt với lồng cầu 3D, mua tối đa 2 vé nhiều màu, bộ 60 số không trùng. Hỗ trợ mở phòng chơi chung!',
    emoji: '🎟️',
    icon3d: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Admission%20tickets/3D/admission_tickets_3d.png',
    category: 'multiplayer',
    playersLabel: '1 - 20 người',
    badge: 'ONLINE',
    status: 'available',
    gradient: 'from-amber-700/90 via-orange-800/80 to-red-900/75',
    accentBorder: 'border-emerald-400/45 hover:border-emerald-300',
    tags: ['Online', 'P2P', 'Chơi chung', 'Gia đình'],
  },
  {
    id: 'caoba',
    title: 'Bài Cào 3 Lá',
    subtitle: 'Tính nút nhanh gọn lẹ',
    description: 'So điểm 3 lá cực nhanh: Ba Tây, Liêng, Sáp và cào 9 nút. Chơi đấu Cái hoặc Party 4 tụ!',
    emoji: '🎴',
    icon3d: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Flower%20playing%20cards/3D/flower_playing_cards_3d.png',
    category: 'bai',
    playersLabel: '1 - 4 người',
    badge: 'MỚI',
    status: 'available',
    gradient: 'from-rose-800/90 via-red-900/80 to-amber-950/70',
    accentBorder: 'border-rose-400/45 hover:border-rose-300',
    tags: ['Bài Tây', 'Nhanh', 'Mới'],
  },
  {
    id: 'xocdia',
    title: 'Xóc Đĩa Chẵn / Lẻ',
    subtitle: 'Solo & Chơi Phòng P2P',
    description: 'Lắc 4 đồng xu úp đĩa cực nhanh. Đặt Chẵn, Lẻ, 3 Đỏ/Trắng hoặc Tứ Tử ăn x10 — hỗ trợ mở phòng online!',
    emoji: '🪙',
    icon3d: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Coin/3D/coin_3d.png',
    category: 'dangian',
    playersLabel: '1 - 12 người',
    badge: 'ONLINE',
    status: 'available',
    gradient: 'from-amber-800/90 via-red-900/80 to-stone-950/80',
    accentBorder: 'border-amber-400/45 hover:border-amber-300',
    tags: ['Dân gian', 'Online', 'P2P', 'Chơi chung'],
  },
  {
    id: 'nemvong',
    title: 'Ném Vòng Hội Xuân',
    subtitle: 'Canh chuẩn trúng Linh Vật x5',
    description: 'Game kỹ năng chạm màn hình điện thoại! Canh vòng đúng ô Đinh Mùi 2027 để ăn x5 xu.',
    emoji: '🎯',
    icon3d: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Bullseye/3D/bullseye_3d.png',
    category: 'mayman',
    playersLabel: '1 người chơi',
    badge: 'MỚI',
    status: 'available',
    gradient: 'from-orange-800/90 via-rose-900/80 to-red-950/80',
    accentBorder: 'border-orange-400/45 hover:border-orange-300',
    tags: ['Kỹ năng', 'Hội chợ', 'Mới'],
  },
  {
    id: 'dovui',
    title: 'Đố Vui Tết & Ca Dao',
    subtitle: 'Thử tài phong tục 3 miền',
    description: 'Trả lời câu hỏi thú vị về Tết Việt Nam, mâm ngũ quả, ca dao & năm Đinh Mùi nhận +50 xu/câu!',
    emoji: '🧠',
    icon3d: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Brain/3D/brain_3d.png',
    category: 'mayman',
    playersLabel: '1 - nhiều người',
    badge: 'MỚI',
    status: 'available',
    gradient: 'from-indigo-900/90 via-purple-900/80 to-rose-950/75',
    accentBorder: 'border-indigo-400/45 hover:border-indigo-300',
    tags: ['Trí tuệ', 'Tết 2027', 'Mới'],
  },
  {
    id: 'cangua',
    title: 'Cá Ngựa Dân Gian',
    subtitle: 'Đua ngựa 4 đội chung 1 máy',
    description: 'Trò tuổi thơ cực cuốn dịp Tết! Tung xúc xắc đua về đích, đụng ô là đá đối thủ lùi 3 bước.',
    emoji: '🐴',
    icon3d: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Horse/3D/horse_3d.png',
    category: 'multiplayer',
    playersLabel: '2 - 4 người',
    badge: 'MỚI',
    status: 'available',
    gradient: 'from-emerald-800/90 via-green-900/80 to-teal-950/75',
    accentBorder: 'border-emerald-400/45 hover:border-emerald-300',
    tags: ['Party', 'Dân gian', 'Mới'],
  },
  {
    id: 'nophao',
    title: 'Nổ Pháo Đầu Năm',
    subtitle: 'Chuyền tay điện thoại hồi hộp',
    description: 'Nói đáp án theo chủ đề Tết rồi chuyền máy thật nhanh trước khi dây pháo nổ BÙM!',
    emoji: '🧨',
    icon3d: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Firecracker/3D/firecracker_3d.png',
    category: 'multiplayer',
    playersLabel: '2 - 12 người',
    badge: 'MỚI',
    status: 'available',
    gradient: 'from-red-700/95 via-orange-900/80 to-rose-950/80',
    accentBorder: 'border-yellow-400/45 hover:border-yellow-300',
    tags: ['Party', 'Vui nhộn', 'Mới'],
  },
  {
    id: 'boc-lixi',
    title: 'Bốc Lì Xì Bí Ẩn',
    subtitle: 'Chọn phong bao đỏ may mắn',
    description: 'Bốc 1 trong 9 bao lì xì chứa xu thưởng tối đa Jackpot x5 (500 xu) hoặc thử thách vui đầu năm.',
    emoji: '🧧',
    icon3d: 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/Red%20envelope/3D/red_envelope_3d.png',
    category: 'mayman',
    playersLabel: '1 - nhiều người',
    badge: 'MỚI',
    status: 'available',
    gradient: 'from-red-700/90 via-rose-800/80 to-yellow-900/60',
    accentBorder: 'border-yellow-400/45 hover:border-yellow-300',
    tags: ['Lì xì', 'Jackpot', 'Mới'],
  },
];

export function getGameById(id: string): GameDefinition | undefined {
  return GAMES.find((g) => g.id === id);
}

