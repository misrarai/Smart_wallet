import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { listCategories } from '../db/categories';
import { getAppSettings } from '../db/settings';

// Phase 1 placeholder: proves the database opened and migrated on the phone.
// The real Home screen arrives in Phase 2.
export default function HomeScreen() {
  const db = useSQLiteContext();
  const [status, setStatus] = useState('Checking database…');

  useEffect(() => {
    (async () => {
      try {
        const [categories, settings] = await Promise.all([listCategories(db), getAppSettings(db)]);
        setStatus(`Database ready: ${categories.length} categories, currency ${settings.currencyCode}`);
      } catch (e) {
        setStatus(`Database error: ${String(e)}`);
      }
    })();
  }, [db]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Kharcha</Text>
      <Text style={styles.subtitle}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    padding: 24,
  },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#555', textAlign: 'center' },
});
