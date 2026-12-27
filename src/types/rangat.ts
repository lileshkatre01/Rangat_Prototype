/**
 * Coordinates throughout Rangat follow GeoJSON / MapLibre / PostGIS order:
 * [longitude, latitude]
 */
export type LngLat = [number, number];

export type Category =
  | 'food'
  | 'event'
  | 'concert'
  | 'sport'
  | 'culture'
  | 'social';

export type TimeLens = 'now' | 'today' | 'weekend' | 'festival';

export type RadiusKm = 2 | 5 | 10 | null;

export type CrowdLevel = 'Quiet' | 'Lively' | 'Packed';
export type VibeMood = 'Chill' | 'Energetic' | 'Student Crowd' | 'Family-Friendly';
export type WaitTag = 'Free Entry' | 'No Wait' | '15m Queue' | 'Ticketed';

export type NavTab = 'map' | 'feed' | 'add' | 'plans' | 'community' | 'me';

export type CommunityRadiusM = 500 | 1000 | 2000 | 5000;

export type CommunityType =
  | 'marathon'
  | 'mahaprasad'
  | 'running'
  | 'swimming'
  | 'gym'
  | 'trekking';

export interface CommunityGroup {
  id: string;
  name: string;
  tagline: string;
  type: CommunityType;
  areaName: string;
  coordinates: LngLat;
  coverImageUrl: string;
  fallbackImageUrl: string;
  accentHex: string;
  memberCount: number;
  weeklyActiveLabel: string;
  challengeTitle: string;
  challengeTargetLabel: string;
  challengeProgressPct: number;
  nextEventTitle: string;
  nextEventTime: string;
  nextEventSpotId?: string;
  nextEventMeetPoint: string;
  isSampleData: true;
}

export interface CommunityChatPlanAttachment {
  title: string;
  spotId?: string;
  placeTitle: string;
  meetTimeLabel: string;
  goingCount: number;
  userJoined?: boolean;
}

export interface CommunityChatMessage {
  id: string;
  groupId: string;
  senderName: string;
  senderInitials: string;
  senderRole?: string;
  text: string;
  minutesAgo: number;
  isMe?: boolean;
  attachedPlan?: CommunityChatPlanAttachment;
}

export interface CommunityBroadcast {
  id: string;
  spotId: string;
  title: string;
  organizerName: string;
  areaName: string;
  coordinates: LngLat;
  menuNote: string;
  notifyRadiusM: CommunityRadiusM;
  servingStatus: 'serving' | 'ending_soon';
  timingLabel: string;
  imageUrl: string;
  fallbackImageUrl: string;
  minutesAgo: number;
  notifiedCount: number;
  isSampleData: true;
}

export interface DiscoveryItem {
  id: string;
  kind: 'place' | 'event';
  title: string;
  areaName: string;
  category: Category;
  coordinates: LngLat;
  timeBuckets: TimeLens[];
  startsLabel: string;
  priceInr: number | null; // null or 0 = Free
  description: string;
  addressHint: string;
  nearestMetro?: string;
  imageUrl?: string;
  fallbackImageUrl: string;
  freshnessMinutesAgo: number;
  activeCount: number;
  crowd: CrowdLevel;
  vibe: VibeMood;
  wait: WaitTag;
  checkinRadiusM: number;
  verified: boolean;
  hasFestivalGuide?: boolean;
  festivalId?: string;
  notifyRadiusM?: CommunityRadiusM;
  isSampleData: boolean;
}

export interface NagpurAnchor {
  id: string;
  label: string;
  subtitle: string;
  coordinates: LngLat;
}

export interface MomentItem {
  id: string;
  userName: string;
  userBadge: string;
  placeId?: string;
  placeTitle: string;
  areaName: string;
  category: Category;
  caption: string; // max 140 chars
  imageDataUrl: string;
  fallbackImageUrl?: string;
  thumbMeta: string;
  crowd: CrowdLevel;
  vibe: VibeMood;
  wait: WaitTag;
  minutesAgo: number;
  expiresInHours: number;
  cheersCount: number;
  isOwnMemory?: boolean;
  moderationStatus?: 'approved' | 'pending' | 'hidden';
  isSampleData: boolean;
}

export type PlanReplyStatus = 'in' | 'maybe' | 'out';

export interface PlanReply {
  id: string;
  userName: string;
  status: PlanReplyStatus;
  noteChip?: string;
}

export interface PlanItem {
  id: string;
  shareCode: string;
  title: string;
  placeId?: string;
  placeTitle: string;
  areaName: string;
  meetPoint: string;
  meetTimeLabel: string;
  budgetLabel: string;
  minCrew: number;
  creatorName: string;
  createdMinutesAgo: number;
  replies: PlanReply[];
  isSampleData: boolean;
}

export interface PassportStamp {
  id: string;
  title: string;
  subtitle: string;
  category: Category;
  earned: boolean;
  progressCurrent: number;
  progressTarget: number;
}

export type AmenityType = 'water' | 'toilet' | 'exit' | 'parking' | 'metro' | 'medical';

export interface FestivalCheckpoint {
  id: string;
  seqNo: number;
  name: string;
  landmarkHint: string;
  coordinates: LngLat;
  distanceFromStartM: number;
}

export interface FestivalAmenity {
  id: string;
  type: AmenityType;
  name: string;
  note: string;
  coordinates: LngLat;
}

export interface FestivalStoryLocale {
  title: string;
  history: string;
  etiquetteTip: string;
}

export interface FestivalRouteSpec {
  id: string;
  name: string;
  dateBadge: string;
  areaSubtitle: string;
  heroImageUrl: string;
  fallbackImageUrl: string;
  totalDistanceM: number;
  routeLine: LngLat[];
  checkpoints: FestivalCheckpoint[];
  amenities: FestivalAmenity[];
  story: {
    en: FestivalStoryLocale;
    mr: FestivalStoryLocale;
    hi: FestivalStoryLocale;
  };
}

export interface ModerationCase {
  id: string;
  momentId: string;
  placeTitle: string;
  caption: string;
  reason: 'nudity_impersonation' | 'govt_court_order' | 'spam_fake';
  slaLabel: string;
  status: 'hidden_review' | 'approved' | 'removed';
  reportedAtLabel: string;
  auditNote: string;
}
