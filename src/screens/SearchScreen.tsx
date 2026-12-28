import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Loader2, Search, X } from 'lucide-react';
import { TrackRow } from '../components/TrackRow';
import { GENRES, MOODS, TOP_SEARCHES } from '../data/catalog';
import { searchOnlineProviders } from '../services/audioProviders';
import { useSonara } from '../store/useSonaraStore';
import type { Track } from '../types';

export const SearchScreen: React.FC = () => {
  const { allTracks, searchQuery, setSearchQuery, data, t } = useSonara();
  const [onlineResults, setOnlineResults] = useState<Track[]>([]);
  const [usedProviders, setUsedProviders] = useState<string[]>([]);
  const [loadingOnline, setLoadingOnline] = useState(false);
  const [networkNote, setNetworkNote] = useState<string | null>(null);
  const [showAllMoods, setShowAllMoods] = useState(false);
  const [showAllGenres, setShowAllGenres] = useState(false);
  const [activeFilterLabel, setActiveFilterLabel] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Instant local filtering across built-in catalog + local uploads + cached tracks
  const localMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allTracks.filter(
      (tr) =>
        tr.title.toLowerCase().includes(q) ||
        tr.artist.toLowerCase().includes(q) ||
        tr.album.toLowerCase().includes(q) ||
        tr.moods.some((m) => m.toLowerCase().includes(q)) ||
        tr.genres.some((g) => g.toLowerCase().includes(q)),
    );
  }, [allTracks, searchQuery]);

  // Debounced multi-source open online search
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2 || !data.playbackSettings.enableOnlineSearch || !data.featureFlags.enableOnlineSearch) {
      setOnlineResults([]);
      setUsedProviders([]);
      setNetworkNote(null);
      setLoadingOnline(false);
      return;
    }

    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      setLoadingOnline(true);
      setNetworkNote(null);
      void searchOnlineProviders(
        q,
        { enableAudius: data.playbackSettings.enableAudius && data.featureFlags.enableAudiusProvider },
        ctrl.signal,
      )
        .then((res) => {
          if (ctrl.signal.aborted) return;
          setOnlineResults(res.tracks);
          setUsedProviders(res.usedProviders);
          if (res.hadNetworkError) {
            setNetworkNote('You appear offline — showing instant local SONARA matches.');
          }
        })
        .catch(() => {
          if (!ctrl.signal.aborted) {
            setNetworkNote('Open catalog search is currently unreachable. Showing local matches.');
          }
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setLoadingOnline(false);
        });
    }, 340);

    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [
    data.featureFlags.enableAudiusProvider,
    data.featureFlags.enableOnlineSearch,
    data.playbackSettings.enableAudius,
    data.playbackSettings.enableOnlineSearch,
    searchQuery,
  ]);

  const handleSelectChip = (term: string, label: string) => {
    setActiveFilterLabel(label);
    setSearchQuery(term);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setActiveFilterLabel(null);
    setOnlineResults([]);
    inputRef.current?.focus();
  };

  const hasQuery = searchQuery.trim().length > 0;
  const displayedMoods = showAllMoods ? MOODS : MOODS.slice(0, 4);
  const displayedGenres = showAllGenres ? GENRES : GENRES.slice(0, 4);

  return (
    <div className="screen-container">
      <h1 className="page-title" style={{ marginBottom: 14 }}>{t.search}</h1>

      <div className="search-bar-row">
        <div className="search-pill">
          <Search size={18} color="var(--text-muted)" />
          <input
            ref={inputRef}
            id="search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setActiveFilterLabel(null);
              setSearchQuery(e.target.value);
            }}
            placeholder={t.searchAnything}
            aria-label="Search songs, artists, moods, or genres"
          />
          {hasQuery && (
            <button
              className="icon-btn"
              style={{ width: 28, height: 28 }}
              onClick={clearSearch}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>
        {hasQuery && (
          <button className="cancel-btn" onClick={clearSearch}>
            {t.cancel}
          </button>
        )}
      </div>

      {hasQuery ? (
        <div>
          {activeFilterLabel && (
            <div style={{ fontSize: '0.84rem', color: 'var(--accent-soft)', marginBottom: 10, fontWeight: 600 }}>
              Filtering by {activeFilterLabel}
            </div>
          )}

          {loadingOnline && (
            <div className="search-status-note">
              <Loader2 size={15} className="spin" />
              Searching open music catalogs (iTunes Previews & Audius)...
            </div>
          )}

          {networkNote && <div className="search-status-note">{networkNote}</div>}

          {localMatches.length > 0 && (
            <section style={{ marginBottom: 24 }}>
              <div className="section-header">
                <h2 className="section-title">{t.localResults}</h2>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{localMatches.length}</span>
              </div>
              <div className="track-list">
                {localMatches.map((tr) => (
                  <TrackRow key={tr.id} track={tr} queueContext={localMatches} showSource />
                ))}
              </div>
            </section>
          )}

          {onlineResults.length > 0 && (
            <section style={{ marginBottom: 24 }}>
              <div className="section-header">
                <h2 className="section-title">
                  <Globe size={16} color="var(--song-accent)" /> {t.onlineResults}
                </h2>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {usedProviders.join(' • ')}
                </span>
              </div>
              <div className="track-list">
                {onlineResults.map((tr) => (
                  <TrackRow key={tr.id} track={tr} queueContext={onlineResults} showSource />
                ))}
              </div>
            </section>
          )}

          {!loadingOnline && localMatches.length === 0 && onlineResults.length === 0 && (
            <div className="error-card">
              <Search size={26} color="var(--text-muted)" />
              <strong>No matches for “{searchQuery}”</strong>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Try another song/artist, or upload local MP3 files from Your Library (+).
              </span>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Browse by Mood */}
          <section>
            <div className="section-header">
              <h2 className="section-title">{t.browseByMood}</h2>
              <button className="see-all-btn" onClick={() => setShowAllMoods((v) => !v)}>
                {showAllMoods ? 'Less' : t.seeAll} ›
              </button>
            </div>
            <div className="mood-grid">
              {displayedMoods.map((mood) => (
                <button
                  key={mood.id}
                  className="mood-card"
                  style={{ background: mood.bg }}
                  onClick={() => handleSelectChip(mood.id, `Mood: ${mood.label}`)}
                >
                  <span className="mood-emoji" aria-hidden="true">{mood.emoji}</span>
                  <span>{mood.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Browse by Genre */}
          <section>
            <div className="section-header">
              <h2 className="section-title">{t.browseByGenre}</h2>
              <button className="see-all-btn" onClick={() => setShowAllGenres((v) => !v)}>
                {showAllGenres ? 'Less' : t.seeAll} ›
              </button>
            </div>
            <div className="genre-grid">
              {displayedGenres.map((genre) => (
                <button
                  key={genre.id}
                  className="genre-card"
                  onClick={() => handleSelectChip(genre.id, `Genre: ${genre.label}`)}
                >
                  <img src={genre.artwork} alt={genre.label} loading="lazy" decoding="async" />
                  <div className="genre-card-scrim" />
                  <span className="genre-card-label">{genre.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Top Searches */}
          <section>
            <div className="section-header">
              <h2 className="section-title">{t.topSearches}</h2>
            </div>
            <div className="top-search-list">
              {TOP_SEARCHES.map((term) => (
                <button
                  key={term}
                  className="top-search-item"
                  onClick={() => setSearchQuery(term)}
                >
                  <Search size={17} color="var(--text-muted)" />
                  <span>{term}</span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
