import type { Dictionary } from './en';

/** Roman Urdu strings. Typed against `en`, so a missing key is a compile error. */
export const ur: Dictionary = {
  'app.title': 'Kharcha',

  'source.salary': 'Salary',
  'source.extra': 'Extra',

  'home.salary': 'Salary',
  'home.totalKharcha': 'Total kharcha',
  'home.bachat': 'Bachat',
  'home.todayKharcha': 'Aaj ka kharcha',
  'home.addSalary': 'Salary add karein',
  'home.addKharcha': '+ Kharcha',
  'home.noMonthTitle': 'Khush aamdeed!',
  'home.noMonthBody': 'Month shuru karne ke liye apni salary add karein.',

  'category.food': 'Khana',
  'category.fuel': 'Petrol',
  'category.bills': 'Bills',
  'category.rent': 'Kiraya',
  'category.shopping': 'Shopping',
  'category.health': 'Sehat',
  'category.home': 'Ghar',
  'category.other': 'Other',

  'common.save': 'Save karein',
  'common.cancel': 'Cancel',
  'common.delete': 'Delete karein',
  'common.edit': 'Edit karein',

  'error.NO_ACTIVE_MONTH': 'Month shuru karne ke liye pehle paise add karein.',
  'error.SALARY_REQUIRED': 'Pehle salary add karein, phir salary ka kharcha.',
  'error.MONTH_CLOSED': 'Yeh month band ho chuka hai, is mein tabdeeli nahi ho sakti.',
  'error.NOT_FOUND': 'Yeh entry ab mojood nahi.',
  'error.INVALID_AMOUNT': 'Zero se zyada sahi raqam likhein.',
  'error.CATEGORY_IN_USE': 'Is category mein entries hain, is liye delete nahi ho sakti.',
  'error.CATEGORY_EXISTS': 'Is naam ki category pehle se mojood hai.',
  'error.INVALID_NAME': 'Naam likhein ({max} huroof tak).',
};
