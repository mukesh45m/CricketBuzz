
import { useState } from 'react';

const SIZES = {
  sm: 'h-7 w-7 text-[10px] rounded-md',
  md: 'h-9 w-9 text-xs rounded-lg',
  lg: 'h-12 w-12 text-sm rounded-xl',
};

export function TeamLogo({ team, size = 'md', className = '' }) {
  const [imgError, setImgError] = useState(false);

  const label =
    team?.shortName ||
    team?.name?.slice(0, 3)?.toUpperCase() ||
    'TM';

  const showImage = Boolean(team?.logoUrl && !imgError);

  const commonClasses = `
    shrink-0 overflow-hidden border border-white/10
    ${SIZES[size] || SIZES.md}
    ${className}
  `;

  if (showImage) {
    return (
      <img
        src={team.logoUrl}
        alt={team?.name || label}
        onError={() => setImgError(true)}
        loading="lazy"
        className={`
          ${commonClasses}
          bg-[#121A17] object-cover
        `}
      />
    );
  }

  return (
    <span
      className={`
        inline-flex items-center justify-center
        ${commonClasses}
        bg-[#121A17]
        font-bold tracking-tight text-[#00E676]
      `}
      style={{
        boxShadow: team?.accentColor
          ? `inset 0 -2px 0 ${team.accentColor}`
          : 'inset 0 -2px 0 rgba(0,230,118,0.5)',
      }}
      aria-label={`${team?.name || 'Team'} logo`}
      title={team?.name || 'Team'}
    >
      {label.slice(0, 4)}
    </span>
  );
}
