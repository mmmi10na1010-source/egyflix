export type MediaType = 'movie' | 'series';

export type CategoryId =
  | 'foreign_marvel'
  | 'foreign_horror'
  | 'foreign_cartoons'
  | 'foreign_action'
  | 'foreign_drama'
  | 'foreign_scifi'
  | 'foreign_movies';

export type NavTab =
  | 'home'
  | 'marvel'
  | 'horror'
  | 'cartoons'
  | 'action'
  | 'drama'
  | 'scifi'
  | 'movies'
  | 'series'
  | 'mylist';

export interface StreamServer {
  id: string;
  name: string;
  quality: string;
  url: string;
  type: 'embed' | 'video' | 'cinema';
}

export interface Episode {
  id: string;
  episodeNumber: number;
  title: string;
  duration: string;
  description: string;
  servers: StreamServer[];
  downloadUrl?: string;
}

export interface Season {
  id: string;
  seasonNumber: number;
  title: string;
  episodes: Episode[];
}

export interface PosterTheme {
  bgFrom: string;
  bgTo: string;
  accent: string;
  motif: 'noir' | 'crown' | 'storm' | 'romance' | 'cyber' | 'mystery';
}

export interface MediaItem {
  id: string;
  type: MediaType;
  categoryId: CategoryId;
  title: string;
  originalTitle: string;
  keywords?: string[];
  year: number;
  rating: number;
  quality: string;
  duration?: string;
  country: string;
  genres: string[];
  synopsis: string;
  cast: string[];
  posterUrl?: string;
  backdropUrl?: string;
  posterTheme: PosterTheme;
  isFeatured?: boolean;
  isExclusive?: boolean;
  views: number;
  downloadUrl?: string;
  servers?: StreamServer[];
  seasons?: Season[];
  updatedAt: string;
}

export interface CategoryMeta {
  id: CategoryId;
  tab: NavTab;
  titleAr: string;
  subtitleAr: string;
}

export interface AdSettings {
  isEnabled: boolean;
  headerScript: string;
  homeBannerHtml: string;
  playerBannerHtml: string;
  episodesBannerHtml: string;
  smartlinkUrl: string;
}
