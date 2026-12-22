import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { searchCurrencies, type Currency } from '../data/currencies';
import { useT } from '../i18n/I18nProvider';
import { colors, radius, spacing } from '../ui/theme';

interface Props {
  selectedCode: string;
  onSelect(currency: Currency): void;
  /** Rendered above the search box (scrolls with the list). */
  header?: React.ReactElement;
}

/** Searchable currency list (by country, currency name or code). */
export function CurrencyList({ selectedCode, onSelect, header }: Props) {
  const t = useT();
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchCurrencies(query), [query]);

  return (
    <FlatList
      data={results}
      keyExtractor={(c) => c.code}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <>
          {header}
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('currency.search')}
            placeholderTextColor={colors.muted}
            style={styles.search}
            autoCorrect={false}
            autoCapitalize="none"
            clearButtonMode="while-editing"
          />
        </>
      }
      ListEmptyComponent={<Text style={styles.empty}>{t('currency.noResults')}</Text>}
      renderItem={({ item }) => {
        const selected = item.code === selectedCode;
        return (
          <Pressable
            onPress={() => onSelect(item)}
            style={({ pressed }) => [styles.row, selected && styles.rowSelected, pressed && styles.pressed]}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
          >
            <View style={styles.symbolBox}>
              <Text style={styles.symbol} numberOfLines={1} adjustsFontSizeToFit>
                {item.symbol}
              </Text>
            </View>
            <View style={styles.info}>
              <Text style={styles.name}>
                {item.name} <Text style={styles.code}>{item.code}</Text>
              </Text>
              <Text style={styles.countries} numberOfLines={1}>
                {item.countries.join(', ')}
              </Text>
            </View>
            {selected ? <Text style={styles.check}>✓</Text> : null}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 120 },
  search: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    fontSize: 16,
    color: colors.text,
    marginBottom: spacing.md,
  },
  empty: { color: colors.muted, textAlign: 'center', paddingVertical: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.7 },
  symbolBox: {
    width: 48,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    paddingHorizontal: 4,
  },
  symbol: { fontSize: 16, fontWeight: '700', color: colors.text },
  info: { flex: 1 },
  name: { fontSize: 16, color: colors.text, fontWeight: '500' },
  code: { color: colors.muted, fontWeight: '400', fontSize: 14 },
  countries: { color: colors.muted, fontSize: 13, marginTop: 2 },
  check: { fontSize: 20, color: colors.primary, fontWeight: '700', marginLeft: spacing.sm },
});
