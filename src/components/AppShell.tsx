import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '../i18n/I18nProvider';
import { useAppSettings } from '../state/AppSettingsProvider';
import { PHONE_FRAME_WIDTH, useLayout } from '../state/LayoutProvider';
import { colors, radius, spacing } from '../ui/theme';
import { installWebFocusStyles } from '../ui/webFocusStyles';
import { Sidebar } from './Sidebar';
import { Icon } from '../ui/Icon';

installWebFocusStyles();

const SIDEBAR_WIDTH = 260;
const DRAWER_WIDTH = 280;
const useNativeDriver = Platform.OS !== 'web';

/**
 * Frame around every screen:
 * - wide screens: permanent sidebar on the left, screens on the right
 * - phones / narrow: screens full width, sidebar slides in from the menu button
 * - laptop browser in "Mobile view": the app sits in a phone-sized frame
 */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useT();
  const { settings } = useAppSettings();
  const { isWeb, viewMode, setViewMode, wide } = useLayout();
  const { width } = useWindowDimensions();
  const showMenu = settings.onboarded; // no menu during first-launch setup

  const app = (
    <View style={styles.row}>
      {showMenu && wide ? (
        <View style={styles.sidebar}>
          <Sidebar />
        </View>
      ) : null}
      <View style={styles.main}>{children}</View>
      {showMenu && !wide ? <Drawer /> : null}
    </View>
  );

  // A browser that is already phone-sized (e.g. on a real phone) needs no frame.
  if (!(isWeb && viewMode === 'mobile' && width >= PHONE_FRAME_WIDTH + 100)) return app;

  return (
    <View style={styles.desk}>
      <View style={styles.phone}>{app}</View>
      <Pressable onPress={() => setViewMode('full')} style={styles.fullButton} accessibilityRole="button">
        <Icon name="desktop-outline" size={16} color={colors.primaryDark} />
        <Text style={styles.fullButtonText}>{t('view.full')}</Text>
      </Pressable>
    </View>
  );
}

/** Slide-in menu for narrow screens, drawn over the app (stays inside the phone frame on web). */
function Drawer() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { menuOpen, closeMenu } = useLayout();
  const [progress] = useState(() => new Animated.Value(0));
  const [mounted, setMounted] = useState(menuOpen);
  // Mount as soon as the menu opens (state update during render, no extra effect pass).
  if (menuOpen && !mounted) setMounted(true);

  useEffect(() => {
    Animated.timing(progress, { toValue: menuOpen ? 1 : 0, duration: 200, useNativeDriver }).start(({ finished }) => {
      if (finished && !menuOpen) setMounted(false);
    });
  }, [menuOpen, progress]);

  if (!mounted) return null;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={closeMenu} accessibilityLabel={t('nav.close')} />
      </Animated.View>
      <Animated.View
        style={[
          styles.drawer,
          { paddingTop: insets.top, paddingBottom: insets.bottom },
          { transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-DRAWER_WIDTH, 0] }) }] },
        ]}
      >
        <Sidebar onNavigate={closeMenu} />
      </Animated.View>
    </View>
  );
}

/** Menu button for screen headers on narrow screens (hidden when the sidebar is always visible). */
export function MenuButton() {
  const t = useT();
  const { wide, openMenu } = useLayout();
  if (wide) return null;
  return (
    <Pressable onPress={openMenu} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('nav.menu')} style={styles.menuButton}>
      <Icon name="menu-outline" size={26} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', backgroundColor: colors.background },
  sidebar: { width: SIDEBAR_WIDTH },
  main: { flex: 1, minWidth: 0 },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(10,15,40,0.45)' },
  drawer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: DRAWER_WIDTH,
    backgroundColor: colors.primaryDark,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 2, height: 0 },
  },
  desk: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DDE5F2',
    padding: spacing.lg,
  },
  phone: {
    width: PHONE_FRAME_WIDTH,
    height: '100%',
    maxHeight: 860,
    borderRadius: 36,
    borderWidth: 10,
    borderColor: colors.primaryDark,
    overflow: 'hidden',
    backgroundColor: colors.background,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
  },
  fullButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  fullButtonText: { color: colors.primaryDark, fontWeight: '600' },
  menuButton: { paddingHorizontal: spacing.xs },
});
