import type { CommunityBroadcast, DiscoveryItem } from '../types/rangat';
import { buildMomentBackdropSvg } from '../utils/imageStrip';

const WIKI = (file: string) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${file}?width=800`;

export const COMMUNITY_SAMPLE_BROADCASTS: CommunityBroadcast[] = [
  {
    id: 'comm-mahaprasad-mahal',
    spotId: 'comm-spot-mahaprasad-mahal',
    title: 'Shri Ram Mandir Mahaprasad Bhandara',
    organizerName: 'Rameshwar Seva Samiti · Volunteer',
    areaName: 'Central Avenue · Mahal',
    coordinates: [79.1018, 21.1509],
    menuNote:
      'Menu: Veg fried rice, hot spiced curry, sweet boondi & chilled drinking water.',
    notifyRadiusM: 2000,
    servingStatus: 'serving',
    timingLabel: 'Serving Now · Till 3:30 PM',
    imageUrl: WIKI('Veg_Pulao_(Indian_fried_rice).jpg'),
    fallbackImageUrl: buildMomentBackdropSvg(
      'Mahaprasad Bhandara',
      'Fried Rice, Curry & Boondi · Mahal',
      '#D9561F',
      '#2E2A5B',
      'PRASAD',
    ),
    minutesAgo: 5,
    notifiedCount: 185,
    isSampleData: true,
  },
  {
    id: 'comm-tekdi-prasad',
    spotId: 'comm-spot-tekdi-prasad',
    title: 'Tekdi Ganesh Mandir Prasad & Chana Poha',
    organizerName: 'Sitabuldi Youth Mandal',
    areaName: 'Sitabuldi · Tekdi Road',
    coordinates: [79.0825, 21.1478],
    menuNote:
      'Menu: Hot tarri chana poha, sheera prasad & RO water near East Gate.',
    notifyRadiusM: 1000,
    servingStatus: 'serving',
    timingLabel: 'Serving Now · Till 1:00 PM',
    imageUrl: WIKI('Indian_Bhandara_Food_Distribution.jpg'),
    fallbackImageUrl: buildMomentBackdropSvg(
      'Tekdi Prasad Seva',
      'Chana Poha & Sheera · Sitabuldi',
      '#0F7A6C',
      '#2E2A5B',
      'SEVA',
    ),
    minutesAgo: 14,
    notifiedCount: 94,
    isSampleData: true,
  },
  {
    id: 'comm-itwari-bhandara',
    spotId: 'comm-spot-itwari-bhandara',
    title: 'Itwari Chowk Community Dal-Rice Bhandara',
    organizerName: 'Nagar Seva Volunteers',
    areaName: 'Itwari · Teen Nal Chowk',
    coordinates: [79.1101, 21.1523],
    menuNote:
      'Menu: Steamed rice, dal tadka, aloo curry, puri & mattha (buttermilk).',
    notifyRadiusM: 1000,
    servingStatus: 'ending_soon',
    timingLabel: 'Last Batch · Till 2:15 PM',
    imageUrl: WIKI(
      'A_Complete_thali_offering_delicacy_of_Chole_(Chickpea_curry),_served_alongside_Puri_&_Steamed_rice_01.jpg',
    ),
    fallbackImageUrl: buildMomentBackdropSvg(
      'Itwari Bhandara',
      'Rice, Dal & Curry · Itwari',
      '#B33A62',
      '#2E2A5B',
      'THALI',
    ),
    minutesAgo: 26,
    notifiedCount: 112,
    isSampleData: true,
  },
];

export function broadcastToDiscoveryItem(
  broadcast: CommunityBroadcast,
): DiscoveryItem {
  return {
    id: broadcast.spotId,
    kind: 'event',
    title: broadcast.title,
    areaName: broadcast.areaName,
    category: 'culture',
    coordinates: broadcast.coordinates,
    timeBuckets: ['now', 'today', 'festival'],
    startsLabel: broadcast.timingLabel,
    priceInr: 0,
    description: `${broadcast.menuNote} (${broadcast.organizerName} · ${(broadcast.notifyRadiusM / 1000).toFixed(broadcast.notifyRadiusM < 1000 ? 1 : 0)} km alert radius).`,
    addressHint: broadcast.areaName,
    imageUrl: broadcast.imageUrl,
    fallbackImageUrl: broadcast.fallbackImageUrl,
    freshnessMinutesAgo: broadcast.minutesAgo,
    activeCount: broadcast.notifiedCount,
    crowd: broadcast.servingStatus === 'serving' ? 'Lively' : 'Packed',
    vibe: 'Family-Friendly',
    wait: 'Free Entry',
    checkinRadiusM: 180,
    verified: true,
    notifyRadiusM: broadcast.notifyRadiusM,
    isSampleData: true,
  };
}
