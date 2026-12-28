import type {
  ArtistSubmission,
  LicenseConsentRecord,
  Playlist,
  Track,
} from '../types';

/**
 * Backend-ready repository & licensed audio provider contracts.
 * Currently backed by zero-budget IndexedDB storage (`src/repositories/local/`).
 * Future licensed streaming APIs or cloud backends can implement these exact interfaces
 * without rewriting UI components.
 */
export interface AudioCatalogProvider {
  readonly id: string;
  readonly label: string;
  readonly isFullLength: boolean;
  readonly requiresNetwork: boolean;
  search(query: string, limit?: number, signal?: AbortSignal): Promise<Track[]>;
  getTrending?(limit?: number, signal?: AbortSignal): Promise<Track[]>;
}

export interface PlaylistRepository {
  getAll(): Promise<Playlist[]>;
  saveAll(playlists: Playlist[]): Promise<void>;
}

export interface ArtistSubmissionRepository {
  getSubmissions(): Promise<ArtistSubmission[]>;
  getConsentRecords(): Promise<LicenseConsentRecord[]>;
  saveSubmission(submission: ArtistSubmission, consent: LicenseConsentRecord): Promise<void>;
  updateStatus(submissionId: string, status: ArtistSubmission['status'], reviewNote?: string): Promise<void>;
  deleteSubmission(submissionId: string): Promise<void>;
}

export interface SettingsRepository<T> {
  load(): Promise<T | null>;
  save(value: T): Promise<void>;
}
