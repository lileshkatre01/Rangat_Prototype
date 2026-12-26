import {
  CalendarDays,
  Coffee,
  Footprints,
  Landmark,
  Music2,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import type { Category } from '../types/rangat';

export interface CategoryDisplay {
  id: Category;
  label: string;
  colorHex: string;
  softBg: string;
  textClass: string;
  borderClass: string;
  Icon: LucideIcon;
}

export const CATEGORY_META: Record<Category, CategoryDisplay> = {
  food: {
    id: 'food',
    label: 'Food',
    colorHex: '#D9561F',
    softBg: 'bg-[#D9561F]/10',
    textClass: 'text-[#B24112]',
    borderClass: 'border-[#D9561F]/25',
    Icon: Utensils,
  },
  event: {
    id: 'event',
    label: 'Events',
    colorHex: '#2E2A5B',
    softBg: 'bg-[#2E2A5B]/8',
    textClass: 'text-[#2E2A5B]',
    borderClass: 'border-[#2E2A5B]/20',
    Icon: CalendarDays,
  },
  concert: {
    id: 'concert',
    label: 'Live Music',
    colorHex: '#B33A62',
    softBg: 'bg-[#B33A62]/10',
    textClass: 'text-[#962B4E]',
    borderClass: 'border-[#B33A62]/25',
    Icon: Music2,
  },
  sport: {
    id: 'sport',
    label: 'Active',
    colorHex: '#0F7A6C',
    softBg: 'bg-[#0F7A6C]/10',
    textClass: 'text-[#0B6156]',
    borderClass: 'border-[#0F7A6C]/25',
    Icon: Footprints,
  },
  culture: {
    id: 'culture',
    label: 'Culture',
    colorHex: '#C24D18',
    softBg: 'bg-amber-500/12',
    textClass: 'text-amber-900',
    borderClass: 'border-amber-600/25',
    Icon: Landmark,
  },
  social: {
    id: 'social',
    label: 'Hangouts',
    colorHex: '#3B3675',
    softBg: 'bg-indigo-500/10',
    textClass: 'text-[#2E2A5B]',
    borderClass: 'border-indigo-500/20',
    Icon: Coffee,
  },
};

export const ALL_CATEGORIES: Category[] = [
  'food',
  'event',
  'concert',
  'sport',
  'culture',
  'social',
];
