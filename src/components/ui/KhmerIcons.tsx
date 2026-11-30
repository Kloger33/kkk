import React from 'react';

/**
 * Small hand-drawn style icons for KhmerTutors Online.
 * One style for all of them: 48x48, 2px ink outline with round ends, soft flat fills from the brand palette,
 * and a little wobble so they feel drawn rather than generated. Original drawings, no outside icon set.
 */

type IconProps = { className?: string; title?: string };

const INK = '#172033';
const BLUE = '#C9D6FB';
const MANGO = '#F7C766';
const MIST = '#EEF2F7';
const ROSE = '#F4C4B8';
const LEAF = '#BFE3C6';

const Svg: React.FC<IconProps & { children: React.ReactNode }> = ({ className = 'w-12 h-12', title, children }) => (
  <svg
    viewBox="0 0 48 48"
    className={className}
    fill="none"
    stroke={INK}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    role={title ? 'img' : undefined}
    aria-hidden={title ? undefined : true}
  >
    {title && <title>{title}</title>}
    {children}
  </svg>
);

/** Tuk-tuk (remork): a motorbike pulling a little carriage. Getting around, daily life. */
export const TukTukIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    {/* canopy with a scalloped edge */}
    <path d="M19.5 15.5v-2.3c0-1.3 1-2.2 2.3-2.2h17.4c1.3 0 2.3.9 2.3 2.2v2.3c-1.2 1.4-2.4 1.4-3.6 0-1.2 1.4-2.4 1.4-3.6 0-1.2 1.4-2.4 1.4-3.6 0-1.2 1.4-2.4 1.4-3.6 0-1.2 1.4-2.4 1.4-3.6 0z" fill={MANGO} />
    {/* posts */}
    <path d="M21.5 16.5v8M39.5 16.5v8" />
    {/* carriage */}
    <path d="M19.5 24.5h22v6.3c0 1.3-1 2.2-2.2 2.2H19.5z" fill={MIST} />
    <path d="M24 28.5h11" strokeWidth={1.4} />
    {/* hitch to the motorbike */}
    <path d="M19.5 30.5h-4" />
    {/* motorbike: fork, handlebar, seat */}
    <path d="M10.5 35l3.4-11.5" />
    <path d="M11.4 23h4.4" />
    <path d="M13 29.8c1.8-1.7 4.2-2.3 6.5-1.8" />
    <circle cx="13.2" cy="26.2" r="1.4" fill={MANGO} />
    {/* wheels */}
    <circle cx="10.5" cy="35.5" r="3.6" fill="#fff" />
    <circle cx="33" cy="36" r="3.6" fill="#fff" />
    <circle cx="10.5" cy="35.5" r=".7" fill={INK} stroke="none" />
    <circle cx="33" cy="36" r=".7" fill={INK} stroke="none" />
  </Svg>
);

/** Palms together: the sampeah greeting. */
export const SampeahIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M23.6 9.5c-1.7.4-2.6 2-2.7 3.8l-1.5 11c-.5 3.3-2.3 5.3-4.6 7.3l-2.8 2.5 5.9 6.4 4.2-3.8c1.3-1.1 2-2.8 2-4.5V11.2c0-.9-.2-1.4-.5-1.7z" fill={ROSE} />
    <path d="M24.4 9.5c1.7.4 2.6 2 2.7 3.8l1.5 11c.5 3.3 2.3 5.3 4.6 7.3l2.8 2.5-5.9 6.4-4.2-3.8c-1.3-1.1-2-2.8-2-4.5V11.2c0-.9.2-1.4.5-1.7z" fill={ROSE} />
    <path d="M24 10v26.5" strokeWidth={1.4} />
    {/* small sparkles of warmth */}
    <path d="M10.5 13.5l1.6 1.6M8 20h2.2M37.5 13.5l-1.6 1.6M40 20h-2.2" strokeWidth={1.6} />
  </Svg>
);

/** Market basket with a mango: at the market, prices. */
export const MarketBasketIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M15 21c.6-6 4.4-10 9-10s8.4 4 9 10" />
    {/* mango and a leaf peeking out */}
    <path d="M18.5 21.5c-.8-3.6 1.6-6.3 5-6.1 3.2.2 5.4 2.7 4.8 6.1" fill={MANGO} />
    <path d="M27.6 15.6c1.4-1.9 3.6-2.6 5.6-2.1-.6 2-2.5 3.3-4.9 3.1" fill={LEAF} />
    {/* basket */}
    <path d="M8.5 21.5h31l-3.2 14.7c-.3 1.4-1.5 2.3-2.9 2.3H14.6c-1.4 0-2.6-.9-2.9-2.3z" fill={BLUE} />
    <path d="M12 27.5h24M13.2 33h21.6" strokeWidth={1.4} />
    <path d="M18 21.5l1.2 17M30 21.5l-1.2 17" strokeWidth={1.4} />
  </Svg>
);

/** Bowl of noodles with chopsticks: eating and drinking. */
export const NoodleBowlIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    {/* steam */}
    <path d="M18 12c-1.4 1.5 1.4 2.6 0 4.2M24 10c-1.4 1.6 1.4 2.8 0 4.5M30 12c-1.4 1.5 1.4 2.6 0 4.2" strokeWidth={1.6} />
    {/* chopsticks */}
    <path d="M27.5 24.5l12-12.5M30.5 25l11-10" />
    {/* noodles */}
    <path d="M12 24.5c2-1.6 3.6 1.4 5.6 0s3.6 1.4 5.6 0 3.6 1.4 5.6 0 3.6 1.4 5.6 0" strokeWidth={1.6} />
    {/* bowl */}
    <path d="M8.5 25h31c-.4 7.3-6.6 12.5-15.5 12.5S8.9 32.3 8.5 25z" fill={ROSE} />
    <path d="M18.5 37.2l.6 2.8h9.8l.6-2.8" />
    {/* bowl pattern */}
    <path d="M15 30.5h2M22.5 31.5h3M31 30.5h2" strokeWidth={1.4} />
  </Svg>
);

/** Speech bubble with a small cross: when you need help. */
export const HelpBubbleIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M10 13.5c0-2.2 1.8-4 4-4h20.5c2.2 0 4 1.8 4 4v13c0 2.2-1.8 4-4 4H21l-6.8 6.2v-6.2H14c-2.2 0-4-1.8-4-4z" fill={MIST} />
    <path d="M22 13.6h4.4v4.2h4.2v4.4h-4.2v4.2H22v-4.2h-4.2v-4.4H22z" fill={ROSE} />
  </Svg>
);

/** Phone with chat: talking like young Phnom Penh. */
export const PhoneChatIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="11" y="8" width="18" height="32" rx="3.5" fill={MIST} />
    <path d="M17.5 11.5h5" strokeWidth={1.6} />
    <circle cx="20" cy="35.5" r=".9" fill={INK} stroke="none" />
    {/* chat bubbles */}
    <path d="M24.5 16.5h13c1.4 0 2.5 1.1 2.5 2.5v5c0 1.4-1.1 2.5-2.5 2.5h-6.8l-3.7 3.2V26.5h-2.5c-1.4 0-2.5-1.1-2.5-2.5v-5c0-1.4 1.1-2.5 2.5-2.5z" fill={BLUE} />
    <path d="M27 21.5h.1M31 21.5h.1M35 21.5h.1" strokeWidth={2.6} />
  </Svg>
);

/** Briefcase with a little krama check: work. */
export const BriefcaseIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M18.5 15.5v-3c0-1.2 1-2.2 2.2-2.2h6.6c1.2 0 2.2 1 2.2 2.2v3" />
    <rect x="8.5" y="15.5" width="31" height="21.5" rx="3.5" fill={BLUE} />
    <path d="M8.8 24.5c9.5 3.2 20.9 3.2 30.4 0" />
    <rect x="21.5" y="23.5" width="5" height="5" rx="1.2" fill={MANGO} />
  </Svg>
);

/** Home with a Khmer roof and a family meal: family. */
export const FamilyHomeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    {/* layered roof with upturned ends, like a Khmer house */}
    <path d="M5.5 21c2.6.3 4.4-.6 5.8-2.2L24 7.5l12.7 11.3c1.4 1.6 3.2 2.5 5.8 2.2" fill={MANGO} />
    <path d="M17.5 13.5h13" strokeWidth={1.4} />
    <path d="M10.5 20v19h27V20" fill={MIST} />
    {/* door */}
    <path d="M14.5 39v-8.5c0-1.4 1.1-2.5 2.5-2.5s2.5 1.1 2.5 2.5V39" fill={BLUE} />
    {/* window with a heart, someone is home */}
    <rect x="24" y="24" width="9.5" height="8" rx="1.6" fill="#fff" />
    <path d="M28.75 30c-1.9-1.2-2.8-2.2-2.8-3.3 0-.8.6-1.4 1.4-1.4.6 0 1.1.3 1.4.8.3-.5.8-.8 1.4-.8.8 0 1.4.6 1.4 1.4 0 1.1-.9 2.1-2.8 3.3z" fill={ROSE} strokeWidth={1.4} />
  </Svg>
);

/** Notebook with the Khmer letter ka: reading and writing. */
export const KhmerNotebookIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 8.5h22.5c1.4 0 2.5 1.1 2.5 2.5v26c0 1.4-1.1 2.5-2.5 2.5H12z" fill="#fff" />
    <path d="M12 8.5c-1.7 0-3 1.3-3 3v25c0 1.7 1.3 3 3 3" fill={BLUE} />
    <path d="M9 14h3M9 20h3M9 26h3M9 32h3" strokeWidth={1.4} />
    <text
      x="24.6"
      y="29.5"
      textAnchor="middle"
      fontSize="15"
      fontFamily="'Kantumruy Pro Variable', 'Kantumruy Pro', sans-serif"
      fontWeight="600"
      fill={INK}
      stroke="none"
    >
      ក
    </text>
    {/* pencil */}
    <path d="M38.5 30.5l3-3 2 2-3 3-3.6 1.6z" fill={MANGO} />
  </Svg>
);

/** Calendar with a sprout: nothing booked yet, start here. */
export const SproutCalendarIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="8.5" y="11" width="31" height="27" rx="3.5" fill="#fff" />
    <path d="M8.5 18.5h31" />
    <path d="M8.8 14.5c0-2 1.6-3.5 3.6-3.5h23.2c2 0 3.6 1.5 3.6 3.5v4H8.8z" fill={BLUE} />
    <path d="M16 8v5.5M32 8v5.5" />
    {/* sprout */}
    <path d="M24 34.5v-7" />
    <path d="M24 28.5c-.4-3.2-2.8-4.9-6-4.6.3 3.1 2.7 4.9 6 4.6z" fill={LEAF} />
    <path d="M24 30c.6-3 3-4.4 5.8-4-.4 2.9-2.8 4.4-5.8 4z" fill={LEAF} />
  </Svg>
);

/** Magnifying glass over a lotus: search found nothing. */
export const LotusSearchIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="21" cy="21" r="11.5" fill="#fff" />
    <path d="M29.5 29.5l9 9" strokeWidth={3} />
    {/* lotus inside the lens */}
    <path d="M21 27c-2.6-1.9-3.6-4.4-2.8-7.4 1.8.8 2.8 2.4 2.8 4.2 0-1.8 1-3.4 2.8-4.2.8 3-.2 5.5-2.8 7.4z" fill={ROSE} />
    <path d="M21 27c-3.8.3-6.2-1.2-7-3.8 2.4-.6 4.6.2 6 2M21 27c3.8.3 6.2-1.2 7-3.8-2.4-.6-4.6.2-6 2" fill={ROSE} />
  </Svg>
);

/** Lotus in bloom: booked, a small celebration. */
export const LotusIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M24 34c-4.2-3.4-5.8-8.2-4.2-14.5 3 1.6 4.2 4.6 4.2 8 0-3.4 1.2-6.4 4.2-8 1.6 6.3 0 11.1-4.2 14.5z" fill={ROSE} />
    <path d="M24 34c-6.8.6-11.5-2-13.5-6.8 4.2-1.2 8.3 0 10.8 3.2M24 34c6.8.6 11.5-2 13.5-6.8-4.2-1.2-8.3 0-10.8 3.2" fill={ROSE} />
    <path d="M10 38.5c4.6-1.8 9.2-1.8 14 0s9.4 1.8 14 0" stroke="#2445C8" />
    <path d="M14.5 13.5l1.4 1.4M33.5 13.5l-1.4 1.4M24 9v2" strokeWidth={1.6} />
  </Svg>
);

export const KHMER_ICONS = {
  TukTukIcon,
  SampeahIcon,
  MarketBasketIcon,
  NoodleBowlIcon,
  HelpBubbleIcon,
  PhoneChatIcon,
  BriefcaseIcon,
  FamilyHomeIcon,
  KhmerNotebookIcon,
  SproutCalendarIcon,
  LotusSearchIcon,
  LotusIcon,
};
