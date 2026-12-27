import type {
  Category,
  CommunityBroadcast,
  CommunityChatMessage,
  CommunityGroup,
  DiscoveryItem,
  LngLat,
  MomentItem,
  PlanItem,
  RadiusKm,
  TimeLens,
} from '../types/rangat';
import { haversineDistanceMeters } from '../utils/geo';
import {
  COMMUNITY_INITIAL_MESSAGES,
  COMMUNITY_SAMPLE_BROADCASTS,
} from './communitySeed';
import {
  NAGPUR_SAMPLE_ITEMS,
  NAGPUR_SAMPLE_MOMENTS,
  NAGPUR_SAMPLE_PLANS,
} from './nagpurSeed';

export interface MapFilterQuery {
  searchText: string;
  categories: Category[];
  timeLens: TimeLens | 'all';
  radiusKm: RadiusKm;
  anchor: LngLat;
}

export interface DiscoveryResult {
  item: DiscoveryItem;
  distanceMeters: number;
}

/**
 * Clean repository boundary so the Dec 30 prototype (local sample data)
 * can later swap cleanly to Supabase Postgres + PostGIS RPCs in Month 1.
 */
export interface RangatRepository {
  queryDiscovery(
    query: MapFilterQuery,
    extraItems?: DiscoveryItem[],
  ): Promise<DiscoveryResult[]>;
}

const STORAGE_SAVED_KEY = 'rangat_proto_saved_ids_v1';
const STORAGE_CUSTOM_SPOTS_KEY = 'rangat_proto_custom_spots_v2';
const STORAGE_MOMENTS_KEY = 'rangat_proto_moments_v4';
const STORAGE_CHEERED_KEY = 'rangat_proto_cheered_ids_v1';
const STORAGE_PLANS_KEY = 'rangat_proto_plans_v1';
const STORAGE_CHECKEDIN_KEY = 'rangat_proto_checkedin_ids_v1';
const STORAGE_COMMUNITY_KEY = 'rangat_proto_community_v1';
const STORAGE_JOINED_CLUBS_KEY = 'rangat_proto_joined_clubs_v1';
const STORAGE_CUSTOM_CLUBS_KEY = 'rangat_proto_custom_clubs_v1';
const STORAGE_CLUB_CHAT_KEY = 'rangat_proto_club_chat_v2';

export class DemoRangatRepository implements RangatRepository {
  private readonly seedItems: DiscoveryItem[];

  constructor(seed: DiscoveryItem[] = NAGPUR_SAMPLE_ITEMS) {
    this.seedItems = seed;
  }

  async queryDiscovery(
    query: MapFilterQuery,
    extraItems: DiscoveryItem[] = [],
  ): Promise<DiscoveryResult[]> {
    const normalizedSearch = query.searchText.trim().toLowerCase();
    const combined = [...extraItems, ...this.seedItems];

    return combined
      .map((item) => ({
        item,
        distanceMeters: haversineDistanceMeters(query.anchor, item.coordinates),
      }))
      .filter(({ item, distanceMeters }) => {
        if (
          query.categories.length > 0 &&
          !query.categories.includes(item.category)
        ) {
          return false;
        }
        if (
          query.timeLens !== 'all' &&
          !item.timeBuckets.includes(query.timeLens)
        ) {
          return false;
        }
        if (
          query.radiusKm !== null &&
          distanceMeters > query.radiusKm * 1000
        ) {
          return false;
        }
        if (normalizedSearch.length > 0) {
          const haystack = [
            item.title,
            item.areaName,
            item.description,
            item.category,
            item.nearestMetro ?? '',
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(normalizedSearch)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
  }
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in demo mode.
  }
}

export function loadSavedItemIds(): string[] {
  const parsed = safeReadJson<unknown>(STORAGE_SAVED_KEY, [
    'ngp-futala-chaupati',
    'ngp-shobha-yatra',
  ]);
  return Array.isArray(parsed)
    ? parsed.filter((id): id is string => typeof id === 'string')
    : [];
}

export function persistSavedItemIds(ids: string[]): void {
  safeWriteJson(STORAGE_SAVED_KEY, ids);
}

export function loadCustomSpots(): DiscoveryItem[] {
  const parsed = safeReadJson<unknown>(STORAGE_CUSTOM_SPOTS_KEY, []);
  return Array.isArray(parsed) ? (parsed as DiscoveryItem[]) : [];
}

export function persistCustomSpots(spots: DiscoveryItem[]): void {
  safeWriteJson(STORAGE_CUSTOM_SPOTS_KEY, spots);
}

export function loadMoments(): MomentItem[] {
  const parsed = safeReadJson<unknown>(STORAGE_MOMENTS_KEY, NAGPUR_SAMPLE_MOMENTS);
  return Array.isArray(parsed) ? (parsed as MomentItem[]) : NAGPUR_SAMPLE_MOMENTS;
}

export function persistMoments(moments: MomentItem[]): void {
  safeWriteJson(STORAGE_MOMENTS_KEY, moments);
}

export function loadCheeredIds(): string[] {
  const parsed = safeReadJson<unknown>(STORAGE_CHEERED_KEY, ['mom-futala-sunset']);
  return Array.isArray(parsed)
    ? parsed.filter((id): id is string => typeof id === 'string')
    : [];
}

export function persistCheeredIds(ids: string[]): void {
  safeWriteJson(STORAGE_CHEERED_KEY, ids);
}

export function loadPlans(): PlanItem[] {
  const parsed = safeReadJson<unknown>(STORAGE_PLANS_KEY, NAGPUR_SAMPLE_PLANS);
  return Array.isArray(parsed) ? (parsed as PlanItem[]) : NAGPUR_SAMPLE_PLANS;
}

export function persistPlans(plans: PlanItem[]): void {
  safeWriteJson(STORAGE_PLANS_KEY, plans);
}

export function loadCheckedInIds(): string[] {
  const parsed = safeReadJson<unknown>(STORAGE_CHECKEDIN_KEY, [
    'ngp-kp-tarri-poha',
    'ngp-vnit-open-mic',
  ]);
  return Array.isArray(parsed)
    ? parsed.filter((id): id is string => typeof id === 'string')
    : [];
}

export function persistCheckedInIds(ids: string[]): void {
  safeWriteJson(STORAGE_CHECKEDIN_KEY, ids);
}

export function loadCommunityBroadcasts(): CommunityBroadcast[] {
  const parsed = safeReadJson<unknown>(
    STORAGE_COMMUNITY_KEY,
    COMMUNITY_SAMPLE_BROADCASTS,
  );
  return Array.isArray(parsed)
    ? (parsed as CommunityBroadcast[])
    : COMMUNITY_SAMPLE_BROADCASTS;
}

export function persistCommunityBroadcasts(list: CommunityBroadcast[]): void {
  safeWriteJson(STORAGE_COMMUNITY_KEY, list);
}

export function loadJoinedClubIds(): string[] {
  const parsed = safeReadJson<unknown>(STORAGE_JOINED_CLUBS_KEY, [
    'club-marathon',
    'club-mahaprasad',
    'club-running',
  ]);
  return Array.isArray(parsed)
    ? parsed.filter((id): id is string => typeof id === 'string')
    : ['club-marathon', 'club-mahaprasad', 'club-running'];
}

export function persistJoinedClubIds(ids: string[]): void {
  safeWriteJson(STORAGE_JOINED_CLUBS_KEY, ids);
}

export function loadCustomClubs(): CommunityGroup[] {
  const parsed = safeReadJson<unknown>(STORAGE_CUSTOM_CLUBS_KEY, []);
  return Array.isArray(parsed) ? (parsed as CommunityGroup[]) : [];
}

export function persistCustomClubs(clubs: CommunityGroup[]): void {
  safeWriteJson(STORAGE_CUSTOM_CLUBS_KEY, clubs);
}

export function loadClubMessages(): CommunityChatMessage[] {
  const parsed = safeReadJson<unknown>(
    STORAGE_CLUB_CHAT_KEY,
    COMMUNITY_INITIAL_MESSAGES,
  );
  return Array.isArray(parsed)
    ? (parsed as CommunityChatMessage[])
    : COMMUNITY_INITIAL_MESSAGES;
}

export function persistClubMessages(messages: CommunityChatMessage[]): void {
  safeWriteJson(STORAGE_CLUB_CHAT_KEY, messages);
}

export function resetAllDemoStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_SAVED_KEY);
    window.localStorage.removeItem(STORAGE_CUSTOM_SPOTS_KEY);
    window.localStorage.removeItem(STORAGE_MOMENTS_KEY);
    window.localStorage.removeItem(STORAGE_CHEERED_KEY);
    window.localStorage.removeItem(STORAGE_PLANS_KEY);
    window.localStorage.removeItem(STORAGE_CHECKEDIN_KEY);
    window.localStorage.removeItem(STORAGE_COMMUNITY_KEY);
    window.localStorage.removeItem(STORAGE_JOINED_CLUBS_KEY);
    window.localStorage.removeItem(STORAGE_CUSTOM_CLUBS_KEY);
    window.localStorage.removeItem(STORAGE_CLUB_CHAT_KEY);
  } catch {
    // Ignore storage restriction errors.
  }
}

export const demoRepository = new DemoRangatRepository();
