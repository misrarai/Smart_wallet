import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { initDatabase } from '../db/migrations';
import { AppSettingsProvider } from '../state/AppSettingsProvider';
import { colors } from '../ui/theme';

const DATABASE_NAME = 'kharcha.db';

function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

export default function RootLayout() {
  return (
    <Suspense fallback={<Loading />}>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={initDatabase} useSuspense>
        <AppSettingsProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerTitleAlign: 'center',
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colors.background },
              contentStyle: { backgroundColor: colors.background },
            }}
          />
        </AppSettingsProvider>
      </SQLiteProvider>
    </Suspense>
  );
}
