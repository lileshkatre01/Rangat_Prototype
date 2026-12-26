import type { FestivalRouteSpec } from '../types/rangat';
import { buildMomentBackdropSvg } from '../utils/imageStrip';

export const FESTIVAL_ROUTES: FestivalRouteSpec[] = [
  {
    id: 'shobha-yatra',
    name: 'Shri Poddareshwar Ram Navami Shobha Yatra',
    dateBadge: 'Pilot Target · 15 April 2027 (Live Demo)',
    areaSubtitle: 'C.A. Road · Itwari · Mahal · Cotton Market · Variety Sq',
    heroImageUrl:
      'https://commons.wikimedia.org/wiki/Special:FilePath/A_new_year_procession_on_Gudi_Padwa_festival,_Dombivli_Maharashtra.jpg?width=800',
    fallbackImageUrl: buildMomentBackdropSvg(
      'Ram Navami Shobha Yatra',
      'Poddareshwar Ram Mandir · Nagpur',
      '#D9561F',
      '#2E2A5B',
      '🪔',
    ),
    totalDistanceM: 5400,
    routeLine: [
      [79.1016, 21.1516],
      [79.1065, 21.1522],
      [79.1102, 21.1524],
      [79.1074, 21.1489],
      [79.1038, 21.1456],
      [79.1012, 21.1436],
      [79.0948, 21.1449],
      [79.0885, 21.1462],
      [79.0812, 21.1452],
      [79.0889, 21.1494],
      [79.1016, 21.1516],
    ],
    checkpoints: [
      {
        id: 'cp-1',
        seqNo: 1,
        name: 'Poddareshwar Ram Mandir (Start)',
        landmarkHint: 'Rath Pujan & Aarti Departure on Central Avenue',
        coordinates: [79.1016, 21.1516],
        distanceFromStartM: 0,
      },
      {
        id: 'cp-2',
        seqNo: 2,
        name: 'Itwari Teen Nal Chowk',
        landmarkHint: 'Old Bhandara Road turn · Jhanki line joins',
        coordinates: [79.1102, 21.1524],
        distanceFromStartM: 900,
      },
      {
        id: 'cp-3',
        seqNo: 3,
        name: 'Badkas Chowk, Mahal',
        landmarkHint: 'Major cultural welcome & Aarti halt',
        coordinates: [79.1038, 21.1456],
        distanceFromStartM: 1850,
      },
      {
        id: 'cp-4',
        seqNo: 4,
        name: 'Gandhi Gate, Mahal',
        landmarkHint: 'Historic fort gate archway viewing point',
        coordinates: [79.1012, 21.1436],
        distanceFromStartM: 2250,
      },
      {
        id: 'cp-5',
        seqNo: 5,
        name: 'Cotton Market Square',
        landmarkHint: 'Wide viewing road near Aqua Line Metro',
        coordinates: [79.0885, 21.1462],
        distanceFromStartM: 3500,
      },
      {
        id: 'cp-6',
        seqNo: 6,
        name: 'Variety Square, Sitabuldi',
        landmarkHint: 'Peak evening jhankis · Nearest Sitabuldi Interchange',
        coordinates: [79.0812, 21.1452],
        distanceFromStartM: 4300,
      },
      {
        id: 'cp-7',
        seqNo: 7,
        name: 'C.A. Road Return (Mandir)',
        landmarkHint: 'Concluding Mahaprasad & dispersal',
        coordinates: [79.1016, 21.1516],
        distanceFromStartM: 5400,
      },
    ],
    amenities: [
      {
        id: 'am-water-1',
        type: 'water',
        name: 'Drinking Water Pyaau · Agrasen Sq',
        note: 'Free chilled water & ORS booth',
        coordinates: [79.1045, 21.1514],
      },
      {
        id: 'am-water-2',
        type: 'water',
        name: 'Mahal Water & First-Aid Booth',
        note: 'Volunteer counter near Badkas Chowk',
        coordinates: [79.1032, 21.1462],
      },
      {
        id: 'am-toilet-1',
        type: 'toilet',
        name: 'Mobile Public Washrooms · Cotton Market',
        note: 'Separate accessible booths near plaza',
        coordinates: [79.0894, 21.1455],
      },
      {
        id: 'am-exit-1',
        type: 'exit',
        name: 'Emergency Exit Lane -> Chitnavis Park Rd',
        note: 'Clear pedestrian dispersal route away from floats',
        coordinates: [79.0998, 21.1432],
      },
      {
        id: 'am-medical-1',
        type: 'medical',
        name: 'Ambulance & Medical Aid · Variety Sq',
        note: 'Red Cross volunteer stand at East corner',
        coordinates: [79.0825, 21.1458],
      },
      {
        id: 'am-parking-1',
        type: 'parking',
        name: '2-Wheeler Zone · Patwardhan Ground',
        note: 'Designated festival parking 300 m from Sitabuldi',
        coordinates: [79.0789, 21.1438],
      },
      {
        id: 'am-metro-1',
        type: 'metro',
        name: 'Agrasen Square Metro (Aqua Line)',
        note: '3 min walk to Poddareshwar Ram Mandir',
        coordinates: [79.1048, 21.1524],
      },
      {
        id: 'am-metro-2',
        type: 'metro',
        name: 'Sitabuldi Interchange Metro',
        note: 'Best exit for Variety Square without driving into traffic',
        coordinates: [79.0808, 21.1489],
      },
    ],
    story: {
      en: {
        title: '100+ Years of Nagpur’s Iconic Shobha Yatra',
        history:
          'Started in 1923 around Shri Poddareshwar Ram Mandir on Central Avenue, this Shobha Yatra brings together dozens of handcrafted jhankis (tableaux), local dhol-tasha troupes, and community pyaau (water) stalls across Old Nagpur.',
        etiquetteTip:
          'Skip driving into Mahal/Itwari after 4 PM—take the Aqua Line Metro to Agrasen Square or Sitabuldi, carry a refillable bottle, and follow the marked exit lanes if travelling with elders.',
      },
      mr: {
        title: 'नागपूरची ऐतिहासिक श्री पोद्दारेश्वर राम नवमी शोभायात्रा',
        history:
          '१९२३ पासून सेंट्रल एव्हेन्यूवरील श्री पोद्दारेश्वर राम मंदिरातून निघणारी ही शोभायात्रा विदर्भातील सर्वात मोठी सांस्कृतिक परंपरा आहे. यामध्ये आकर्षक झांक्या, ढोल-ताशा पथके आणि सेवाभावी प्याऊ सहभागी होतात.',
        etiquetteTip:
          'दुपारी ४ नंतर महाल किंवा इतवारीत गाडी नेण्याऐवजी अ‍ॅक्वा लाईन मेट्रोने अग्रसेन चौक किंवा सीताबर्डी येथे उतरा. गर्दीत शांतता आणि मार्ग मोकळा ठेवण्यास सहकार्य करा.',
      },
      hi: {
        title: 'नागपुर की ऐतिहासिक श्री पोद्दारेश्वर राम नवमी शोभायात्रा',
        history:
          '1923 में सेंट्रल एवेन्यू स्थित श्री पोद्दारेश्वर राम मंदिर से शुरू हुई यह शोभायात्रा पूरे विदर्भ की अनूठी सांस्कृतिक विरासत है। इसमें पारंपरिक झांकियां, ढोल-ताशा दल और जगह-जगह सेवा प्याऊ शामिल होते हैं।',
        etiquetteTip:
          'शाम 4 बजे के बाद महल या इतवारी में वाहन ले जाने के बजाय एक्वा लाइन मेट्रो से अग्रसेन चौक या सीताबर्डी उतरें और भीड़ में आपातकालीन निकास मार्ग खाली रखें।',
      },
    },
  },
  {
    id: 'gudi-padwa',
    name: 'Gudi Padwa Mahal Cultural Prabhata Pheri',
    dateBadge: 'Pilot Target · 7 April 2027 (Live Demo)',
    areaSubtitle: 'Badkas Chowk · Gandhi Gate · Chitnavis Park · Tilak Putala',
    heroImageUrl:
      'https://commons.wikimedia.org/wiki/Special:FilePath/Gudhi_Padwa_Gudhi.jpg?width=800',
    fallbackImageUrl: buildMomentBackdropSvg(
      'Gudi Padwa Heritage Walk',
      'Mahal · Nagpur New Year',
      '#0F7A6C',
      '#2E2A5B',
      '🚩',
    ),
    totalDistanceM: 2100,
    routeLine: [
      [79.1038, 21.1456],
      [79.1012, 21.1436],
      [79.0982, 21.1424],
      [79.0956, 21.1458],
      [79.1038, 21.1456],
    ],
    checkpoints: [
      {
        id: 'gp-1',
        seqNo: 1,
        name: 'Badkas Chowk Assembly',
        landmarkHint: 'Morning Gudhi Pujan & Rangoli lane',
        coordinates: [79.1038, 21.1456],
        distanceFromStartM: 0,
      },
      {
        id: 'gp-2',
        seqNo: 2,
        name: 'Gandhi Gate Dhol-Tasha Point',
        landmarkHint: 'Lezim & traditional Marathi brass performance',
        coordinates: [79.1012, 21.1436],
        distanceFromStartM: 520,
      },
      {
        id: 'gp-3',
        seqNo: 3,
        name: 'Chitnavis Park Ground',
        landmarkHint: 'Youth cultural showcase & kheer distribution',
        coordinates: [79.0982, 21.1424],
        distanceFromStartM: 1150,
      },
      {
        id: 'gp-4',
        seqNo: 4,
        name: 'Mahal Return Circle',
        landmarkHint: 'Closing celebration & neighborhood meetup',
        coordinates: [79.1038, 21.1456],
        distanceFromStartM: 2100,
      },
    ],
    amenities: [
      {
        id: 'gp-water-1',
        type: 'water',
        name: 'Gandhi Gate Neem-Jaggery & Water Stand',
        note: 'Traditional Gudi Padwa welcome drink & water',
        coordinates: [79.1016, 21.1432],
      },
      {
        id: 'gp-exit-1',
        type: 'exit',
        name: 'Tilak Statue Dispersal Lane',
        note: 'Quick walk out toward Dosar Vaishya Chowk',
        coordinates: [79.0968, 21.1452],
      },
      {
        id: 'gp-metro-1',
        type: 'metro',
        name: 'Dosar Vaishya Square Metro',
        note: '8 min walk to Mahal heritage zone',
        coordinates: [79.0972, 21.1506],
      },
    ],
    story: {
      en: {
        title: 'Welcoming Chaitra Shukla Pratipada in Old Nagpur',
        history:
          'Families across Mahal raise silk-draped bamboo Gudhis topped with neem leaves and sugar-crystal garlands, while morning cultural walks bring neighbours together with dhol-tasha.',
        etiquetteTip:
          'Arrive by 7:15 AM to catch fresh rangoli art along Badkas Chowk before midday heat rises.',
      },
      mr: {
        title: 'महालमधील गुढीपाडवा आणि मराठी नववर्ष स्वागत यात्रा',
        history:
          'चैत्र शुद्ध प्रतिपदेला महालच्या पारंपरिक वाड्यांसमोर रेशमी वस्त्र, कडुलिंब आणि साखरेच्या गाठींची गुढी उभारली जाते. सकाळच्या शोभायात्रेत ढोल-ताशा आणि रांगोळीची सजावट पाहण्यासारखी असते.',
        etiquetteTip:
          'उन्हाचा तडाखा वाढण्यापूर्वी सकाळी ७:१५ पर्यंत बडकस चौकात पोहोचा आणि पाण्याची बाटली सोबत ठेवा.',
      },
      hi: {
        title: 'महाल में गुड़ी पड़वा और नववर्ष स्वागत यात्रा',
        history:
          'चैत्र शुक्ल प्रतिपदा पर महल की गलियों में रेशमी वस्त्र, नीम और बताशे की माला से गुड़ी सजाई जाती है और सुबह पारंपरिक ढोल-ताशा के साथ सांस्कृतिक फेरी निकलती है।',
        etiquetteTip:
          'धूप बढ़ने से पहले सुबह 7:15 बजे तक बडकस चौक पहुंचें ताकि रांगोली और स्वागत झांकी देख सकें।',
      },
    },
  },
];
