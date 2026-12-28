import React from 'react';
import { Home, Library, Search, User } from 'lucide-react';
import { useSonara } from '../store/useSonaraStore';
import type { ScreenName } from '../types';

export const BottomNav: React.FC = () => {
  const { activeScreen, navigate, t } = useSonara();

  const tabs: Array<{ id: ScreenName; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: t.home, icon: <Home size={21} /> },
    { id: 'search', label: t.search, icon: <Search size={21} /> },
    { id: 'library', label: t.library, icon: <Library size={21} /> },
    { id: 'settings', label: t.profile, icon: <User size={21} /> },
  ];

  const isActive = (id: ScreenName) =>
    activeScreen === id || (id === 'library' && activeScreen === 'playlist');

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          id={`nav-tab-${tab.id}`}
          className={`nav-tab ${isActive(tab.id) ? 'active' : ''}`}
          onClick={() => navigate(tab.id)}
          aria-current={isActive(tab.id) ? 'page' : undefined}
        >
          {tab.icon}
          <span>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
};
