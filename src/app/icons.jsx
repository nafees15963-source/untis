const S = ({ size = 24, children, sw = 1.6, vb = 24, style, className, fill = 'none' }) => (
  <svg
    width={size}
    height={size}
    viewBox={`0 0 ${vb} ${vb}`}
    fill={fill}
    stroke="currentColor"
    strokeWidth={sw}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={style}
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const IconSchool = (p) => (
  <S vb={32} {...p}>
    <path d="M16 3v6" />
    <path d="M16 3.2h4.4v3.2H16" />
    <path d="M10.5 15 16 9.6l5.5 5.4" />
    <path d="M11 14.5V28h10V14.5" />
    <path d="M4 18h7v10H4zM21 18h7v10h-7z" />
    <circle cx="16" cy="15.5" r="1.5" />
    <path d="M14 28v-4.2a2 2 0 0 1 4 0V28" />
    <path d="M6.3 21.2h.01M8.6 21.2h.01M6.3 24.6h.01M8.6 24.6h.01M23.4 21.2h.01M25.7 21.2h.01M23.4 24.6h.01M25.7 24.6h.01" strokeWidth="2.2" />
    <path d="M2.5 28h27" />
  </S>
);

export const IconCalendarDay = ({ day = 30, size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <rect x="3.5" y="5.5" width="25" height="23" rx="2.5" />
    <path d="M3.5 11h25M10 3v5M22 3v5M16 3v3" strokeLinecap="round" />
    <text x="16" y="25" textAnchor="middle" fontSize="11.5" fontWeight="500" fill="currentColor" stroke="none" fontFamily="-apple-system, system-ui, sans-serif">
      {day}
    </text>
  </svg>
);

export const IconMail = (p) => (
  <S vb={32} {...p}>
    <rect x="3.5" y="7" width="25" height="18" rx="2.5" />
    <path d="m4.5 8.5 11.5 9 11.5-9" />
  </S>
);

export const IconPerson = (p) => (
  <S vb={32} {...p}>
    <circle cx="16" cy="10.5" r="5.5" />
    <path d="M5.5 28.5c.6-6.2 4.8-10 10.5-10s9.9 3.8 10.5 10" />
  </S>
);

export const IconProfileSwitch = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <circle cx="12" cy="9" r="4.6" />
    <path d="M3.5 25.5c.4-5.4 3.8-8.6 8.5-8.6 1.4 0 2.6.3 3.7.8" />
    <path d="M20 17v10.5M17 24.5l3 3 3-3M26 27.5V17M23 20l3-3 3 3" />
  </S>
);

export const IconMegaphone = (p) => (
  <S {...p}>
    <path d="M3.5 9.5v5h3l1.8 5.5h2.4L9.4 14.5H10l8 4V5.5l-8 4H3.5z" />
    <path d="M21 10.5v3" />
  </S>
);

export const IconInfo = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 11v6M10.5 17h3M10.8 7.6h1.3" />
    <circle cx="12" cy="7.6" r=".4" fill="currentColor" />
  </S>
);

export const IconClose = (p) => (
  <S {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </S>
);
export const IconCheck = (p) => (
  <S {...p}>
    <path d="m4.5 12.5 5 5 10-11" />
  </S>
);
export const IconChevronRight = (p) => (
  <S {...p}>
    <path d="m9 5 7 7-7 7" />
  </S>
);
export const IconChevronLeft = (p) => (
  <S {...p}>
    <path d="m15 4-8 8 8 8" />
  </S>
);
export const IconChevronDown = (p) => (
  <S {...p}>
    <path d="m6 9 6 6 6-6" />
  </S>
);
export const IconUpDown = (p) => (
  <S {...p}>
    <path d="m7 9 5-5 5 5M7 15l5 5 5-5" />
  </S>
);
export const IconDots = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="12" cy="5" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="12" cy="19" r="2" />
  </svg>
);
export const IconSearch = (p) => (
  <S sw={2} {...p}>
    <circle cx="10.5" cy="10.5" r="7" />
    <path d="m15.8 15.8 5.2 5.2" />
  </S>
);
export const IconFilter = (p) => (
  <S {...p}>
    <path d="M3.5 4.5h17l-6.5 8v7l-4 2v-9z" />
  </S>
);
export const IconEyeOff = (p) => (
  <S {...p}>
    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
    <circle cx="12" cy="12" r="3" />
    <path d="M4 20 20 4" />
  </S>
);
export const IconEye = (p) => (
  <S {...p}>
    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
    <circle cx="12" cy="12" r="3" />
  </S>
);
export const IconClearFilled = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="currentColor" />
    <path d="m8.5 8.5 7 7m0-7-7 7" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IconTermine = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <path d="M19 15V5.5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v20a2 2 0 0 0 2 2h7" />
    <path d="M8 9h7M8 13h7M8 17h4M8 21h3" />
    <path d="m15 21 7.5-3.5L30 21l-7.5 3.5z" />
    <path d="M18 22.5V26c1.5 1.5 7.5 1.5 9 0v-3.5" />
  </S>
);
export const IconSprechstunden = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <circle cx="9" cy="11" r="3.5" />
    <path d="M3.5 22c0-3.6 2.4-6 5.5-6s5.5 2.4 5.5 6" />
    <path d="M6 22v6M12 22v6" />
    <rect x="15" y="3.5" width="13.5" height="12" rx="2" />
    <circle cx="21.8" cy="9.5" r="3.6" />
    <path d="M21.8 7.6v2l1.3 1M17 15.5l-2 3" />
  </S>
);
export const IconAbwesenheit = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <path d="M15 26H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h18a2 2 0 0 1 2 2v6" />
    <path d="M4 12h22M10 3.5v5M20 3.5v5" />
    <circle cx="23" cy="23" r="6" />
    <path d="M23 22v4M23 20h.01" />
  </S>
);
export const IconBook = ({ size = 30 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <path d="M7 3.5 25 7v22L7 25.5z" fill="#a9b0b8" />
    <path d="M7 3.5 25 7v22L7 25.5z" fill="none" stroke="#6b7580" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M7 3.5 4.5 5.5v22L7 25.5z" fill="#79838e" />
  </svg>
);
export const IconLayers = (p) => (
  <S vb={32} sw={1.6} {...p}>
    <path d="m16 4 12 6-12 6-12-6z" fill="currentColor" fillOpacity=".08" />
    <path d="m4 15.5 12 6 12-6" />
    <path d="m4 21 12 6 12-6" />
  </S>
);
export const IconLink = (p) => (
  <S {...p}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3.5-3.5a4 4 0 0 0-5.7-5.7l-1.2 1.2" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3.5 3.5a4 4 0 0 0 5.7 5.7l1.2-1.2" />
  </S>
);
export const IconContact = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <path d="M15 25H5.5A2 2 0 0 1 3.5 23V6.5a2 2 0 0 1 2-2h21a2 2 0 0 1 2 2V14" />
    <path d="M3.5 9.5h25" />
    <path d="M7.5 14h7M7.5 17.5h7M7.5 21h4" />
    <circle cx="23" cy="19" r="3.3" />
    <path d="M17 29c.3-3.6 2.7-5.8 6-5.8s5.7 2.2 6 5.8z" />
  </S>
);
export const IconLockSwitch = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <path d="M10 13V9a6 6 0 0 1 12 0v4" />
    <path d="M14 28H8a2 2 0 0 1-2-2V15a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v2" />
    <path d="M18.5 20v9M16 26.5l2.5 2.5 2.5-2.5M25.5 29v-9M23 22.5l2.5-2.5 2.5 2.5" />
  </S>
);
export const IconStarBox = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <rect x="4" y="4" width="24" height="24" rx="2.5" />
    <path d="m16 9.5 1.9 4.1 4.5.5-3.4 3 1 4.4-4-2.3-4 2.3 1-4.4-3.4-3 4.5-.5z" />
  </S>
);
export const IconLogout = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <path d="M5 4.5h11.5a1.5 1.5 0 0 1 1.5 1.5v4M18 22v4a1.5 1.5 0 0 1-1.5 1.5H5" />
    <path d="M5 4.5 12.5 7v23L5 27.5z" />
    <path d="M10 16.5h.01" strokeWidth="2.2" />
    <path d="M20 16h9M25.5 12.5 29 16l-3.5 3.5" />
  </S>
);
export const IconHeadset = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <path d="M6 18v-3a10 10 0 0 1 20 0v3" />
    <rect x="4" y="16" width="5" height="8" rx="2" />
    <rect x="23" y="16" width="5" height="8" rx="2" />
    <path d="M25.5 24v1.5a3 3 0 0 1-3 3H18" />
    <rect x="13" y="27" width="5" height="3" rx="1.5" />
  </S>
);
export const IconAppWindow = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <rect x="3.5" y="4.5" width="25" height="23" rx="1.5" />
    <path d="M3.5 10h25" />
    <rect x="7" y="13.5" width="8" height="10" rx=".8" />
    <rect x="17.5" y="13.5" width="7.5" height="4.2" rx=".8" />
    <rect x="17.5" y="19.3" width="7.5" height="4.2" rx=".8" />
  </S>
);
export const IconPortrait = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <rect x="4.5" y="3.5" width="23" height="25" rx="1.5" />
    <circle cx="16" cy="12.5" r="4.5" />
    <path d="M8 28.5c.6-5 3.8-8 8-8s7.4 3 8 8" />
  </S>
);
export const IconDoc = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <path d="M6 5.5a2 2 0 0 1 2-2h11l7 7V26.5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" />
    <path d="M10 12h12M10 16.5h12M10 21h8" />
  </S>
);
export const IconLock = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <path d="M10 13V9.5a6 6 0 0 1 12 0V13" />
    <rect x="6" y="13" width="20" height="15.5" rx="2" />
    <circle cx="16" cy="20.5" r="2" />
  </S>
);
export const IconOpenSource = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <path d="M12.5 27.5 C6.5 25.5 3.5 21 3.5 16 a12.5 12.5 0 0 1 25 0c0 5-3 9.5-9 11.5l-2.4-6.2a5.5 5.5 0 1 0-2.2 0z" />
  </S>
);
export const IconExam = (p) => (
  <S vb={32} sw={1.5} {...p}>
    <path d="M9 5.5h14.5a2 2 0 0 1 2 2V8" />
    <path d="M6.5 8.5h14.5a2 2 0 0 1 2 2V11" />
    <rect x="4" y="11.5" width="23.5" height="17" rx="2" />
    <path d="M14 16.5h9M14 20.5h9M14 24.5h9" />
    <path d="m7.5 16.3 1.2 1.2 2-2.2M7.5 20.3l1.2 1.2 2-2.2M7.5 24.3l1.2 1.2 2-2.2" />
  </S>
);
export const IconGotoDate = (p) => (
  <S vb={32} sw={1.6} {...p}>
    <path d="M15 25.5H6A2.5 2.5 0 0 1 3.5 23V8A2.5 2.5 0 0 1 6 5.5h17A2.5 2.5 0 0 1 25.5 8v6" />
    <path d="M3.5 11.5h22M9.5 3v5M19.5 3v5" />
    <circle cx="22" cy="22" r="4.5" />
    <path d="m25.3 25.3 3.2 3.2" />
  </S>
);
export const IconViewCols = ({ n = 1, size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <rect x="4" y="4" width="20" height="20" rx="1" />
    {Array.from({ length: n - 1 }, (_, i) => {
      const x = 4 + (20 / n) * (i + 1);
      return <path key={i} d={`M${x} 4v20`} />;
    })}
  </svg>
);
export const IconCircle = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9.5" />
  </S>
);
export const IconCircleChecked = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#ff6633" />
    <path d="m7.5 12.2 3 3 6-6.4" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const IconHelp = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M9.3 9.3a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4" />
    <path d="M12 17.5h.01" strokeWidth="2.4" />
  </S>
);
export const IconPlus = (p) => (
  <S {...p}>
    <path d="M12 5v14M5 12h14" />
  </S>
);

export const LINK_ICONS = {
  book: IconBook,
  layers: IconLayers,
  link: IconLink,
  calendar: IconAbwesenheit,
  doc: IconDoc,
};

export const IconClock = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9.3" />
    <path d="M12 6.8V12l3.3 3.3" />
  </S>
);
export const IconCheckCircle = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9.3" />
    <path d="m7.8 12.3 2.9 2.9 5.5-6" />
  </S>
);
export const IconXCircle = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9.3" />
    <path d="m8.8 8.8 6.4 6.4m0-6.4-6.4 6.4" />
  </S>
);
