import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { AuthModal } from '../components/AuthModal';
import { NotificationPromptModal } from '../components/NotificationPromptModal';
import { soundEngine } from '../engine/soundEngine';
import { computeUpdatedDailyStreak } from '../engine/streak';
import {
  getNotificationPermissionState,
  hasPlayedGameToday,
  requestStreakNotificationPermission,
  syncStreakReminder,
} from '../mobile/streakNotifications';
import {
  calculateEloDelta,
  loadActiveGameConfig,
  loadGameHistory,
  loadProfile,
  loadSettings,
  resetAllData,
  saveActiveGameConfig,
  saveGameHistory,
  saveProfile,
  saveSettings,
} from '../engine/storage';
import {
  ActiveGameConfig,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  GameSettings,
  SavedGame,
  STARTING_RATING,
  UserProfile,
} from '../engine/types';
import {
  createLocalAvatarDataUrl,
  deleteUserGame,
  fetchUserGames,
  fetchUserProfileAndSettings,
  insertUserGame,
  supabase,
  uploadAvatarImage,
  upsertUserProfile,
} from '../lib/supabase';

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  syncingAccount: boolean;
  openAuthModal: (message?: string) => void;
  closeAuthModal: () => void;
  streakModalOpen: boolean;
  openStreakModal: () => void;
  closeStreakModal: () => void;
  signOut: () => Promise<void>;
  settings: GameSettings;
  updateSettings: (patch: Partial<GameSettings>) => void;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  uploadAvatar: (file: File) => Promise<string>;
  history: SavedGame[];
  saveGameResult: (
    game: Omit<SavedGame, 'id' | 'ratingBefore' | 'ratingAfter' | 'ratingDelta'>
  ) => SavedGame;
  deleteGame: (id: string) => void;
  activeConfig: ActiveGameConfig;
  setActiveConfig: (config: ActiveGameConfig) => void;
  reviewGameTarget: SavedGame | null;
  setReviewGameTarget: (game: SavedGame | null) => void;
  reloadFromStorage: () => void;
  clearAllLocalData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeGuestProfile(): UserProfile {
  return {
    ...DEFAULT_PROFILE,
    rating: STARTING_RATING,
    highestRating: STARTING_RATING,
    ratingHistory: [{ date: new Date().toISOString(), rating: STARTING_RATING }],
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncingAccount, setSyncingAccount] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMessage, setAuthModalMessage] = useState<string | undefined>(undefined);
  const [streakModalOpen, setStreakModalOpen] = useState(false);
  const [notifPromptOpen, setNotifPromptOpen] = useState(false);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [history, setHistory] = useState<SavedGame[]>(() => loadGameHistory());
  const [activeConfig, setActiveConfigState] = useState<ActiveGameConfig>(() =>
    loadActiveGameConfig(loadSettings())
  );
  const [reviewGameTarget, setReviewGameTarget] = useState<SavedGame | null>(null);

  const userRef = useRef<User | null>(null);
  const profileRef = useRef<UserProfile>(profile);
  const settingsRef = useRef<GameSettings>(settings);
  const loadedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    soundEngine.configure(settings.soundEnabled, settings.soundVolume);
  }, [settings.soundEnabled, settings.soundVolume]);

  const hydrateFromCloud = useCallback(async (authUser: User) => {
    if (loadedUserIdRef.current === authUser.id) return;
    loadedUserIdRef.current = authUser.id;
    setSyncingAccount(true);
    try {
      const [cloudBundle, cloudGames] = await Promise.all([
        fetchUserProfileAndSettings(authUser.id),
        fetchUserGames(authUser.id),
      ]);

      if (cloudBundle) {
        const { nextProfile: streakedProfile } = computeUpdatedDailyStreak(cloudBundle.profile);
        setProfile(streakedProfile);
        saveProfile(streakedProfile);
        const mergedSettings = cloudBundle.settings
          ? { ...DEFAULT_SETTINGS, ...settingsRef.current, ...cloudBundle.settings }
          : settingsRef.current;
        if (cloudBundle.settings) {
          setSettings(mergedSettings);
          saveSettings(mergedSettings);
        }
        // Sync updated daily streak back to Supabase if day rolled over
        if (streakedProfile !== cloudBundle.profile) {
          void upsertUserProfile(authUser.id, streakedProfile, mergedSettings);
        }
      } else {
        // Fallback if trigger hasn't settled yet: seed profile with starting rating 700
        const meta = authUser.user_metadata ?? {};
        const seedName =
          String(meta.full_name || meta.name || authUser.email?.split('@')[0] || 'Player')
            .trim()
            .slice(0, 24) || 'Player';
        const seedAvatar = (meta.avatar_url || meta.picture || null) as string | null;
        const { nextProfile: fresh } = computeUpdatedDailyStreak({
          ...makeGuestProfile(),
          name: seedName,
          avatarUrl: seedAvatar,
        });
        setProfile(fresh);
        saveProfile(fresh);
        await upsertUserProfile(authUser.id, fresh, settingsRef.current);
      }

      setHistory(cloudGames);
      saveGameHistory(cloudGames);
    } catch {
      // Keep UI responsive if network briefly drops
    } finally {
      setSyncingAccount(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      setAuthReady(true);
      if (sessionUser) {
        void hydrateFromCloud(sessionUser);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      setAuthReady(true);

      if (sessionUser) {
        if (event === 'SIGNED_IN' || loadedUserIdRef.current !== sessionUser.id) {
          setAuthModalOpen(false);
          void hydrateFromCloud(sessionUser);
        }
      } else {
        loadedUserIdRef.current = null;
        if (event === 'SIGNED_OUT') {
          const guest = makeGuestProfile();
          setProfile(guest);
          setHistory([]);
          saveProfile(guest);
          saveGameHistory([]);
        }
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [hydrateFromCloud]);

  const openAuthModal = useCallback((message?: string) => {
    setAuthModalMessage(message);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const openStreakModal = useCallback(() => {
    setStreakModalOpen(true);
  }, []);

  const closeStreakModal = useCallback(() => {
    setStreakModalOpen(false);
  }, []);

  // Ensure today's daily streak is marked active on app open (for guest session too)
  useEffect(() => {
    setProfile((prev) => {
      const { changed, nextProfile } = computeUpdatedDailyStreak(prev);
      return changed ? nextProfile : prev;
    });
  }, []);

  // Schedule/reschedule end-of-day (9 PM) streak reminder silently (never re-prompts OS permission)
  useEffect(() => {
    const playedToday = hasPlayedGameToday(history);
    void syncStreakReminder({
      enabled: settings.streakRemindersEnabled,
      streak: profile.dailyStreak ?? 1,
      playedToday,
      requestIfDefault: false,
    });
  }, [settings.streakRemindersEnabled, profile.dailyStreak, history]);

  // One-time notification permission prompt per user (never asks again once answered)
  useEffect(() => {
    if (!authReady || syncingAccount || authModalOpen || streakModalOpen) return;
    const key = `gambit_notif_prompted_${user?.id ?? 'guest'}`;
    let alreadyPromptedLocal = false;
    try {
      alreadyPromptedLocal = localStorage.getItem(key) === '1';
    } catch {
      alreadyPromptedLocal = false;
    }
    if (alreadyPromptedLocal || (user && profile.notificationPrompted)) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void getNotificationPermissionState().then((perm) => {
        if (cancelled) return;
        if (perm === 'default') {
          setNotifPromptOpen(true);
        } else {
          // Already granted or blocked at OS/browser level — mark prompted so we never ask again
          try {
            localStorage.setItem(key, '1');
          } catch {
            // ignore
          }
        }
      });
    }, 1100);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [authReady, syncingAccount, user, profile.notificationPrompted, authModalOpen, streakModalOpen]);

  const markNotificationPrompted = useCallback(() => {
    const currentUser = userRef.current;
    const key = `gambit_notif_prompted_${currentUser?.id ?? 'guest'}`;
    try {
      localStorage.setItem(key, '1');
    } catch {
      // ignore
    }
    setProfile((prev) => {
      const next = { ...prev, notificationPrompted: true };
      saveProfile(next);
      if (currentUser) {
        void upsertUserProfile(currentUser.id, next, settingsRef.current);
      }
      return next;
    });
    setNotifPromptOpen(false);
  }, []);

  const handleAllowNotifications = useCallback(async () => {
    markNotificationPrompted();
    const granted = await requestStreakNotificationPermission();
    if (granted) {
      updateSettings({ streakRemindersEnabled: true });
      await syncStreakReminder({
        enabled: true,
        streak: profileRef.current.dailyStreak ?? 1,
        playedToday: hasPlayedGameToday(history),
        requestIfDefault: false,
      });
    }
  }, [markNotificationPrompted, history]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    loadedUserIdRef.current = null;
    const guest = makeGuestProfile();
    setUser(null);
    setProfile(guest);
    setHistory([]);
    saveProfile(guest);
    saveGameHistory([]);
  }, []);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      const currentUser = userRef.current;
      if (currentUser) {
        void upsertUserProfile(currentUser.id, profileRef.current, next);
      }
      return next;
    });
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      saveProfile(next);
      const currentUser = userRef.current;
      if (currentUser) {
        void upsertUserProfile(currentUser.id, next, settingsRef.current);
      }
      return next;
    });
  }, []);

  const uploadAvatar = useCallback(
    async (file: File): Promise<string> => {
      const currentUser = userRef.current;
      if (currentUser) {
        const publicUrl = await uploadAvatarImage(currentUser.id, file);
        const nextProfile = { ...profileRef.current, avatarUrl: publicUrl };
        setProfile(nextProfile);
        saveProfile(nextProfile);
        await upsertUserProfile(currentUser.id, nextProfile, settingsRef.current);
        return publicUrl;
      }
      // Guest preview only (does not persist to cloud until signed in)
      const dataUrl = await createLocalAvatarDataUrl(file);
      const nextProfile = { ...profileRef.current, avatarUrl: dataUrl };
      setProfile(nextProfile);
      return dataUrl;
    },
    []
  );

  const setActiveConfig = useCallback((config: ActiveGameConfig) => {
    setActiveConfigState(config);
    saveActiveGameConfig(config);
  }, []);

  const saveGameResult = useCallback(
    (game: Omit<SavedGame, 'id' | 'ratingBefore' | 'ratingAfter' | 'ratingDelta'>) => {
      const currentProfile = profileRef.current;
      let delta = 0;
      if (game.mode === 'bot' && game.opponentRating !== null) {
        const score = game.result === 'win' ? 1 : game.result === 'draw' ? 0.5 : 0;
        delta = calculateEloDelta(currentProfile.rating, game.opponentRating, score);
      }

      const ratingBefore = currentProfile.rating;
      const ratingAfter = Math.max(200, ratingBefore + delta);
      const savedGame: SavedGame = {
        ...game,
        id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        ratingBefore,
        ratingAfter,
        ratingDelta: delta,
      };

      const nextStreak = game.result === 'win' ? currentProfile.currentStreak + 1 : 0;
      const { nextProfile } = computeUpdatedDailyStreak({
        ...currentProfile,
        rating: ratingAfter,
        wins: currentProfile.wins + (game.result === 'win' ? 1 : 0),
        losses: currentProfile.losses + (game.result === 'loss' ? 1 : 0),
        draws: currentProfile.draws + (game.result === 'draw' ? 1 : 0),
        currentStreak: nextStreak,
        bestStreak: Math.max(currentProfile.bestStreak, nextStreak),
        highestRating: Math.max(currentProfile.highestRating, ratingAfter),
        ratingHistory:
          game.mode === 'bot'
            ? [
                ...currentProfile.ratingHistory.slice(-79),
                { date: savedGame.date, rating: ratingAfter, gameId: savedGame.id },
              ]
            : currentProfile.ratingHistory,
      });

      setProfile(nextProfile);
      setHistory((prev) => [savedGame, ...prev].slice(0, 100));

      const currentUser = userRef.current;
      if (currentUser) {
        // Persist to database for signed-in users
        saveProfile(nextProfile);
        saveGameHistory([savedGame, ...history].slice(0, 100));
        void upsertUserProfile(currentUser.id, nextProfile, settingsRef.current);
        void insertUserGame(currentUser.id, savedGame);
      }
      // Note: guests see session results live, and are prompted to log in to store progress.
      return savedGame;
    },
    [history]
  );

  const deleteGame = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((g) => g.id !== id);
      if (userRef.current) {
        saveGameHistory(next);
        void deleteUserGame(userRef.current.id, id);
      }
      return next;
    });
  }, []);

  const reloadFromStorage = useCallback(() => {
    const s = loadSettings();
    const p = loadProfile();
    const h = loadGameHistory();
    setSettings(s);
    setProfile(p);
    setHistory(h);
    setActiveConfigState(loadActiveGameConfig(s));
    if (userRef.current) {
      void upsertUserProfile(userRef.current.id, p, s);
    }
  }, []);

  const clearAllLocalData = useCallback(() => {
    resetAllData();
    const guest = makeGuestProfile();
    setSettings(DEFAULT_SETTINGS);
    setProfile(guest);
    setHistory([]);
    setActiveConfigState(loadActiveGameConfig(DEFAULT_SETTINGS));
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        syncingAccount,
        openAuthModal,
        closeAuthModal,
        streakModalOpen,
        openStreakModal,
        closeStreakModal,
        signOut,
        settings,
        updateSettings,
        profile,
        updateProfile,
        uploadAvatar,
        history,
        saveGameResult,
        deleteGame,
        activeConfig,
        setActiveConfig,
        reviewGameTarget,
        setReviewGameTarget,
        reloadFromStorage,
        clearAllLocalData,
      }}
    >
      {children}
      <AuthModal open={authModalOpen} onClose={closeAuthModal} contextMessage={authModalMessage} />
      <NotificationPromptModal
        open={notifPromptOpen}
        dailyStreak={profile.dailyStreak ?? 1}
        onAllow={handleAllowNotifications}
        onDismiss={markNotificationPrompted}
      />
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
