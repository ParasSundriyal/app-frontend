// trekRoutes.js
// Complete trek route data for all 4 Char Dhams
// Includes: main trek, side treks, shelters, warnings, road routes

export const DHAM_COORDINATES = {
  yamunotri: { lat: 30.9993, lng: 78.4546, altitude: 3293, zoom: 14,
    displayName: 'Yamunotri', color: '#185FA5' },
  gangotri:  { lat: 30.9946, lng: 78.9394, altitude: 3048, zoom: 14,
    displayName: 'Gangotri',  color: '#854F0B' },
  kedarnath: { lat: 30.7346, lng: 79.0669, altitude: 3583, zoom: 14,
    displayName: 'Kedarnath', color: '#1D9E75' },
  badrinath: { lat: 30.7433, lng: 79.4938, altitude: 3133, zoom: 14,
    displayName: 'Badrinath', color: '#993C1D' },
};

export const TREK_ROUTES = [

  // ══════════════════════════════════════════════════════════════
  // YAMUNOTRI ROUTES
  // ══════════════════════════════════════════════════════════════

  {
    id: 'yamunotri_main',
    dham: 'yamunotri',
    name: 'Janki Chatti → Yamunotri',
    type: 'main_trek',
    distance: 6,
    distanceReturn: 6,
    durationOneWay: '2.5–3 hrs',
    difficulty: 'easy',
    color: '#185FA5',
    maxAltitude: 3293,
    minAltitude: 2650,
    altitudeGain: 643,
    description: 'Main pilgrimage trek to Yamunotri temple. Well-paved mule track.',
    travelModes: ['trek', 'pony', 'palki'],
    startLocation: 'Janki Chatti',
    endLocation: 'Yamunotri Temple',
    coordinates: [
      { lat: 30.9725, lng: 78.4321, altitude: 2650,
        name: 'Janki Chatti', type: 'start',
        note: 'Last road point. Park vehicles here. Ponies available.' },
      { lat: 30.9768, lng: 78.4362, altitude: 2720,
        name: 'Phool Chatti', type: 'waypoint',
        note: '1km mark. Rest point with tea stalls.' },
      { lat: 30.9812, lng: 78.4398, altitude: 2820,
        name: 'First bridge', type: 'waypoint',
        note: 'Cross Yamuna river. Path becomes steeper.' },
      { lat: 30.9858, lng: 78.4430, altitude: 2930,
        name: 'Kharsali junction', type: 'waypoint',
        note: '3km mark. Trail splits — left for Kharsali village.' },
      { lat: 30.9910, lng: 78.4468, altitude: 3050,
        name: 'Rudragaira waterfall viewpoint', type: 'waypoint',
        note: 'Scenic waterfall visible on left. 4km mark.' },
      { lat: 30.9955, lng: 78.4508, altitude: 3180,
        name: 'Shyama Prasad Mukherjee steps', type: 'waypoint',
        note: '5km mark. Final ascent — 400 stone steps.' },
      { lat: 30.9993, lng: 78.4546, altitude: 3293,
        name: 'Yamunotri Temple', type: 'destination',
        note: 'Darshan timings: 6am–2pm, 3pm–9pm. Surya Kund hot spring nearby.' },
    ],
    shelters: [
      { lat: 30.9768, lng: 78.4362, name: 'Phool Chatti Rest House',
        facilities: ['water', 'food', 'toilet'], operator: 'GMVN' },
      { lat: 30.9858, lng: 78.4430, name: 'Kharsali Rest Point',
        facilities: ['water', 'first_aid'] },
    ],
    warnings: [
      { lat: 30.9812, lng: 78.4398,
        message: 'Bridge may be slippery in rain. Hold railing.' },
      { lat: 30.9955, lng: 78.4508,
        message: '400 steps ahead. Take rest if breathless — altitude is 3100m.' },
    ],
    tips: [
      'Start before 7am to avoid afternoon crowd at temple.',
      'Carry walking stick — available for rent at Janki Chatti (₹50).',
      'Cook rice/potatoes in Surya Kund hot spring as prasad.',
    ],
  },

  {
    id: 'yamunotri_kharsali',
    dham: 'yamunotri',
    name: 'Kharsali Village (side trip)',
    type: 'side_trip',
    distance: 1,
    distanceReturn: 1,
    durationOneWay: '30 min',
    difficulty: 'easy',
    color: '#378ADD',
    maxAltitude: 2800,
    minAltitude: 2720,
    description: 'Winter seat of Yamunotri deity. Ancient Shani temple.',
    travelModes: ['trek'],
    startLocation: 'Kharsali Junction (on main trek)',
    endLocation: 'Kharsali Village',
    coordinates: [
      { lat: 30.9858, lng: 78.4430, altitude: 2930,
        name: 'Kharsali junction', type: 'start',
        note: 'Branch off main Yamunotri trek at 3km mark.' },
      { lat: 30.9820, lng: 78.4280, altitude: 2800,
        name: 'Kharsali Village', type: 'destination',
        note: 'Ancient Shani Maharaj temple. Deity moves here for winter.' },
    ],
    shelters: [],
    warnings: [],
    tips: ['Visit when Yamunotri is too crowded — peaceful alternative.'],
  },

  // ══════════════════════════════════════════════════════════════
  // GANGOTRI ROUTES
  // ══════════════════════════════════════════════════════════════

  {
    id: 'gangotri_main',
    dham: 'gangotri',
    name: 'Gangotri Town → Temple',
    type: 'main_trek',
    distance: 0.5,
    distanceReturn: 0.5,
    durationOneWay: '15 min',
    difficulty: 'easy',
    color: '#854F0B',
    maxAltitude: 3048,
    minAltitude: 3000,
    description: 'Short walk from town to Gangotri temple. Fully paved.',
    travelModes: ['walk'],
    startLocation: 'Gangotri Bus Stand',
    endLocation: 'Gangotri Temple',
    coordinates: [
      { lat: 30.9890, lng: 78.9320, altitude: 3000,
        name: 'Gangotri Bus Stand / Parking', type: 'start',
        note: 'All vehicles park here. 500m walk to temple.' },
      { lat: 30.9920, lng: 78.9360, altitude: 3020,
        name: 'Bhagirathi Shila', type: 'waypoint',
        note: 'Sacred rock where King Bhagirath meditated. Mandatory stop.' },
      { lat: 30.9946, lng: 78.9394, altitude: 3048,
        name: 'Gangotri Temple', type: 'destination',
        note: 'Darshan: 6:30am–2pm, 3pm–9:30pm. Ganga aarti at sunrise.' },
    ],
    shelters: [
      { lat: 30.9890, lng: 78.9320, name: 'GMVN Tourist Bungalow',
        facilities: ['accommodation', 'food', 'water', 'toilet'], operator: 'GMVN' },
    ],
    warnings: [],
    tips: [
      'Wake up for sunrise Ganga aarti — most peaceful time.',
      'No vehicles allowed within 500m of temple.',
      'Gangotri National Park entry fee required for Gaumukh trek.',
    ],
  },

  {
    id: 'gangotri_gaumukh',
    dham: 'gangotri',
    name: 'Gangotri → Gaumukh Glacier',
    type: 'side_trip',
    distance: 19,
    distanceReturn: 19,
    durationOneWay: '7–8 hrs',
    difficulty: 'hard',
    color: '#E24B4A',
    maxAltitude: 3892,
    minAltitude: 3048,
    altitudeGain: 844,
    description: 'Trek to the origin of Ganga river. Permit required.',
    travelModes: ['trek'],
    permitRequired: true,
    permitNote: 'Forest dept permit from Uttarkashi (₹150 Indians, ₹600 foreigners)',
    startLocation: 'Gangotri Temple',
    endLocation: 'Gaumukh Glacier snout',
    coordinates: [
      { lat: 30.9946, lng: 78.9394, altitude: 3048,
        name: 'Gangotri Temple', type: 'start' },
      { lat: 31.0120, lng: 78.9580, altitude: 3350,
        name: 'Chirbasa', type: 'shelter',
        note: '7km mark. Forest rest house. Overnight camping spot.' },
      { lat: 31.0280, lng: 78.9720, altitude: 3600,
        name: 'Bhojbasa', type: 'shelter',
        note: '14km mark. GMVN huts available. Last camping before Gaumukh.' },
      { lat: 31.0180, lng: 79.0720, altitude: 3892,
        name: 'Gaumukh', type: 'destination',
        note: 'Glacier snout — origin of Ganga. Do not enter the glacier.' },
    ],
    shelters: [
      { lat: 31.0120, lng: 78.9580, name: 'Chirbasa Forest Rest House',
        facilities: ['accommodation', 'water'], operator: 'Forest Dept' },
      { lat: 31.0280, lng: 78.9720, name: 'Bhojbasa GMVN Huts',
        facilities: ['accommodation', 'food', 'water'], operator: 'GMVN' },
    ],
    warnings: [
      { lat: 31.0180, lng: 79.0720,
        message: 'Do NOT step onto the glacier — unstable ice, crevasse risk.' },
      { lat: 31.0280, lng: 78.9720,
        message: 'Above 3600m. Altitude sickness risk. Acclimatise at Bhojbasa overnight.' },
    ],
    tips: [
      'Recommended as 2-day trip: Gangotri→Bhojbasa day1, Gaumukh→Gangotri day2.',
      'Only for fit trekkers (fitnessLevel: active).',
      'Carry warm gear — sub-zero temps at night even in summer.',
    ],
  },

  {
    id: 'gangotri_harsil',
    dham: 'gangotri',
    name: 'Harsil Village (road trip)',
    type: 'side_trip',
    distance: 24,
    distanceReturn: 24,
    durationOneWay: '45 min by road',
    difficulty: 'easy',
    color: '#EF9F27',
    description: 'Apple orchards and peaceful Bhagirathi riverbank. By road.',
    travelModes: ['road'],
    startLocation: 'Gangotri',
    endLocation: 'Harsil Village',
    coordinates: [
      { lat: 30.9946, lng: 78.9394, altitude: 3048,
        name: 'Gangotri', type: 'start' },
      { lat: 30.9540, lng: 78.7660, altitude: 2620,
        name: 'Harsil Village', type: 'destination',
        note: 'Famous for apple orchards and Bhagirathi views. Very peaceful.' },
    ],
    shelters: [],
    warnings: [],
    tips: ['Visit when Gangotri crowd is High — 24km back by road.'],
  },

  // ══════════════════════════════════════════════════════════════
  // KEDARNATH ROUTES
  // ══════════════════════════════════════════════════════════════

  {
    id: 'kedarnath_main',
    dham: 'kedarnath',
    name: 'Gaurikund → Kedarnath',
    type: 'main_trek',
    distance: 16,
    distanceReturn: 16,
    durationOneWay: '5–6 hrs',
    difficulty: 'moderate',
    color: '#1D9E75',
    maxAltitude: 3583,
    minAltitude: 1982,
    altitudeGain: 1601,
    description: 'Main Kedarnath pilgrimage trek. Well-maintained mule track.',
    travelModes: ['trek', 'pony', 'palki', 'helicopter'],
    helicopterNote: 'Helipad at Phata (10km from Kedarnath). Operators: Pawan Hans, Aryan Aviation.',
    startLocation: 'Gaurikund',
    endLocation: 'Kedarnath Temple',
    parkingNote: 'All vehicles MUST park at Sonprayag. Shared autos to Gaurikund (7km, ₹30).',
    coordinates: [
      { lat: 30.6544, lng: 79.0592, altitude: 1920,
        name: 'Sonprayag Parking', type: 'parking',
        note: 'MANDATORY parking. No private vehicles beyond this. Auto to Gaurikund.' },
      { lat: 30.6574, lng: 79.0670, altitude: 1982,
        name: 'Gaurikund', type: 'start',
        note: 'Trek start point. Gaurikund hot spring for holy dip before trek.' },
      { lat: 30.6650, lng: 79.0620, altitude: 2200,
        name: 'Jungle Chatti', type: 'waypoint',
        note: '2km mark. Thick forest. Tea stalls and basic food.' },
      { lat: 30.6750, lng: 79.0565, altitude: 2450,
        name: 'Bheembali', type: 'shelter',
        note: '5km mark. Major rest point. Medical post. Water available.' },
      { lat: 30.6870, lng: 79.0540, altitude: 2700,
        name: 'Choti Lincholi', type: 'waypoint',
        note: '8km mark. Scenic views. Trail widens.' },
      { lat: 30.6991, lng: 79.0500, altitude: 3048,
        name: 'Lincholi', type: 'shelter',
        note: '10km mark. Last major rest stop. Ponies end here in bad weather.' },
      { lat: 30.7100, lng: 79.0530, altitude: 3200,
        name: 'Rudra Point', type: 'waypoint',
        note: '12km mark. Helicopter views. First sight of Kedarnath valley.' },
      { lat: 30.7210, lng: 79.0590, altitude: 3380,
        name: 'Base camp / NDRF post', type: 'waypoint',
        note: '14km mark. Army and NDRF stationed here. Medical tent.' },
      { lat: 30.7310, lng: 79.0640, altitude: 3520,
        name: 'Kedarnath helipad', type: 'helipad',
        note: 'Helicopter landing zone. Do not block path.' },
      { lat: 30.7346, lng: 79.0669, altitude: 3583,
        name: 'Kedarnath Temple', type: 'destination',
        note: 'Darshan: 4am–12pm (abhishek 4am), 3pm–9pm. Pre-booking recommended.' },
    ],
    shelters: [
      { lat: 30.6750, lng: 79.0565, name: 'Bheembali GMVN Rest House',
        facilities: ['accommodation', 'food', 'water', 'toilet', 'medical'],
        operator: 'GMVN' },
      { lat: 30.6991, lng: 79.0500, name: 'Lincholi Shelter',
        facilities: ['water', 'food', 'medical'] },
      { lat: 30.7210, lng: 79.0590, name: 'NDRF Base Camp',
        facilities: ['medical', 'emergency', 'water'] },
    ],
    warnings: [
      { lat: 30.6574, lng: 79.0670,
        message: 'Start by 5am. Afternoon weather often turns bad above 3000m.' },
      { lat: 30.6750, lng: 79.0565,
        message: 'Steep section ahead (Bheembali to Lincholi). Take rests. Stay hydrated.' },
      { lat: 30.6991, lng: 79.0500,
        message: 'You are at 3000m. Slow your pace. Signs of altitude sickness: headache, nausea.' },
      { lat: 30.7210, lng: 79.0590,
        message: 'Final 2km. Steep and rocky. Do not rush.' },
    ],
    tips: [
      'Carry packed food — stalls close by 11am near temple.',
      'Walking stick mandatory — available for rent at Gaurikund.',
      'Pony charges: ₹2500 one way, ₹4500 both ways.',
      'Helicopter: book in advance via heliyatra.irctc.co.in.',
      'Register at Sonprayag biometric counter before trek.',
    ],
  },

  {
    id: 'kedarnath_gandhi_sarovar',
    dham: 'kedarnath',
    name: 'Gandhi Sarovar (side trip)',
    type: 'side_trip',
    distance: 3,
    distanceReturn: 3,
    durationOneWay: '1.5 hrs',
    difficulty: 'moderate',
    color: '#BA7517',
    maxAltitude: 3900,
    minAltitude: 3583,
    description: 'High-altitude lake above Kedarnath. Stunning views.',
    travelModes: ['trek'],
    startLocation: 'Kedarnath Temple',
    endLocation: 'Gandhi Sarovar Lake',
    coordinates: [
      { lat: 30.7346, lng: 79.0669, altitude: 3583,
        name: 'Kedarnath Temple', type: 'start' },
      { lat: 30.7420, lng: 79.0700, altitude: 3720,
        name: 'Ridge viewpoint', type: 'waypoint',
        note: 'Panoramic views of Kedar valley and surrounding peaks.' },
      { lat: 30.7480, lng: 79.0730, altitude: 3900,
        name: 'Gandhi Sarovar', type: 'destination',
        note: 'Pristine glacial lake. Do not litter. Return by 2pm.' },
    ],
    shelters: [],
    warnings: [
      { lat: 30.7480, lng: 79.0730,
        message: 'High altitude — 3900m. Do not attempt if you have headache or fatigue.' },
    ],
    tips: ['Only for fit pilgrims. Do this early morning after temple darshan.'],
  },

  {
    id: 'kedarnath_vasuki_tal',
    dham: 'kedarnath',
    name: 'Vasuki Tal (expert trek)',
    type: 'side_trip',
    distance: 8,
    distanceReturn: 8,
    durationOneWay: '4 hrs',
    difficulty: 'hard',
    color: '#E24B4A',
    maxAltitude: 4135,
    minAltitude: 3583,
    description: 'Remote glacial lake at 4135m. Only for very fit trekkers.',
    travelModes: ['trek'],
    startLocation: 'Kedarnath Temple',
    endLocation: 'Vasuki Tal',
    coordinates: [
      { lat: 30.7346, lng: 79.0669, altitude: 3583,
        name: 'Kedarnath Temple', type: 'start' },
      { lat: 30.7500, lng: 79.0450, altitude: 4135,
        name: 'Vasuki Tal', type: 'destination',
        note: 'Remote lake surrounded by peaks. Very few visitors.' },
    ],
    shelters: [],
    warnings: [
      { lat: 30.7500, lng: 79.0450,
        message: 'EXTREME altitude 4135m. Only attempt if fitnessLevel is active and acclimatised.' },
    ],
    tips: ['Start at 4am. Must return before noon. Take a guide.'],
  },

  {
    id: 'kedarnath_bhairavnath',
    dham: 'kedarnath',
    name: 'Bhairavnath Temple',
    type: 'side_trip',
    distance: 0.5,
    distanceReturn: 0.5,
    durationOneWay: '20 min',
    difficulty: 'easy',
    color: '#7F77DD',
    maxAltitude: 3650,
    minAltitude: 3583,
    description: 'Guardian deity of Kedarnath on hillock. Mandatory visit.',
    travelModes: ['trek'],
    startLocation: 'Kedarnath Temple',
    endLocation: 'Bhairavnath Temple',
    coordinates: [
      { lat: 30.7346, lng: 79.0669, altitude: 3583,
        name: 'Kedarnath Temple', type: 'start' },
      { lat: 30.7370, lng: 79.0630, altitude: 3650,
        name: 'Bhairavnath Temple', type: 'destination',
        note: 'Believed to guard Kedarnath in winter. Visit for complete pilgrimage.' },
    ],
    shelters: [],
    warnings: [],
    tips: ['Short but steep. 10 min from main temple.'],
  },

  // ══════════════════════════════════════════════════════════════
  // BADRINATH ROUTES
  // ══════════════════════════════════════════════════════════════

  {
    id: 'badrinath_main',
    dham: 'badrinath',
    name: 'Badrinath Town → Temple',
    type: 'main_trek',
    distance: 0.3,
    distanceReturn: 0.3,
    durationOneWay: '10 min',
    difficulty: 'easy',
    color: '#993C1D',
    maxAltitude: 3133,
    minAltitude: 3100,
    description: 'Short walk from town centre to Badrinath temple.',
    travelModes: ['walk'],
    startLocation: 'Badrinath Bus Stand',
    endLocation: 'Badrinath Temple',
    coordinates: [
      { lat: 30.7390, lng: 79.4880, altitude: 3100,
        name: 'Badrinath Main Parking', type: 'start',
        note: 'All vehicles park here. Temple is 300m walk.' },
      { lat: 30.7408, lng: 79.4908, altitude: 3110,
        name: 'Tapt Kund', type: 'waypoint',
        note: 'MANDATORY holy dip before darshan. Natural hot spring (45°C).' },
      { lat: 30.7433, lng: 79.4938, altitude: 3133,
        name: 'Badrinath Temple', type: 'destination',
        note: 'Brahma Muhurta abhishek: 4:30am. Main darshan: 7am–1pm, 3pm–9pm.' },
    ],
    shelters: [
      { lat: 30.7390, lng: 79.4880, name: 'GMVN Tourist Rest House',
        facilities: ['accommodation', 'food', 'water', 'toilet'], operator: 'GMVN' },
    ],
    warnings: [
      { lat: 30.7408, lng: 79.4908,
        message: 'Tapt Kund is very hot (45°C). Enter slowly. Not recommended for heart patients.' },
    ],
    tips: [
      'Book Brahma Muhurta abhishek slot in advance — limited seats.',
      'Neelkanth peak (6596m) is visible from temple courtyard at dawn.',
      'Badrinath stays open later in the season than other dhams.',
    ],
  },

  {
    id: 'badrinath_mana_village',
    dham: 'badrinath',
    name: 'Mana Village (must visit)',
    type: 'side_trip',
    distance: 3,
    distanceReturn: 3,
    durationOneWay: '45 min by road + 30 min walk',
    difficulty: 'easy',
    color: '#D85A30',
    description: 'Last Indian village before Tibet border. Bhim Pul, Vyas Gufa, Saraswati river.',
    travelModes: ['road', 'walk'],
    startLocation: 'Badrinath Temple',
    endLocation: 'Mana Village',
    coordinates: [
      { lat: 30.7433, lng: 79.4938, altitude: 3133,
        name: 'Badrinath Temple', type: 'start' },
      { lat: 30.7560, lng: 79.5080, altitude: 3200,
        name: 'Bhim Pul', type: 'waypoint',
        note: 'Natural stone bridge over Saraswati river. Pandavas crossed here.' },
      { lat: 30.7580, lng: 79.5100, altitude: 3214,
        name: 'Vyas Gufa', type: 'waypoint',
        note: 'Cave where Vyas dictated Mahabharata to Ganesha.' },
      { lat: 30.7610, lng: 79.5130, altitude: 3230,
        name: 'Saraswati river origin', type: 'waypoint',
        note: 'River disappears underground here — "Saraswati Sangam".' },
      { lat: 30.7640, lng: 79.5160, altitude: 3240,
        name: 'Mana Village last house', type: 'destination',
        note: 'Last Indian village. Army check post beyond. Buy local crafts.' },
    ],
    shelters: [],
    warnings: [
      { lat: 30.7640, lng: 79.5160,
        message: 'Army check post ahead. Do NOT proceed beyond Mana without special permit.' },
    ],
    tips: [
      'Carry your Aadhaar card — army may verify ID.',
      'Local café serves chai and Maggi — famous "last café of India".',
      'Valley of Flowers is 18km from here — needs separate day trip.',
    ],
  },

  {
    id: 'badrinath_hemkund_sahib',
    dham: 'badrinath',
    name: 'Hemkund Sahib (2-day side trip)',
    type: 'side_trip',
    distance: 6,
    distanceReturn: 6,
    durationOneWay: '3–4 hrs',
    difficulty: 'hard',
    color: '#3B6D11',
    maxAltitude: 4329,
    minAltitude: 2450,
    altitudeGain: 1879,
    description: 'Sikh pilgrimage site at 4329m. Glacial lake surrounded by 7 peaks.',
    travelModes: ['trek'],
    startLocation: 'Govindghat (18km from Badrinath)',
    endLocation: 'Hemkund Sahib Gurudwara',
    coordinates: [
      { lat: 30.6120, lng: 79.5720, altitude: 2450,
        name: 'Govindghat', type: 'start',
        note: '18km from Badrinath by road. Ample parking. Langar at Gurudwara.' },
      { lat: 30.6420, lng: 79.5820, altitude: 2652,
        name: 'Pulna Village', type: 'waypoint',
        note: '3km. Motorable road up to here (shared jeeps available).' },
      { lat: 30.6720, lng: 79.5880, altitude: 3353,
        name: 'Ghangaria', type: 'shelter',
        note: '9km. Base camp. Stay overnight here. Gurudwara langar free.' },
      { lat: 30.7120, lng: 79.6080, altitude: 4329,
        name: 'Hemkund Sahib Gurudwara', type: 'destination',
        note: 'Stunning glacial lake. 10th Sikh Guru meditated here. Open Jun–Oct only.' },
    ],
    shelters: [
      { lat: 30.6720, lng: 79.5880, name: 'Ghangaria Gurudwara',
        facilities: ['accommodation', 'food', 'water', 'toilet', 'medical'],
        operator: 'SGPC' },
    ],
    warnings: [
      { lat: 30.7120, lng: 79.6080,
        message: 'Extreme altitude 4329m. Do not attempt if any altitude symptoms exist.' },
    ],
    tips: [
      '2-day recommended: Govindghat→Ghangaria day1, Hemkund→Govindghat day2.',
      'Valley of Flowers is also accessible from Ghangaria — same base.',
      'Open June to October only.',
    ],
  },

  {
    id: 'badrinath_valley_of_flowers',
    dham: 'badrinath',
    name: 'Valley of Flowers (UNESCO)',
    type: 'side_trip',
    distance: 4,
    distanceReturn: 4,
    durationOneWay: '2 hrs',
    difficulty: 'moderate',
    color: '#D4537E',
    maxAltitude: 3658,
    minAltitude: 3353,
    description: 'UNESCO World Heritage Site. Peak bloom July–August.',
    travelModes: ['trek'],
    startLocation: 'Ghangaria (same base as Hemkund)',
    endLocation: 'Valley of Flowers',
    coordinates: [
      { lat: 30.6720, lng: 79.5880, altitude: 3353,
        name: 'Ghangaria', type: 'start' },
      { lat: 30.7010, lng: 79.5680, altitude: 3658,
        name: 'Valley of Flowers entrance', type: 'destination',
        note: 'Entry fee required. Peak bloom: July 15 – Aug 15.' },
    ],
    shelters: [],
    warnings: [
      { lat: 30.7010, lng: 79.5680,
        message: 'Do not pick flowers — UNESCO protected site. Heavy fine.' },
    ],
    tips: [
      'Best July–August. Before/after season has very few flowers.',
      'Combined with Hemkund Sahib in a 2–3 day trip from Badrinath.',
    ],
  },
];

// ── Helper functions ──────────────────────────────────────────────────────────

/** Get all routes for a specific dham */
export function getRoutesForDham(dhamName) {
  return TREK_ROUTES.filter(r => r.dham === dhamName);
}

/** Get only the main trek route for a dham */
export function getMainRoute(dhamName) {
  return TREK_ROUTES.find(r => r.dham === dhamName && r.type === 'main_trek');
}

/** Get side trips for a dham */
export function getSideTrips(dhamName) {
  return TREK_ROUTES.filter(r => r.dham === dhamName && r.type === 'side_trip');
}

/** Get all unique dham names that have routes */
export function getDhamsWithRoutes() {
  return [...new Set(TREK_ROUTES.map(r => r.dham))];
}

/** Get difficulty colour */
export function getDifficultyColor(difficulty) {
  const map = { easy: '#1D9E75', moderate: '#BA7517', hard: '#E24B4A' };
  return map[difficulty] ?? '#888780';
}

/** Get route type label */
export function getRouteTypeLabel(type) {
  const map = {
    main_trek: 'Main Trek',
    side_trip: 'Side Trip',
  };
  return map[type] ?? type;
}

