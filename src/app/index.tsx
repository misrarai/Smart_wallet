import { StyleSheet, Text, View } from 'react-native';

// Phase 0 placeholder. The real Home screen arrives in Phase 2.
export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Kharcha</Text>
      <Text style={styles.subtitle}>Setup complete. Home screen coming soon.</Text>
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
