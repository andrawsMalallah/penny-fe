import {
  Baby, Briefcase, Bus, Car, Clapperboard, Coffee, Fuel, Gamepad, Gift, GraduationCap, HeartPulse,
  House, Lightbulb, PawPrint, Pill, Plane, Shapes, Shirt, ShoppingBag, ShoppingBasket, Smartphone,
  Utensils, Wifi, Wrench, type LucideIcon,
} from 'lucide-react';

/** The icons a category can have. The server's CATEGORY_ICONS holds the same names. */
export const CATEGORY_ICONS = {
  'shopping-basket': ShoppingBasket,
  utensils: Utensils,
  coffee: Coffee,
  bus: Bus,
  car: Car,
  fuel: Fuel,
  house: House,
  lightbulb: Lightbulb,
  wifi: Wifi,
  smartphone: Smartphone,
  'heart-pulse': HeartPulse,
  pill: Pill,
  'shopping-bag': ShoppingBag,
  shirt: Shirt,
  gift: Gift,
  clapperboard: Clapperboard,
  gamepad: Gamepad,
  'graduation-cap': GraduationCap,
  baby: Baby,
  'paw-print': PawPrint,
  plane: Plane,
  briefcase: Briefcase,
  wrench: Wrench,
  shapes: Shapes,
} satisfies Record<string, LucideIcon>;

export type CategoryIconName = keyof typeof CATEGORY_ICONS;

/** Nothing for a category without an icon, or with one this version does not know. */
export function findCategoryIcon(icon?: string | null): LucideIcon | undefined {
  return icon && Object.hasOwn(CATEGORY_ICONS, icon)
    ? CATEGORY_ICONS[icon as CategoryIconName]
    : undefined;
}

/** What a category without an icon shows: the first whole character of its name. */
export function firstVisibleCharacter(name: string): string {
  const [first] = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(name.trim());
  return first ? first.segment.toLocaleUpperCase() : '';
}
