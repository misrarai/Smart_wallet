import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider } from '../auth/AuthProvider';
import { AppShell } from '../components/AppShell';
import { AuthGate } from '../components/auth/AuthScreens';
import { initDatabase } from '../db/migrations';
import { AppSettingsProvider } from '../state/AppSettingsProvider';
import { LayoutProvider, useLayout } from '../state/LayoutProvider';
import { colors } from '../ui/theme';

const DATABASE_NAME = 'kharcha.db';
/** On wide screens, screen content is kept to a readable column. */
const CONTENT_MAX_WIDTH = 880;

/** Navigation colors follow the app theme (no grey around the content column). */
const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.background,
    text: colors.text,
    border: colors.border,
  },
};

function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

function Screens() {
  const { wide } = useLayout();
  return (
    <ThemeProvider value={navTheme}>
    <AppShell>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTitleAlign: 'center',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          contentStyle: [
            { backgroundColor: colors.background },
            wide && { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
          ],
        }}
      />
    </AppShell>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <Suspense fallback={<Loading />}>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={initDatabase} useSuspense>
        <AppSettingsProvider>
          <AuthProvider>
            <LayoutProvider>
              <AuthGate>
                <Screens />
              </AuthGate>
            </LayoutProvider>
          </AuthProvider>
        </AppSettingsProvider>
      </SQLiteProvider>
    </Suspense>
  );
}
