import React, { useId } from 'react';
import type { CountryCode } from '../types/game';

interface CountryFlagProps {
  code: CountryCode;
  size?: number | string;
  square?: boolean;
}

export const CountryFlag: React.FC<CountryFlagProps> = ({
  code,
  size = 26,
  square = false,
}) => {
  const reactId = useId().replace(/:/g, '');
  const clipId = `flag-clip-${code}-${reactId}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      preserveAspectRatio="none"
      style={{
        width: size,
        height: size,
        borderRadius: square ? 0 : '50%',
        flexShrink: 0,
        boxShadow: square ? 'none' : '0 2px 6px rgba(0,0,0,0.5)',
        display: 'block',
      }}
    >
      {!square && (
        <defs>
          <clipPath id={clipId}>
            <circle cx="12" cy="12" r="12" />
          </clipPath>
        </defs>
      )}
      <g clipPath={square ? undefined : `url(#${clipId})`}>
        {code === 'BR' && (
          <>
            <rect width="24" height="24" fill="#1b9e4b" />
            <polygon points="12,3 22,12 12,21 2,12" fill="#facc15" />
            <circle cx="12" cy="12" r="4.3" fill="#1e3a8a" />
            <path d="M8.3 11.4 Q12 10.2 15.7 12.2" stroke="#ffffff" strokeWidth="0.9" fill="none" />
          </>
        )}
        {code === 'IL' && (
          <>
            <rect width="24" height="24" fill="#ffffff" />
            <rect y="3" width="24" height="3.2" fill="#1d4ed8" />
            <rect y="17.8" width="24" height="3.2" fill="#1d4ed8" />
            <polygon
              points="12,7.4 15.6,13.8 8.4,13.8"
              fill="none"
              stroke="#1d4ed8"
              strokeWidth="1.2"
            />
            <polygon
              points="12,16.6 15.6,10.2 8.4,10.2"
              fill="none"
              stroke="#1d4ed8"
              strokeWidth="1.2"
            />
          </>
        )}
        {code === 'IN' && (
          <>
            <rect y="0" width="24" height="8" fill="#ff9933" />
            <rect y="8" width="24" height="8" fill="#ffffff" />
            <rect y="16" width="24" height="8" fill="#138808" />
            <circle cx="12" cy="12" r="2.7" fill="none" stroke="#1d4ed8" strokeWidth="1" />
            <circle cx="12" cy="12" r="0.8" fill="#1d4ed8" />
          </>
        )}
        {code === 'IT' && (
          <>
            <rect x="0" width="8" height="24" fill="#16a34a" />
            <rect x="8" width="8" height="24" fill="#ffffff" />
            <rect x="16" width="8" height="24" fill="#dc2626" />
          </>
        )}
        {code === 'DE' && (
          <>
            <rect y="0" width="24" height="8" fill="#111827" />
            <rect y="8" width="24" height="8" fill="#dc2626" />
            <rect y="16" width="24" height="8" fill="#facc15" />
          </>
        )}
        {code === 'CN' && (
          <>
            <rect width="24" height="24" fill="#dc2626" />
            <polygon points="6.5,4.5 7.4,7.1 10,7.1 7.9,8.7 8.7,11.3 6.5,9.7 4.3,11.3 5.1,8.7 3,7.1 5.6,7.1" fill="#facc15" />
            <circle cx="11.5" cy="5.5" r="0.8" fill="#facc15" />
            <circle cx="13" cy="7.5" r="0.8" fill="#facc15" />
            <circle cx="13" cy="10" r="0.8" fill="#facc15" />
            <circle cx="11.5" cy="12" r="0.8" fill="#facc15" />
          </>
        )}
        {code === 'FR' && (
          <>
            <rect x="0" width="8" height="24" fill="#1445b8" />
            <rect x="8" width="8" height="24" fill="#ffffff" />
            <rect x="16" width="8" height="24" fill="#dc2626" />
          </>
        )}
        {code === 'JP' && (
          <>
            <rect width="24" height="24" fill="#ffffff" />
            <circle cx="12" cy="12" r="5.5" fill="#dc2626" />
          </>
        )}
        {code === 'GB' && (
          <>
            <rect width="24" height="24" fill="#1e3a8a" />
            <path d="M0,0 L24,24 M24,0 L0,24" stroke="#ffffff" strokeWidth="4.2" />
            <path d="M0,0 L24,24 M24,0 L0,24" stroke="#dc2626" strokeWidth="2.1" />
            <path d="M12,0 V24 M0,12 H24" stroke="#ffffff" strokeWidth="5.4" />
            <path d="M12,0 V24 M0,12 H24" stroke="#dc2626" strokeWidth="3.1" />
          </>
        )}
        {code === 'US' && (
          <>
            <rect width="24" height="24" fill="#ffffff" />
            {[0, 3.6, 7.2, 10.8, 14.4, 18, 21.6].map((y) => (
              <rect key={y} y={y} width="24" height="1.9" fill="#dc2626" />
            ))}
            <rect width="12.2" height="12.6" fill="#1e3a8a" />
            {[2.5, 6.1, 9.7].map((cx) =>
              [2.6, 6.2, 9.8].map((cy) => (
                <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="0.7" fill="#ffffff" />
              ))
            )}
          </>
        )}
      </g>
    </svg>
  );
};
