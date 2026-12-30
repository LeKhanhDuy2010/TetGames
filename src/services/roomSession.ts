export interface StoredRoomSession {
  game: 'loto' | 'xidach' | 'xocdia' | 'baucua';
  roomCode: string;
  playerId: string;
  playerName: string;
  avatar: string;
  isHost: boolean;
  savedAt: number;
}

const KEY_PREFIX = 'tet_last_room_v1_';
const MAX_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours

export function saveRoomSession(session: Omit<StoredRoomSession, 'savedAt'>) {
  try {
    localStorage.setItem(
      `${KEY_PREFIX}${session.game}`,
      JSON.stringify({ ...session, savedAt: Date.now() })
    );
  } catch {
    // ignore storage errors
  }
}

export function loadRoomSession(game: StoredRoomSession['game']): StoredRoomSession | null {
  try {
    const raw = localStorage.getItem(`${KEY_PREFIX}${game}`);
    if (!raw) return null;
    const parsed: StoredRoomSession = JSON.parse(raw);
    if (!parsed?.roomCode || !parsed?.playerId) return null;
    if (Date.now() - (parsed.savedAt || 0) > MAX_AGE_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearRoomSession(game: StoredRoomSession['game']) {
  try {
    localStorage.removeItem(`${KEY_PREFIX}${game}`);
  } catch {
    // ignore
  }
}
