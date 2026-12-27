export interface Player {
  id: string;
  name: string;
  avatar: string;
  coins: number;
  bets: Record<string, number>; // itemId -> amount
  isHost?: boolean;
  isSpeaking?: boolean;
  isMicOn?: boolean;
  lastChat?: string;
  lastChatTime?: number;
}

export interface BauCuaDice {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface WinnerSummary {
  name: string;
  avatar: string;
  profit: number;
  isHost?: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  time: string;
  isSystem?: boolean;
}

export interface RoomState {
  roomCode: string;
  roomName: string;
  hostId: string;
  hostName: string;
  players: Player[];
  status: 'betting' | 'shaking' | 'closed' | 'open';
  dices: BauCuaDice[];
  history: BauCuaDice[][];
  lastWinners: WinnerSummary[];
  hostRoundProfit?: number; // Số xu Nhà Cái thắng (+) hoặc thua (-) ván này
  mode: 'online' | 'local';
  chatMessages?: ChatMessage[];
}

export type NetworkMessage =
  | { type: 'JOIN'; player: Player }
  | { type: 'ROOM_UPDATE'; state: RoomState }
  | { type: 'BET'; playerId: string; itemId: string; amount: number }
  | { type: 'CLEAR_BET'; playerId: string }
  | { type: 'SHAKE' }
  | { type: 'OPEN'; dices: BauCuaDice[]; winners: WinnerSummary[]; hostRoundProfit: number }
  | { type: 'NEXT_ROUND' }
  | { type: 'CHANGE_HOST'; newHostId: string; newHostName: string }
  | { type: 'EMOJI'; sender: string; emoji: string }
  | { type: 'REQUEST_COINS'; playerId: string }
  | { type: 'CHAT'; message: ChatMessage }
  | { type: 'USER_SPEAKING'; playerId: string; isSpeaking: boolean; isMicOn: boolean };
