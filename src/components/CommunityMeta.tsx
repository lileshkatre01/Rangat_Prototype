import {
  Dumbbell,
  Footprints,
  Mountain,
  Trophy,
  Utensils,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import type { CommunityType } from '../types/rangat';

export interface CommunityTypeStyle {
  label: string;
  shortLabel: string;
  colorHex: string;
  softBg: string;
  textClass: string;
  Icon: LucideIcon;
}

export const COMMUNITY_TYPE_META: Record<CommunityType, CommunityTypeStyle> = {
  marathon: {
    label: 'Marathon Community',
    shortLabel: 'Marathon',
    colorHex: '#EE5A24',
    softBg: 'bg-[#EE5A24]/12',
    textClass: 'text-[#C44214]',
    Icon: Trophy,
  },
  mahaprasad: {
    label: 'Mahaprasad Community',
    shortLabel: 'Mahaprasad',
    colorHex: '#D9561F',
    softBg: 'bg-[#F7B731]/20',
    textClass: 'text-[#A63D12]',
    Icon: Utensils,
  },
  running: {
    label: 'Running Community',
    shortLabel: 'Running',
    colorHex: '#2E2A5B',
    softBg: 'bg-[#2E2A5B]/10',
    textClass: 'text-[#2E2A5B]',
    Icon: Footprints,
  },
  swimming: {
    label: 'Swimming Community',
    shortLabel: 'Swimming',
    colorHex: '#0F7A6C',
    softBg: 'bg-[#0F7A6C]/12',
    textClass: 'text-[#0B6156]',
    Icon: Waves,
  },
  gym: {
    label: 'Gym & Fitness',
    shortLabel: 'Gym',
    colorHex: '#D6246E',
    softBg: 'bg-[#D6246E]/12',
    textClass: 'text-[#B31D5B]',
    Icon: Dumbbell,
  },
  trekking: {
    label: 'Trekking Community',
    shortLabel: 'Trekking',
    colorHex: '#6D28D9',
    softBg: 'bg-[#6D28D9]/12',
    textClass: 'text-[#5B21B6]',
    Icon: Mountain,
  },
};

export const ALL_COMMUNITY_TYPES: CommunityType[] = [
  'marathon',
  'mahaprasad',
  'running',
  'swimming',
  'gym',
  'trekking',
];
