import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/**
 * Phone version (Android / iOS). The web preview uses fileIO.web.ts instead.
 * Writes the backup to the cache folder, then opens the share sheet so the
 * user can save it to Drive, WhatsApp, Files, email, etc.
 */
export async function saveBackupFile(fileName: string, json: string, dialogTitle: string): Promise<void> {
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(json);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device');
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle });
}

/** Lets the user pick a backup file; returns its text, or null if they cancelled. */
export async function pickBackupText(): Promise<string | null> {
  // '*/*': many Android file managers don't label .json files as application/json.
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
  if (result.canceled || !result.assets?.length) return null;
  const file = new File(result.assets[0].uri);
  try {
    return await file.text();
  } finally {
    if (file.exists) file.delete(); // it is our cache copy
  }
}
