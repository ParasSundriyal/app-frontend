export type Locale = 'en' | 'hi';

export const translations: Record<
  Locale,
  Record<string, string>
> = {
  en: {
    'app.title': 'Smart Chardham Yatra',
    'nav.itinerary': 'Itinerary',
    'nav.live': 'Live Dham',
    'nav.maps': 'Offline maps',
    'nav.passes': 'Dham passes',
    'nav.eas': 'EAS build',
    'dashboard.smart': 'Smart Chardham',
    'profile.registration': 'Pilgrim registration',
    'profile.registrationHint': 'Aadhaar is stored as hash only on the server',
    'profile.pilgrimId': 'Pilgrim ID',
    'profile.registrationDone': 'Pilgrim registration complete',
    'common.loading': 'Loading…',
    'common.error': 'Something went wrong',
    'common.retry': 'Retry',
  },
  hi: {
    'app.title': 'स्मार्ट चारधाम यात्रा',
    'nav.itinerary': 'यात्रा कार्यक्रम',
    'nav.live': 'लाइव धाम',
    'nav.maps': 'ऑफलाइन मानचित्र',
    'nav.passes': 'धाम पास',
    'nav.eas': 'ईएएस बिल्ड',
    'dashboard.smart': 'स्मार्ट चारधाम',
    'profile.registration': 'तीर्थयात्री पंजीकरण',
    'profile.registrationHint': 'आधार केवल सर्वर पर हैश के रूप में है',
    'profile.pilgrimId': 'तीर्थ यात्री आईडी',
    'profile.registrationDone': 'तीर्थयात्री पंजीकरण पूर्ण',
    'common.loading': 'लोड हो रहा है…',
    'common.error': 'कुछ गलत हुआ',
    'common.retry': 'पुनः प्रयास',
  },
};
