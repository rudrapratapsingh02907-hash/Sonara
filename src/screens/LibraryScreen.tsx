import React, { useMemo, useState } from 'react';
import {
  FileAudio,
  Heart,
  Link2,
  Mic2,
  MoreVertical,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { TrackRow } from '../components/TrackRow';
import { CURATED_PLAYLISTS } from '../data/catalog';
import { useSonara } from '../store/useSonaraStore';
import type { CategoryChip } from '../types';
import { formatTotalDuration } from '../utils/format';

export const LibraryScreen: React.FC = () => {
  const {
    data,
    t,
    allTracks,
    likedPlaylist,
    regularMixPlaylist,
    navigate,
    setImportModalTab,
    setArtistModalOpen,
    playTrack,
    deletePlaylist,
  } = useSonara();

  const [tab, setTab] = useState<CategoryChip>('playlists');

  const likedDuration = useMemo(() => {
    const sum = likedPlaylist.trackIds.reduce((acc, id) => {
      const tr = allTracks.find((x) => x.id === id);
      return acc + (tr?.duration ?? 0);
    }, 0);
    return formatTotalDuration(sum);
  }, [allTracks, likedPlaylist.trackIds]);

  const artists = useMemo(() => {
    const map = new Map<string, { name: string; count: number; artwork: string }>();
    for (const tr of allTracks) {
      if (tr.kind !== 'song') continue;
      const cur = map.get(tr.artist);
      if (cur) cur.count += 1;
      else map.set(tr.artist, { name: tr.artist, count: 1, artwork: tr.artwork });
    }
    return Array.from(map.values());
  }, [allTracks]);

  const albums = useMemo(() => {
    const map = new Map<string, { name: string; artist: string; count: number; artwork: string }>();
    for (const tr of allTracks) {
      if (tr.kind !== 'song') continue;
      const cur = map.get(tr.album);
      if (cur) cur.count += 1;
      else map.set(tr.album, { name: tr.album, artist: tr.artist, count: 1, artwork: tr.artwork });
    }
    return Array.from(map.values());
  }, [allTracks]);

  const podcasts = useMemo(() => allTracks.filter((tr) => tr.kind === 'podcast'), [allTracks]);
  const pendingCount = data.artistSubmissions.filter((s) => s.status === 'pending_review').length;

  return (
    <div className="screen-container">
      <div className="library-header">
        <h1 className="page-title">{t.yourLibrary}</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            className="icon-btn soft"
            onClick={() => navigate('search')}
            aria-label="Search library"
          >
            <Search size={19} />
          </button>
          <button
            id="library-add-btn"
            className="icon-btn soft"
            onClick={() => setImportModalTab('playlist')}
            aria-label="Create playlist, upload local audio, or import playlist"
            title="New playlist / Import"
          >
            <Plus size={20} />
          </button>
        </div>
      </div>

      {/* Quick Action Pills for Local Audio, Artist Upload & Tracklist Importer */}
      <div className="chips-row no-scrollbar" style={{ marginBottom: 12 }}>
        {data.featureFlags.enableLocalAudioUpload && (
          <button className="chip" onClick={() => setImportModalTab('local')}>
            <FileAudio size={13} style={{ marginRight: 5, verticalAlign: -2 }} />
            Import Audio
          </button>
        )}
        {data.featureFlags.enableArtistSubmissions && (
          <button
            id="library-artist-upload-btn"
            className="chip"
            onClick={() => setArtistModalOpen(true)}
          >
            <Mic2 size={13} style={{ marginRight: 5, verticalAlign: -2 }} />
            {t.artistUpload}
            {pendingCount > 0 ? ` (${pendingCount})` : ''}
          </button>
        )}
        {data.featureFlags.enablePlaylistImporter && (
          <button className="chip" onClick={() => setImportModalTab('importer')}>
            <Link2 size={13} style={{ marginRight: 5, verticalAlign: -2 }} />
            Import Tracklist
          </button>
        )}
      </div>

      {/* Filter Chips */}
      <div className="chips-row no-scrollbar" role="tablist" aria-label="Library sections">
        {(['playlists', 'artists', 'albums', 'podcasts'] as CategoryChip[]).map((c) => (
          <button
            key={c}
            role="tab"
            aria-selected={tab === c}
            className={`chip ${tab === c ? 'active' : ''}`}
            onClick={() => setTab(c)}
          >
            {t[c]}
          </button>
        ))}
      </div>

      {tab === 'playlists' && (
        <div className="library-list">
          {/* Liked Songs */}
          <button
            id="library-liked-songs"
            className="library-row"
            onClick={() => navigate('playlist', likedPlaylist.id)}
          >
            <div className="library-thumb liked">
              <Heart size={24} fill="#ffffff" color="#ffffff" />
            </div>
            <div className="library-meta">
              <span className="library-title">{t.likedSongs}</span>
              <span className="library-sub">
                {likedPlaylist.trackIds.length} songs • {likedDuration}
              </span>
            </div>
          </button>

          {/* Your Regular Mix */}
          <button
            className="library-row"
            onClick={() => navigate('playlist', regularMixPlaylist.id)}
          >
            <div className="library-thumb mix">
              <Sparkles size={24} color="#ffffff" />
            </div>
            <div className="library-meta">
              <span className="library-title">{t.regularMixTitle}</span>
              <span className="library-sub">
                {regularMixPlaylist.trackIds.length} tracks • Auto-updated
              </span>
            </div>
          </button>

          {/* User Playlists & Imported Playlists */}
          {data.userPlaylists.map((pl) => (
            <div key={pl.id} className="library-row" style={{ paddingRight: 4 }}>
              <button
                style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, textAlign: 'left' }}
                onClick={() => navigate('playlist', pl.id)}
              >
                <img src={pl.artwork} alt={pl.name} className="library-thumb" loading="lazy" />
                <div className="library-meta">
                  <span className="library-title">{pl.name}</span>
                  <span className="library-sub">
                    {pl.trackIds.length} {pl.trackIds.length === 1 ? 'song' : 'songs'} • {pl.source === 'imported' ? 'Imported' : pl.source === 'mix' ? 'Saved Mix' : 'Playlist'}
                  </span>
                </div>
              </button>
              <button
                className="icon-btn"
                onClick={() => deletePlaylist(pl.id)}
                aria-label={`Delete playlist ${pl.name}`}
                title="Remove playlist"
              >
                <MoreVertical size={17} color="var(--text-muted)" />
              </button>
            </div>
          ))}

          {/* Curated SONARA Playlists */}
          {CURATED_PLAYLISTS.filter((p) => p.id !== 'pl-podcasts').map((pl) => (
            <button
              key={pl.id}
              className="library-row"
              onClick={() => navigate('playlist', pl.id)}
            >
              <img src={pl.artwork} alt={pl.name} className="library-thumb" loading="lazy" />
              <div className="library-meta">
                <span className="library-title">{pl.name}</span>
                <span className="library-sub">
                  {pl.trackIds.length} tracks • by {pl.creator}
                </span>
              </div>
            </button>
          ))}

          {/* Licensed Independent Artist releases */}
          {data.licensedIndieTracks.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <h2 className="section-title" style={{ marginBottom: 8 }}>{t.licensedIndie}</h2>
              <div className="track-list">
                {data.licensedIndieTracks.map((tr) => (
                  <TrackRow key={tr.id} track={tr} queueContext={data.licensedIndieTracks} showSource />
                ))}
              </div>
            </div>
          )}

          {/* Device Local Audio section */}
          {data.localTracks.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <h2 className="section-title" style={{ marginBottom: 8 }}>{t.localUploads}</h2>
              <div className="track-list">
                {data.localTracks.map((tr) => (
                  <TrackRow key={tr.id} track={tr} queueContext={data.localTracks} showSource />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'artists' && (
        <div className="library-list">
          {artists.map((a) => (
            <button
              key={a.name}
              className="library-row"
              onClick={() => {
                const tracks = allTracks.filter((tr) => tr.artist === a.name);
                if (tracks.length > 0) playTrack(tracks[0], tracks);
              }}
            >
              <img
                src={a.artwork}
                alt={a.name}
                className="library-thumb"
                style={{ borderRadius: '50%' }}
                loading="lazy"
              />
              <div className="library-meta">
                <span className="library-title">{a.name}</span>
                <span className="library-sub">{a.count} track{a.count > 1 ? 's' : ''}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {tab === 'albums' && (
        <div className="library-list">
          {albums.map((al) => (
            <button
              key={al.name}
              className="library-row"
              onClick={() => {
                const tracks = allTracks.filter((tr) => tr.album === al.name);
                if (tracks.length > 0) playTrack(tracks[0], tracks);
              }}
            >
              <img src={al.artwork} alt={al.name} className="library-thumb" loading="lazy" />
              <div className="library-meta">
                <span className="library-title">{al.name}</span>
                <span className="library-sub">
                  {al.artist} • {al.count} track{al.count > 1 ? 's' : ''}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {tab === 'podcasts' && (
        <div style={{ marginTop: 14 }}>
          <div className="track-list">
            {podcasts.map((tr) => (
              <TrackRow key={tr.id} track={tr} queueContext={podcasts} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
