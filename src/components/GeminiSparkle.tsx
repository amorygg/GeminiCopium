import React from 'react';

interface GeminiSparkleProps {
  size?: number;
  spinning?: boolean;
  overdose?: boolean;
  angry?: boolean;
  idSuffix?: string;
}

export const GeminiSparkle: React.FC<GeminiSparkleProps> = ({
  size = 26,
  spinning = false,
  overdose = false,
  angry = false,
  idSuffix = 'main',
}) => {
  const gradId = `gemini-sparkle-grad-${idSuffix}`;
  const className = [
    spinning ? 'sparkle-spinning' : '',
    angry ? 'sparkle-angry' : overdose ? 'sparkle-overdose' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        {angry ? (
          <linearGradient id={gradId} x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff1e1e" />
            <stop offset="50%" stopColor="#ff6b00" />
            <stop offset="100%" stopColor="#b91c1c" />
          </linearGradient>
        ) : (
          <linearGradient id={gradId} x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff5252" />
            <stop offset="50%" stopColor="#ef233c" />
            <stop offset="100%" stopColor="#990011" />
          </linearGradient>
        )}
      </defs>
      <path
        d="M14 1C14 8.1797 8.1797 14 1 14C8.1797 14 14 19.8203 14 27C14 19.8203 19.8203 14 27 14C19.8203 14 14 8.1797 14 1Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
};
