import type {ReactNode} from 'react';
import {SCRATCH_EMBED_MAP} from '../../data/externalScratchGames';
import {
  AMBER,
  AMBER_SOFT,
  BLUE,
  BLUE_SOFT,
  CORAL,
  CREAM,
  INK,
  KRAFT,
  KRAFT_DARK,
  SAGE,
  SAGE_SOFT,
  VIOLET,
  VIOLET_SOFT,
  SparkStar,
  renderBackdrop,
} from './bgSystem';

export function renderCustomExternalCover(gameId: string): ReactNode | null {
  const scratchEntry = SCRATCH_EMBED_MAP.get(gameId);
  if (scratchEntry) {
    const seed = scratchEntry.index + 301;
    const accent =
      scratchEntry.meta.category === 'phan-xa'
        ? CORAL
        : scratchEntry.meta.category === 'xep-hinh'
          ? BLUE
          : scratchEntry.meta.category === 'asmr'
            ? SAGE
            : VIOLET;
    return (
      <>
        {renderBackdrop(gameId, 'pastelPop', seed)}
        {/* Scratch coding block silhouette */}
        <g transform="translate(88, 62)">
          <path
            d="M0 12 C0 5, 5 0, 12 0 H42 L50 10 H74 L82 0 H172 C179 0, 184 5, 184 12 V54 C184 61, 179 66, 172 66 H82 L74 76 H50 L42 66 H12 C5 66, 0 61, 0 54 Z"
            fill={VIOLET}
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <rect x="18" y="20" width="94" height="24" rx="5" fill={CREAM} stroke={INK} strokeWidth="2" />
          <circle cx="148" cy="32" r="11" fill={accent} stroke={INK} strokeWidth="2" />
        </g>
        <g transform="translate(110, 134)">
          <path
            d="M0 10 C0 4, 4 0, 10 0 H30 L38 8 H58 L66 0 H130 C136 0, 140 4, 140 10 V42 C140 48, 136 52, 130 52 H10 C4 52, 0 48, 0 42 Z"
            fill={VIOLET_SOFT}
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <rect x="16" y="18" width="64" height="14" rx="4" fill={AMBER_SOFT} stroke={INK} strokeWidth="1.8" />
          <polygon points="104,16 120,25 104,34" fill={SAGE} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        </g>
        <SparkStar x={62} y={56} size={9} fill={AMBER} />
        <SparkStar x={300} y={178} size={8} fill={CORAL} />
      </>
    );
  }

  switch (gameId) {
    case 'ext-custom-bloxd-io':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', 951)}
          {/* Floating voxel sky island shadow */}
          <ellipse cx="180" cy="216" rx="108" ry="13" fill="#b9ced9" />
          {/* Isometric grass + dirt block cluster */}
          {[
            {x: 180, y: 158, top: SAGE_SOFT, left: KRAFT, right: KRAFT_DARK},
            {x: 142, y: 140, top: SAGE_SOFT, left: KRAFT, right: KRAFT_DARK},
            {x: 218, y: 140, top: SAGE_SOFT, left: KRAFT, right: KRAFT_DARK},
            {x: 180, y: 122, top: SAGE, left: SAGE, right: '#497358'},
            {x: 142, y: 104, top: BLUE_SOFT, left: BLUE, right: '#3d698f'},
            {x: 218, y: 104, top: AMBER_SOFT, left: AMBER, right: '#b8761c'},
          ].map((b, idx) => (
            <g key={idx} transform={`translate(${b.x}, ${b.y})`}>
              <polygon
                points="0,-20 36,-2 0,16 -36,-2"
                fill={b.top}
                stroke={INK}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <polygon
                points="-36,-2 0,16 0,50 -36,32"
                fill={b.left}
                stroke={INK}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <polygon
                points="36,-2 0,16 0,50 36,32"
                fill={b.right}
                stroke={INK}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            </g>
          ))}
          {/* Blocky hero avatar standing on center block */}
          <g transform="translate(180, 68)">
            {/* Body */}
            <rect x="-14" y="2" width="28" height="24" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            {/* Head */}
            <rect x="-16" y="-28" width="32" height="30" rx="5" fill={CREAM} stroke={INK} strokeWidth="2.5" />
            {/* Hair cap */}
            <path d="M-16 -18 H16 V-23 C16 -26, 13 -28, 10 -28 H-10 C-13 -28, -16 -26, -16 -23 Z" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.2" />
            {/* Eyes */}
            <rect x="-9" y="-12" width="5" height="6" rx="1.5" fill={INK} />
            <rect x="4" y="-12" width="5" height="6" rx="1.5" fill={INK} />
          </g>
          <SparkStar x={88} y={66} size={9} fill={AMBER} />
          <SparkStar x={274} y={72} size={8} fill={CORAL} />
        </>
      );

    default:
      return null;
  }
}
