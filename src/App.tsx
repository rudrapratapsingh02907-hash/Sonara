import React from 'react';
import {
  Disc3,
  Download,
  Home,
  Library,
  ListMusic,
  Mic2,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import { ActionSheet } from './components/ActionSheet';
import { ArtistUploadModal } from './components/ArtistUploadModal';
import { BottomNav } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ImportModal } from './components/ImportModal';
import { MiniPlayer } from './components/MiniPlayer';
import { NamePromptModal } from './components/NamePromptModal';
import { SonaraLogo } from './components/SonaraLogo';
import { ToastHost } from './components/ToastHost';
import { APP_VERSION } from './config/version';
import { FullPlayerScreen } from './screens/FullPlayerScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { PlaylistDetailScreen } from './screens/PlaylistDetailScreen';
import { PlaylistsScreen } from './screens/PlaylistsScreen';
import { QueueScreen } from './screens/QueueScreen';
import { SearchScreen } from './screens/SearchScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SplashScreen } from './screens/SplashScreen';
import { triggerPwaInstall } from './services/pwaInstall';
import { SonaraProvider, useSonara } from './store/useSonaraStore';

const SonaraShell: React.FC = () => {
  const {
    data,
    t,
    showSplash,
    dismissSplash,
    activeScreen,
    navigate,
    isFullPlayerOpen,
    setFullPlayerOpen,
    isQueueOpen,
    setImportModalTab,
    setArtistModalOpen,
    toggleTheme,
    canInstall,
    pushToast,
  } = useSonara();

  const renderScreen = () => {
    switch (activeScreen) {
      case 'search':
        return (
          <ErrorBoundary label="Search error">
            <SearchScreen />
          </ErrorBoundary>
        );
      case 'library':
        return (
          <ErrorBoundary label="Library error">
            <LibraryScreen />
          </ErrorBoundary>
        );
      case 'playlists':
        return (
          <ErrorBoundary label="Playlists error">
            <PlaylistsScreen />
          </ErrorBoundary>
        );
      case 'playlist':
        return (
          <ErrorBoundary label="Playlist error">
            <PlaylistDetailScreen />
          </ErrorBoundary>
        );
      case 'settings':
        return (
          <ErrorBoundary label="Settings error">
            <SettingsScreen />
          </ErrorBoundary>
        );
      default:
        return (
          <ErrorBoundary label="Home error">
            <HomeScreen />
          </ErrorBoundary>
        );
    }
  };

  return (
    <div className="app-shell">
      <div className="ambient-backdrop" aria-hidden="true" />

      {/* Desktop Adaptive Sidebar Rail */}
      <aside className="desktop-sidebar" aria-label="Sidebar navigation">
        <div className="sidebar-brand">
          <SonaraLogo size={34} withWordmark />
        </div>
        <nav className="sidebar-nav">
          <button
            className={`sidebar-link ${activeScreen === 'home' ? 'active' : ''}`}
            onClick={() => navigate('home')}
          >
            <Home size={19} />
            <span>{t.home}</span>
          </button>
          <button
            className={`sidebar-link ${activeScreen === 'search' ? 'active' : ''}`}
            onClick={() => navigate('search')}
          >
            <Search size={19} />
            <span>{t.search}</span>
          </button>
          <button
            className={`sidebar-link ${activeScreen === 'library' ? 'active' : ''}`}
            onClick={() => navigate('library')}
          >
            <Library size={19} />
            <span>{t.library}</span>
          </button>
          <button
            className={`sidebar-link ${activeScreen === 'playlists' || activeScreen === 'playlist' ? 'active' : ''}`}
            onClick={() => navigate('playlists')}
          >
            <ListMusic size={19} />
            <span>{t.playlists}</span>
          </button>
          <button
            className={`sidebar-link ${isFullPlayerOpen ? 'active' : ''}`}
            onClick={() => setFullPlayerOpen(true)}
          >
            <Disc3 size={19} />
            <span>{t.nowPlayingNav}</span>
          </button>
          <button
            className={`sidebar-link ${activeScreen === 'settings' ? 'active' : ''}`}
            onClick={() => navigate('settings')}
          >
            <Settings size={19} />
            <span>{t.settings}</span>
          </button>
          <button
            className="sidebar-link"
            style={{ marginTop: 10, background: 'var(--chip-bg)', color: 'var(--text-primary)' }}
            onClick={() => setImportModalTab('playlist')}
          >
            <Plus size={19} color="var(--song-accent)" />
            <span>Add / Import</span>
          </button>
          {data.featureFlags.enableArtistSubmissions && (
            <button
              className="sidebar-link"
              style={{ color: 'var(--text-secondary)' }}
              onClick={() => setArtistModalOpen(true)}
            >
              <Mic2 size={18} color="var(--song-accent)" />
              <span>{t.artistUpload}</span>
            </button>
          )}
        </nav>

        <div className="sidebar-footer">
          <button className="sidebar-link" onClick={toggleTheme}>
            {data.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            <span>{data.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
          {canInstall && (
            <button
              className="pill-btn primary"
              onClick={async () => {
                const res = await triggerPwaInstall();
                if (res === 'accepted') pushToast('SONARA installed!', 'success');
              }}
            >
              <Download size={15} /> {t.installApp}
            </button>
          )}
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', padding: '2px 10px' }}>
            SONARA v{APP_VERSION} • Audio-Only
          </div>
        </div>
      </aside>

      {/* Main Scroll Viewport */}
      <main className="main-viewport" id="main-content">
        {renderScreen()}
      </main>

      {/* Persistent Mini Player & Mobile Bottom Nav */}
      <MiniPlayer />
      <BottomNav />

      {/* Overlays & Modals wrapped safely in ErrorBoundaries */}
      {isFullPlayerOpen && (
        <ErrorBoundary label="Player error">
          <FullPlayerScreen />
        </ErrorBoundary>
      )}

      {isQueueOpen && (
        <ErrorBoundary label="Queue error">
          <QueueScreen />
        </ErrorBoundary>
      )}

      <ActionSheet />
      <ImportModal />
      <ArtistUploadModal />
      <NamePromptModal />
      <ToastHost />

      {showSplash && <SplashScreen onDone={dismissSplash} />}
    </div>
  );
};

export function App() {
  return (
    <ErrorBoundary label="SONARA encountered an unexpected error">
      <SonaraProvider>
        <SonaraShell />
      </SonaraProvider>
    </ErrorBoundary>
  );
}

export default App;
