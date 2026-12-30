import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { StreakModal } from './components/StreakModal';
import { AppProvider, useApp } from './context/AppContext';
import { getDisplayStreak, isFlameLitToday } from './engine/streak';
import { initNativeShell } from './mobile/nativeBridge';
import { AboutPage } from './pages/AboutPage';
import { LandingPage } from './pages/LandingPage';
import { NewGamePage } from './pages/NewGamePage';
import { PlayPage } from './pages/PlayPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

const StreakModalHost: React.FC = () => {
  const navigate = useNavigate();
  const {
    streakModalOpen,
    closeStreakModal,
    profile,
    history,
    settings,
    updateSettings,
    user,
    openAuthModal,
  } = useApp();
  return (
    <StreakModal
      open={streakModalOpen}
      onClose={closeStreakModal}
      dailyStreak={getDisplayStreak(profile)}
      bestDailyStreak={profile.bestDailyStreak ?? 0}
      flameLitToday={isFlameLitToday(profile)}
      activeDays={profile.activeDays ?? []}
      history={history}
      remindersEnabled={settings.streakRemindersEnabled}
      onEnableReminders={() => updateSettings({ streakRemindersEnabled: true })}
      isGuest={!user}
      onPromptLogin={() =>
        openAuthModal('Log in or sign up so your daily flame streak stays saved forever.')
      }
      onPlayNow={() => navigate('/new-game')}
    />
  );
};

const NativeShellController: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    void initNativeShell(() => {
      if (location.pathname !== '/') {
        navigate(-1);
        return true;
      }
      return false;
    }).then((fn) => {
      cleanup = fn;
    });
    return () => {
      cleanup?.();
    };
  }, [location.pathname, navigate]);

  return null;
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <NativeShellController />
        <StreakModalHost />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/new-game" element={<NewGamePage />} />
          <Route path="/play" element={<PlayPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
