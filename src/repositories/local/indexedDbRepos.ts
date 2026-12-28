import {
  STORE_CONSENTS,
  STORE_PLAYLISTS,
  STORE_SUBMISSIONS,
  getFromStore,
  putInStore,
} from '../../storage/db';
import type { ArtistSubmission, LicenseConsentRecord, Playlist } from '../../types';
import type { ArtistSubmissionRepository, PlaylistRepository } from '../contracts';

export class IndexedDbPlaylistRepository implements PlaylistRepository {
  async getAll(): Promise<Playlist[]> {
    return (await getFromStore<Playlist[]>(STORE_PLAYLISTS, 'user_playlists')) ?? [];
  }

  async saveAll(playlists: Playlist[]): Promise<void> {
    await putInStore(STORE_PLAYLISTS, 'user_playlists', playlists);
  }
}

export class IndexedDbArtistSubmissionRepository implements ArtistSubmissionRepository {
  async getSubmissions(): Promise<ArtistSubmission[]> {
    return (await getFromStore<ArtistSubmission[]>(STORE_SUBMISSIONS, 'all_submissions')) ?? [];
  }

  async getConsentRecords(): Promise<LicenseConsentRecord[]> {
    return (await getFromStore<LicenseConsentRecord[]>(STORE_CONSENTS, 'all_consents')) ?? [];
  }

  async saveSubmission(submission: ArtistSubmission, consent: LicenseConsentRecord): Promise<void> {
    const subs = await this.getSubmissions();
    const consents = await this.getConsentRecords();
    await Promise.all([
      putInStore(STORE_SUBMISSIONS, 'all_submissions', [submission, ...subs]),
      putInStore(STORE_CONSENTS, 'all_consents', [consent, ...consents]),
    ]);
  }

  async updateStatus(
    submissionId: string,
    status: ArtistSubmission['status'],
    reviewNote?: string,
  ): Promise<void> {
    const subs = await this.getSubmissions();
    const updated = subs.map((s) =>
      s.id === submissionId ? { ...s, status, reviewNote, reviewedAt: Date.now() } : s,
    );
    await putInStore(STORE_SUBMISSIONS, 'all_submissions', updated);
  }

  async deleteSubmission(submissionId: string): Promise<void> {
    const subs = await this.getSubmissions();
    const target = subs.find((s) => s.id === submissionId);
    const nextSubs = subs.filter((s) => s.id !== submissionId);
    const consents = await this.getConsentRecords();
    const nextConsents = target
      ? consents.filter((c) => c.id !== target.consentRecordId)
      : consents;
    await Promise.all([
      putInStore(STORE_SUBMISSIONS, 'all_submissions', nextSubs),
      putInStore(STORE_CONSENTS, 'all_consents', nextConsents),
    ]);
  }
}

/** Computes a SHA-256 fingerprint of an uploaded audio file via built-in Web Crypto API ($0, zero deps). */
export async function computeFileSha256(file: Blob): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buffer = await file.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buffer);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback if subtle crypto unavailable
  }
  return `unverified-${file.size}-${Date.now()}`;
}

export const localPlaylistRepo = new IndexedDbPlaylistRepository();
export const localArtistSubmissionRepo = new IndexedDbArtistSubmissionRepository();
