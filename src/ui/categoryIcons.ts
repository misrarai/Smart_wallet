import type { Category } from '../domain/types';
import type { IconName } from './Icon';

/** An icon for each built-in category; user-made categories get a tag. */
const ICONS: Record<string, IconName> = {
  food: 'restaurant-outline',
  fuel: 'car-sport-outline',
  bills: 'flash-outline',
  rent: 'home-outline',
  shopping: 'bag-handle-outline',
  health: 'medkit-outline',
  home: 'bed-outline',
  other: 'cube-outline',
};

export function categoryIcon(category: Pick<Category, 'code'> | undefined): IconName {
  return (category?.code && ICONS[category.code]) || 'pricetag-outline';
}
