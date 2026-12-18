// 役割: 英検リスニング・面接カード用のSVGイラストシーン生成（ekBuildSvgSceneBase）を担当する
// 公開する関数: window.EigoFlowEikenSvgScenes (ekBuildSvgSceneBase)
// 依存先: なし
(function (global) {
  'use strict';

  function ekBuildSvgSceneBase(key) {
    const wrap = (inner, cap) => `<svg viewBox="0 0 360 150" width="360" height="150" role="img" aria-label="${cap}" style="background:#f8fafc;">${inner}</svg>`;
    if (key === 'clock7' || key === 'clock2') {
      const is7 = key === 'clock7';
      // Exact hour-hand geometry from (180,75), r=28: 7:00 = 210deg (166,99), 2:00 = 60deg (204,61)
      const hx = is7 ? 166 : 204, hy = is7 ? 99 : 61;
      const ticks = Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 - 90) * Math.PI / 180;
        const r1 = i % 3 === 0 ? 40 : 43;
        return `<line x1="${(180 + r1 * Math.cos(a)).toFixed(1)}" y1="${(75 + r1 * Math.sin(a)).toFixed(1)}" x2="${(180 + 46 * Math.cos(a)).toFixed(1)}" y2="${(75 + 46 * Math.sin(a)).toFixed(1)}" stroke="#64748b" stroke-width="${i % 3 === 0 ? 2.2 : 1.2}"/>`;
      }).join('');
      return wrap(
        `<rect x="10" y="10" width="340" height="130" rx="14" fill="#eff6ff"/>
         <circle cx="180" cy="75" r="48" fill="#fff" stroke="#1e3a8a" stroke-width="4"/>
         ${ticks}
         <text x="180" y="42" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e3a8a">12</text>
         <text x="215" y="79" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e3a8a">3</text>
         <text x="180" y="114" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e3a8a">6</text>
         <text x="145" y="79" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e3a8a">9</text>
         <line x1="180" y1="75" x2="180" y2="39" stroke="#0ea5e9" stroke-width="3" stroke-linecap="round"/>
         <line x1="180" y1="75" x2="${hx}" y2="${hy}" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"/>
         <circle cx="180" cy="75" r="4" fill="#ef4444"/>
         <text x="295" y="80" text-anchor="middle" font-size="13" font-weight="bold" fill="#475569">${is7 ? 'Dinner?' : 'Museum?'}</text>`,
        is7 ? 'Clock showing 7:00' : 'Clock showing 2:00'
      );
    }
    if (key === 'map_left') {
      return wrap(
        `<rect x="10" y="10" width="340" height="130" rx="14" fill="#f0fdf4"/>
         <path d="M180 135 L180 70 L60 70 M180 70 L300 70" stroke="#94a3b8" stroke-width="20" fill="none"/>
         <rect x="200" y="24" width="66" height="32" rx="6" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
         <text x="233" y="44" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e40af">BANK</text>
         <rect x="46" y="24" width="76" height="32" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
         <text x="84" y="44" text-anchor="middle" font-size="11" font-weight="bold" fill="#92400e">POST 〒</text>
         <path d="M180 125 L180 75 L130 75" stroke="#ef4444" stroke-width="4" fill="none" stroke-dasharray="6,4"/>
         <polygon points="124,75 136,68 136,82" fill="#ef4444"/>`,
        'Street map illustration'
      );
    }
    if (key === 'tree_boy') {
      return wrap(
        `<rect x="10" y="10" width="340" height="130" rx="14" fill="#ecfeff"/>
         <rect x="10" y="112" width="340" height="28" rx="6" fill="#86efac"/>
         <rect x="148" y="68" width="20" height="52" fill="#92400e"/>
         <circle cx="158" cy="52" r="34" fill="#22c55e"/>
         <circle cx="195" cy="96" r="10" fill="#fde68a" stroke="#78350f" stroke-width="2"/>
         <rect x="186" y="106" width="18" height="16" rx="4" fill="#3b82f6"/>
         <rect x="206" y="104" width="14" height="12" rx="2" fill="#fff" stroke="#1e293b" stroke-width="1.5"/>
         <text x="275" y="66" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">Park Scene</text>`,
        'Boy reading under a tree'
      );
    }
    if (key === 'rain_umb') {
      return wrap(
        `<rect x="10" y="10" width="340" height="130" rx="14" fill="#e2e8f0"/>
         <ellipse cx="140" cy="44" rx="44" ry="20" fill="#64748b"/>
         <ellipse cx="176" cy="48" rx="34" ry="18" fill="#64748b"/>
         <g stroke="#2563eb" stroke-width="2.5" stroke-linecap="round">
           <line x1="118" y1="72" x2="112" y2="92"/><line x1="145" y1="74" x2="139" y2="94"/>
           <line x1="172" y1="72" x2="166" y2="92"/><line x1="196" y1="74" x2="190" y2="94"/>
         </g>
         <path d="M235 96 A30 30 0 0 1 295 96 Z" fill="#ef4444"/>
         <line x1="265" y1="96" x2="265" y2="126" stroke="#1e293b" stroke-width="3"/>`,
        'Rain and umbrella'
      );
    }
    if (key === 'apples') {
      return wrap(
        `<rect x="10" y="10" width="340" height="130" rx="14" fill="#fff7ed"/>
         <circle cx="95" cy="82" r="22" fill="#ef4444"/><circle cx="145" cy="82" r="22" fill="#ef4444"/><circle cx="195" cy="82" r="22" fill="#ef4444"/>
         <rect x="236" y="42" width="96" height="66" rx="8" fill="#fff" stroke="#f59e0b" stroke-width="2.5"/>
         <text x="284" y="66" text-anchor="middle" font-size="11" font-weight="bold" fill="#92400e">1: 200 yen</text>
         <text x="284" y="90" text-anchor="middle" font-size="12" font-weight="bold" fill="#dc2626">3: 500 yen!</text>`,
        'Apple shop price tag'
      );
    }
    if (key === 'bags') {
      return wrap(
        `<rect x="10" y="10" width="340" height="130" rx="14" fill="#f8fafc"/>
         <rect x="44" y="54" width="54" height="58" rx="8" fill="#1e293b"/>
         <text x="71" y="128" text-anchor="middle" font-size="11" font-weight="bold" fill="#334155">Black</text>
         <rect x="136" y="54" width="54" height="58" rx="8" fill="#2563eb"/>
         <text x="163" y="128" text-anchor="middle" font-size="11" font-weight="bold" fill="#1d4ed8">Blue</text>
         <rect x="228" y="24" width="66" height="96" rx="4" fill="#fde68a" stroke="#b45309" stroke-width="2.5"/>
         <circle cx="240" cy="74" r="4" fill="#78350f"/>
         <text x="261" y="134" text-anchor="middle" font-size="11" font-weight="bold" fill="#92400e">DOOR</text>`,
        'Bags next to the door'
      );
    }
    if (key === 'lib_close' || key === 'train_board') {
      const isLib = key === 'lib_close';
      return wrap(
        `<rect x="24" y="18" width="312" height="114" rx="12" fill="#1e293b"/>
         <text x="180" y="52" text-anchor="middle" font-size="14" font-weight="bold" fill="#38bdf8">${isLib ? 'SCHOOL LIBRARY NOTICE' : 'KYOTO TRAIN SCHEDULE'}</text>
         <text x="180" y="84" text-anchor="middle" font-size="16" font-weight="bold" fill="#fef08a">${isLib ? 'Close Early: 3:30 p.m.' : '10:15 / 10:30 / 10:40 / 11:00'}</text>
         <text x="180" y="112" text-anchor="middle" font-size="11" fill="#cbd5e1">${isLib ? 'Listen carefully for the reason!' : 'Platform 2'}</text>`,
        isLib ? 'Library notice board' : 'Train schedule board'
      );
    }
    if (key === 'scarf') {
      return wrap(
        `<rect x="10" y="10" width="340" height="130" rx="14" fill="#fdf2f8"/>
         <rect x="75" y="42" width="70" height="68" rx="10" fill="#fff" stroke="#cbd5e1" stroke-width="2"/>
         <rect x="92" y="56" width="36" height="40" rx="4" fill="#2563eb"/>
         <rect x="104" y="72" width="12" height="32" rx="3" fill="#60a5fa"/>
         <text x="110" y="128" text-anchor="middle" font-size="11" font-weight="bold" fill="#1d4ed8">Blue Scarf</text>
         <rect x="210" y="42" width="70" height="68" rx="10" fill="#fff" stroke="#cbd5e1" stroke-width="2"/>
         <circle cx="245" cy="76" r="18" fill="#f59e0b"/>
         <text x="245" y="128" text-anchor="middle" font-size="11" font-weight="bold" fill="#92400e">Watch</text>`,
        'Birthday gift ideas'
      );
    }
    if (key === 'recycle_bins') {
      return wrap(
        `<rect x="10" y="10" width="340" height="130" rx="14" fill="#f0fdf4"/>
         <rect x="70" y="44" width="84" height="78" rx="8" fill="#3b82f6"/>
         <text x="112" y="80" text-anchor="middle" font-size="12" font-weight="bold" fill="#fff">BLUE</text>
         <text x="112" y="100" text-anchor="middle" font-size="10" fill="#dbeafe">Bottles &amp; Cans</text>
         <rect x="206" y="44" width="84" height="78" rx="8" fill="#22c55e"/>
         <text x="248" y="80" text-anchor="middle" font-size="12" font-weight="bold" fill="#fff">GREEN</text>
         <text x="248" y="100" text-anchor="middle" font-size="10" fill="#dcfce7">Paper</text>`,
        'Blue and green recycle bins'
      );
    }
    if (key === 'interview_garden') {
      return wrap(
        `<rect x="6" y="6" width="348" height="138" rx="14" fill="#ecfeff"/>
         <circle cx="314" cy="30" r="14" fill="#facc15"/>
         <rect x="6" y="104" width="348" height="40" rx="6" fill="#86efac"/>
         <!-- Garden bed with tomatoes & carrots -->
         <rect x="24" y="96" width="136" height="34" rx="8" fill="#92400e"/>
         <circle cx="52" cy="94" r="8" fill="#ef4444"/><circle cx="76" cy="92" r="8" fill="#ef4444"/>
         <polygon points="108,108 116,88 124,108" fill="#f97316"/><polygon points="132,108 140,88 148,108" fill="#f97316"/>
         <!-- Student watering -->
         <circle cx="186" cy="58" r="11" fill="#fde68a" stroke="#78350f" stroke-width="1.8"/>
         <rect x="176" y="70" width="20" height="30" rx="5" fill="#3b82f6"/>
         <rect x="150" y="76" width="18" height="12" rx="3" fill="#0ea5e9"/>
         <line x1="150" y1="82" x2="132" y2="92" stroke="#38bdf8" stroke-width="3" stroke-dasharray="3,2"/>
         <!-- Table & Baskets UNDER table -->
         <rect x="236" y="72" width="94" height="10" rx="3" fill="#b45309"/>
         <line x1="244" y1="82" x2="244" y2="122" stroke="#78350f" stroke-width="4"/>
         <line x1="322" y1="82" x2="322" y2="122" stroke="#78350f" stroke-width="4"/>
         <rect x="256" y="102" width="24" height="18" rx="4" fill="#d97706" stroke="#78350f" stroke-width="1.5"/>
         <rect x="286" y="102" width="24" height="18" rx="4" fill="#d97706" stroke="#78350f" stroke-width="1.5"/>
         <text x="283" y="64" text-anchor="middle" font-size="10" font-weight="bold" fill="#475569">Table &amp; Baskets</text>`,
        'School garden interview card illustration'
      );
    }
    return '';
  }

  global.EigoFlowEikenSvgScenes = { ekBuildSvgSceneBase };
})(typeof window !== 'undefined' ? window : globalThis);
