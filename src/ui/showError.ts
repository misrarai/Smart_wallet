import { MAX_CATEGORY_NAME } from '../db/categories';
import { isDomainError } from '../domain/types';
import type { TranslationKey } from '../i18n/en';
import type { TFunction } from '../i18n/translate';
import { notify } from './dialogs';

/** Shows a rule violation in the user's language; unexpected errors get a generic message. */
export function showError(t: TFunction, e: unknown): void {
  if (isDomainError(e)) {
    notify(t('common.error'), t(`error.${e.code}` as TranslationKey, { max: MAX_CATEGORY_NAME }));
    return;
  }
  console.error(e);
  notify(t('common.error'), t('error.UNKNOWN'));
}
