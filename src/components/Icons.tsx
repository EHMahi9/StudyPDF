import React, { type SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

function createIcon(paths: React.ReactNode, viewBox = '0 0 24 24') {
  const Icon: React.FC<IconProps> = ({ size = 18, ...props }) => (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {paths}
    </svg>
  );
  return Icon;
}

export const SunIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.75v2.1M12 19.15v2.1M2.75 12h2.1M19.15 12h2.1M5.46 5.46l1.48 1.48M17.06 17.06l1.48 1.48M18.54 5.46l-1.48 1.48M6.94 17.06l-1.48 1.48" />
  </>,
);

export const MoonIcon = createIcon(
  <path d="M20.2 15.28A8.5 8.5 0 0 1 8.72 3.8a8.5 8.5 0 1 0 11.48 11.48Z" />,
);

export const LibraryIcon = createIcon(
  <>
    <path d="M4 19.25V5.5A1.5 1.5 0 0 1 5.5 4H9v15.25H4Z" />
    <path d="M9 4h5.5A1.5 1.5 0 0 1 16 5.5v13.75H9V4Z" />
    <path d="m16 6.2 2.85.85a1.5 1.5 0 0 1 1.03 1.85l-3.16 10.9" />
    <path d="M4 19.25h16" />
  </>,
);

export const DownloadIcon = createIcon(
  <>
    <path d="M12 3.75v11.1" />
    <path d="m7.8 10.75 4.2 4.2 4.2-4.2" />
    <path d="M4.5 17.2v1.8a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-1.8" />
  </>,
);

export const ClipboardIcon = createIcon(
  <>
    <rect x="6" y="4.5" width="12" height="16" rx="2" />
    <path d="M9.2 4.5V3.75A1.75 1.75 0 0 1 11 2h2a1.75 1.75 0 0 1 1.75 1.75V4.5" />
    <path d="M9.5 10h5M9.5 13.5h5M9.5 17h3" />
  </>,
);

export const UploadIcon = createIcon(
  <>
    <path d="M12 20.25v-11" />
    <path d="m7.8 13.25 4.2-4.2 4.2 4.2" />
    <path d="M4.5 8V4.75h15V8" />
  </>,
);

export const SparkIcon = createIcon(
  <>
    <path d="M12 3.2c.55 4.2 2.6 6.25 6.8 6.8-4.2.55-6.25 2.6-6.8 6.8-.55-4.2-2.6-6.25-6.8-6.8 4.2-.55 6.25-2.6 6.8-6.8Z" />
    <path d="M18.2 15.4c.2 1.55.95 2.3 2.5 2.5-1.55.2-2.3.95-2.5 2.5-.2-1.55-.95-2.3-2.5-2.5 1.55-.2 2.3-.95 2.5-2.5Z" />
  </>,
);

export const SplitIcon = createIcon(
  <>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
    <path d="M12 4.5v15" />
  </>,
);

export const EditorIcon = createIcon(
  <>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
    <path d="M9 4.5v15" />
  </>,
);

export const EyeIcon = createIcon(
  <>
    <path d="M2.8 12s3.2-5.5 9.2-5.5 9.2 5.5 9.2 5.5-3.2 5.5-9.2 5.5S2.8 12 2.8 12Z" />
    <circle cx="12" cy="12" r="2.4" />
  </>,
);

export const PageIcon = createIcon(
  <>
    <rect x="5.5" y="3.5" width="13" height="17" rx="1.5" />
    <path d="M8.5 8h6M8.5 11.5h7M8.5 15h4.5" />
  </>,
);

export const InfoIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 10.7v5.1" />
    <circle cx="12" cy="7.85" r=".8" fill="currentColor" stroke="none" />
  </>,
);

export const CloseIcon = createIcon(
  <path d="m6 6 12 12M18 6 6 18" />,
);

export const LockIcon = createIcon(
  <>
    <rect x="5.5" y="10" width="13" height="10" rx="2" />
    <path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" />
    <path d="M12 14v2.2" />
  </>,
);

export const ArrowRightIcon = createIcon(
  <>
    <path d="M4.5 12h15" />
    <path d="m14.5 7 5 5-5 5" />
  </>,
);

export const ChevronRightIcon = createIcon(
  <path d="m9 5 7 7-7 7" />,
);

export const ExternalLinkIcon = createIcon(
  <>
    <path d="M13.5 5h5.5v5.5" />
    <path d="M19 5 11 13" />
    <path d="M18 14.5v3.75A1.75 1.75 0 0 1 16.25 20H5.75A1.75 1.75 0 0 1 4 18.25V7.75A1.75 1.75 0 0 1 5.75 6H9.5" />
  </>,
);

export const TrashIcon = createIcon(
  <>
    <path d="M4.5 7h15M9.5 7V5.25A1.25 1.25 0 0 1 10.75 4h2.5a1.25 1.25 0 0 1 1.25 1.25V7" />
    <path d="m6.5 7 .75 12.25A1.5 1.5 0 0 0 8.75 20.5h6.5a1.5 1.5 0 0 0 1.5-1.25L17.5 7" />
    <path d="M10 11v5.5M14 11v5.5" />
  </>,
);

export const CheckIcon = createIcon(
  <path d="m5 12.5 4.2 4.2L19 7" />,
);

export const ResetIcon = createIcon(
  <>
    <path d="M4.5 10.25A7.5 7.5 0 1 1 5.6 16" />
    <path d="M4.5 4.5v5.75h5.75" />
  </>,
);

export const ShieldIcon = createIcon(
  <>
    <path d="M12 3.25c2.05 1.55 4.35 2.35 6.75 2.55v5.45c0 4.2-2.55 7.25-6.75 9.5-4.2-2.25-6.75-5.3-6.75-9.5V5.8C7.65 5.6 9.95 4.8 12 3.25Z" />
    <path d="m8.9 11.9 2.15 2.15 4.15-4.15" />
  </>,
);

export const PrinterIcon = createIcon(
  <>
    <path d="M7 9V3.75h10V9" />
    <path d="M7 17.25H4.75A1.75 1.75 0 0 1 3 15.5v-4A1.75 1.75 0 0 1 4.75 9.75h14.5A1.75 1.75 0 0 1 21 11.5v4a1.75 1.75 0 0 1-1.75 1.75H17" />
    <rect x="7" y="14.25" width="10" height="6" rx="1" />
  </>,
);

export const FileTextIcon = createIcon(
  <>
    <path d="M14 3.5H6.75A1.75 1.75 0 0 0 5 5.25v13.5A1.75 1.75 0 0 0 6.75 20.5h10.5A1.75 1.75 0 0 0 19 18.75V8.5L14 3.5Z" />
    <path d="M14 3.5v5h5M8.5 13h7M8.5 16h4.5" />
  </>,
);

export const PaletteIcon = createIcon(
  <>
    <path d="M12 3.2a8.8 8.8 0 0 0-1.15 17.5c1.28.17 1.75-.65 1.5-1.55-.28-.97.3-1.65 1.35-1.65h1.9A4.4 4.4 0 0 0 20 13.1C19.75 7.45 16.35 3.2 12 3.2Z" />
    <circle cx="7.7" cy="10" r=".8" fill="currentColor" stroke="none" />
    <circle cx="10.2" cy="6.8" r=".8" fill="currentColor" stroke="none" />
    <circle cx="14.4" cy="6.8" r=".8" fill="currentColor" stroke="none" />
  </>,
);

export const PenIcon = createIcon(
  <>
    <path d="m4 20 4.1-1 10.4-10.4a2 2 0 0 0 0-2.83l-.27-.27a2 2 0 0 0-2.83 0L5 15.9 4 20Z" />
    <path d="m13.7 7.2 3.1 3.1" />
  </>,
);

export const Share2Icon = createIcon(
  <>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
  </>,
);

export const AlertTriangleIcon = createIcon(
  <>
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </>,
);

export const ZapIcon = createIcon(
  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
);

export const FileCheckIcon = createIcon(
  <>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <path d="m9 15 2 2 4-4" />
  </>,
);

export const ChevronLeftIcon = createIcon(
  <path d="m15 18-6-6 6-6" />,
);

export const PanelLeftIcon = createIcon(
  <>
    <rect width="18" height="18" x="3" y="3" rx="2" />
    <path d="M9 3v18" />
  </>,
);

export const PlusIcon = createIcon(
  <>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </>,
);

export const SearchIcon = createIcon(
  <>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </>,
);

export const FolderIcon = createIcon(
  <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />,
);

export const TagIcon = createIcon(
  <>
    <path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" />
    <circle cx="7" cy="7" r="1" fill="currentColor" />
  </>,
);

export const SettingsIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  </>,
);

export const RestoreIcon = createIcon(
  <>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </>,
);


