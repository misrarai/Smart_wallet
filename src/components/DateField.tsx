import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { createElement } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDisplayDate, fromISODate, toISODate } from '../domain/dates';
import type { ISODate } from '../domain/types';
import { colors, radius, spacing } from '../ui/theme';
import { Icon } from '../ui/Icon';

interface Props {
  value: ISODate;
  onChange(value: ISODate): void;
  minimumDate?: ISODate;
  maximumDate?: ISODate;
}

/** Date chooser: Android opens the system dialog; iOS shows the compact inline picker. */
export function DateField({ value, onChange, minimumDate, maximumDate }: Props) {
  const min = minimumDate ? fromISODate(minimumDate) : undefined;
  const max = maximumDate ? fromISODate(maximumDate) : undefined;

  if (Platform.OS === 'ios') {
    return (
      <View style={styles.iosRow}>
        <DateTimePicker
          value={fromISODate(value)}
          mode="date"
          display="compact"
          minimumDate={min}
          maximumDate={max}
          onValueChange={(_event, date) => onChange(toISODate(date))}
        />
      </View>
    );
  }

  if (Platform.OS === 'web') {
    // Browser preview only: the native picker has no web version, so use <input type="date">.
    return createElement('input', {
      type: 'date',
      value,
      min: minimumDate,
      max: maximumDate,
      onChange: (e: { target: { value: string } }) => {
        if (e.target.value) onChange(e.target.value);
      },
      style: {
        boxSizing: 'border-box',
        width: '100%',
        minHeight: 48,
        fontSize: 16,
        padding: '0 12px',
        border: `1px solid ${colors.border}`,
        borderRadius: radius.md,
        background: colors.card,
        color: colors.text,
        fontFamily: 'inherit',
      },
    });
  }

  const open = () => {
    DateTimePickerAndroid.open({
      value: fromISODate(value),
      mode: 'date',
      minimumDate: min,
      maximumDate: max,
      onValueChange: (_event, date) => onChange(toISODate(date)),
    });
  };

  return (
    <Pressable onPress={open} style={styles.field} accessibilityRole="button">
      <Text style={styles.text}>{formatDisplayDate(value)}</Text>
      <Icon name="calendar-outline" size={20} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    backgroundColor: colors.card,
  },
  text: { fontSize: 16, color: colors.text },
  iosRow: { alignItems: 'flex-start' },
});
