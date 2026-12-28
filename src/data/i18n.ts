import type { LanguageCode } from '../types';

export interface Translations {
  greetingMorning: string;
  greetingAfternoon: string;
  greetingEvening: string;
  searchPlaceholder: string;
  searchAnything: string;
  cancel: string;
  playlists: string;
  artists: string;
  albums: string;
  podcasts: string;
  regularMixTitle: string;
  regularMixSubtitle: string;
  recentlyPlayed: string;
  trendingNow: string;
  seeAll: string;
  yourLibrary: string;
  likedSongs: string;
  localUploads: string;
  browseByMood: string;
  browseByGenre: string;
  topSearches: string;
  onlineResults: string;
  localResults: string;
  lyrics: string;
  queue: string;
  saveQueue: string;
  clearQueue: string;
  refreshMix: string;
  saveToLibrary: string;
  settings: string;
  account: string;
  playback: string;
  notifications: string;
  privacyData: string;
  appearance: string;
  language: string;
  aboutSonara: string;
  helpSupport: string;
  installApp: string;
  adFreeBadge: string;
  home: string;
  search: string;
  library: string;
  profile: string;
  darkMode: string;
  lightMode: string;
  upNext: string;
  nowPlaying: string;
  emptyQueue: string;
  unavailable: string;
  licensedIndie: string;
  artistUpload: string;
  nowPlayingNav: string;
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    greetingMorning: 'Good morning,',
    greetingAfternoon: 'Good afternoon,',
    greetingEvening: 'Good evening,',
    searchPlaceholder: 'Search songs, artists, podcasts...',
    searchAnything: 'Search anything...',
    cancel: 'Cancel',
    playlists: 'Playlists',
    artists: 'Artists',
    albums: 'Albums',
    podcasts: 'Podcasts',
    regularMixTitle: 'Your Regular Mix',
    regularMixSubtitle: 'Made for you • Daily update',
    recentlyPlayed: 'Recently Played',
    trendingNow: 'Trending Now',
    seeAll: 'See all',
    yourLibrary: 'Your Library',
    likedSongs: 'Liked Songs',
    localUploads: 'Local Audio',
    browseByMood: 'Browse by Mood',
    browseByGenre: 'Browse by Genre',
    topSearches: 'Top Searches',
    onlineResults: 'Open Catalog Streams',
    localResults: 'From SONARA & Your Device',
    lyrics: 'Lyrics',
    queue: 'Queue',
    saveQueue: 'Save Queue',
    clearQueue: 'Clear',
    refreshMix: 'Refresh Mix',
    saveToLibrary: 'Save to Library',
    settings: 'Settings',
    account: 'Account',
    playback: 'Playback',
    notifications: 'Notifications',
    privacyData: 'Privacy & Data',
    appearance: 'Appearance',
    language: 'Language',
    aboutSonara: 'About SONARA',
    helpSupport: 'Help & Support',
    installApp: 'Install App',
    adFreeBadge: 'Ad-Free Edition',
    home: 'Home',
    search: 'Search',
    library: 'Library',
    profile: 'Settings',
    darkMode: 'Dark',
    lightMode: 'Light',
    upNext: 'Up Next',
    nowPlaying: 'Now Playing',
    emptyQueue: 'Your queue is empty. Add songs to keep the vibe going.',
    unavailable: 'Unavailable',
    licensedIndie: 'Licensed Indie',
    artistUpload: 'Artist Upload',
    nowPlayingNav: 'Now Playing',
  },
  hi: {
    greetingMorning: 'Subah bakhair,',
    greetingAfternoon: 'Namaste,',
    greetingEvening: 'Shubh sandhya,',
    searchPlaceholder: 'Gaane, artists, podcasts dhoondho...',
    searchAnything: 'Kuch bhi search karo...',
    cancel: 'Band',
    playlists: 'Playlists',
    artists: 'Artists',
    albums: 'Albums',
    podcasts: 'Podcasts',
    regularMixTitle: 'Your Regular Mix',
    regularMixSubtitle: 'Aapki pasand se • Roz update',
    recentlyPlayed: 'Haal Hi Mein Suna',
    trendingNow: 'Abhi Trending',
    seeAll: 'Sab dekho',
    yourLibrary: 'Aapki Library',
    likedSongs: 'Pasandida Gaane',
    localUploads: 'Device Audio',
    browseByMood: 'Mood ke Hisaab se',
    browseByGenre: 'Genre ke Hisaab se',
    topSearches: 'Top Searches',
    onlineResults: 'Open Catalog Streams',
    localResults: 'SONARA aur Device se',
    lyrics: 'Lyrics',
    queue: 'Queue',
    saveQueue: 'Queue Save Karo',
    clearQueue: 'Saaf',
    refreshMix: 'Mix Refresh',
    saveToLibrary: 'Library Mein Save',
    settings: 'Settings',
    account: 'Account',
    playback: 'Playback',
    notifications: 'Notifications',
    privacyData: 'Privacy aur Data',
    appearance: 'Theme',
    language: 'Bhasha',
    aboutSonara: 'SONARA ke Baare Mein',
    helpSupport: 'Help aur Support',
    installApp: 'App Install Karo',
    adFreeBadge: 'Bilkul Ad-Free',
    home: 'Home',
    search: 'Search',
    library: 'Library',
    profile: 'Settings',
    darkMode: 'Dark',
    lightMode: 'Light',
    upNext: 'Aage Aane Wale',
    nowPlaying: 'Abhi Baj Raha Hai',
    emptyQueue: 'Queue khaali hai. Koi gaana add karo vibe jaari rakhne ke liye.',
    unavailable: 'Uplabdh Nahi',
    licensedIndie: 'Licensed Indie',
    artistUpload: 'Artist Upload',
    nowPlayingNav: 'Now Playing',
  },
};
