import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'lucide-react';
import type { CatalogItem, GardenSeason, KluskaOutfit } from '../../types';
import { isBookCategory, isMovieCategory, isSeriesCategory } from '../../utils/formatters';
import { getNameAccusative } from '../../utils/formatters';

type PlantKind = 'rose' | 'peony' | 'lavender' | 'sunflower' | 'tulip' | 'citrus';
type PotStyle = 'terracotta' | 'azulejo' | 'clay' | 'urn';
type LanternKind = 'cinema' | 'globe' | 'pagoda' | 'star';

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getPlantKind(item: CatalogItem, idx: number): PlantKind {
  const g = (item.genre || '').toLowerCase();
  if ((item.pages && item.pages >= 520) || (item.isFavoriteOfYear && (item.pages ?? 0) >= 350)) return 'citrus';
  if (g.includes('fantasy') || g.includes('magi')) return idx % 2 === 0 ? 'rose' : 'peony';
  if (g.includes('dystop') || g.includes('klasyk')) return idx % 2 === 0 ? 'tulip' : 'citrus';
  if (g.includes('romans') || g.includes('obyczaj') || g.includes('piękna')) return idx % 2 === 0 ? 'peony' : 'rose';
  if (g.includes('history') || g.includes('fakt') || g.includes('biograf')) return 'sunflower';
  if (g.includes('tajem') || g.includes('krymin') || g.includes('sci-fi') || g.includes('thrill')) return 'lavender';
  const pool: PlantKind[] = ['rose', 'peony', 'lavender', 'sunflower', 'tulip', 'citrus'];
  return pool[hashString(item.id + item.title) % pool.length];
}

function getPotStyle(_item: CatalogItem, idx: number): PotStyle {
  const styles: PotStyle[] = ['azulejo', 'terracotta', 'urn', 'clay'];
  return styles[idx % styles.length];
}

function getLanternKind(item: CatalogItem, idx: number): LanternKind {
  if (isSeriesCategory(item.category)) return 'pagoda';
  if (isMovieCategory(item.category)) return idx % 2 === 0 ? 'cinema' : 'globe';
  return 'star';
}

function getFlowerColors(item: CatalogItem, kind: PlantKind): { main: string; light: string; deep: string } {
  const g = (item.genre || '').toLowerCase();
  if (kind === 'lavender') return { main: '#7B5EA7', light: '#B8A2D9', deep: '#4D3670' };
  if (kind === 'sunflower') return { main: '#E5A32E', light: '#F8D479', deep: '#B06E12' };
  if (g.includes('fantasy') || g.includes('magic')) return { main: '#9B1F37', light: '#D86377', deep: '#641022' };
  if (g.includes('dystop') || g.includes('obyczaj')) return { main: '#C2573C', light: '#E69076', deep: '#873320' };
  if (g.includes('historycz')) return { main: '#A8323F', light: '#DE7B84', deep: '#6F1A25' };
  if (g.includes('klasyk')) return { main: '#3D6E55', light: '#7EB094', deep: '#244634' };
  if (g.includes('romans')) return { main: '#CC4A66', light: '#F097A8', deep: '#8F2940' };
  if (g.includes('tajem') || g.includes('krymin')) return { main: '#385C84', light: '#7CA3CC', deep: '#203854' };
  if (kind === 'tulip') return { main: '#D4574A', light: '#F29D8F', deep: '#963026' };
  return { main: '#B8475B', light: '#E68FA0', deep: '#7A2535' };
}

interface SeasonPalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  horizon: string;
  archFill: string;
  archInner: string;
  archStroke: string;
  pilaster: string;
  azulejo: string;
  azulejoAccent: string;
  roof: string;
  roofShade: string;
  wash: string;
  floor: string;
  floorDeep: string;
  floorLine: string;
  floorStroke: string;
  bedTop: string;
  bedBottom: string;
  bedStroke: string;
  bedHighlight: string;
  garland: string;
  foliageDark: string;
  foliageMid: string;
  foliageLight: string;
  blossom: string;
  water: string;
  waterHighlight: string;
  stone: string;
  stoneShade: string;
  plaqueBg: string;
  plaqueBorder: string;
  labelMain: string;
  labelSub: string;
  particleColor: string;
}

function getPalette(season: GardenSeason, nightMode: boolean): SeasonPalette {
  if (nightMode) {
    return {
      skyTop: '#0F1020',
      skyMid: '#1C1832',
      skyBottom: '#2F2140',
      horizon: '#1B1528',
      archFill: '#241B30',
      archInner: '#342746',
      archStroke: '#CFA15A',
      pilaster: '#2C2138',
      azulejo: '#314563',
      azulejoAccent: '#CFA15A',
      roof: '#3C2324',
      roofShade: '#261517',
      wash: '#9B75B0',
      floor: season === 'winter' ? '#2A3342' : season === 'autumn' ? '#3B2721' : '#32242C',
      floorDeep: season === 'winter' ? '#1E2531' : '#23181E',
      floorLine: '#5A4449',
      floorStroke: '#6D4B3B',
      bedTop: season === 'autumn' ? '#4B3626' : season === 'winter' ? '#334052' : '#283D34',
      bedBottom: season === 'autumn' ? '#2E2017' : season === 'winter' ? '#202936' : '#192822',
      bedStroke: '#15201C',
      bedHighlight: season === 'autumn' ? '#7D5838' : season === 'winter' ? '#738AA6' : '#4C6F5C',
      garland: '#D8AD66',
      foliageDark: season === 'autumn' ? '#5B2E22' : '#1E342A',
      foliageMid: season === 'autumn' ? '#7E3F24' : '#2D4F3E',
      foliageLight: season === 'autumn' ? '#A85F30' : '#456D56',
      blossom: season === 'winter' ? '#CBD8E6' : season === 'autumn' ? '#D67C42' : '#E58FA5',
      water: season === 'winter' ? '#7EA1BF' : '#3E6B89',
      waterHighlight: '#BBD8EC',
      stone: '#524952',
      stoneShade: '#352E36',
      plaqueBg: 'rgba(20, 14, 24, 0.84)',
      plaqueBorder: 'rgba(216, 173, 102, 0.45)',
      labelMain: '#F8EFE4',
      labelSub: '#D7C5B5',
      particleColor:
        season === 'winter'
          ? '#E8F0FA'
          : season === 'autumn'
            ? '#DF844D'
            : season === 'spring'
              ? '#F3B4C2'
              : '#FFE38A',
    };
  }

  switch (season) {
    case 'summer':
      return {
        skyTop: '#FCEFD6',
        skyMid: '#FFF6E3',
        skyBottom: '#F1D9B5',
        horizon: '#DCC19C',
        archFill: '#E8CFB0',
        archInner: '#FAF0DE',
        archStroke: '#B8842E',
        pilaster: '#EEDCC4',
        azulejo: '#2F5C7E',
        azulejoAccent: '#D19A45',
        roof: '#B55238',
        roofShade: '#883A26',
        wash: '#FFE6A3',
        floor: '#DDA97D',
        floorDeep: '#C68C60',
        floorLine: '#B47C55',
        floorStroke: '#935434',
        bedTop: '#4A734E',
        bedBottom: '#2F4D33',
        bedStroke: '#243C27',
        bedHighlight: '#729A6F',
        garland: '#69432F',
        foliageDark: '#2E5434',
        foliageMid: '#447247',
        foliageLight: '#6A9A61',
        blossom: '#E04D6B',
        water: '#4F9BB5',
        waterHighlight: '#DFF4FA',
        stone: '#EFE2CE',
        stoneShade: '#CDB89B',
        plaqueBg: 'rgba(255, 251, 244, 0.9)',
        plaqueBorder: 'rgba(184, 132, 46, 0.4)',
        labelMain: '#2B1C18',
        labelSub: '#6B4E42',
        particleColor: '#FFD666',
      };
    case 'autumn':
      return {
        skyTop: '#F3DFCF',
        skyMid: '#F9EBDD',
        skyBottom: '#E6C6AE',
        horizon: '#CFA98E',
        archFill: '#DBBAA2',
        archInner: '#F3E1D2',
        archStroke: '#A66A34',
        pilaster: '#E8CEB8',
        azulejo: '#3E5363',
        azulejoAccent: '#C7823B',
        roof: '#9D462E',
        roofShade: '#702F1E',
        wash: '#F7C696',
        floor: '#CA936C',
        floorDeep: '#B07651',
        floorLine: '#9E6848',
        floorStroke: '#7A3E28',
        bedTop: '#7D5436',
        bedBottom: '#553722',
        bedStroke: '#3D2618',
        bedHighlight: '#AA7247',
        garland: '#583424',
        foliageDark: '#6A301F',
        foliageMid: '#994726',
        foliageLight: '#D07D38',
        blossom: '#C84E2C',
        water: '#5D8699',
        waterHighlight: '#E3F0F5',
        stone: '#E8D5C3',
        stoneShade: '#C4AA92',
        plaqueBg: 'rgba(255, 248, 240, 0.9)',
        plaqueBorder: 'rgba(166, 106, 52, 0.42)',
        labelMain: '#2B1C18',
        labelSub: '#654438',
        particleColor: '#C85A32',
      };
    case 'winter':
      return {
        skyTop: '#DDE7F0',
        skyMid: '#EDF3F8',
        skyBottom: '#D6E2EC',
        horizon: '#BAC9D6',
        archFill: '#CDD9E3',
        archInner: '#EDF2F6',
        archStroke: '#7E90A0',
        pilaster: '#DFCFCF',
        azulejo: '#44627D',
        azulejoAccent: '#8EA2B5',
        roof: '#6E7F8F',
        roofShade: '#50606F',
        wash: '#FFFFFF',
        floor: '#C9D2DB',
        floorDeep: '#B1BDC9',
        floorLine: '#99A6B2',
        floorStroke: '#73818F',
        bedTop: '#6A808D',
        bedBottom: '#4A5D68',
        bedStroke: '#35434C',
        bedHighlight: '#E6EEF5',
        garland: '#4E5861',
        foliageDark: '#2F4649',
        foliageMid: '#466264',
        foliageLight: '#DDE8F0',
        blossom: '#F1F6FA',
        water: '#9CBFD4',
        waterHighlight: '#FFFFFF',
        stone: '#E5ECF2',
        stoneShade: '#B6C3CE',
        plaqueBg: 'rgba(248, 251, 254, 0.9)',
        plaqueBorder: 'rgba(126, 144, 160, 0.42)',
        labelMain: '#1E272E',
        labelSub: '#4D5C69',
        particleColor: '#FFFFFF',
      };
    case 'spring':
    default:
      return {
        skyTop: '#F3EDE3',
        skyMid: '#FDF8F0',
        skyBottom: '#EEDFCF',
        horizon: '#DAC7B2',
        archFill: '#E6D4BE',
        archInner: '#F7EFE3',
        archStroke: '#B88D48',
        pilaster: '#EFE3D3',
        azulejo: '#345D7B',
        azulejoAccent: '#C99646',
        roof: '#B65B40',
        roofShade: '#883F2B',
        wash: '#FFF5E0',
        floor: '#D5AE90',
        floorDeep: '#BF9272',
        floorLine: '#B4886A',
        floorStroke: '#965A3E',
        bedTop: '#4A6E52',
        bedBottom: '#314C37',
        bedStroke: '#263D2B',
        bedHighlight: '#6B9171',
        garland: '#654232',
        foliageDark: '#2B4B36',
        foliageMid: '#426D4E',
        foliageLight: '#6A9472',
        blossom: '#E48BA4',
        water: '#5399B2',
        waterHighlight: '#E3F5FA',
        stone: '#EFE5D6',
        stoneShade: '#CBB8A2',
        plaqueBg: 'rgba(255, 251, 246, 0.9)',
        plaqueBorder: 'rgba(184, 141, 72, 0.42)',
        labelMain: '#2B1D1A',
        labelSub: '#6B4F43',
        particleColor: '#E99EB0',
      };
  }
}

const PARTICLES = [
  { x: 75, dur: 11.2, delay: 0, size: 6.2 },
  { x: 185, dur: 13.8, delay: 2.3, size: 5.2 },
  { x: 315, dur: 10.6, delay: 1.1, size: 6.6 },
  { x: 455, dur: 12.9, delay: 3.4, size: 5.4 },
  { x: 605, dur: 9.9, delay: 0.7, size: 6.0 },
  { x: 745, dur: 13.2, delay: 2.8, size: 5.0 },
  { x: 895, dur: 11.5, delay: 4.1, size: 6.4 },
  { x: 1020, dur: 12.4, delay: 1.7, size: 5.6 },
  { x: 1135, dur: 10.8, delay: 3.2, size: 5.8 },
];

const STARS = [
  { x: 58, y: 42, r: 1.8, dur: 3.2, delay: 0.2 },
  { x: 148, y: 26, r: 1.4, dur: 4.1, delay: 1.1 },
  { x: 242, y: 54, r: 2.0, dur: 3.7, delay: 0.5 },
  { x: 348, y: 34, r: 1.5, dur: 4.5, delay: 1.8 },
  { x: 455, y: 24, r: 1.9, dur: 3.3, delay: 0.9 },
  { x: 560, y: 46, r: 1.5, dur: 4.3, delay: 2.2 },
  { x: 668, y: 28, r: 2.1, dur: 3.5, delay: 0.4 },
  { x: 772, y: 52, r: 1.4, dur: 4.8, delay: 1.5 },
  { x: 874, y: 30, r: 1.8, dur: 3.9, delay: 0.7 },
  { x: 965, y: 48, r: 1.5, dur: 4.2, delay: 2.5 },
  { x: 1152, y: 38, r: 1.7, dur: 3.6, delay: 1.3 },
];

const FIREFLIES = [
  { x: 140, y: 285, dur: 4.2, delay: 0.3 },
  { x: 300, y: 240, dur: 5.1, delay: 1.4 },
  { x: 465, y: 310, dur: 4.6, delay: 0.8 },
  { x: 605, y: 255, dur: 5.4, delay: 2.1 },
  { x: 755, y: 295, dur: 4.3, delay: 1.1 },
  { x: 905, y: 245, dur: 4.9, delay: 0.5 },
  { x: 1055, y: 282, dur: 5.2, delay: 1.9 },
];

function PlanterPot({ style }: { style: PotStyle }) {
  if (style === 'azulejo') {
    return (
      <g>
        <path d="M-24 0h48l-6 29h-36z" fill="#F2E8D8" stroke="#345D7B" strokeWidth="1.8" />
        <path d="M-22.5 8h45v12h-45z" fill="#345D7B" opacity="0.92" />
        {[-12, 0, 12].map((dx) => (
          <path key={dx} d={`M${dx} 10l4 4-4 4-4-4z`} fill="#E8C78E" />
        ))}
        <rect x="-27" y="-8" width="54" height="9" rx="3" fill="#FAF2E4" stroke="#345D7B" strokeWidth="1.6" />
        <rect x="-18" y="29" width="36" height="4" rx="2" fill="#28485F" />
      </g>
    );
  }
  if (style === 'urn') {
    return (
      <g>
        <path d="M-12 22h24l3 9h-30z" fill="#E3D6C3" stroke="#968167" strokeWidth="1.5" />
        <path d="M-25 -2 C-25 14 -16 22 0 22 C16 22 25 14 25 -2 Z" fill="#EFE6D8" stroke="#968167" strokeWidth="1.6" />
        <path d="M-18 5h36" stroke="#C69C54" strokeWidth="1.5" strokeDasharray="3 3" />
        <ellipse cx="0" cy="-2" rx="26" ry="5" fill="#DFD1BC" stroke="#968167" strokeWidth="1.4" />
      </g>
    );
  }
  if (style === 'clay') {
    return (
      <g>
        <path d="M-22 0h44l-5 28h-34z" fill="#A8523A" stroke="#6E301F" strokeWidth="1.6" />
        <path d="M-20 11h40" stroke="#D8926E" strokeWidth="2.5" opacity="0.7" />
        <path d="M-20 16h40" stroke="#6E301F" strokeWidth="1.2" opacity="0.45" />
        <rect x="-26" y="-8" width="52" height="9" rx="3" fill="#C4684D" stroke="#6E301F" strokeWidth="1.4" />
      </g>
    );
  }
  // terracotta fluted
  return (
    <g>
      <path d="M-23 0h46l-7 29h-32z" fill="#BC583C" stroke="#75311E" strokeWidth="1.7" />
      {[-12, -4, 4, 12].map((dx) => (
        <line key={dx} x1={dx} y1="1" x2={dx * 0.72} y2="27" stroke="#8C3923" strokeWidth="1.2" opacity="0.45" />
      ))}
      <rect x="-27" y="-8" width="54" height="9" rx="3.5" fill="#D27051" stroke="#75311E" strokeWidth="1.4" />
    </g>
  );
}

function PlantBlossom({
  kind,
  colors,
  stemH,
  idx,
}: {
  kind: PlantKind;
  colors: { main: string; light: string; deep: string };
  stemH: number;
  idx: number;
}) {
  const lean = idx % 2 === 0 ? -1 : 1;

  if (kind === 'citrus') {
    const canopyY = -stemH * 0.92;
    return (
      <g>
        <path
          d={`M0 -7 Q ${lean * 6} ${-stemH * 0.5} 0 ${canopyY + 18}`}
          stroke="#6A452C"
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
        />
        <g transform={`translate(0 ${canopyY})`}>
          <ellipse cx="-24" cy="6" rx="22" ry="18" fill="#2E5438" />
          <ellipse cx="24" cy="6" rx="22" ry="18" fill="#325A3C" />
          <ellipse cx="0" cy="-12" rx="30" ry="24" fill="#3E6E47" />
          <ellipse cx="-14" cy="-14" rx="18" ry="15" fill="#508358" opacity="0.88" />
          <ellipse cx="14" cy="-2" rx="16" ry="13" fill="#5B8F62" opacity="0.8" />
          {[
            { x: -18, y: 2 },
            { x: 16, y: -6 },
            { x: -4, y: -18 },
            { x: 18, y: 12 },
            { x: -10, y: 13 },
          ].map((o, i) => (
            <g key={i}>
              <circle cx={o.x} cy={o.y} r="6.2" fill="#E8842A" stroke="#B25614" strokeWidth="1" />
              <circle cx={o.x - 1.8} cy={o.y - 1.8} r="1.8" fill="#FFC576" opacity="0.85" />
            </g>
          ))}
          {[-20, 4, 22].map((bx, i) => (
            <circle key={i} cx={bx} cy={-16 + i * 7} r="2.6" fill="#FFF7E6" />
          ))}
        </g>
      </g>
    );
  }

  if (kind === 'lavender') {
    const stalks = [
      { dx: -16, h: stemH * 0.88, bend: -12 },
      { dx: 0, h: stemH * 1.04, bend: 4 },
      { dx: 16, h: stemH * 0.9, bend: 14 },
    ];
    return (
      <g>
        {stalks.map((st, sIdx) => (
          <g key={sIdx}>
            <path
              d={`M${st.dx * 0.28} -7 Q ${st.dx * 0.7 + st.bend * 0.4} ${-st.h * 0.55} ${st.dx + st.bend * 0.35} ${-st.h}`}
              stroke="#46694E"
              strokeWidth="2.8"
              fill="none"
              strokeLinecap="round"
            />
            {[0, 1, 2, 3, 4, 5].map((tier) => {
              const ty = -st.h + tier * 7.5;
              const tx = st.dx + st.bend * 0.35 - tier * (st.bend * 0.035);
              return (
                <g key={tier} transform={`translate(${tx} ${ty})`}>
                  <ellipse cx="-4.2" cy="0" rx="4.2" ry="3.2" fill={tier % 2 === 0 ? colors.main : colors.light} />
                  <ellipse cx="4.2" cy="0" rx="4.2" ry="3.2" fill={tier % 2 === 0 ? colors.light : colors.main} />
                  <circle cx="0" cy="-2" r="2.8" fill={colors.deep} opacity="0.7" />
                </g>
              );
            })}
          </g>
        ))}
        <ellipse cx="-14" cy={-stemH * 0.24} rx="12" ry="4" transform={`rotate(-48 -14 ${-stemH * 0.24})`} fill="#597B61" />
        <ellipse cx="14" cy={-stemH * 0.24} rx="12" ry="4" transform={`rotate(48 14 ${-stemH * 0.24})`} fill="#4E6F56" />
      </g>
    );
  }

  if (kind === 'sunflower') {
    return (
      <g>
        <path
          d={`M0 -7 Q ${lean * 11} ${-stemH * 0.5} 0 ${-stemH}`}
          stroke="#3E613D"
          strokeWidth="5.2"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse cx="-18" cy={-stemH * 0.42} rx="18" ry="8" transform={`rotate(-26 -18 ${-stemH * 0.42})`} fill="#4A7346" />
        <ellipse cx="18" cy={-stemH * 0.54} rx="18" ry="8" transform={`rotate(24 18 ${-stemH * 0.54})`} fill="#5D8756" />
        <g transform={`translate(0 ${-stemH})`}>
          {Array.from({ length: 12 }, (_, i) => i * 30).map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-20"
              rx="6.2"
              ry="13"
              transform={`rotate(${deg})`}
              fill={deg % 60 === 0 ? colors.main : colors.light}
              stroke="#A36810"
              strokeWidth="0.6"
            />
          ))}
          <circle cx="0" cy="0" r="12.5" fill="#4A2E1A" stroke="#2D1B0F" strokeWidth="1" />
          <circle cx="0" cy="0" r="8.5" fill="#634024" strokeDasharray="2 3" stroke="#E0B15A" strokeWidth="1.2" />
        </g>
      </g>
    );
  }

  if (kind === 'tulip') {
    const cups = [
      { dx: -16, dy: -stemH * 0.88, rot: -14 },
      { dx: 12, dy: -stemH, rot: 10 },
    ];
    return (
      <g>
        {cups.map((c, cIdx) => (
          <g key={cIdx}>
            <path
              d={`M${cIdx === 0 ? -4 : 4} -7 Q ${c.dx * 0.4} ${c.dy * 0.5} ${c.dx} ${c.dy}`}
              stroke="#3B6144"
              strokeWidth="3.8"
              fill="none"
              strokeLinecap="round"
            />
            <g transform={`translate(${c.dx} ${c.dy}) rotate(${c.rot})`}>
              <path d="M-12 0 C-14 -16 -6 -28 0 -22 C6 -28 14 -16 12 0 C8 7 -8 7 -12 0Z" fill={colors.main} stroke={colors.deep} strokeWidth="0.9" />
              <path d="M-6 2 C-8 -12 -2 -26 0 -28 C2 -26 8 -12 6 2 C3 6 -3 6 -6 2Z" fill={colors.light} opacity="0.9" />
            </g>
          </g>
        ))}
        <path d={`M-4 -7 Q -26 ${-stemH * 0.36} -22 ${-stemH * 0.58} Q -8 ${-stemH * 0.35} 0 -7`} fill="#497050" />
        <path d={`M4 -7 Q 26 ${-stemH * 0.42} 22 ${-stemH * 0.65} Q 8 ${-stemH * 0.38} 0 -7`} fill="#5D8463" />
      </g>
    );
  }

  if (kind === 'peony') {
    return (
      <g>
        <path
          d={`M0 -7 Q ${lean * 10} ${-stemH * 0.5} 0 ${-stemH}`}
          stroke="#35553E"
          strokeWidth="4.2"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse cx="-16" cy={-stemH * 0.4} rx="15" ry="6.5" transform={`rotate(-30 -16 ${-stemH * 0.4})`} fill="#496F52" />
        <ellipse cx="16" cy={-stemH * 0.56} rx="15" ry="6.5" transform={`rotate(28 16 ${-stemH * 0.56})`} fill="#5B8263" />
        <g transform={`translate(0 ${-stemH})`}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-14"
              rx="12"
              ry="13"
              transform={`rotate(${deg})`}
              fill={colors.main}
              stroke="#FFF7F0"
              strokeWidth="0.6"
            />
          ))}
          {[22, 94, 166, 238, 310].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-7.5"
              rx="9"
              ry="9"
              transform={`rotate(${deg})`}
              fill={colors.light}
              opacity="0.95"
            />
          ))}
          <circle cx="0" cy="0" r="6" fill="#F2CE7E" />
        </g>
      </g>
    );
  }

  // Default: lush Andalusian rose
  return (
    <g>
      <path
        d={`M0 -7 Q ${lean * 11} ${-stemH * 0.5} 0 ${-stemH}`}
        stroke="#314E3A"
        strokeWidth="4.2"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="-16" cy={-stemH * 0.42} rx="15" ry="6.2" transform={`rotate(-30 -16 ${-stemH * 0.42})`} fill="#44684D" />
      <ellipse cx="16" cy={-stemH * 0.58} rx="15" ry="6.2" transform={`rotate(28 16 ${-stemH * 0.58})`} fill="#5A8062" />
      {/* Secondary bud */}
      <g transform={`translate(${lean * 20} ${-stemH * 0.72}) rotate(${lean * 28})`}>
        <ellipse cx="0" cy="-7" rx="5.5" ry="8" fill={colors.main} />
        <path d="M-5 0 Q 0 6 5 0" fill="#3C5E44" />
      </g>
      <g transform={`translate(0 ${-stemH})`}>
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-13"
            rx="11"
            ry="15"
            transform={`rotate(${deg})`}
            fill={colors.main}
            fillOpacity="0.95"
            stroke="#FFF7EF"
            strokeWidth="0.7"
          />
        ))}
        {[30, 102, 174, 246, 318].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-6.5"
            rx="7.5"
            ry="9.5"
            transform={`rotate(${deg})`}
            fill={colors.light}
            opacity="0.92"
          />
        ))}
        <circle cx="0" cy="0" r="6.5" fill="#F0C97D" stroke={colors.deep} strokeWidth="0.8" />
      </g>
    </g>
  );
}

function LanternGlyph({
  kind,
  isPearl,
}: {
  kind: LanternKind;
  isPearl: boolean;
}) {
  if (kind === 'pagoda') {
    return (
      <g>
        <path d="M-16 48V28a16 16 0 0 1 32 0v20z" fill={isPearl ? '#F1DCFF' : '#D8B4FE'} stroke={isPearl ? '#A67B35' : '#4C3366'} strokeWidth="2.1" />
        <path d="M-19 48h38M-12 20h24M0 12V7" stroke={isPearl ? '#A67B35' : '#4C3366'} strokeWidth="2" strokeLinecap="round" />
        <rect x="-7" y="29" width="14" height="10" rx="2" fill="none" stroke="#4C3366" strokeWidth="1.5" />
        <path d="M-4 43h8" stroke="#4C3366" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M0 48v8" stroke="#A67B35" strokeWidth="1.6" />
        <circle cx="0" cy="57" r="2.6" fill="#C69C54" />
      </g>
    );
  }
  if (kind === 'globe') {
    return (
      <g>
        <path d="M-13 18h26l-4-6h-18z" fill="#654232" stroke="#3F261A" strokeWidth="1.4" />
        <circle cx="0" cy="34" r="17" fill={isPearl ? '#FFE8AA' : '#FAD28C'} stroke={isPearl ? '#A67B35' : '#734B36'} strokeWidth="2.1" />
        <ellipse cx="0" cy="34" rx="8.5" ry="17" fill="none" stroke="#8E5F3E" strokeWidth="1.1" opacity="0.6" />
        <ellipse cx="-5" cy="28" rx="4.5" ry="6" fill="#FFF9E8" opacity="0.65" transform="rotate(-18 -5 28)" />
        <circle cx="0" cy="35" r="4" fill="#B84B32" />
        <path d="M0 51v7" stroke="#A67B35" strokeWidth="1.6" />
        <path d="M-3 59l3-3 3 3-3 3z" fill="#A67B35" />
      </g>
    );
  }
  if (kind === 'star') {
    return (
      <g>
        <polygon
          points="0,12 5,25 18,21 10,33 19,43 6,42 0,55 -6,42 -19,43 -10,33 -18,21 -5,25"
          fill={isPearl ? '#FFE4A3' : '#F4BE6A'}
          stroke={isPearl ? '#A67B35' : '#654232'}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <polygon
          points="0,20 4,29 12,33 4,37 0,46 -4,37 -12,33 -4,29"
          fill="#D95E2E"
          opacity="0.88"
        />
        <circle cx="0" cy="33" r="4.5" fill="#FFF5D6" />
        <path d="M0 55v6" stroke="#654232" strokeWidth="1.6" />
      </g>
    );
  }
  // cinema brass lantern
  return (
    <g>
      <path d="M-12 15h24l-5-5h-14z" fill="#5A3929" />
      <rect
        x="-16"
        y="15"
        width="32"
        height="34"
        rx="6"
        fill={isPearl ? '#FFE3A3' : '#F6CC82'}
        stroke={isPearl ? '#A67B35' : '#654232'}
        strokeWidth="2.1"
      />
      <path d="M-19 15h38M-17 49h34" stroke="#5A3929" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="0" cy="32" r="8" fill="none" stroke="#841C31" strokeWidth="1.6" />
      <polygon points="-2.5,27.5 -2.5,36.5 5,32" fill="#841C31" />
      <path d="M0 49v8" stroke="#A67B35" strokeWidth="1.8" />
      <circle cx="0" cy="58" r="2.8" fill="#841C31" />
    </g>
  );
}

function CourtyardCypress({ x, y, scale = 1, p }: { x: number; y: number; scale?: number; p: SeasonPalette }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-16 0h32l-5 24h-22z" fill="#B65D41" stroke="#6E301F" strokeWidth="1.5" />
      <rect x="-19" y="-6" width="38" height="7" rx="2.5" fill="#CF7659" />
      <path
        d="M0 -132 C16 -108 24 -64 18 -20 C14 -6 -14 -6 -18 -20 C-24 -64 -16 -108 0 -132 Z"
        fill={p.foliageDark}
      />
      <path
        d="M-2 -124 C9 -98 12 -58 8 -22 C4 -12 -6 -12 -10 -22 C-14 -58 -10 -98 -2 -124 Z"
        fill={p.foliageMid}
        opacity="0.88"
      />
      <ellipse cx="-6" cy="-78" rx="4" ry="18" fill={p.foliageLight} opacity="0.45" />
    </g>
  );
}

function ArchVineGarland({ cx, p, season }: { cx: number; p: SeasonPalette; season: GardenSeason }) {
  const leafSpots = [
    { x: cx - 118, y: 196 },
    { x: cx - 112, y: 158 },
    { x: cx - 88, y: 124 },
    { x: cx - 50, y: 102 },
    { x: cx, y: 95 },
    { x: cx + 52, y: 102 },
    { x: cx + 90, y: 126 },
    { x: cx + 112, y: 160 },
    { x: cx + 118, y: 198 },
  ];
  return (
    <g opacity="0.92">
      <path
        d={`M${cx - 120} 206 Q ${cx - 108} 102 ${cx} 96 Q ${cx + 108} 102 ${cx + 120} 206`}
        fill="none"
        stroke={p.foliageDark}
        strokeWidth="3.2"
      />
      {leafSpots.map((pt, i) => (
        <g key={i} transform={`translate(${pt.x} ${pt.y})`}>
          <ellipse cx="-6" cy="0" rx="8" ry="4.5" transform={`rotate(${i * 38})`} fill={i % 2 === 0 ? p.foliageMid : p.foliageDark} />
          <ellipse cx="6" cy="2" rx="7" ry="4" transform={`rotate(${-i * 34})`} fill={p.foliageLight} opacity="0.82" />
          {season !== 'winter' || i % 2 === 0 ? (
            <circle cx={(i % 3) * 4 - 4} cy={i % 2 === 0 ? -4 : 5} r={season === 'winter' ? 3.5 : 4.6} fill={p.blossom} />
          ) : null}
        </g>
      ))}
    </g>
  );
}

function KluskaOutfitAccent({ outfit, sleeping }: { outfit: KluskaOutfit; sleeping: boolean }) {
  if (outfit === 'reading' && !sleeping) {
    return (
      <g fill="none" stroke="#6E4E1F" strokeWidth="1.2">
        <circle cx="15" cy="-16" r="3.2" />
        <circle cx="22.5" cy="-16" r="3.2" />
        <line x1="18.2" y1="-16" x2="19.3" y2="-16" />
      </g>
    );
  }
  if (outfit === 'gaming') {
    return (
      <g>
        <path d={sleeping ? 'M-6 -14 Q 0 -22 8 -14' : 'M11 -22 Q 17 -29 22 -22'} fill="none" stroke="#3E323A" strokeWidth="2.1" strokeLinecap="round" />
        <circle cx={sleeping ? -6 : 11} cy={sleeping ? -14 : -21} r="2.8" fill="#841C31" />
        <circle cx={sleeping ? 8 : 22} cy={sleeping ? -14 : -21} r="2.8" fill="#841C31" />
      </g>
    );
  }
  if (outfit === 'cheering') {
    return (
      <path
        d={sleeping ? 'M-1 -6 L 6 -2 L 10 -7 Z' : 'M6 -7 L 16 -2 L 13 -9 Z'}
        fill="#E0A83E"
        stroke="#8F5E15"
        strokeWidth="0.9"
      />
    );
  }
  if (outfit === 'sleeping') {
    return (
      <path
        d={sleeping ? 'M-3 -5 Q 5 -2 12 -6' : 'M6 -7 Q 13 -4 19 -8'}
        fill="none"
        stroke="#841C31"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    );
  }
  // Default: flamenco crimson rose behind ear
  return (
    <g transform={sleeping ? 'translate(-6 -16)' : 'translate(10 -24)'}>
      <circle cx="0" cy="0" r="3.5" fill="#A61D36" />
      <circle cx="-1" cy="-0.8" r="1.7" fill="#E05B73" />
      <circle cx="2.5" cy="1.8" r="1.4" fill="#3D6E49" />
    </g>
  );
}

function PetHearts({ burstKey, x, y }: { burstKey: number; x: number; y: number }) {
  if (burstKey === 0) return null;
  return (
    <g key={burstKey} transform={`translate(${x} ${y})`} pointerEvents="none" aria-hidden="true">
      <path
        d="M0 0 C -5 -5 -10 -1 -10 4 C -10 9 -4 13 0 17 C 4 13 10 9 10 4 C 10 -1 5 -5 0 0 Z"
        transform="translate(-4 -6) scale(0.72)"
        fill="#D13B55"
        className="kluska-heart"
      />
      <path
        d="M0 0 C -5 -5 -10 -1 -10 4 C -10 9 -4 13 0 17 C 4 13 10 9 10 4 C 10 -1 5 -5 0 0 Z"
        transform="translate(10 0) scale(0.52)"
        fill="#E8A94E"
        className="kluska-heart"
        style={{ '--h-delay': '0.16s' } as React.CSSProperties}
      />
    </g>
  );
}

export function BloomingGarden({
  items,
  onSelectItem,
  compact = false,
  season = 'spring',
  nightMode = false,
  kluskaName = 'Kluska',
  kluskaOutfit = 'flamenco',
}: {
  items: CatalogItem[];
  onSelectItem?: (item: CatalogItem) => void;
  compact?: boolean;
  season?: GardenSeason;
  nightMode?: boolean;
  kluskaName?: string;
  kluskaOutfit?: KluskaOutfit;
}) {
  const [petting, setPetting] = useState(false);
  const [petBurstKey, setPetBurstKey] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const petTimerRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const fullscreenScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (petTimerRef.current !== null) window.clearTimeout(petTimerRef.current);
    };
  }, []);

  // Center the panoramic courtyard on narrow mobile screens so both main plants and the fountain frame cleanly
  useEffect(() => {
    if (compact) return;
    const centerEl = (el: HTMLDivElement | null) => {
      if (el && el.scrollWidth > el.clientWidth + 4) {
        el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      }
    };
    const centerAll = () => {
      centerEl(expanded ? fullscreenScrollRef.current : scrollContainerRef.current);
    };
    centerAll();
    window.addEventListener('resize', centerAll);
    return () => window.removeEventListener('resize', centerAll);
  }, [compact, expanded]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  const handlePetKluska = () => {
    setPetting(true);
    setPetBurstKey((prev) => prev + 1);
    if (petTimerRef.current !== null) window.clearTimeout(petTimerRef.current);
    petTimerRef.current = window.setTimeout(() => {
      setPetting(false);
      petTimerRef.current = null;
    }, 1850);
  };

  const completed = items.filter((i) => i.status === 'completed');
  const books = completed.filter((i) => isBookCategory(i.category));
  const hanging = completed.filter((i) => !isBookCategory(i.category));
  const p = getPalette(season, nightMode);
  const gradSuffix = `${season}_${nightMode ? 'n' : 'd'}`;
  const isKluskaSleeping = nightMode || season === 'winter';
  const kluskaAcc = getNameAccusative(kluskaName);

  const renderSvg = (inFullscreen: boolean) => (
      <svg
        viewBox="0 0 1200 540"
        className={
          inFullscreen
            ? 'block h-full min-w-[710px] max-w-none shrink-0 sm:min-w-0 sm:w-full'
            : compact
              ? 'block h-full w-full'
              : 'block h-full min-w-[573px] max-w-none shrink-0 sm:min-w-0 sm:w-full'
        }
        preserveAspectRatio="xMidYMid meet"
        shapeRendering="geometricPrecision"
        role="img"
        aria-label="Okazałe andaluzyjskie patio z różnymi gatunkami roślin książek, fontanną i lampionami filmów, seriali oraz gier"
      >
        <defs>
          <linearGradient id={`skyGrad_${gradSuffix}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.skyTop} />
            <stop offset="56%" stopColor={p.skyMid} />
            <stop offset="100%" stopColor={p.skyBottom} />
          </linearGradient>
          <radialGradient id={`sunWash_${gradSuffix}`} cx="50%" cy="18%" r="65%">
            <stop offset="0%" stopColor={p.wash} stopOpacity={nightMode ? '0.26' : '0.84'} />
            <stop offset="100%" stopColor={p.wash} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`lanternGlowGrad_${gradSuffix}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE196" stopOpacity={nightMode ? '0.96' : '0.85'} />
            <stop offset="100%" stopColor="#FFE196" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`seriesGlowGrad_${gradSuffix}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#DBBCFF" stopOpacity={nightMode ? '0.94' : '0.68'} />
            <stop offset="100%" stopColor="#DBBCFF" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`bedGrad_${gradSuffix}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.bedTop} />
            <stop offset="100%" stopColor={p.bedBottom} />
          </linearGradient>
          <linearGradient id={`floorGrad_${gradSuffix}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.floor} />
            <stop offset="100%" stopColor={p.floorDeep} />
          </linearGradient>
          <mask id={`moonMask_${gradSuffix}`}>
            <rect x="1020" y="26" width="100" height="100" fill="white" />
            <circle cx="1084" cy="64" r="24" fill="black" />
          </mask>
        </defs>

        {/* Sky */}
        <rect x="-400" y="0" width="2000" height="366" fill={`url(#skyGrad_${gradSuffix})`} />
        <rect x="-400" y="0" width="2000" height="366" fill={`url(#sunWash_${gradSuffix})`} />

        {/* Daytime sunbeams */}
        {!nightMode && (
          <g opacity={season === 'winter' ? '0.16' : '0.26'} aria-hidden="true">
            <polygon points="160,0 320,0 620,380 390,380" fill={p.wash} />
            <polygon points="620,0 790,0 1080,380 860,380" fill={p.wash} />
          </g>
        )}

        {/* Night mode moon, halo & twinkling stars */}
        {nightMode && (
          <g aria-hidden="true">
            <circle cx="1070" cy="74" r="56" fill={`url(#lanternGlowGrad_${gradSuffix})`} opacity="0.24" />
            <circle
              cx="1070"
              cy="74"
              r="28"
              fill="#FFF4D1"
              opacity="0.96"
              mask={`url(#moonMask_${gradSuffix})`}
            />
            {STARS.map((st, idx) => (
              <circle
                key={idx}
                cx={st.x}
                cy={st.y}
                r={st.r}
                fill="#FFF8DF"
                className="garden-star"
                style={{ '--p-dur': `${st.dur}s`, '--p-delay': `${st.delay}s` } as React.CSSProperties}
              />
            ))}
            {[
              { x: 204, y: 42 },
              { x: 722, y: 40 },
              { x: 938, y: 58 },
            ].map((sp, i) => (
              <path
                key={i}
                d={`M${sp.x} ${sp.y - 7}l1.8 5.2 5.2 1.8-5.2 1.8-1.8 5.2-1.8-5.2-5.2-1.8 5.2-1.8z`}
                fill="#FFF7D8"
                className="garden-star"
                style={{ '--p-dur': `${3.8 + i * 0.6}s`, '--p-delay': `${i * 0.9}s` } as React.CSSProperties}
              />
            ))}
          </g>
        )}

        {/* Distant Moorish horizon silhouettes */}
        <g fill={p.horizon} opacity={nightMode ? '0.42' : '0.32'} aria-hidden="true">
          <path d="M-200 362v-68h110v-18q30-42 60 0v18h80v-24h26v-36l14-24 14 24v36h22v24h140v-18q42-50 84 0v18h140v-28q32-38 64 0v28h140v-22h42v-34q22-26 44 0v34h160v68z" />
        </g>

        {/* Terracotta cornice eaves along upper courtyard wall */}
        <rect x="-400" y="0" width="2000" height="14" fill={p.roofShade} />
        <g fill={p.roof} opacity="0.9">
          {Array.from({ length: 42 }, (_, i) => -400 + i * 48).map((tx) => (
            <path key={tx} d={`M${tx} 0h46v14q-23 12-46 0z`} stroke={p.roofShade} strokeWidth="0.9" />
          ))}
        </g>

        {/* Three ornate Andalusian arches with pilasters & azulejo spandrels */}
        {[240, 600, 960].map((cx) => (
          <g key={cx}>
            <path
              d={`M${cx - 126} 364V202a126 126 0 0 1 252 0v162`}
              fill={p.archFill}
              stroke={p.archStroke}
              strokeWidth="2.4"
            />
            <path
              d={`M${cx - 102} 364V206a102 102 0 0 1 204 0v158`}
              fill={p.archInner}
              opacity={nightMode ? '0.46' : '0.82'}
            />
            {/* Pilaster caps & stone plinths */}
            {[-126, 126].map((dx) => (
              <g key={dx}>
                <rect x={cx + dx - 10} y="198" width="20" height="10" rx="2" fill={p.pilaster} stroke={p.archStroke} strokeWidth="1.2" />
                <rect x={cx + dx - 8} y="346" width="16" height="18" fill={p.pilaster} stroke={p.archStroke} strokeWidth="1.2" />
              </g>
            ))}
            {/* Keystone azulejo diamond */}
            <path d={`M${cx} 74l10 10-10 10-10-10z`} fill={p.azulejo} stroke={p.azulejoAccent} strokeWidth="1.5" />
            <circle cx={cx} cy="84" r="2.8" fill={p.azulejoAccent} />
            {/* Lower azulejo dado band & subtle courtyard greenery inside arch */}
            <rect x={cx - 102} y="328" width="204" height="34" fill={p.azulejo} opacity={nightMode ? '0.26' : '0.16'} />
            <path d={`M${cx - 102} 328h204`} stroke={p.azulejoAccent} strokeWidth="1.2" opacity="0.55" />
            {[-72, -24, 24, 72].map((dx) => (
              <path
                key={dx}
                d={`M${cx + dx} 338l6 6-6 6-6-6z`}
                fill={p.azulejoAccent}
                opacity={nightMode ? '0.36' : '0.3'}
              />
            ))}
            {cx !== 600 && (
              <g opacity={nightMode ? '0.7' : '0.78'}>
                <ellipse cx={cx - 56} cy="356" rx="28" ry="16" fill={p.foliageDark} />
                <ellipse cx={cx - 46} cy="350" rx="20" ry="13" fill={p.foliageMid} />
                <ellipse cx={cx + 56} cy="356" rx="26" ry="15" fill={p.foliageDark} />
                <ellipse cx={cx + 46} cy="351" rx="18" ry="12" fill={p.foliageMid} />
                {season !== 'winter' && (
                  <>
                    <circle cx={cx - 58} cy="346" r="3.4" fill={p.blossom} />
                    <circle cx={cx - 40} cy="351" r="2.8" fill={p.blossom} />
                    <circle cx={cx + 52} cy="348" r="3.2" fill={p.blossom} />
                  </>
                )}
              </g>
            )}
            {/* Subtle iron filigree arch ribs */}
            <path
              d={`M${cx - 62} 142 Q ${cx} 118 ${cx + 62} 142`}
              fill="none"
              stroke={p.archStroke}
              strokeWidth="1"
              opacity="0.28"
            />
            {/* Seasonal climbing vine arch garland */}
            <ArchVineGarland cx={cx} p={p} season={season} />
          </g>
        ))}

        {/* Flanking background cypress trees */}
        <CourtyardCypress x={96} y={356} scale={1.12} p={p} />
        <CourtyardCypress x={1104} y={356} scale={1.08} p={p} />

        {/* Central carved stone courtyard fountain */}
        <g transform="translate(600 356)">
          <ellipse cx="0" cy="-6" rx="84" ry="15" fill={p.stoneShade} />
          <path d="M-74 -6h148l-8 20h-132z" fill={p.stone} stroke={p.stoneShade} strokeWidth="1.8" />
          <ellipse cx="0" cy="-6" rx="70" ry="11" fill={p.water} />
          <ellipse cx="0" cy="-6" rx="46" ry="6.5" fill="none" stroke={p.waterHighlight} strokeWidth="1.4" opacity="0.65" />
          {/* Pedestal & upper basin */}
          <rect x="-12" y="-58" width="24" height="52" rx="4" fill={p.stone} stroke={p.stoneShade} strokeWidth="1.6" />
          <path d="M-38 -56h76l-10 14h-56z" fill={p.stone} stroke={p.stoneShade} strokeWidth="1.6" />
          <ellipse cx="0" cy="-56" rx="34" ry="6" fill={p.water} />
          <path d="M-6 -58l6-24 6 24z" fill={p.stone} />
          {/* Water spray arcs */}
          {season !== 'winter' ? (
            <g fill="none" stroke={p.waterHighlight} strokeWidth="1.9" opacity="0.84">
              <path d="M0 -84 Q -24 -96 -28 -56" />
              <path d="M0 -84 Q 24 -96 28 -56" />
              <path d="M-30 -54 Q -52 -44 -56 -8" />
              <path d="M30 -54 Q 52 -44 56 -8" />
            </g>
          ) : (
            <g fill={p.waterHighlight} opacity="0.88">
              <path d="M-24 -54l4 18 4-18zM16 -54l4 15 4-15z" />
            </g>
          )}
        </g>

        {/* Terracotta floor & stone bed */}
        <rect x="-400" y="362" width="2000" height="200" fill={`url(#floorGrad_${gradSuffix})`} />
        <path d="M-400 362h2000" stroke={p.floorStroke} strokeWidth="3" />
        {[-220, -40, 140, 320, 500, 680, 860, 1040, 1220, 1400].map((tx) => (
          <line key={tx} x1={tx} y1="362" x2={tx - 48} y2="548" stroke={p.floorLine} strokeWidth="1.1" opacity="0.45" />
        ))}
        {/* Raised botanical bed with azulejo edge accents */}
        <rect
          x="64"
          y="386"
          width="1072"
          height="78"
          rx="22"
          fill={`url(#bedGrad_${gradSuffix})`}
          stroke={p.bedStroke}
          strokeWidth="2.6"
        />
        <ellipse cx="600" cy="422" rx="512" ry="23" fill={p.bedHighlight} opacity="0.34" />
        {[160, 320, 480, 600, 720, 880, 1040].map((dx) => (
          <path key={dx} d={`M${dx} 454l5 5-5 5-5-5z`} fill={p.azulejoAccent} opacity="0.55" />
        ))}

        {/* Kluska cushion on left patio edge (+ sleeping Kluska in evening or winter) */}
        <g transform="translate(106 436)">
          <ellipse cx="0" cy="8" rx="34" ry="10" fill={nightMode ? '#6A2F3A' : '#B84A52'} stroke="#5E232B" strokeWidth="1.4" />
          <ellipse cx="0" cy="4" rx="26" ry="7" fill={nightMode ? '#8C4350' : '#D97B82'} />
          <path d="M-12 4l4 3m8-3l4 3" stroke="#F8EAE0" strokeWidth="1.1" opacity="0.7" />
          {isKluskaSleeping && (
            <g
              role="button"
              tabIndex={0}
              aria-label={`Pogłaszcz śpiącą ${kluskaAcc}`}
              style={{ cursor: 'pointer', outline: 'none' }}
              onClick={handlePetKluska}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handlePetKluska();
                }
              }}
            >
              <title>{`Śpiąca ${kluskaName} — kliknij, żeby ją pogłaskać`}</title>
              {/* Invisible expanded tap target for easy touch */}
              <rect x="-34" y="-34" width="68" height="48" fill="transparent" />
              <g className={petting ? 'kluska-hop' : 'kluska-breathe'} transform="translate(0 3)">
                {/* Curled fluffy tail */}
                <path
                  d="M-19 -6 Q -28 -12 -22 -18 Q -15 -19 -14 -12"
                  fill="#B67E44"
                  stroke="#6D4520"
                  strokeWidth="1.1"
                  className={petting ? 'kluska-tail-fast' : undefined}
                />
                {/* Curled sleeping body */}
                <ellipse cx="-2" cy="-7" rx="19" ry="10.5" fill="#CF985A" stroke="#7A4F25" strokeWidth="1.2" />
                <ellipse cx="0" cy="-6" rx="12" ry="6.5" fill="#E3B378" opacity="0.55" />
                {/* Tucked paw */}
                <ellipse cx="9" cy="-1" rx="5.5" ry="3.2" fill="#F5E4CC" stroke="#9B6E3E" strokeWidth="0.9" />
                {/* Resting head */}
                <g transform="translate(4 -2)">
                  <ellipse cx="6" cy="-10" rx="10.5" ry="9" fill="#D49E62" stroke="#7A4F25" strokeWidth="1.2" />
                  {/* Floppy ear */}
                  <ellipse cx="-2" cy="-7" rx="4.2" ry="7.2" transform="rotate(24 -2 -7)" fill="#9E6833" stroke="#68411D" strokeWidth="1" />
                  {/* Cream muzzle */}
                  <ellipse cx="13" cy="-7.5" rx="5" ry="3.8" fill="#F7E8D2" />
                  {/* Nose */}
                  <ellipse cx="16.5" cy="-8.5" rx="2.1" ry="1.5" fill="#321F19" />
                  {/* Eyes (happy arcs when petted, sleepy closed when resting) */}
                  {petting ? (
                    <path d="M7 -12 Q 9 -14.5 11 -12 M13 -12 Q 15 -14.5 17 -12" fill="none" stroke="#321F19" strokeWidth="1.35" strokeLinecap="round" />
                  ) : (
                    <path d="M7 -11 Q 9.5 -9 12 -11" fill="none" stroke="#321F19" strokeWidth="1.25" strokeLinecap="round" />
                  )}
                  <KluskaOutfitAccent outfit={kluskaOutfit} sleeping />
                </g>
              </g>
              {/* Floating zZz when peacefully asleep */}
              {!petting && (
                <g
                  fill={nightMode ? '#FBE9B8' : '#5E4C47'}
                  fontFamily="Cormorant Garamond, Georgia, serif"
                  fontStyle="italic"
                  fontWeight="700"
                  pointerEvents="none"
                  aria-hidden="true"
                >
                  <text x="16" y="-22" fontSize="13" className="kluska-zzz" style={{ '--z-delay': '0s' } as React.CSSProperties}>z</text>
                  <text x="24" y="-32" fontSize="16" className="kluska-zzz" style={{ '--z-delay': '1.1s' } as React.CSSProperties}>Z</text>
                  <text x="33" y="-42" fontSize="12" className="kluska-zzz" style={{ '--z-delay': '2.2s' } as React.CSSProperties}>z</text>
                </g>
              )}
              <PetHearts burstKey={petBurstKey} x={10} y={-28} />
            </g>
          )}
        </g>

        {/* Hanging garland cable */}
        <path
          d="M-360 44 Q 600 124 1560 44"
          fill="none"
          stroke={p.garland}
          strokeWidth="2.4"
          opacity={nightMode ? '0.92' : '0.78'}
        />

        {/* Render hanging lanterns */}
        {hanging.map((item, idx) => {
          const count = Math.max(1, hanging.length);
          const t =
            count === 1
              ? 0.5
              : count === 2
                ? idx === 0
                  ? 0.31
                  : 0.69
                : 0.14 + (idx / (count - 1)) * 0.72;
          const lx = t * 1200;
          const u = (lx + 360) / 1920;
          const ly = (1 - u) * (1 - u) * 44 + 2 * (1 - u) * u * 124 + u * u * 44;
          const isPearl = item.isFavoriteOfYear;
          const kind = getLanternKind(item, idx);
          const isSeries = isSeriesCategory(item.category);
          const kindLabel = isMovieCategory(item.category) ? 'Film' : isSeries ? 'Serial' : 'Gra';
          const titleText = item.title.length > 36 ? item.title.slice(0, 34) + '…' : item.title;
          const plaqueW = Math.max(96, Math.min(256, titleText.length * 6.5 + 28));

          return (
            <g
              key={item.id}
              transform={`translate(${lx} ${ly})`}
              className="lantern-glow transition-transform duration-200"
              style={{ cursor: onSelectItem ? 'pointer' : 'default' }}
              onClick={() => onSelectItem?.(item)}
            >
              <title>{`${item.title} (${kindLabel})`}</title>
              <circle
                cx="0"
                cy="34"
                r={nightMode ? (isPearl ? 72 : 56) : isPearl ? 48 : 34}
                fill={`url(#${isSeries ? 'seriesGlowGrad' : 'lanternGlowGrad'}_${gradSuffix})`}
              />
              <line x1="0" y1="0" x2="0" y2="15" stroke={p.garland} strokeWidth="2.1" />
              <LanternGlyph kind={kind} isPearl={isPearl} />
              <g transform="translate(0 68)">
                <rect
                  x={-plaqueW / 2}
                  y="0"
                  width={plaqueW}
                  height="33"
                  rx="8"
                  fill={p.plaqueBg}
                  stroke={p.plaqueBorder}
                  strokeWidth="1.2"
                />
                <text
                  x="0"
                  y="14.5"
                  textAnchor="middle"
                  fill={p.labelMain}
                  fontSize="12"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="600"
                >
                  {titleText}
                </text>
                <text
                  x="0"
                  y="27"
                  textAnchor="middle"
                  fill={p.labelSub}
                  fontSize="10"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="500"
                >
                  {kindLabel}
                </text>
              </g>
            </g>
          );
        })}

        {/* Render diverse book plants in the stone bed */}
        {books.map((book, idx) => {
          const count = Math.max(1, books.length);
          const spacing = count === 2 ? 360 : Math.min(185, 920 / Math.max(count, 1));
          const startX = 600 - ((count - 1) * spacing) / 2;
          const fx = count === 1 ? 600 : startX + idx * spacing;
          const stemH = 74 + (book.rating || 3) * 16;
          const kind = getPlantKind(book, idx);
          const potStyle = getPotStyle(book, idx);
          const colors = getFlowerColors(book, kind);
          const isPearl = book.isFavoriteOfYear;
          const titleText = book.title.length > 36 ? book.title.slice(0, 34) + '…' : book.title;
          const plaqueW = Math.max(106, Math.min(268, titleText.length * 6.6 + 28));

          return (
            <g
              key={book.id}
              transform={`translate(${fx} 418)`}
              style={{ cursor: onSelectItem ? 'pointer' : 'default' }}
              onClick={() => onSelectItem?.(book)}
            >
              <g className="garden-sway" style={{ animationDelay: `${idx * 0.55}s` }}>
                <title>{`${book.title} — ${book.creator}`}</title>
                {isPearl && (
                  <circle
                    cx="0"
                    cy={-stemH}
                    r={nightMode ? 54 : 42}
                    fill={`url(#lanternGlowGrad_${gradSuffix})`}
                  />
                )}
                <PlantBlossom kind={kind} colors={colors} stemH={stemH} idx={idx} />
                <PlanterPot style={potStyle} />
                <g transform="translate(0 36)">
                  <rect
                    x={-plaqueW / 2}
                    y="0"
                    width={plaqueW}
                    height="24"
                    rx="7"
                    fill={p.plaqueBg}
                    stroke={p.plaqueBorder}
                    strokeWidth="1.2"
                  />
                  <text
                    x="0"
                    y="15.8"
                    textAnchor="middle"
                    fill={p.labelMain}
                    fontSize="12"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                    fontWeight="600"
                  >
                    {titleText}
                  </text>
                </g>
              </g>
            </g>
          );
        })}

        {/* Daytime strolling interactive Kluska along the clear terracotta front path */}
        {!isKluskaSleeping && (
          <g transform="translate(0 515)">
            <g className={`kluska-stroll${petting ? ' kluska-paused' : ''}`}>
              <g className={`kluska-flip${petting ? ' kluska-paused' : ''}`}>
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={`Pogłaszcz ${kluskaAcc}`}
                  style={{ cursor: 'pointer', outline: 'none' }}
                  onClick={handlePetKluska}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handlePetKluska();
                    }
                  }}
                >
                  <title>{`${kluskaName} spaceruje po ogrodzie — kliknij, żeby ją pogłaskać!`}</title>
                  {/* Ground shadow */}
                  <ellipse cx="2" cy="8" rx="21" ry="4.5" fill="#2A1812" opacity="0.22" />
                  {/* Expanded touch target */}
                  <rect x="-28" y="-42" width="62" height="54" fill="transparent" />
                  <g className={petting ? 'kluska-hop' : 'kluska-bob'}>
                    {/* Wagging fluffy tail */}
                    <path
                      d="M-14 -12 Q -25 -22 -22 -27"
                      fill="none"
                      stroke="#B87F46"
                      strokeWidth="5"
                      strokeLinecap="round"
                      className={petting ? 'kluska-tail-fast' : 'kluska-tail'}
                    />
                    {/* Back legs */}
                    <rect x="-12" y="-4" width="5.5" height="11" rx="2.7" fill="#B57D43" stroke="#6E4620" strokeWidth="0.9" />
                    <rect x="-5" y="-3" width="5.5" height="10" rx="2.7" fill="#CF985A" stroke="#6E4620" strokeWidth="0.9" />
                    {/* Torso */}
                    <ellipse cx="1" cy="-9" rx="16" ry="9.5" fill="#D49E62" stroke="#7A4F25" strokeWidth="1.15" />
                    {/* Cream fluffy chest */}
                    <ellipse cx="11" cy="-7" rx="7" ry="6.5" fill="#F6E6CF" />
                    {/* Front legs */}
                    <rect x="6" y="-4" width="5.5" height="11" rx="2.7" fill="#C99252" stroke="#6E4620" strokeWidth="0.9" />
                    <rect x="12" y="-3" width="5.5" height="10" rx="2.7" fill="#E0AF74" stroke="#6E4620" strokeWidth="0.9" />
                    {/* Collar */}
                    <path d="M8 -13 Q 13 -10 18 -13" fill="none" stroke="#841C31" strokeWidth="2.8" strokeLinecap="round" />
                    <circle cx="15" cy="-10" r="1.9" fill="#E8B85A" />
                    {/* Head */}
                    <g>
                      <ellipse cx="17" cy="-17" rx="10.5" ry="9.2" fill="#D9A368" stroke="#7A4F25" strokeWidth="1.15" />
                      {/* Floppy ear */}
                      <ellipse cx="9" cy="-14" rx="4.2" ry="7.8" transform="rotate(14 9 -14)" fill="#9E6833" stroke="#68411D" strokeWidth="1" />
                      {/* Cream muzzle */}
                      <ellipse cx="25" cy="-14.5" rx="5.2" ry="4" fill="#F7E8D2" />
                      {/* Nose */}
                      <ellipse cx="29" cy="-15.5" rx="2.2" ry="1.6" fill="#321F19" />
                      {/* Happy smile when petted or sweet subtle mouth */}
                      <path
                        d={petting ? 'M23 -12.5 Q 25.5 -9.5 28 -12.5' : 'M23.5 -12.5 Q 25.5 -11 27.5 -12.5'}
                        fill="none"
                        stroke="#5C3828"
                        strokeWidth="1.1"
                        strokeLinecap="round"
                      />
                      {/* Glossy eye */}
                      {petting ? (
                        <path d="M18.5 -18.5 Q 20.5 -21 22.5 -18.5" fill="none" stroke="#2B1B15" strokeWidth="1.5" strokeLinecap="round" />
                      ) : (
                        <>
                          <circle cx="20.5" cy="-18.5" r="2" fill="#2B1B15" />
                          <circle cx="21.1" cy="-19.1" r="0.7" fill="#FFFFFF" />
                        </>
                      )}
                      {/* Rosy cheek */}
                      <circle cx="21.5" cy="-14" r="1.8" fill="#E38A92" opacity="0.55" />
                      <KluskaOutfitAccent outfit={kluskaOutfit} sleeping={false} />
                    </g>
                  </g>
                  <PetHearts burstKey={petBurstKey} x={22} y={-36} />
                </g>
              </g>
            </g>
          </g>
        )}

        {/* Fireflies (summer & night mode) */}
        {(season === 'summer' || nightMode) && (
          <g aria-hidden="true">
            {FIREFLIES.map((ff, idx) => (
              <circle
                key={idx}
                cx={ff.x}
                cy={ff.y}
                r={nightMode ? 3.6 : 2.8}
                fill={nightMode ? '#FFE799' : '#FFD452'}
                className="garden-firefly"
                style={{ '--p-dur': `${ff.dur}s`, '--p-delay': `${ff.delay}s` } as React.CSSProperties}
              />
            ))}
          </g>
        )}

        {/* Falling petals, autumn leaves & winter snow */}
        {season !== 'summer' && (
          <g aria-hidden="true">
            {PARTICLES.map((pt, idx) => (
              <g
                key={idx}
                className="garden-particle"
                style={
                  {
                    '--p-dur': `${pt.dur}s`,
                    '--p-delay': `${pt.delay}s`,
                    transformOrigin: `${pt.x}px 0px`,
                  } as React.CSSProperties
                }
              >
                {season === 'winter' ? (
                  <circle cx={pt.x} cy={0} r={pt.size * 0.68} fill={p.particleColor} opacity="0.9" />
                ) : season === 'autumn' ? (
                  <ellipse
                    cx={pt.x}
                    cy={0}
                    rx={pt.size * 1.15}
                    ry={pt.size * 0.62}
                    fill={idx % 2 === 0 ? '#C85A32' : '#DF953A'}
                    opacity="0.86"
                  />
                ) : (
                  <ellipse
                    cx={pt.x}
                    cy={0}
                    rx={pt.size}
                    ry={pt.size * 0.58}
                    fill={p.particleColor}
                    opacity="0.82"
                  />
                )}
              </g>
            ))}
          </g>
        )}

        {completed.length === 0 && (
          <text
            x="600"
            y="242"
            textAnchor="middle"
            fill={p.labelSub}
            fontSize="24"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontStyle="italic"
          >
            Twój ogród czeka na pierwszą ukończoną opowieść…
          </text>
        )}
      </svg>
  );

  return (
    <>
      <div
        className={`relative w-full overflow-hidden rounded-2xl border transition-colors duration-500 ${
          compact ? 'aspect-[20/9] max-h-[268px]' : 'h-[258px] sm:h-auto sm:aspect-[1200/540] lg:max-h-[64dvh]'
        }`}
        style={{
          borderColor: 'var(--border-strong)',
          background: `linear-gradient(180deg, ${p.skyTop} 0%, ${p.skyMid} 52%, ${p.floorDeep} 100%)`,
          boxShadow: 'var(--shadow-soft)',
        }}
      >
        <div
          ref={scrollContainerRef}
          className={`flex h-full w-full items-center ${compact ? 'overflow-hidden' : 'overflow-x-auto overscroll-x-contain sm:overflow-hidden'}`}
        >
          {!expanded && renderSvg(false)}
        </div>

        {!compact && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Powiększ ogród na pełny ekran"
            title="Pełny ekran"
            className="absolute right-2.5 bottom-2.5 inline-flex h-9 w-9 items-center justify-center rounded-xl border backdrop-blur-xs transition-opacity hover:opacity-100"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--bg-surface) 84%, transparent)',
              borderColor: 'var(--border-line)',
              color: 'var(--text-main)',
              opacity: 0.9,
            }}
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {expanded &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex flex-col justify-center bg-black/88 p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label="Powiększony widok ogrodu"
            onClick={(e) => {
              if (e.target === e.currentTarget) setExpanded(false);
            }}
          >
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Zamknij pełny ekran"
              className="absolute top-3 right-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-lg sm:top-5 sm:right-5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-line)',
                color: 'var(--text-main)',
              }}
            >
              <X className="h-5 w-5" />
            </button>

            <div
              ref={fullscreenScrollRef}
              className="mx-auto flex h-[min(58dvh,320px)] w-full max-w-[1680px] overflow-x-auto overflow-y-hidden rounded-2xl border shadow-2xl sm:h-auto sm:aspect-[1200/540] sm:max-h-[82dvh] sm:overflow-hidden"
              style={{
                borderColor: 'var(--border-strong)',
                background: `linear-gradient(180deg, ${p.skyTop} 0%, ${p.skyMid} 52%, ${p.floorDeep} 100%)`,
              }}
            >
              {renderSvg(true)}
            </div>
            <p className="mt-3 text-center text-xs text-white/80 sm:hidden">
              Przesuwaj palcem w bok, aby zobaczyć cały ogród
            </p>
          </div>,
          document.body
        )}
    </>
  );
}
