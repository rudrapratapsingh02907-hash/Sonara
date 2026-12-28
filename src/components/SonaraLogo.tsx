import React from 'react';

interface SonaraLogoProps {
  size?: number;
  withWordmark?: boolean;
  animated?: boolean;
}

export const SonaraLogo: React.FC<SonaraLogoProps> = ({ size = 48, withWordmark = false }) => {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <img
        src="/icons/sonara-badge.png"
        alt="SONARA icon"
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.24),
          objectFit: 'cover',
          boxShadow: '0 8px 22px rgba(139, 92, 246, 0.38)',
          flexShrink: 0,
        }}
      />
      {withWordmark && (
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: size * 0.62,
            fontWeight: 700,
            letterSpacing: '-0.04em',
            color: 'var(--text-primary)',
          }}
        >
          sonara.
        </span>
      )}
    </span>
  );
};
