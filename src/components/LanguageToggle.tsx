import { useAppSettings } from '../state/AppSettingsProvider';
import { SegmentedControl } from './SegmentedControl';

/** Switches the UI language instantly and saves it. Labels are shown in their own language. */
export function LanguageToggle() {
  const { settings, setLanguage } = useAppSettings();
  return (
    <SegmentedControl
      options={[
        { value: 'ur', label: 'Roman Urdu' },
        { value: 'en', label: 'English' },
      ]}
      value={settings.language}
      onChange={setLanguage}
    />
  );
}
