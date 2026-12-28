import React, { useMemo, useRef, useState } from 'react';
import { FileAudio, Link2, ListPlus, Loader2, Upload, X } from 'lucide-react';
import { buildImportedTracks, parsePastedTracklist } from '../services/playlistImporter';
import { useSonara } from '../store/useSonaraStore';

export const ImportModal: React.FC = () => {
  const {
    importModalTab,
    setImportModalTab,
    setArtistModalOpen,
    createPlaylist,
    uploadLocalFiles,
    importExternalPlaylist,
    pushToast,
    data,
    navigate,
  } = useSonara();

  const [plName, setPlName] = useState('');
  const [plDesc, setPlDesc] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const [importName, setImportName] = useState('Imported Vibes');
  const [rawList, setRawList] = useState('');
  const [swapOrder, setSwapOrder] = useState(false);
  const [autoMatch, setAutoMatch] = useState(true);
  const [importBusy, setImportBusy] = useState(false);
  const [importProgress, setImportProgress] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const parsed = useMemo(() => parsePastedTracklist(rawList, swapOrder), [rawList, swapOrder]);

  if (!importModalTab) return null;

  const close = () => setImportModalTab(null);

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plName.trim()) {
      pushToast('Enter a playlist name', 'warning');
      return;
    }
    const created = createPlaylist(plName.trim(), plDesc.trim() || 'Curated in SONARA', []);
    pushToast(`Created "${created.name}"`, 'success');
    setPlName('');
    setPlDesc('');
    close();
    navigate('playlist', created.id);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    await uploadLocalFiles(files);
    setIsUploading(false);
    close();
  };

  const handleImportTracklist = async () => {
    if (parsed.entries.length === 0) {
      pushToast('Paste at least one song line first', 'warning');
      return;
    }
    setImportBusy(true);
    setImportProgress(`Matching 0/${parsed.entries.length}...`);
    try {
      const tracks = await buildImportedTracks(parsed.entries, autoMatch, (done, total) => {
        setImportProgress(`Organizing ${done}/${total}...`);
      });
      importExternalPlaylist(importName.trim() || 'Imported Playlist', tracks);
      setRawList('');
      close();
      navigate('library');
    } finally {
      setImportBusy(false);
      setImportProgress('');
    }
  };

  return (
    <div className="modal-backdrop" onClick={close} role="dialog" aria-modal="true" aria-label="Add music or playlist">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.18rem' }}>
            Add to SONARA
          </strong>
          <button className="icon-btn" onClick={close} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <div className="chips-row no-scrollbar" style={{ marginBottom: 16 }}>
          <button
            className={`chip ${importModalTab === 'playlist' ? 'active' : ''}`}
            onClick={() => setImportModalTab('playlist')}
          >
            <ListPlus size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
            New Playlist
          </button>
          {data.featureFlags.enableLocalAudioUpload && (
            <button
              className={`chip ${importModalTab === 'local' ? 'active' : ''}`}
              onClick={() => setImportModalTab('local')}
            >
              <FileAudio size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
              Local Audio
            </button>
          )}
          {data.featureFlags.enablePlaylistImporter && (
            <button
              className={`chip ${importModalTab === 'importer' ? 'active' : ''}`}
              onClick={() => setImportModalTab('importer')}
            >
              <Link2 size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
              Spotify / Apple
            </button>
          )}
        </div>

        {importModalTab === 'playlist' && (
          <form onSubmit={handleCreatePlaylist} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label className="field-label">
              Playlist Name
              <input
                className="text-input"
                placeholder="e.g. Late Night Drives"
                value={plName}
                onChange={(e) => setPlName(e.target.value)}
                maxLength={50}
                autoFocus
              />
            </label>
            <label className="field-label">
              Description (optional)
              <input
                className="text-input"
                placeholder="Short mood or vibe note"
                value={plDesc}
                onChange={(e) => setPlDesc(e.target.value)}
                maxLength={120}
              />
            </label>
            <button type="submit" className="pill-btn primary" style={{ marginTop: 4 }}>
              Create Playlist
            </button>
          </form>
        )}

        {importModalTab === 'local' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              className="dropzone"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleFiles(e.dataTransfer.files);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click();
              }}
            >
              {isUploading ? <Loader2 size={28} className="spin" /> : <Upload size={28} color="var(--song-accent)" />}
              <strong>{isUploading ? 'Saving audio to IndexedDB...' : 'Tap or drop MP3 / M4A / WAV files'}</strong>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Stored privately on your device inside SONARA. Zero upload to any server.
              </span>
            </div>
              <input
                ref={fileRef}
                type="file"
                accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac"
                multiple
                hidden
                onChange={(e) => void handleFiles(e.target.files)}
              />
              {data.featureFlags.enableArtistSubmissions && (
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => {
                    close();
                    setArtistModalOpen(true);
                  }}
                >
                  Submit as Independent Artist (with License Consent)
                </button>
              )}
          </div>
        )}

        {importModalTab === 'importer' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Paste a tracklist copied from Spotify, Apple Music, or CSV (e.g.{' '}
              <code>Title - Artist</code> per line). Unmatched songs are honestly marked <strong>Unavailable</strong> —
              never extracted from YouTube.
            </p>

            {parsed.detectedPlatformUrl === 'youtube' && (
              <div className="fallback-banner" style={{ background: 'var(--danger-bg)', color: 'var(--danger-text)' }}>
                SONARA is an audio-only music app. YouTube URLs cannot be imported, extracted, downloaded, or embedded.
                Use local authorized audio files, Audius open streams, or independent artist uploads instead.
              </div>
            )}

            {(parsed.detectedPlatformUrl === 'spotify' || parsed.detectedPlatformUrl === 'apple') && (
              <div className="fallback-banner">
                Detected a {parsed.detectedPlatformUrl === 'spotify' ? 'Spotify' : 'Apple Music'} link. Direct DRM scraping
                is blocked — paste the copied song lines below to organize metadata cleanly!
              </div>
            )}

            <label className="field-label">
              Playlist Name
              <input
                className="text-input"
                value={importName}
                onChange={(e) => setImportName(e.target.value)}
                placeholder="My Imported Playlist"
              />
            </label>

            <label className="field-label">
              Paste Tracklist
              <textarea
                className="text-area"
                value={rawList}
                onChange={(e) => setRawList(e.target.value)}
                placeholder={'Saanjh - Aarav Sen\nMidnight Bokeh - Noor Tape\nWildflower Horizon - Mira Kapoor'}
              />
            </label>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: '0.82rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={swapOrder}
                  onChange={(e) => setSwapOrder(e.target.checked)}
                />
                Swap Artist / Title
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={autoMatch}
                  onChange={(e) => setAutoMatch(e.target.checked)}
                />
                Auto-match open previews
              </label>
            </div>

            {parsed.entries.length > 0 && (
              <div
                style={{
                  maxHeight: 130,
                  overflowY: 'auto',
                  padding: 10,
                  borderRadius: 12,
                  background: 'var(--bg-input)',
                  fontSize: '0.8rem',
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                  Detected {parsed.entries.length} track{parsed.entries.length > 1 ? 's' : ''}:
                </div>
                {parsed.entries.slice(0, 8).map((en, idx) => (
                  <div key={`${en.title}-${idx}`} style={{ color: 'var(--text-secondary)', padding: '2px 0' }}>
                    {idx + 1}. <strong style={{ color: 'var(--text-primary)' }}>{en.title}</strong> — {en.artist}
                  </div>
                ))}
                {parsed.entries.length > 8 && (
                  <div style={{ color: 'var(--text-muted)' }}>+{parsed.entries.length - 8} more…</div>
                )}
              </div>
            )}

            <button
              className="pill-btn primary"
              onClick={() => void handleImportTracklist()}
              disabled={importBusy || parsed.entries.length === 0}
            >
              {importBusy ? (
                <>
                  <Loader2 size={16} className="spin" /> {importProgress || 'Importing...'}
                </>
              ) : (
                `Import ${parsed.entries.length || ''} Track${parsed.entries.length === 1 ? '' : 's'}`
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
