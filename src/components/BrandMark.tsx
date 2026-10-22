import React from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
  /** Rendered as decorative artwork when the brand name sits next to it. */
  decorative?: boolean;
}

/**
 * Proposed StudyPDF identity mark — a folio page with a folded corner and a
 * measured baseline. Exploratory direction only; not an approved brand asset.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 36,
  className = '',
  decorative = true,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`brand-mark ${className}`.trim()}
    role={decorative ? undefined : 'img'}
    aria-label={decorative ? undefined : 'StudyPDF proposed logomark'}
    aria-hidden={decorative ? true : undefined}
  >
    <rect width="40" height="40" rx="11.5" className="brand-mark-tile" />
    <path
      d="M13.5 9.75h9.9l6.6 6.72v13.78H13.5V9.75Z"
      className="brand-mark-paper"
    />
    <path
      d="M23.4 9.75v6.72h6.6l-6.6-6.72Z"
      className="brand-mark-fold"
    />
    <path
      d="M17.4 20.6h9.2M17.4 24.35h5.6"
      className="brand-mark-line"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M10 30.25h20"
      className="brand-mark-baseline"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <circle cx="27.8" cy="30.25" r="1.25" className="brand-mark-accent" />
  </svg>
);

export default BrandMark;
