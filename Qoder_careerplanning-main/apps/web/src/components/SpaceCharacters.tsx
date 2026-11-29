import { useId } from 'react';
import clsx from 'clsx';
import type { Career } from '../types';

interface AstronautProps {
  careerId?: Career['id'];
  className?: string;
  delay?: number;
}

function Astronaut({ careerId, className, delay = 0 }: AstronautProps) {
  const id = useId().replace(/:/g, '');
  const outfit = careerId === 'bioinformatics'
    ? { main: '#e8fbff', accent: '#55d6be', dark: '#153a46' }
    : careerId === 'data-analyst'
      ? { main: '#31577f', accent: '#6FFF00', dark: '#071b38' }
      : careerId === 'new-media-operations'
        ? { main: '#f28b79', accent: '#ffd166', dark: '#54243d' }
        : { main: '#e8edf5', accent: '#6FFF00', dark: '#263754' };

  return <g className={clsx('astronaut-float', className)} style={{ animationDelay: `${delay}s` }}>
    <defs>
      <linearGradient id={`${id}-suit`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffffff"/><stop offset=".52" stopColor={outfit.main}/><stop offset="1" stopColor={outfit.dark}/></linearGradient>
      <linearGradient id={`${id}-visor`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#244765"/><stop offset=".45" stopColor="#0a1731"/><stop offset="1" stopColor="#020817"/></linearGradient>
      <radialGradient id={`${id}-glow`}><stop stopColor={outfit.accent} stopOpacity=".8"/><stop offset="1" stopColor={outfit.accent} stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="90" cy="228" rx="58" ry="10" fill="#020617" opacity=".35"/>
    <circle cx="90" cy="112" r="86" fill={`url(#${id}-glow)`} opacity=".16"/>
    <g className="astronaut-step">
      <rect x="47" y="91" width="27" height="68" rx="13" fill={outfit.dark}/>
      <rect x="106" y="91" width="27" height="68" rx="13" fill={outfit.dark}/>
      <path d="M56 145v54c0 12 8 20 20 20h8c10 0 16-8 16-18v-56z" fill={`url(#${id}-suit)`}/>
      <path d="M124 145v54c0 12-8 20-20 20h-8c-10 0-16-8-16-18v-56z" fill={`url(#${id}-suit)`}/>
      <path d="M55 199h43v17c0 8-6 13-14 13H65c-8 0-10-5-10-13z" fill={outfit.dark}/>
      <path d="M125 199H82v17c0 8 6 13 14 13h19c8 0 10-5 10-13z" fill={outfit.dark}/>
      <rect x="43" y="61" width="94" height="104" rx="35" fill={`url(#${id}-suit)`}/>
      <path d="M47 77c-17 7-24 27-20 49l8 38c3 13 15 20 25 14l10-6-9-67z" fill={`url(#${id}-suit)`}/>
      <path d="M133 77c17 7 24 27 20 49l-8 38c-3 13-15 20-25 14l-10-6 9-67z" fill={`url(#${id}-suit)`}/>
      <circle cx="37" cy="160" r="13" fill={outfit.main}/>
      <circle cx="143" cy="160" r="13" fill={outfit.main}/>
      <path d="M61 62h58l9 41H52z" fill={outfit.dark} opacity=".55"/>
      <rect x="67" y="106" width="46" height="35" rx="9" fill="#071126" stroke={outfit.accent} strokeOpacity=".55"/>
      <circle cx="78" cy="117" r="3" fill={outfit.accent}/>
      <path d="M86 126h18M86 131h12" stroke="#dbeafe" strokeWidth="3" strokeLinecap="round" opacity=".7"/>
      {careerId === 'bioinformatics' && <g>
        <path d="M53 82l-8 70 18 5 10-72zM127 82l8 70-18 5-10-72z" fill="#f8fdff" opacity=".95"/>
        <path d="M78 91l24 55M102 91l-24 55" stroke="#b8d8df" strokeWidth="2"/>
        <rect x="112" y="111" width="15" height="20" rx="3" fill="#fff" stroke="#55d6be"/>
        <path d="M117 116c6 3 6 7 0 10M120 115c-6 4-6 8 0 11" fill="none" stroke="#0f766e" strokeWidth="1.6"/>
      </g>}
      {careerId === 'data-analyst' && <g>
        <path d="M51 80c13-12 65-12 78 0l-5 75c-19 10-49 10-68 0z" fill="#274b73"/>
        <path d="M74 68c8 12 24 12 32 0" fill="none" stroke="#6FFF00" strokeWidth="4" strokeLinecap="round"/>
        <rect x="101" y="128" width="38" height="47" rx="6" fill="#071126" stroke="#6FFF00" strokeWidth="2" transform="rotate(8 120 151)"/>
        <path d="M110 161v-13M118 161v-22M126 161v-9" stroke="#6FFF00" strokeWidth="4" strokeLinecap="round"/>
      </g>}
      {careerId === 'new-media-operations' && <g>
        <path d="M53 78c18-10 56-10 74 0l-5 78c-20 8-44 8-64 0z" fill="#ee806f"/>
        <path d="M90 78v76" stroke="#ffd7c9" strokeWidth="3"/>
        <path d="M54 61c0-27 72-27 72 0" fill="none" stroke="#54243d" strokeWidth="8"/>
        <rect x="47" y="61" width="15" height="31" rx="7" fill="#54243d"/>
        <rect x="118" y="61" width="15" height="31" rx="7" fill="#54243d"/>
        <rect x="109" y="127" width="30" height="49" rx="7" fill="#24152d" stroke="#ffd166" strokeWidth="2" transform="rotate(-8 124 151)"/>
        <path d="M121 139l10 6-10 6z" fill="#ffd166"/>
        <circle cx="135" cy="91" r="10" fill="#24152d"/>
        <circle cx="135" cy="91" r="5" fill="#6cc9e8"/>
      </g>}
      <rect x="47" y="12" width="86" height="83" rx="39" fill="#dce7f2"/>
      <rect x="53" y="18" width="74" height="71" rx="34" fill={`url(#${id}-visor)`} stroke="#f8fbff" strokeWidth="3"/>
      <path d="M63 33c14-11 39-12 53-2" fill="none" stroke="#9edfff" strokeWidth="5" strokeLinecap="round" opacity=".32"/>
      <ellipse cx="76" cy="55" rx="5" ry="7" fill="#dff8ff" className="astronaut-eye"/>
      <ellipse cx="104" cy="55" rx="5" ry="7" fill="#dff8ff" className="astronaut-eye"/>
      <path d="M83 72c5 4 10 4 15 0" fill="none" stroke="#9edfff" strokeWidth="2.5" strokeLinecap="round" opacity=".7"/>
      <rect x="83" y="3" width="14" height="10" rx="4" fill={outfit.accent}/>
      <circle cx="90" cy="4" r="4" fill="#fff" className="astronaut-signal"/>
    </g>
  </g>;
}

export function CareerCharacter({ careerId, className }: { careerId: Career['id']; className?: string }) {
  return <svg viewBox="0 0 180 240" role="img" aria-label="职业角色造型" className={clsx('career-character', className)}><Astronaut careerId={careerId}/></svg>;
}

export function SpaceCrewScene({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const crew = [
    { x: 160, y: 360, scale: .72, delay: 0 },
    { x: 325, y: 315, scale: .88, delay: -.8 },
    { x: 505, y: 270, scale: 1.02, delay: -1.6 },
    { x: 705, y: 315, scale: .88, delay: -2.4 },
    { x: 865, y: 360, scale: .72, delay: -3.2 },
  ];
  return <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={clsx('space-crew-scene', className)}>
    <defs>
      <radialGradient id={`${id}-portal`}><stop stopColor="#b7ff7a"/><stop offset=".35" stopColor="#6FFF00" stopOpacity=".7"/><stop offset="1" stopColor="#6FFF00" stopOpacity="0"/></radialGradient>
      <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#6FFF00" stopOpacity=".18"/><stop offset="1" stopColor="#6FFF00" stopOpacity="0"/></linearGradient>
    </defs>
    <circle cx="600" cy="300" r="310" fill={`url(#${id}-portal)`} opacity=".13" className="crew-portal-glow"/>
    <rect x="478" y="105" width="244" height="390" rx="112" fill="#071126" stroke="#6FFF00" strokeOpacity=".45" strokeWidth="3" className="crew-portal"/>
    <rect x="494" y="121" width="212" height="358" rx="98" fill={`url(#${id}-portal)`} opacity=".2"/>
    <path d="M0 590h1200v210H0z" fill={`url(#${id}-floor)`}/>
    {[0, 1, 2, 3, 4, 5, 6].map(index => <path key={index} d={`M600 535L${index * 220 - 130} 800`} stroke="#6FFF00" strokeOpacity=".08"/>)}
    {[0, 1, 2, 3].map(index => <path key={index} d={`M0 ${590 + index * 62}h1200`} stroke="#6FFF00" strokeOpacity=".07"/>)}
    {Array.from({ length: 28 }, (_, index) => <circle key={index} cx={(index * 167 + 83) % 1200} cy={(index * 97 + 41) % 520} r={index % 4 === 0 ? 2.4 : 1.3} fill="#dff8ff" opacity={.2 + (index % 5) * .1} className="crew-star" style={{ animationDelay: `${-(index % 7)}s` }}/>) }
    {crew.map((member, index) => <g key={index} transform={`translate(${member.x} ${member.y}) scale(${member.scale})`}><Astronaut delay={member.delay}/></g>)}
  </svg>;
}
