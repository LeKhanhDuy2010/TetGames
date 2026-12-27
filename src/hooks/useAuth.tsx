import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../services/firebase';
import {
  claimDailyCheckInInDb,
  createGuestProfile,
  getCheckInRewardForStreak,
  getTodayDateKey,
  getYesterdayDateKey,
  syncFirebasePlayer,
  updatePlayerCoinsInDb,
  type PlayerProfile,
} from '../services/playerService';

interface CheckInResult {
  ok: boolean;
  reward?: number;
  streak?: number;
  error?: string;
}

interface AuthContextType {
  player: PlayerProfile;
  loading: boolean;
  isAdmin: boolean;
  authError: string | null;
  isFirebaseConfigured: boolean;
  hasCheckedInToday: boolean;
  nextCheckInReward: number;
  nextCheckInStreak: number;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateCoins: (delta: number) => void;
  setCoinsBalance: (newAmount: number) => void;
  claimDailyCheckIn: () => Promise<CheckInResult>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextType>({
  player: createGuestProfile(),
  loading: true,
  isAdmin: false,
  authError: null,
  isFirebaseConfigured,
  hasCheckedInToday: false,
  nextCheckInReward: 500,
  nextCheckInStreak: 1,
  signInWithGoogle: async () => {},
  signOutUser: async () => {},
  updateCoins: () => {},
  setCoinsBalance: () => {},
  claimDailyCheckIn: async () => ({ ok: false }),
  clearAuthError: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [player, setPlayer] = useState<PlayerProfile>(() => createGuestProfile());
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);
  const playerRef = useRef<PlayerProfile>(player);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  useEffect(() => {
    if (!auth || !isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const synced = await syncFirebasePlayer(firebaseUser);
        setPlayer(synced);
        localStorage.setItem('player_nickname', synced.displayName);
      } else {
        setPlayer(createGuestProfile());
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    if (!auth || !googleProvider || !isFirebaseConfigured) {
      setAuthError('Chưa cấu hình Firebase (.env). Hiện bạn đang chơi ở chế độ Khách (500 xu).');
      return;
    }

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') {
        return;
      }
      if (err?.code === 'auth/unauthorized-domain') {
        setAuthError(
          'Domain chưa được cấp phép trên Firebase Console (Authentication → Settings → Authorized domains).'
        );
      } else if (err?.code === 'auth/operation-not-allowed') {
        setAuthError(
          'Chưa bật đăng nhập Google trên Firebase Console (Authentication → Sign-in method → Google).'
        );
      } else {
        setAuthError(err?.message || 'Đăng nhập Google thất bại. Vui lòng thử lại.');
      }
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    if (auth && isFirebaseConfigured) {
      await signOut(auth);
    }
    setPlayer(createGuestProfile());
  };

  const updateCoins = useCallback((delta: number) => {
    setPlayer((prev) => {
      const nextCoins = Math.max(0, prev.coins + delta);
      if (!prev.isGuest) {
        updatePlayerCoinsInDb(prev.uid, nextCoins);
      }
      return { ...prev, coins: nextCoins };
    });
  }, []);

  const setCoinsBalance = useCallback((newAmount: number) => {
    setPlayer((prev) => {
      const nextCoins = Math.max(0, Math.round(newAmount));
      if (!prev.isGuest) {
        updatePlayerCoinsInDb(prev.uid, nextCoins);
      }
      return { ...prev, coins: nextCoins };
    });
  }, []);

  const today = getTodayDateKey();
  const yesterday = getYesterdayDateKey();
  const hasCheckedInToday = !player.isGuest && player.lastCheckInDate === today;
  const nextCheckInStreak = player.isGuest
    ? 1
    : player.lastCheckInDate === yesterday
    ? (player.checkInStreak || 0) + 1
    : player.lastCheckInDate === today
    ? player.checkInStreak || 1
    : 1;
  const nextCheckInReward = getCheckInRewardForStreak(nextCheckInStreak);

  const claimDailyCheckIn = useCallback(async (): Promise<CheckInResult> => {
    const current = playerRef.current;
    if (current.isGuest) {
      return { ok: false, error: 'Hãy đăng nhập Google để điểm danh nhận thưởng mỗi ngày!' };
    }

    const res = await claimDailyCheckInInDb(current);
    if (res.ok && res.reward && res.newStreak && res.dateKey) {
      setPlayer((prev) => ({
        ...prev,
        coins: prev.coins + res.reward!,
        checkInStreak: res.newStreak,
        lastCheckInDate: res.dateKey,
      }));
      return { ok: true, reward: res.reward, streak: res.newStreak };
    }
    return { ok: false, error: res.error };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        player,
        loading,
        isAdmin: !player.isGuest && player.role === 'admin',
        authError,
        isFirebaseConfigured,
        hasCheckedInToday,
        nextCheckInReward,
        nextCheckInStreak,
        signInWithGoogle,
        signOutUser,
        updateCoins,
        setCoinsBalance,
        claimDailyCheckIn,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
