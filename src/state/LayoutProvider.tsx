import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

/** How the app is shown in a laptop browser: inside a phone-sized frame, or using the whole window. */
export type ViewMode = 'mobile' | 'full';

/** Width from which the sidebar stays open next to the content. */
export const WIDE_BREAKPOINT = 900;
/** Width of the phone frame in "Mobile view". */
export const PHONE_FRAME_WIDTH = 400;

const STORAGE_KEY = 'kharcha.viewMode';
const isWeb = Platform.OS === 'web';

interface LayoutValue {
  isWeb: boolean;
  viewMode: ViewMode;
  setViewMode(mode: ViewMode): void;
  /** True when the sidebar is shown permanently (wide screen, not in the phone frame). */
  wide: boolean;
  menuOpen: boolean;
  openMenu(): void;
  closeMenu(): void;
}

const LayoutContext = createContext<LayoutValue | null>(null);

function readSavedMode(): ViewMode | null {
  if (!isWeb) return null;
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return v === 'mobile' || v === 'full' ? v : null;
  } catch {
    return null;
  }
}

export function LayoutProvider({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const [viewMode, setMode] = useState<ViewMode>(() => readSavedMode() ?? 'full');
  const [menuOpen, setMenuOpen] = useState(false);

  const setViewMode = useCallback((mode: ViewMode) => {
    setMode(mode);
    setMenuOpen(false);
    if (isWeb) {
      try {
        window.localStorage.setItem(STORAGE_KEY, mode);
      } catch {
        // private mode etc.: the choice just isn't remembered
      }
    }
  }, []);

  const wide = (!isWeb || viewMode === 'full') && width >= WIDE_BREAKPOINT;

  const value = useMemo<LayoutValue>(
    () => ({
      isWeb,
      viewMode,
      setViewMode,
      wide,
      menuOpen: menuOpen && !wide,
      openMenu: () => setMenuOpen(true),
      closeMenu: () => setMenuOpen(false),
    }),
    [viewMode, setViewMode, wide, menuOpen],
  );

  return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
}

export function useLayout(): LayoutValue {
  const value = useContext(LayoutContext);
  if (!value) throw new Error('useLayout must be used inside LayoutProvider');
  return value;
}
