import { Platform } from 'react-native';
import { colors } from './theme';

/**
 * Web only: browsers draw a black focus outline around text fields. Replace it
 * with the app's blue border so typing looks the same as on the phone.
 */
export function installWebFocusStyles(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  if (document.getElementById('kharcha-focus-styles')) return;
  const style = document.createElement('style');
  style.id = 'kharcha-focus-styles';
  style.textContent = `
    input:focus, textarea:focus, select:focus { outline: none !important; }
    input:focus, textarea:focus { border-color: ${colors.primary} !important; }
  `;
  document.head.appendChild(style);
}
