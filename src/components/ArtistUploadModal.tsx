import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileAudio,
  Image as ImageIcon,
  Mic2,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useSonara } from '../store/useSonaraStore';
import type { LicenseConsentRecord, LicenseType } from '../types';
import { formatTime, licenseFriendlyName } from '../utils/format';

const GENRE_OPTIONS = ['Indie', 'Lo-Fi', 'Pop', 'Hip-Hop', 'Rock', 'EDM', 'Bollywood', 'Ambient'];
const MOOD_OPTIONS = ['Chill', 'Happy', 'Sad', 'Focus', 'Workout', 'Romantic', 'Late Night', 'Party'];

export const ArtistUploadModal: React.FC = () => {
  const {
    data,
    isArtistModalOpen,
    setArtistModalOpen,
    submitArtistTrack,
    approveArtistSubmission,
    rejectArtistSubmission,
    deleteArtistSubmission,
    pushToast,
  } = useSonara();

  const [tab, setTab] = useState<'submit' | 'review'>('submit');
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [busy, setBusy] = useState(false);

  // Step 1: Track & files
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [album, setAlbum] = useState('');
  const [genre, setGenre] = useState('Indie');
  const [moods, setMoods] = useState<string[]>(['Chill']);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [lyricsText, setLyricsText] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  // Step 2: Ownership verification
  const [legalOwnerName, setLegalOwnerName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [profileOrWebsite, setProfileOrWebsite] = useState('');
  const [isrcOrUpc, setIsrcOrUpc] = useState('');
  const [ownershipNote, setOwnershipNote] = useState('');

  // Step 3: Licensing consent (all unchecked by default)
  const [licenseType, setLicenseType] = useState<LicenseType>('non-exclusive-streaming');
  const [declOwner, setDeclOwner] = useState(false);
  const [declSamples, setDeclSamples] = useState(false);
  const [declStream, setDeclStream] = useState(false);
  const [declAccurate, setDeclAccurate] = useState(false);
  const [signature, setSignature] = useState('');

  const audioRef = useRef<HTMLInputElement | null>(null);
  const coverRef = useRef<HTMLInputElement | null>(null);

  if (!isArtistModalOpen) return null;

  const close = () => setArtistModalOpen(false);

  const toggleMood = (m: string) => {
    setMoods((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m].slice(0, 3)));
  };

  const resetForm = () => {
    setStep(1);
    setTitle('');
    setArtist('');
    setAlbum('');
    setGenre('Indie');
    setMoods(['Chill']);
    setLyricsText('');
    setAudioFile(null);
    setCoverFile(null);
    setLegalOwnerName('');
    setContactEmail('');
    setProfileOrWebsite('');
    setIsrcOrUpc('');
    setOwnershipNote('');
    setDeclOwner(false);
    setDeclSamples(false);
    setDeclStream(false);
    setDeclAccurate(false);
    setSignature('');
  };

  const downloadReceipt = (consent: LicenseConsentRecord, trackTitle: string) => {
    const blob = new Blob([JSON.stringify(consent, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sonara-consent-${trackTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Downloaded license consent receipt JSON', 'success');
  };

  const canGoStep2 = Boolean(audioFile && title.trim().length >= 2 && artist.trim().length >= 2);
  const canGoStep3 = Boolean(legalOwnerName.trim().length >= 2 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contactEmail.trim()));
  const canSubmit = Boolean(
    canGoStep2 && canGoStep3 && declOwner && declSamples && declStream && declAccurate && signature.trim().length >= 2,
  );

  const handleSubmit = async () => {
    if (!audioFile || !canSubmit) {
      pushToast('Complete all ownership & licensing consent fields', 'warning');
      return;
    }
    setBusy(true);
    try {
      await submitArtistTrack({
        title,
        artist,
        album,
        genre,
        moods,
        year: Number(year) || new Date().getFullYear(),
        lyricsText,
        audioFile,
        coverFile,
        licenseType,
        legalOwnerName,
        contactEmail,
        profileOrWebsite,
        isrcOrUpc,
        ownershipNote,
        signature,
        declarations: {
          ownsOriginalRights: declOwner,
          noUnclearedSamples: declSamples,
          grantsStreamingPermission: declStream,
          confirmsAccuracy: declAccurate,
        },
      });
      resetForm();
      setTab('review');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={close} role="dialog" aria-modal="true" aria-label="Independent Artist Upload">
      <div className="modal-sheet" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Mic2 size={20} color="var(--song-accent)" />
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
              Artist Upload (Local)
            </strong>
          </div>
          <button className="icon-btn" onClick={close} aria-label="Close artist upload">
            <X size={20} />
          </button>
        </div>

        <div className="fallback-banner" style={{ marginBottom: 12, fontSize: '0.76rem' }}>
          Zero-budget local prototype: audio files, ownership details & SHA-256 consent receipts stay on your device
          (IndexedDB). Ready for future server verification.
        </div>

        <div className="chips-row" style={{ marginBottom: 14 }}>
          <button className={`chip ${tab === 'submit' ? 'active' : ''}`} onClick={() => setTab('submit')}>
            New Submission
          </button>
          <button className={`chip ${tab === 'review' ? 'active' : ''}`} onClick={() => setTab('review')}>
            Review Queue ({data.artistSubmissions.length})
          </button>
        </div>

        {tab === 'submit' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 6, fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              <span style={{ color: step === 1 ? 'var(--song-accent)' : undefined }}>1. Track & Audio</span>
              <span>›</span>
              <span style={{ color: step === 2 ? 'var(--song-accent)' : undefined }}>2. Ownership</span>
              <span>›</span>
              <span style={{ color: step === 3 ? 'var(--song-accent)' : undefined }}>3. License Consent</span>
            </div>

            {step === 1 && (
              <>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="pill-btn" style={{ flex: 1 }} onClick={() => audioRef.current?.click()}>
                    <FileAudio size={16} color="var(--song-accent)" />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {audioFile ? audioFile.name : 'Select Master Audio *'}
                    </span>
                  </button>
                  <button type="button" className="pill-btn" onClick={() => coverRef.current?.click()}>
                    <ImageIcon size={16} />
                    {coverFile ? 'Cover Set' : 'Cover Art'}
                  </button>
                  <input
                    ref={audioRef}
                    type="file"
                    accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setAudioFile(f);
                      if (!title) setTitle(f.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' '));
                      if (f.size > 25 * 1024 * 1024) {
                        pushToast('Large file (>25 MB) — IndexedDB quota may apply', 'warning');
                      }
                    }}
                  />
                  <input
                    ref={coverRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                  />
                </div>

                <label className="field-label">
                  Track Title *
                  <input className="text-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Midnight Echoes" maxLength={80} />
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <label className="field-label">
                    Artist / Stage Name *
                    <input className="text-input" value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Artist name" maxLength={60} />
                  </label>
                  <label className="field-label">
                    Album / Single
                    <input className="text-input" value={album} onChange={(e) => setAlbum(e.target.value)} placeholder="Release title" maxLength={60} />
                  </label>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <label className="field-label">
                    Genre
                    <select className="text-input" value={genre} onChange={(e) => setGenre(e.target.value)}>
                      {GENRE_OPTIONS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field-label">
                    Release Year
                    <input className="text-input" type="number" min={1950} max={2035} value={year} onChange={(e) => setYear(e.target.value)} />
                  </label>
                </div>

                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                    Moods (up to 3)
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {MOOD_OPTIONS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`chip ${moods.includes(m) ? 'active' : ''}`}
                        style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                        onClick={() => toggleMood(m)}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="field-label">
                  Optional Lyrics (one line per verse)
                  <textarea className="text-area" style={{ minHeight: 74 }} value={lyricsText} onChange={(e) => setLyricsText(e.target.value)} placeholder="Paste your original lyrics..." />
                </label>

                <button className="pill-btn primary" disabled={!canGoStep2} onClick={() => setStep(2)}>
                  Next: Ownership Verification
                </button>
              </>
            )}

            {step === 2 && (
              <>
                <label className="field-label">
                  Legal Rights-Holder Name *
                  <input className="text-input" value={legalOwnerName} onChange={(e) => setLegalOwnerName(e.target.value)} placeholder="Full legal name or label entity" />
                </label>
                <label className="field-label">
                  Contact Email *
                  <input className="text-input" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="artist@example.com" />
                </label>
                <label className="field-label">
                  Artist Website / Social Profile (optional proof)
                  <input className="text-input" value={profileOrWebsite} onChange={(e) => setProfileOrWebsite(e.target.value)} placeholder="https://..." />
                </label>
                <label className="field-label">
                  ISRC / UPC Code (optional)
                  <input className="text-input" value={isrcOrUpc} onChange={(e) => setIsrcOrUpc(e.target.value)} placeholder="e.g. IN-XXX-26-00001" />
                </label>
                <label className="field-label">
                  Ownership Proof Note (optional)
                  <textarea className="text-area" style={{ minHeight: 72 }} value={ownershipNote} onChange={(e) => setOwnershipNote(e.target.value)} placeholder="Describe master/composition rights or distributor authorization..." />
                </label>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="pill-btn" style={{ flex: 1 }} onClick={() => setStep(1)}>Back</button>
                  <button className="pill-btn primary" style={{ flex: 1.5 }} disabled={!canGoStep3} onClick={() => setStep(3)}>
                    Next: Licensing Consent
                  </button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <label className="field-label">
                  Streaming License Grant
                  <select className="text-input" value={licenseType} onChange={(e) => setLicenseType(e.target.value as LicenseType)}>
                    <option value="non-exclusive-streaming">Non-Exclusive Streaming License</option>
                    <option value="cc-by-4.0">Creative Commons CC-BY 4.0</option>
                    <option value="cc-by-nc-4.0">Creative Commons CC-BY-NC 4.0</option>
                  </select>
                </label>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', cursor: 'pointer' }}>
                    <input type="checkbox" checked={declOwner} onChange={(e) => setDeclOwner(e.target.checked)} style={{ marginTop: 3 }} />
                    <span>I own 100% of the rights or hold written permission to distribute this recording and composition.</span>
                  </label>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', cursor: 'pointer' }}>
                    <input type="checkbox" checked={declSamples} onChange={(e) => setDeclSamples(e.target.checked)} style={{ marginTop: 3 }} />
                    <span>This track contains no uncleared copyrighted samples, beats, or third-party recordings.</span>
                  </label>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', cursor: 'pointer' }}>
                    <input type="checkbox" checked={declStream} onChange={(e) => setDeclStream(e.target.checked)} style={{ marginTop: 3 }} />
                    <span>I grant SONARA permission to stream this full-length audio file under the selected license.</span>
                  </label>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', cursor: 'pointer' }}>
                    <input type="checkbox" checked={declAccurate} onChange={(e) => setDeclAccurate(e.target.checked)} style={{ marginTop: 3 }} />
                    <span>I confirm all ownership and contact information provided above is accurate.</span>
                  </label>
                </div>

                <label className="field-label">
                  Typed Legal Signature *
                  <input className="text-input" value={signature} onChange={(e) => setSignature(e.target.value)} placeholder={legalOwnerName || 'Type your full name to sign'} />
                </label>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="pill-btn" style={{ flex: 1 }} onClick={() => setStep(2)}>Back</button>
                  <button
                    id="artist-submit-btn"
                    className="pill-btn primary"
                    style={{ flex: 1.6 }}
                    disabled={!canSubmit || busy}
                    onClick={() => void handleSubmit()}
                  >
                    <ShieldCheck size={16} />
                    {busy ? 'Hashing & Saving...' : 'Sign & Submit Locally'}
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.artistSubmissions.length === 0 ? (
              <div className="error-card">
                <Mic2 size={24} color="var(--text-muted)" />
                <strong>No submissions yet</strong>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Submit an independent audio track with license consent to test local review & playback.
                </span>
              </div>
            ) : (
              data.artistSubmissions.map((sub) => {
                const consent = data.consentRecords.find((c) => c.id === sub.consentRecordId);
                return (
                  <div
                    key={sub.id}
                    className="settings-subcard"
                    style={{ marginBottom: 0, padding: 14, gap: 8 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{sub.title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          {sub.artist} • {sub.genre} • {formatTime(sub.duration)}
                        </div>
                      </div>
                      <span
                        className="source-badge"
                        style={
                          sub.status === 'approved_local'
                            ? { background: 'var(--success-bg)', color: 'var(--success-text)' }
                            : sub.status === 'rejected'
                              ? { background: 'var(--danger-bg)', color: 'var(--danger-text)' }
                              : { background: 'var(--warn-bg)', color: 'var(--warn-text)' }
                        }
                      >
                        {sub.status === 'approved_local'
                          ? 'Approved (Local)'
                          : sub.status === 'rejected'
                            ? 'Rejected'
                            : 'Pending Review'}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {licenseFriendlyName(sub.licenseType)}
                      {consent && ` • SHA-256: ${consent.audioSha256.slice(0, 12)}…`}
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {sub.status !== 'approved_local' && (
                        <button
                          className="pill-btn primary"
                          style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                          onClick={() => approveArtistSubmission(sub.id)}
                        >
                          <CheckCircle2 size={14} /> Approve Locally
                        </button>
                      )}
                      {sub.status !== 'rejected' && (
                        <button
                          className="pill-btn"
                          style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                          onClick={() => rejectArtistSubmission(sub.id)}
                        >
                          <XCircle size={14} /> Reject
                        </button>
                      )}
                      {consent && (
                        <button
                          className="pill-btn"
                          style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                          onClick={() => downloadReceipt(consent, sub.title)}
                        >
                          <Download size={14} /> Receipt JSON
                        </button>
                      )}
                      <button
                        className="icon-btn"
                        style={{ width: 32, height: 32, marginLeft: 'auto' }}
                        onClick={() => void deleteArtistSubmission(sub.id)}
                        aria-label={`Delete submission ${sub.title}`}
                      >
                        <Trash2 size={15} color="var(--danger-text)" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
