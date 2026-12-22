/** English strings. The key set here defines every translation key. */
export const en = {
  'app.title': 'Kharcha',

  'source.salary': 'Salary',
  'source.extra': 'Extra',

  'home.salary': 'Salary',
  'home.totalKharcha': 'Total spent',
  'home.bachat': 'Savings',
  'home.todayKharcha': "Today's spending",
  'home.addSalary': 'Add salary',
  'home.addKharcha': '+ Expense',
  'home.noMonthTitle': 'Welcome!',
  'home.noMonthBody': 'Add your salary to start this month.',

  'category.food': 'Food',
  'category.fuel': 'Fuel',
  'category.bills': 'Bills',
  'category.rent': 'Rent',
  'category.shopping': 'Shopping',
  'category.health': 'Health',
  'category.home': 'Home',
  'category.other': 'Other',

  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.delete': 'Delete',
  'common.edit': 'Edit',

  'error.NO_ACTIVE_MONTH': 'Add money first to start a month.',
  'error.SALARY_REQUIRED': 'Add your salary first, then salary expenses.',
  'error.MONTH_CLOSED': 'This month is closed and cannot be changed.',
  'error.NOT_FOUND': 'This entry no longer exists.',
  'error.INVALID_AMOUNT': 'Enter a valid amount greater than zero.',
  'error.CATEGORY_IN_USE': 'This category has entries, so it cannot be deleted.',
  'error.CATEGORY_EXISTS': 'A category with this name already exists.',
  'error.INVALID_NAME': 'Enter a name (up to {max} characters).',
} as const;

export type TranslationKey = keyof typeof en;
export type Dictionary = Record<TranslationKey, string>;
