import { en } from '../src/i18n/en';
import { categoryLabel, makeT, translate } from '../src/i18n/translate';
import { ur } from '../src/i18n/ur';

describe('i18n', () => {
  it('has the same keys in both languages', () => {
    expect(Object.keys(ur).sort()).toEqual(Object.keys(en).sort());
  });

  it('keeps the same placeholders in both languages', () => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(ur[key])).toEqual(placeholders(en[key]));
    }
  });

  it('translates and fills placeholders', () => {
    expect(translate('ur', 'home.bachat')).toBe('Bachat');
    expect(translate('en', 'home.bachat')).toBe('Savings');
    expect(translate('en', 'error.INVALID_NAME', { max: 30 })).toBe('Enter a name (up to 30 characters).');
  });

  it('labels built-in categories per language and user ones by name', () => {
    expect(categoryLabel(makeT('en'), { code: 'food', name: 'Khana' })).toBe('Food');
    expect(categoryLabel(makeT('ur'), { code: 'food', name: 'Khana' })).toBe('Khana');
    expect(categoryLabel(makeT('en'), { code: null, name: 'Bachay' })).toBe('Bachay');
  });
});
