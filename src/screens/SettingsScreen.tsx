import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Download,
  Globe,
  HelpCircle,
  Info,
  Moon,
  Palette,
  PlayCircle,
  Shield,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { FEATURE_FLAG_META } from '../config/featureFlags';
import { APP_NAME, APP_TAGLINE, APP_VERSION, CHANGELOG, SCHEMA_VERSION } from '../config/version';
import { isStandaloneMode, triggerPwaInstall } from '../services/pwaInstall';
import { getStorageEstimateMB } from '../storage/db';
import { useSonara } from '../store/useSonaraStore';

export const SettingsScreen: React.FC = () => {
  const {
    data,
    t,
    canInstall,
    settingsSubPage,
    setSettingsSubPage,
    navigate,
    toggleTheme,
    setLanguage,
    updateProfile,
    updatePlaybackSettings,
    updateNotificationSettings,
    toggleFeatureFlag,
    exportBackup,
    importBackup,
    clearHistory,
    resetAllData,
    pushToast,
    setImportModalTab,
  } = useSonara();

  const [nameInput, setNameInput] = useState(data.profile.displayName);
  const [storageInfo, setStorageInfo] = useState<{ usedMB: number; quotaMB: number } | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setNameInput(data.profile.displayName);
  }, [data.profile.displayName]);

  useEffect(() => {
    if (settingsSubPage === 'privacy') {
      void getStorageEstimateMB().then(setStorageInfo);
    }
  }, [settingsSubPage]);

  const handleInstall = async () => {
    const res = await triggerPwaInstall();
    if (res === 'accepted') {
      pushToast('SONARA installed to your device!', 'success');
    } else if (res === 'unavailable') {
      pushToast('Use browser menu → "Add to Home Screen" / "Install App"', 'info');
    }
  };

  const handleExport = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sonara-backup-v${APP_VERSION}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exported JSON backup safely', 'success');
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    importBackup(text);
  };

  // Sub-pages
  if (settingsSubPage) {
    const titles: Record<string, string> = {
      account: t.account,
      playback: t.playback,
      notifications: t.notifications,
      privacy: t.privacyData,
      about: t.aboutSonara,
      help: t.helpSupport,
    };

    return (
      <div className="screen-container">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <button
            className="icon-btn soft"
            onClick={() => setSettingsSubPage(null)}
            aria-label="Back to settings"
          >
            <ChevronLeft size={21} />
          </button>
          <h1 className="page-title" style={{ fontSize: '1.45rem' }}>
            {titles[settingsSubPage] || t.settings}
          </h1>
        </div>

        {settingsSubPage === 'account' && (
          <div className="settings-subcard">
            <label className="field-label">
              Display Name
              <input
                className="text-input"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={40}
              />
            </label>
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                Avatar Badge
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {['🎧', '👑', '🌙', '🎵', '⚡', '💜'].map((emoji) => (
                  <button
                    key={emoji}
                    className={`chip ${data.profile.avatarEmoji === emoji ? 'active' : ''}`}
                    style={{ fontSize: '1.2rem', padding: '8px 14px' }}
                    onClick={() => updateProfile({ avatarEmoji: emoji })}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
            <button
              className="pill-btn primary"
              onClick={() => {
                updateProfile({ displayName: nameInput.trim() || 'Listener', hasSetName: true });
                pushToast('Profile saved locally', 'success');
              }}
            >
              Save Profile
            </button>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Zero cloud account required. Likes, playlists, and mix taste stay strictly on your device.
            </div>
          </div>
        )}

        {settingsSubPage === 'playback' && (
          <div className="settings-group">
            {[
              {
                label: 'Autoplay Next Track',
                sub: 'Loop queue smoothly when a playlist finishes.',
                val: data.playbackSettings.autoplayNext,
                toggle: () => updatePlaybackSettings({ autoplayNext: !data.playbackSettings.autoplayNext }),
              },
              {
                label: 'Open Catalog Online Search',
                sub: 'Search iTunes 30s CORS previews directly.',
                val: data.playbackSettings.enableOnlineSearch,
                toggle: () => updatePlaybackSettings({ enableOnlineSearch: !data.playbackSettings.enableOnlineSearch }),
              },
              {
                label: 'Include Audius Open Streams',
                sub: 'Fetch royalty-free full tracks alongside previews.',
                val: data.playbackSettings.enableAudius,
                toggle: () => updatePlaybackSettings({ enableAudius: !data.playbackSettings.enableAudius }),
              },
              {
                label: 'Ambient Synth Fallback',
                sub: 'Off by default so unavailable tracks are shown honestly. Turn on for optional ambient playback.',
                val: data.playbackSettings.fallbackToAmbient,
                toggle: () => updatePlaybackSettings({ fallbackToAmbient: !data.playbackSettings.fallbackToAmbient }),
              },
              {
                label: 'Audio Visualizer',
                sub: '60fps bar canvas (auto-pauses on background tabs).',
                val: data.playbackSettings.showVisualizer,
                toggle: () => updatePlaybackSettings({ showVisualizer: !data.playbackSettings.showVisualizer }),
              },
            ].map((row) => (
              <div key={row.label} className="settings-row">
                <div style={{ flex: 1 }}>
                  <div className="settings-row-label">{row.label}</div>
                  <div className="settings-row-sub">{row.sub}</div>
                </div>
                <button
                  className={`toggle-switch ${row.val ? 'on' : ''}`}
                  role="switch"
                  aria-checked={row.val}
                  aria-label={row.label}
                  onClick={row.toggle}
                />
              </div>
            ))}
          </div>
        )}

        {settingsSubPage === 'notifications' && (
          <div className="settings-group">
            {[
              {
                label: 'Track Change Toasts',
                sub: 'Show subtle in-app banner when skipping songs.',
                val: data.notificationSettings.trackChangeToasts,
                toggle: () => updateNotificationSettings({ trackChangeToasts: !data.notificationSettings.trackChangeToasts }),
              },
              {
                label: 'Regular Mix Reminders',
                sub: 'Highlight when fresh mixes are ready.',
                val: data.notificationSettings.mixRefreshReminders,
                toggle: () => updateNotificationSettings({ mixRefreshReminders: !data.notificationSettings.mixRefreshReminders }),
              },
              {
                label: 'App Update Alerts',
                sub: 'Notify when a new Service Worker version downloads.',
                val: data.notificationSettings.updateAlerts,
                toggle: () => updateNotificationSettings({ updateAlerts: !data.notificationSettings.updateAlerts }),
              },
            ].map((row) => (
              <div key={row.label} className="settings-row">
                <div style={{ flex: 1 }}>
                  <div className="settings-row-label">{row.label}</div>
                  <div className="settings-row-sub">{row.sub}</div>
                </div>
                <button
                  className={`toggle-switch ${row.val ? 'on' : ''}`}
                  role="switch"
                  aria-checked={row.val}
                  aria-label={row.label}
                  onClick={row.toggle}
                />
              </div>
            ))}
          </div>
        )}

        {settingsSubPage === 'privacy' && (
          <>
            <div className="settings-subcard">
              <strong>Local Storage Summary</strong>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Liked Songs: {data.likedTrackIds.length} • Playlists: {data.userPlaylists.length} • Local Audio Files:{' '}
                {data.localTracks.length} • Tracked Signals: {Object.keys(data.tasteSignals).length}
                {storageInfo && (
                  <div>
                    IndexedDB / Origin Usage: {storageInfo.usedMB} MB / ~{storageInfo.quotaMB} MB
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="pill-btn primary" onClick={handleExport}>
                  <Download size={15} /> Export JSON Backup
                </button>
                <button className="pill-btn" onClick={() => backupInputRef.current?.click()}>
                  <Upload size={15} /> Restore Backup
                </button>
                <input
                  ref={backupInputRef}
                  type="file"
                  accept="application/json,.json"
                  hidden
                  onChange={(e) => void handleImportFile(e.target.files?.[0])}
                />
              </div>
            </div>

            <div className="settings-subcard">
              <strong>Manage History & Data</strong>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="pill-btn" onClick={clearHistory}>
                  Clear Taste & History
                </button>
                <button
                  className="pill-btn danger"
                  onClick={() => void resetAllData()}
                >
                  <Trash2 size={15} /> Reset App Data
                </button>
              </div>
            </div>
          </>
        )}

        {settingsSubPage === 'about' && (
          <>
            <div className="settings-subcard">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong style={{ fontSize: '1.2rem', fontFamily: 'var(--font-display)' }}>{APP_NAME}</strong>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{APP_TAGLINE}</div>
                </div>
                <span className="source-badge" style={{ fontSize: '0.78rem', padding: '5px 10px' }}>
                  v{APP_VERSION}
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Schema v{SCHEMA_VERSION} • {isStandaloneMode() ? 'Installed Standalone PWA' : 'Browser Mode'} • Zero Ads
              </div>
              <button className="pill-btn primary" onClick={() => void handleInstall()}>
                <Download size={15} /> {canInstall ? 'Install SONARA Now' : 'Install / Add to Home Screen'}
              </button>
            </div>

            <div className="settings-subcard">
              <strong>Modular Feature Flags</strong>
              <div className="settings-group" style={{ marginBottom: 0 }}>
                {FEATURE_FLAG_META.map((flag) => (
                  <div key={flag.key} className="settings-row" style={{ padding: '12px 10px' }}>
                    <div style={{ flex: 1 }}>
                      <div className="settings-row-label" style={{ fontSize: '0.88rem' }}>{flag.label}</div>
                      <div className="settings-row-sub" style={{ fontSize: '0.74rem' }}>{flag.description}</div>
                    </div>
                    <button
                      className={`toggle-switch ${data.featureFlags[flag.key] ? 'on' : ''}`}
                      role="switch"
                      aria-checked={data.featureFlags[flag.key]}
                      aria-label={flag.label}
                      onClick={() => toggleFeatureFlag(flag.key)}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="settings-subcard">
              <strong>Schema Migration Log</strong>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {data.migrationLog.map((entry, idx) => (
                  <div key={`${entry}-${idx}`}>• {entry}</div>
                ))}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Changelog v{CHANGELOG[0].version} ({CHANGELOG[0].date}): {CHANGELOG[0].notes[0]}
              </div>
            </div>
          </>
        )}

        {settingsSubPage === 'help' && (
          <div className="settings-subcard" style={{ lineHeight: 1.58, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>Playback & Fallbacks</strong>
            <p>
              Built-in SONARA tracks play instantaneously offline via the Web Audio synth engine. Searching online queries
              CORS-friendly public previews (iTunes & Audius). If a stream is unavailable or DRM-protected, SONARA never
              crashes — it displays a fallback card with Next Playable and Ambient Preview options.
            </p>
            <strong style={{ color: 'var(--text-primary)' }}>Import Spotify / Apple Music Playlists</strong>
            <p>
              Open Your Library → (+) → Spotify / Apple. Paste copied song lines like <code>Title - Artist</code> to build
              organized playlists and auto-match open previews.
            </p>
            <button className="pill-btn" onClick={() => setImportModalTab('importer')}>
              Open Playlist Importer
            </button>
            <strong style={{ color: 'var(--text-primary)' }}>Keyboard Shortcuts (Desktop)</strong>
            <p>
              <code>Space</code> Play / Pause • <code>Shift + →</code> Next • <code>Shift + ←</code> Previous •{' '}
              <code>Esc</code> Close overlays.
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="screen-container">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <button className="icon-btn soft" onClick={() => navigate('home')} aria-label="Back to Home">
          <ChevronLeft size={21} />
        </button>
        <h1 className="page-title" style={{ fontSize: '1.45rem' }}>{t.settings}</h1>
        <span className="source-badge">v{APP_VERSION}</span>
      </div>

      {/* Profile Header */}
      <div className="settings-profile-card">
        <div className="settings-avatar">{data.profile.avatarEmoji}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="settings-profile-name">{data.profile.displayName}</div>
          <div className="settings-profile-sub">
            <span className="source-badge">{t.adFreeBadge}</span>
            <span>Schema v{SCHEMA_VERSION}</span>
          </div>
        </div>
      </div>

      {/* Settings List (mirrors reference mockup) */}
      <div className="settings-group">
        <button className="settings-row" onClick={() => setSettingsSubPage('account')}>
          <User size={20} color="var(--text-secondary)" />
          <span className="settings-row-label">{t.account}</span>
          <ChevronRight size={18} color="var(--text-muted)" />
        </button>

        <button className="settings-row" onClick={() => setSettingsSubPage('playback')}>
          <PlayCircle size={20} color="var(--text-secondary)" />
          <span className="settings-row-label">{t.playback}</span>
          <ChevronRight size={18} color="var(--text-muted)" />
        </button>

        <button className="settings-row" onClick={() => setSettingsSubPage('notifications')}>
          <Bell size={20} color="var(--text-secondary)" />
          <span className="settings-row-label">{t.notifications}</span>
          <ChevronRight size={18} color="var(--text-muted)" />
        </button>

        <button className="settings-row" onClick={() => setSettingsSubPage('privacy')}>
          <Shield size={20} color="var(--text-secondary)" />
          <span className="settings-row-label">{t.privacyData}</span>
          <ChevronRight size={18} color="var(--text-muted)" />
        </button>

        {/* Dark / Light Theme Toggle */}
        <button
          id="settings-theme-toggle"
          className="settings-row"
          onClick={toggleTheme}
          aria-label={`Appearance: ${data.theme}`}
        >
          {data.theme === 'dark' ? (
            <Moon size={20} color="var(--song-accent)" />
          ) : (
            <Sun size={20} color="var(--song-accent)" />
          )}
          <span className="settings-row-label">{t.appearance}</span>
          <span className="settings-row-value">
            {data.theme === 'dark' ? t.darkMode : t.lightMode}
            <ChevronRight size={18} color="var(--text-muted)" />
          </span>
        </button>

        {/* Dynamic Song Accent Toggle */}
        <div className="settings-row">
          <Palette size={20} color="var(--text-secondary)" />
          <span className="settings-row-label">Dynamic Song Accent</span>
          <button
            className={`toggle-switch ${data.featureFlags.enableDynamicAccent ? 'on' : ''}`}
            role="switch"
            aria-checked={data.featureFlags.enableDynamicAccent}
            aria-label="Dynamic Song Accent"
            onClick={() => toggleFeatureFlag('enableDynamicAccent')}
          />
        </div>

        {/* Language Toggle (English / Hinglish) */}
        <button
          id="settings-language-toggle"
          className="settings-row"
          onClick={() => setLanguage(data.language === 'en' ? 'hi' : 'en')}
        >
          <Globe size={20} color="var(--text-secondary)" />
          <span className="settings-row-label">{t.language}</span>
          <span className="settings-row-value">
            {data.language === 'en' ? 'English' : 'Hinglish'}
            <ChevronRight size={18} color="var(--text-muted)" />
          </span>
        </button>

        <button className="settings-row" onClick={() => setSettingsSubPage('about')}>
          <Info size={20} color="var(--text-secondary)" />
          <span className="settings-row-label">{t.aboutSonara}</span>
          <span className="settings-row-value">
            v{APP_VERSION}
            <ChevronRight size={18} color="var(--text-muted)" />
          </span>
        </button>

        <button className="settings-row" onClick={() => setSettingsSubPage('help')}>
          <HelpCircle size={20} color="var(--text-secondary)" />
          <span className="settings-row-label">{t.helpSupport}</span>
          <ChevronRight size={18} color="var(--text-muted)" />
        </button>
      </div>

      {/* Bottom Install / Session Button */}
      <button
        id="settings-install-btn"
        className="pill-btn primary"
        style={{ width: '100%', padding: 14 }}
        onClick={() => void handleInstall()}
      >
        <Download size={17} />
        {canInstall ? `${t.installApp} (${APP_NAME})` : `${t.installApp} • PWA Ready`}
      </button>
    </div>
  );
};
