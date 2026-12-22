import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { router, usePathname, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import type { TranslationKey } from '../i18n/en';
import { useT } from '../i18n/I18nProvider';
import { useLayout, type ViewMode } from '../state/LayoutProvider';
import { Icon, type IconName } from '../ui/Icon';
import { gradients, radius, spacing } from '../ui/theme';

interface Item {
  key: TranslationKey;
  icon: IconName;
  href: Href;
  /** Marks this item as the current screen. */
  match: (path: string) => boolean;
}

const GROUPS: readonly { title: TranslationKey; items: readonly Item[] }[] = [
  {
    title: 'nav.groupMain',
    items: [
      { key: 'nav.home', icon: 'grid-outline', href: '/', match: (p) => p === '/' },
      { key: 'nav.addSalary', icon: 'wallet-outline', href: { pathname: '/fund/[id]', params: { id: 'new', source: 'salary' } }, match: (p) => p.startsWith('/fund') },
      { key: 'nav.addKharcha', icon: 'add-circle-outline', href: { pathname: '/expense/[id]', params: { id: 'new' } }, match: (p) => p.startsWith('/expense') },
    ],
  },
  {
    title: 'nav.groupSpending',
    items: [
      { key: 'nav.daily', icon: 'calendar-outline', href: '/daily', match: (p) => p === '/daily' },
      { key: 'nav.extra', icon: 'sparkles-outline', href: '/extra', match: (p) => p === '/extra' },
      { key: 'nav.total', icon: 'receipt-outline', href: '/total', match: (p) => p === '/total' },
    ],
  },
  {
    title: 'nav.groupReports',
    items: [
      { key: 'nav.report', icon: 'bar-chart-outline', href: { pathname: '/report/[monthId]', params: { monthId: 'active' } }, match: (p) => p.startsWith('/report') },
      { key: 'nav.history', icon: 'time-outline', href: '/history', match: (p) => p.startsWith('/history') },
      { key: 'nav.newMonth', icon: 'refresh-outline', href: '/month/new', match: (p) => p === '/month/new' },
    ],
  },
  {
    title: 'nav.groupApp',
    items: [
      { key: 'nav.settings', icon: 'settings-outline', href: '/settings', match: (p) => p === '/settings' || p === '/settings/currency' || p === '/settings/categories' },
      { key: 'nav.backup', icon: 'cloud-upload-outline', href: '/settings/backup', match: (p) => p === '/settings/backup' },
    ],
  },
];

const TEXT = 'rgba(255,255,255,0.72)';
const TEXT_DIM = 'rgba(255,255,255,0.45)';
const ACCENT = '#60A5FA';

/** Opens a screen from the menu: back to Home first, so the back stack stays short. */
function go(href: Href) {
  if (router.canDismiss()) router.dismissAll();
  if (href !== '/') router.push(href);
}

/** App menu: permanent on wide screens, slide-in drawer on phones (see AppShell). */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const t = useT();
  const pathname = usePathname();
  const { isWeb, viewMode, setViewMode } = useLayout();
  const { name, lock } = useAuth();

  return (
    <LinearGradient colors={gradients.sidebar} style={styles.wrap}>
      <View style={styles.brand}>
        <LinearGradient colors={['#60A5FA', '#2563EB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.logo}>
          <Icon name="wallet" size={20} color="#FFFFFF" />
        </LinearGradient>
        <View>
          <Text style={styles.brandText}>{t('app.title')}</Text>
          <Text style={styles.tagline}>{t('nav.tagline')}</Text>
        </View>
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {GROUPS.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={styles.groupTitle}>{t(group.title)}</Text>
            {group.items.map((item) => {
              const active = item.match(pathname);
              return (
                <Pressable
                  key={item.key}
                  onPress={() => {
                    onNavigate?.();
                    go(item.href);
                  }}
                  style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                    styles.item,
                    (hovered || pressed) && !active && styles.itemHover,
                    active && styles.itemActive,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  {active ? <View style={styles.activeBar} /> : null}
                  <Icon name={item.icon} size={19} color={active ? '#FFFFFF' : TEXT} style={styles.icon} />
                  <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
                    {t(item.key)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>

      <View style={styles.user}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(name.trim()[0] ?? '?').toUpperCase()}</Text>
        </View>
        <Text style={styles.userName} numberOfLines={1}>
          {name}
        </Text>
        <Pressable
          onPress={() => {
            onNavigate?.();
            lock();
          }}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.lockButton, (hovered || pressed) && styles.itemHover]}
          accessibilityRole="button"
          accessibilityLabel={t('auth.lockNow')}
        >
          <Icon name="lock-closed-outline" size={16} color={TEXT} />
          <Text style={styles.lockText}>{t('auth.lock')}</Text>
        </Pressable>
      </View>

      {isWeb ? (
        <View style={styles.footer}>
          <Text style={styles.groupTitle}>{t('view.title')}</Text>
          <View style={styles.toggle}>
            {(['mobile', 'full'] as ViewMode[]).map((mode) => {
              const selected = viewMode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => setViewMode(mode)}
                  style={[styles.toggleOption, selected && styles.toggleSelected]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <Icon
                    name={mode === 'mobile' ? 'phone-portrait-outline' : 'desktop-outline'}
                    size={14}
                    color={selected ? '#1E3A8A' : TEXT}
                  />
                  <Text style={[styles.toggleText, selected && styles.toggleTextSelected]}>
                    {t(mode === 'mobile' ? 'view.mobile' : 'view.full')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      <Text style={styles.version}>v{Constants.expoConfig?.version ?? '1.0.0'}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingTop: spacing.lg },
  flex: { flex: 1 },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    marginBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  logo: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  brandText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', letterSpacing: 0.2 },
  tagline: { color: TEXT_DIM, fontSize: 11, marginTop: 1 },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.lg },
  group: { marginTop: spacing.md },
  groupTitle: {
    color: TEXT_DIM,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.sm,
    marginBottom: 2,
    overflow: 'hidden',
  },
  itemHover: { backgroundColor: 'rgba(255,255,255,0.06)' },
  itemActive: { backgroundColor: 'rgba(96,165,250,0.18)' },
  activeBar: { position: 'absolute', left: 0, top: 8, bottom: 8, width: 3, borderRadius: 2, backgroundColor: ACCENT },
  icon: { width: 28 },
  label: { color: TEXT, fontSize: 14, fontWeight: '500', flexShrink: 1 },
  labelActive: { color: '#FFFFFF', fontWeight: '600' },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  user: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(96,165,250,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  userName: { flex: 1, color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  lockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    minHeight: 30,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  lockText: { color: TEXT, fontSize: 12, fontWeight: '600' },
  toggle: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: radius.sm, padding: 3, marginTop: spacing.xs },
  toggleOption: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm - 2,
  },
  toggleSelected: { backgroundColor: '#FFFFFF' },
  toggleText: { color: TEXT, fontSize: 12, fontWeight: '600' },
  toggleTextSelected: { color: '#1E3A8A' },
  version: { color: TEXT_DIM, fontSize: 11, textAlign: 'center', paddingBottom: spacing.md, paddingTop: spacing.xs },
});
