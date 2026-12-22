import type { Source } from '../domain/types';
import { useT } from '../i18n/I18nProvider';
import { SegmentedControl } from './SegmentedControl';

interface Props {
  value: Source;
  onChange(value: Source): void;
}

/** Salary / Extra switch. */
export function SourceToggle({ value, onChange }: Props) {
  const t = useT();
  return (
    <SegmentedControl
      options={[
        { value: 'salary', label: t('source.salary') },
        { value: 'extra', label: t('source.extra') },
      ]}
      value={value}
      onChange={onChange}
    />
  );
}
