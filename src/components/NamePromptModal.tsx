import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useSonara } from '../store/useSonaraStore';

const AVATARS = ['🎧', '👑', '🌙', '🎵', '⚡', '💜'];

export const NamePromptModal: React.FC = () => {
  const { data, isNameModalOpen, setNameModalOpen, updateProfile, pushToast } = useSonara();
  const [name, setName] = useState(
    data.profile.displayName === 'Listener' ? '' : data.profile.displayName,
  );
  const [emoji, setEmoji] = useState(data.profile.avatarEmoji || '🎧');

  useEffect(() => {
    if (isNameModalOpen) {
      setName(data.profile.displayName === 'Listener' ? '' : data.profile.displayName);
      setEmoji(data.profile.avatarEmoji || '🎧');
    }
  }, [data.profile.avatarEmoji, data.profile.displayName, isNameModalOpen]);

  if (!isNameModalOpen) return null;

  const isHinglish = data.language === 'hi';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    updateProfile({
      displayName: cleaned || 'Listener',
      avatarEmoji: emoji,
      hasSetName: true,
    });
    setNameModalOpen(false);
    pushToast(
      cleaned
        ? isHinglish
          ? `Swagat hai, ${cleaned}!`
          : `Welcome to SONARA, ${cleaned}!`
        : isHinglish
          ? 'Listener ke roop mein set ho gaya'
          : 'Saved as Listener',
      'success',
    );
  };

  const handleSkip = () => {
    updateProfile({
      displayName: data.profile.displayName || 'Listener',
      hasSetName: true,
    });
    setNameModalOpen(false);
  };

  return (
    <div
      className="modal-backdrop"
      onClick={handleSkip}
      role="dialog"
      aria-modal="true"
      aria-label="Set your name"
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src="/icons/sonara-badge.png"
              alt=""
              style={{ width: 34, height: 34, borderRadius: 9, objectFit: 'cover' }}
            />
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.16rem' }}>
              {isHinglish ? 'Aapko kya bulayein?' : 'What should we call you?'}
            </strong>
          </div>
          <button className="icon-btn" onClick={handleSkip} aria-label="Skip">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            {isHinglish
              ? 'Apna naam aur avatar chunein — ye sirf aapke device par save rehta hai.'
              : 'Pick your display name & avatar badge. Stored strictly on your device — no login needed.'}
          </p>

          <label className="field-label">
            {isHinglish ? 'Aapka Naam' : 'Your Name'}
            <input
              id="name-prompt-input"
              className="text-input"
              placeholder={isHinglish ? 'Jaise: Aarav, Priya, Listener...' : 'e.g. Aarav, Priya, or leave blank for Listener'}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={32}
              autoFocus
            />
          </label>

          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
              {isHinglish ? 'Avatar Chunein' : 'Choose Avatar'}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {AVATARS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`chip ${emoji === item ? 'active' : ''}`}
                  style={{ fontSize: '1.18rem', padding: '7px 13px' }}
                  onClick={() => setEmoji(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button type="button" className="pill-btn" style={{ flex: 1 }} onClick={handleSkip}>
              {isHinglish ? 'Abhi skip' : 'Keep Listener'}
            </button>
            <button id="name-prompt-save" type="submit" className="pill-btn primary" style={{ flex: 1.4 }}>
              {isHinglish ? 'Save & Suno' : 'Save & Listen'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
