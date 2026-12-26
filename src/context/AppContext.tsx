import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { soundEngine } from '../engine/soundEngine';
import {
  loadActiveGameConfig,
  loadGameHistory,
  loadProfile,
  loadSettings,
  recordFinishedGame,
  resetAllData,
  saveActiveGameConfig,
  saveGameHistory,
  saveProfile,
  saveSettings,
} from '../engine/storage';
import {
  ActiveGameConfig,
  GameSettings,
  SavedGame,
  UserProfile,
} from '../engine/types';

interface AppContextValue {
  settings: GameSettings;
  updateSettings: (patch: Partial<GameSettings>) => void;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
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

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [history, setHistory] = useState<SavedGame[]>(() => loadGameHistory());
  const [activeConfig, setActiveConfigState] = useState<ActiveGameConfig>(() =>
    loadActiveGameConfig(loadSettings())
  );
  const [reviewGameTarget, setReviewGameTarget] = useState<SavedGame | null>(null);

  useEffect(() => {
    soundEngine.configure(settings.soundEnabled, settings.soundVolume);
  }, [settings.soundEnabled, settings.soundVolume]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      saveProfile(next);
      return next;
    });
  }, []);

  const setActiveConfig = useCallback((config: ActiveGameConfig) => {
    setActiveConfigState(config);
    saveActiveGameConfig(config);
  }, []);

  const saveGameResult = useCallback(
    (game: Omit<SavedGame, 'id' | 'ratingBefore' | 'ratingAfter' | 'ratingDelta'>) => {
      const { savedGame, profile: nextProfile } = recordFinishedGame(game);
      setProfile(nextProfile);
      setHistory((prev) => [savedGame, ...prev].slice(0, 100));
      return savedGame;
    },
    []
  );

  const deleteGame = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((g) => g.id !== id);
      saveGameHistory(next);
      return next;
    });
  }, []);

  const reloadFromStorage = useCallback(() => {
    const s = loadSettings();
    setSettings(s);
    setProfile(loadProfile());
    setHistory(loadGameHistory());
    setActiveConfigState(loadActiveGameConfig(s));
  }, []);

  const clearAllLocalData = useCallback(() => {
    resetAllData();
    reloadFromStorage();
  }, [reloadFromStorage]);

  return (
    <AppContext.Provider
      value={{
        settings,
        updateSettings,
        profile,
        updateProfile,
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
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
