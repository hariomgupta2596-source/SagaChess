import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

export const isNativeApp = (): boolean => {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
};

export const isStandalonePWA = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.matchMedia?.('(display-mode: standalone)').matches === true ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
    );
  } catch {
    return false;
  }
};

/**
 * True when running inside the Android app or as an installed home-screen app.
 * Used to present the streamlined app interface instead of the marketing website.
 */
export const isAppShell = (): boolean => isNativeApp() || isStandalonePWA();

export async function initNativeShell(onBackNavigate?: () => boolean): Promise<() => void> {
  if (!isNativeApp()) return () => {};

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#262421' });
  } catch {
    // ignore on platforms without StatusBar support
  }

  try {
    await SplashScreen.hide();
  } catch {
    // ignore if already hidden
  }

  const handle = await CapApp.addListener('backButton', ({ canGoBack }) => {
    if (onBackNavigate && onBackNavigate()) {
      return;
    }
    if (canGoBack) {
      window.history.back();
    } else {
      void CapApp.exitApp();
    }
  });

  return () => {
    void handle.remove();
  };
}

export async function triggerHaptic(
  kind: 'select' | 'move' | 'capture' | 'check' | 'win' | 'loss' | 'draw'
): Promise<void> {
  try {
    if (isNativeApp()) {
      if (kind === 'select') {
        await Haptics.selectionStart();
        await Haptics.selectionEnd();
      } else if (kind === 'move') {
        await Haptics.impact({ style: ImpactStyle.Light });
      } else if (kind === 'capture') {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } else if (kind === 'check') {
        await Haptics.impact({ style: ImpactStyle.Heavy });
      } else if (kind === 'win') {
        await Haptics.notification({ type: NotificationType.Success });
      } else if (kind === 'loss') {
        await Haptics.notification({ type: NotificationType.Error });
      } else {
        await Haptics.notification({ type: NotificationType.Warning });
      }
      return;
    }

    // Best-effort browser fallback for mobile web/PWA (avoid Chrome warning before user tap)
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function' &&
      (typeof navigator.userActivation === 'undefined' || navigator.userActivation.hasBeenActive)
    ) {
      const ms =
        kind === 'check' ? [18, 28, 18] : kind === 'capture' ? 18 : kind === 'win' ? [20, 30, 35] : 10;
      navigator.vibrate(ms);
    }
  } catch {
    // haptics are always best-effort
  }
}
