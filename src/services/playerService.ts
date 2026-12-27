import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  increment,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, isFirebaseConfigured } from './firebase';
import { SEASON_CONFIG } from '../config/season';

export interface PlayerProfile {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  coins: number;
  gamesPlayed: number;
  isGuest: boolean;
  role?: 'admin' | 'player';
  lastPlayedGame?: string;
  lastCheckInDate?: string | null;
  checkInStreak?: number;
}

export interface SiteSettings {
  announcement: string;
  disabledGameIds: string[];
}

export const GUEST_INITIAL_COINS = 500;
export const USER_INITIAL_COINS = 10000;
export const CHECK_IN_REWARDS = [500, 700, 1000, 1200, 1500, 2000, 3000];

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCheckInRewardForStreak(streak: number): number {
  const idx = Math.max(0, Math.min(streak - 1, CHECK_IN_REWARDS.length - 1));
  return CHECK_IN_REWARDS[idx];
}

// Guest always starts fresh with 500 xu per session (F5 resets to 500 xu).
export function createGuestProfile(): PlayerProfile {
  return {
    uid: 'guest-' + Math.random().toString(36).slice(2, 8),
    displayName: 'Khách Mùa Xuân',
    email: null,
    photoURL: null,
    coins: GUEST_INITIAL_COINS,
    gamesPlayed: 0,
    isGuest: true,
    lastCheckInDate: null,
    checkInStreak: 0,
  };
}

export async function syncFirebasePlayer(user: User): Promise<PlayerProfile> {
  const fallback: PlayerProfile = {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Người Chơi',
    email: user.email,
    photoURL: user.photoURL,
    coins: USER_INITIAL_COINS,
    gamesPlayed: 0,
    isGuest: false,
    lastCheckInDate: null,
    checkInStreak: 0,
  };

  if (!db || !isFirebaseConfigured) {
    return fallback;
  }

  try {
    const ref = doc(db, SEASON_CONFIG.firestoreCollection, user.uid);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: fallback.displayName,
        email: user.email,
        photoURL: user.photoURL,
        coins: USER_INITIAL_COINS,
        gamesPlayed: 0,
        lastCheckInDate: null,
        checkInStreak: 0,
        seasonYear: SEASON_CONFIG.year,
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
      return fallback;
    }

    const data = snap.data();
    await updateDoc(ref, {
      displayName: fallback.displayName,
      photoURL: user.photoURL,
      lastLoginAt: serverTimestamp(),
    });

    return {
      uid: user.uid,
      displayName: data.displayName || fallback.displayName,
      email: data.email ?? user.email,
      photoURL: data.photoURL ?? user.photoURL,
      coins: typeof data.coins === 'number' ? data.coins : USER_INITIAL_COINS,
      gamesPlayed: typeof data.gamesPlayed === 'number' ? data.gamesPlayed : 0,
      isGuest: false,
      role: data.role === 'admin' ? 'admin' : 'player',
      lastPlayedGame: data.lastPlayedGame,
      lastCheckInDate: data.lastCheckInDate ?? null,
      checkInStreak: typeof data.checkInStreak === 'number' ? data.checkInStreak : 0,
    };
  } catch (err) {
    console.warn('Firestore sync failed, falling back to basic profile:', err);
    return fallback;
  }
}

export async function updatePlayerCoinsInDb(uid: string, newCoins: number): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  try {
    const ref = doc(db, SEASON_CONFIG.firestoreCollection, uid);
    await updateDoc(ref, {
      coins: Math.max(0, Math.round(newCoins)),
      lastUpdatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Failed to persist coins:', err);
  }
}

export async function claimDailyCheckInInDb(
  profile: PlayerProfile
): Promise<{ ok: boolean; reward?: number; newStreak?: number; dateKey?: string; error?: string }> {
  const today = getTodayDateKey();
  if (profile.lastCheckInDate === today) {
    return { ok: false, error: 'Hôm nay bạn đã điểm danh rồi!' };
  }

  const yesterday = getYesterdayDateKey();
  const currentStreak = profile.checkInStreak || 0;
  const newStreak = profile.lastCheckInDate === yesterday ? currentStreak + 1 : 1;
  const reward = getCheckInRewardForStreak(newStreak);

  if (!db || !isFirebaseConfigured) {
    return { ok: true, reward, newStreak, dateKey: today };
  }

  try {
    const ref = doc(db, SEASON_CONFIG.firestoreCollection, profile.uid);
    await updateDoc(ref, {
      coins: increment(reward),
      lastCheckInDate: today,
      checkInStreak: newStreak,
      lastLoginAt: serverTimestamp(),
    });
    return { ok: true, reward, newStreak, dateKey: today };
  } catch (err: any) {
    console.warn('Daily check-in failed:', err);
    return { ok: false, error: err?.message || 'Điểm danh thất bại. Vui lòng thử lại.' };
  }
}

export async function recordGameVisit(uid: string, gameId: string, isGuest: boolean): Promise<void> {
  if (isGuest || !db || !isFirebaseConfigured) return;

  try {
    const ref = doc(db, SEASON_CONFIG.firestoreCollection, uid);
    await updateDoc(ref, {
      gamesPlayed: increment(1),
      lastPlayedGame: gameId,
      lastLoginAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Could not record game visit:', err);
  }
}

export async function fetchLeaderboard(topN = 20): Promise<PlayerProfile[]> {
  if (!db || !isFirebaseConfigured) {
    return [];
  }

  try {
    const q = query(
      collection(db, SEASON_CONFIG.firestoreCollection),
      orderBy('coins', 'desc'),
      limit(topN)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: data.uid || d.id,
        displayName: data.displayName || 'Người Chơi',
        email: data.email || null,
        photoURL: data.photoURL || null,
        coins: typeof data.coins === 'number' ? data.coins : 0,
        gamesPlayed: typeof data.gamesPlayed === 'number' ? data.gamesPlayed : 0,
        isGuest: false,
        role: data.role === 'admin' ? 'admin' : 'player',
        lastPlayedGame: data.lastPlayedGame,
        lastCheckInDate: data.lastCheckInDate ?? null,
        checkInStreak: typeof data.checkInStreak === 'number' ? data.checkInStreak : 0,
      };
    });
  } catch (err) {
    console.warn('Failed to fetch leaderboard:', err);
    return [];
  }
}

// ===== ADMIN & LIVE SITE SETTINGS HELPERS =====
const SETTINGS_COLLECTION = 'tet_games_config';
const SETTINGS_DOC = 'settings';

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const defaults: SiteSettings = { announcement: '', disabledGameIds: [] };
  if (!db || !isFirebaseConfigured) return defaults;
  try {
    const snap = await getDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC));
    if (!snap.exists()) return defaults;
    const data = snap.data();
    return {
      announcement: typeof data.announcement === 'string' ? data.announcement : '',
      disabledGameIds: Array.isArray(data.disabledGameIds) ? data.disabledGameIds : [],
    };
  } catch {
    return defaults;
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  await setDoc(
    doc(db, SETTINGS_COLLECTION, SETTINGS_DOC),
    {
      announcement: settings.announcement,
      disabledGameIds: settings.disabledGameIds,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function adminAdjustCoins(uid: string, newCoins: number): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  await updateDoc(doc(db, SEASON_CONFIG.firestoreCollection, uid), {
    coins: Math.max(0, Math.round(newCoins)),
    lastUpdatedAt: serverTimestamp(),
  });
}

export async function adminResetCheckIn(uid: string): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  await updateDoc(doc(db, SEASON_CONFIG.firestoreCollection, uid), {
    lastCheckInDate: null,
    checkInStreak: 0,
    lastUpdatedAt: serverTimestamp(),
  });
}

export async function adminGiveBonusAll(uids: string[], amount: number): Promise<void> {
  if (!db || !isFirebaseConfigured || amount === 0) return;
  await Promise.all(
    uids.map((uid) =>
      updateDoc(doc(db, SEASON_CONFIG.firestoreCollection, uid), {
        coins: increment(amount),
        lastUpdatedAt: serverTimestamp(),
      })
    )
  );
}
