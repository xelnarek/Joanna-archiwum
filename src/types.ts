export type Category = 'book' | 'ebook' | 'audiobook' | 'movie' | 'series' | 'game' | 'dlc';

export type GardenSeason = 'spring' | 'summer' | 'autumn' | 'winter';

export type CoverStyle = 'poster' | 'botanical';

export type ItemStatus = 'completed' | 'in_progress' | 'wishlist' | 'paused' | 'abandoned';

export type PaceLevel = 'lekka' | 'wyważona' | 'wymagająca';

export type CompanionType = 'solo' | 'z Kluską' | 'z mężem' | 'klub / znajomi';

export type WishlistPriority = 'high' | 'medium' | 'low';

export type ThemeId = 'seville' | 'olive' | 'velvet';

export type HandwritingFont = 'caveat' | 'patrick';

export type KluskaOutfit = 'reading' | 'gaming' | 'flamenco' | 'sleeping' | 'cheering';

export type BookCoverColor = 'burgundy' | 'olive' | 'velvet' | 'terracotta';

export type ProceduralPalette =
  | 'crimson'
  | 'terracotta'
  | 'sage'
  | 'gold'
  | 'indigo'
  | 'plum'
  | 'ochre'
  | 'velvet';

export type ProceduralMotif =
  | 'rose'
  | 'carnation'
  | 'peony'
  | 'lavender'
  | 'sunflower'
  | 'olive'
  | 'lantern'
  | 'fan';

export type ArchStyle = 'semicircle' | 'horseshoe' | 'pointed';

export interface ProceduralCoverConfig {
  palette: ProceduralPalette;
  motif: ProceduralMotif;
  archStyle: ArchStyle;
}

export interface MemoryPhoto {
  id: string;
  dataUrl: string;
  caption: string;
}

export interface SubRatings {
  story?: number;
  atmosphere?: number;
  emotions?: number;
  artOrStyle?: number;
}

export interface SessionEntry {
  id: string;
  date: string; // YYYY-MM-DD
  minutes: number;
  pagesRead?: number;
  episodesWatched?: number;
  note?: string;
}

export interface CatalogItem {
  id: string;
  title: string;
  creator: string;
  seriesName?: string;
  seriesNumber?: number;
  category: Category;
  status: ItemStatus;
  year: number;
  startDate?: string;
  endDate?: string;
  hours: number;
  minutes: number;
  sumFromSessions: boolean;
  pages?: number;
  currentPage?: number;
  totalSeasons?: number;
  currentSeason?: number;
  totalEpisodes?: number;
  currentEpisode?: number;
  progressPercent?: number;
  currentCheckpoint?: string;
  platform: string;
  source?: string;
  genre: string;
  difficultyOrPace?: PaceLevel;
  companion?: CompanionType;
  placeContext?: string;
  coverUrl?: string;
  coverStyle?: CoverStyle;
  linkedItemId?: string;
  proceduralCover: ProceduralCoverConfig;
  memories?: MemoryPhoto[];
  rating: number; // 0 or 0.5..5
  subRatings?: SubRatings;
  kluskaApproved: boolean;
  wouldReplayOrReread: boolean;
  isFavoriteOfYear: boolean;
  moodTags: string[];
  shortReview: string;
  hasSpoilers: boolean;
  personalComment: string;
  favoriteQuote?: string;
  recommendedBy?: string;
  priority?: WishlistPriority;
  estimatedHours?: number;
  externalLink?: string;
  sessions: SessionEntry[];
}

export interface YearBookRecord {
  coverColor: BookCoverColor;
  customTitle?: string;
  createdDate?: string;
  husbandDedication?: string;
  husbandSignatureDataUrl?: string;
  preface?: string;
  afterword?: string;
  favoriteEveningWithKluska?: string;
  nextYearWish?: string;
  signatureDataUrl?: string;
  isSealed?: boolean;
  sealedDate?: string;
}

export interface ProposalItem {
  id: string;
  title: string;
  creator: string;
  category: Category;
  message: string;
  fromName: string;
  dateAdded: string;
  estimatedHours?: number;
  coverUrl?: string;
  signatureDataUrl?: string;
  status: 'pending' | 'accepted' | 'later';
}

export interface YearlyGoal {
  books: number;
  games: number;
  hours: number;
  pages: number;
}

export interface AppSettings {
  theme: ThemeId;
  handwritingFont: HandwritingFont;
  userName: string;
  kluskaName: string;
  kluskaPhoto?: string;
  kluskaOutfit: KluskaOutfit;
  paperSoundEnabled: boolean;
  defaultYear: number;
  gardenSeason?: GardenSeason;
  gardenNightMode?: boolean;
}

export interface AppData {
  version: number;
  items: CatalogItem[];
  yearBooks: Record<number, YearBookRecord>;
  proposals: ProposalItem[];
  yearlyGoals: Record<number, YearlyGoal>;
  availableYears: number[];
  settings: AppSettings;
}

export type ViewId =
  | 'dashboard'
  | 'catalog'
  | 'yearbook'
  | 'garden'
  | 'calendar'
  | 'stats'
  | 'wishlist'
  | 'proposals'
  | 'settings';

export type YearFilter = number | 'all';

export interface ActiveTimer {
  itemId: string;
  startedAt: number; // epoch ms
  elapsedBeforePauseSec: number;
  isRunning: boolean;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon: 'rose' | 'dog' | 'flame' | 'moon' | 'clock' | 'compass' | 'quote' | 'olive' | 'streak' | 'star';
  unlocked: boolean;
  progressText: string;
  color: string;
}
