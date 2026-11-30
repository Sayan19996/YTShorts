// Cartoon props. Each returns SVG markup centred on (0,0), roughly 400px wide at scale 1.
// Signature: (accentColor, propSpec) => string. propSpec may carry extra options (e.g. body, label).
const O = 'stroke="#111" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"';
const eye = (x, y, r = 16, col = '#fff', pupil = '#111') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" ${O}/><circle cx="${x + r * 0.25}" cy="${y + r * 0.1}" r="${r * 0.45}" fill="${pupil}"/><circle cx="${x + r * 0.4}" cy="${y - r * 0.25}" r="${r * 0.18}" fill="#fff"/>`;

const PROPS = {
  wolf: (c, p) => `
    <path d="M-150 -60 L-120 -220 L-60 -120 Z" fill="${p.body || '#6b7280'}" ${O}/>
    <path d="M150 -60 L120 -220 L60 -120 Z" fill="${p.body || '#6b7280'}" ${O}/>
    <path d="M-170 -40 Q-180 -160 0 -170 Q180 -160 170 -40 Q160 90 60 150 L0 175 L-60 150 Q-160 90 -170 -40Z" fill="${p.body || '#6b7280'}" ${O}/>
    <path d="M-80 40 Q0 0 80 40 Q70 150 0 170 Q-70 150 -80 40Z" fill="#d1d5db" ${O}/>
    <ellipse cx="0" cy="55" rx="34" ry="24" fill="#111"/>
    ${eye(-70, -50, 26, '#fff', p.eyes || '#dc2626')}${eye(70, -50, 26, '#fff', p.eyes || '#dc2626')}
    <path d="M-110 -95 L-30 -70 M110 -95 L30 -70" ${O}/>
    <path d="M-40 120 L-30 150 L-20 122 M20 122 L30 150 L40 120" fill="#fff" ${O}/>`,

  god: (c, p) => `
    <path d="M-110 260 Q-120 60 0 40 Q120 60 110 260 Z" fill="${p.body || '#2563eb'}" ${O}/>
    <circle cx="0" cy="-40" r="95" fill="${p.skin || '#f2c28b'}" ${O}/>
    ${p.beard === false ? '' : `<path d="M-80 -10 Q-70 120 0 140 Q70 120 80 -10 Q40 30 0 20 Q-40 30 -80 -10Z" fill="${p.hair || '#e5e7eb'}" ${O}/>`}
    ${eye(-35, -55, 15)}${eye(35, -55, 15)}
    ${p.helmet ? `<path d="M-100 -80 Q0 -200 100 -80 Z" fill="#9ca3af" ${O}/><path d="M-100 -95 Q-170 -150 -150 -210 M100 -95 Q170 -150 150 -210" fill="none" ${O}/>` :
      p.crown ? `<path d="M-80 -110 L-80 -170 L-40 -135 L0 -185 L40 -135 L80 -170 L80 -110Z" fill="${c}" ${O}/>` :
      `<path d="M-95 -60 Q-90 -150 0 -145 Q90 -150 95 -60 Q60 -110 0 -105 Q-60 -110 -95 -60Z" fill="${p.hair || '#e5e7eb'}" ${O}/>`}
    ${p.glow ? `<circle cx="0" cy="-40" r="150" fill="none" stroke="${c}" stroke-width="10" opacity=".7"/>` : ''}
    ${p.oneHand ? '' : `<circle cx="-115" cy="150" r="28" fill="${p.skin || '#f2c28b'}" ${O}/>`}
    <circle cx="115" cy="150" r="28" fill="${p.skin || '#f2c28b'}" ${O}/>`,

  serpent: (c, p) => `
    <path d="M-220 140 Q-140 20 -60 140 T100 140 T220 60" fill="none" stroke="#111" stroke-width="72" stroke-linecap="round"/>
    <path d="M-220 140 Q-140 20 -60 140 T100 140 T220 60" fill="none" stroke="${p.body || '#16a34a'}" stroke-width="54" stroke-linecap="round"/>
    <ellipse cx="235" cy="35" rx="80" ry="58" fill="${p.body || '#16a34a'}" ${O}/>
    ${eye(250, 15, 16, '#fde047', '#111')}
    <path d="M305 50 L350 60 L330 50 L350 40Z" fill="#dc2626" ${O}/>`,

  sun: (c) => `${Array.from({ length: 12 }, (_, i) => `<path d="M0 -150 L18 -205 L-18 -205Z" fill="${c}" ${O} transform="rotate(${i * 30})"/>`).join('')}
    <circle r="135" fill="${c}" ${O}/>${eye(-45, -15, 16)}${eye(45, -15, 16)}<path d="M-40 45 Q0 80 40 45" fill="none" ${O}/>`,

  moon: () => `<path d="M60 -160 A170 170 0 1 0 60 160 A130 130 0 1 1 60 -160Z" fill="#f5f0c8" ${O}/>`,

  mountain: (c, p) => `<path d="M-280 180 L-60 -200 L40 -40 L110 -130 L300 180Z" fill="${p.body || '#57534e'}" ${O}/>
    <path d="M-60 -200 L-110 -110 L-70 -125 L-40 -95 L-15 -125Z" fill="#fff" ${O}/>`,

  chain: (c, p) => Array.from({ length: 6 }, (_, i) =>
    `<ellipse cx="${-250 + i * 100}" cy="0" rx="62" ry="34" fill="none" stroke="#111" stroke-width="30"/><ellipse cx="${-250 + i * 100}" cy="0" rx="62" ry="34" fill="none" stroke="${p.body || '#9ca3af'}" stroke-width="16"/>`).join('') +
    (p.broken ? `<path d="M-20 -60 L10 -10 L-15 10 L20 60" fill="none" stroke="#fde047" stroke-width="12"/>` : ''),

  ribbon: (c) => `<path d="M-300 0 C-150 -120 -50 120 100 0 S260 -80 300 -20" fill="none" stroke="${c}" stroke-width="40" stroke-linecap="round" opacity=".35"/>
    <path d="M-300 0 C-150 -120 -50 120 100 0 S260 -80 300 -20" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round"/>`,

  hand: (c, p) => `<path d="M-60 140 L-60 -10 Q-60 -40 -40 -40 L-40 -110 Q-40 -135 -20 -135 Q0 -135 0 -110 L0 -130 Q0 -155 20 -155 Q40 -155 40 -130 L40 -110 Q40 -135 60 -135 Q80 -135 80 -110 L80 40 Q80 140 20 140Z" fill="${p.skin || '#f2c28b'}" ${O}/>
    <path d="M-60 30 Q-110 -20 -95 -60 Q-80 -70 -60 -30" fill="${p.skin || '#f2c28b'}" ${O}/>`,

  cat: (c, p) => `<ellipse cx="0" cy="90" rx="120" ry="80" fill="${p.body || '#f59e0b'}" ${O}/>
    <path d="M110 110 Q220 80 190 -20" fill="none" stroke="#111" stroke-width="30" stroke-linecap="round"/><path d="M110 110 Q220 80 190 -20" fill="none" stroke="${p.body || '#f59e0b'}" stroke-width="16" stroke-linecap="round"/>
    <path d="M-90 -60 L-80 -150 L-30 -95Z M90 -60 L80 -150 L30 -95Z" fill="${p.body || '#f59e0b'}" ${O}/>
    <circle cx="0" cy="-30" r="100" fill="${p.body || '#f59e0b'}" ${O}/>${eye(-38, -40, 18, '#bef264')}${eye(38, -40, 18, '#bef264')}
    <path d="M-10 0 L10 0 L0 12Z" fill="#f472b6"/><path d="M-60 10 L-130 0 M-60 20 L-130 30 M60 10 L130 0 M60 20 L130 30" ${O}/>`,

  fish: (c, p) => `<path d="M-160 0 Q-40 -110 110 0 Q-40 110 -160 0Z" fill="${p.body || '#38bdf8'}" ${O}/><path d="M100 0 L190 -70 L190 70Z" fill="${p.body || '#38bdf8'}" ${O}/>${eye(-90, -15, 16)}`,

  tree: (c, p) => `<path d="M-40 260 L-30 40 Q-120 20 -150 -60 M30 40 L40 260 M-30 40 L30 40" fill="#7c4a1e" ${O}/>
    <path d="M-40 260 Q-25 120 -30 40 L30 40 Q25 120 40 260Z" fill="#7c4a1e" ${O}/>
    <circle cx="-110" cy="-60" r="110" fill="${p.body || '#15803d'}" ${O}/><circle cx="100" cy="-50" r="115" fill="${p.body || '#15803d'}" ${O}/><circle cx="0" cy="-160" r="130" fill="${p.body || '#16a34a'}" ${O}/>`,

  ship: (c, p) => `<path d="M-260 40 L260 40 Q220 150 0 150 Q-220 150 -260 40Z" fill="#92400e" ${O}/>
    <path d="M0 40 L0 -260" ${O}/><path d="M10 -250 Q170 -150 10 -20Z" fill="${p.body || '#fef3c7'}" ${O}/>
    <path d="M-260 40 Q-300 -20 -250 -60" fill="none" ${O}/>`,

  fire: (c) => `<path d="M0 160 Q-160 120 -120 -20 Q-90 40 -60 20 Q-120 -120 0 -220 Q-10 -110 60 -80 Q70 -140 110 -150 Q180 20 120 120 Q80 160 0 160Z" fill="#f97316" ${O}/>
    <path d="M0 150 Q-80 120 -50 30 Q-20 70 0 40 Q10 -40 50 -40 Q90 60 40 140Z" fill="#fde047"/>`,

  sword: (c) => `<path d="M-14 120 L-14 -230 L0 -270 L14 -230 L14 120Z" fill="#e5e7eb" ${O}/>
    <path d="M-80 120 L80 120 L80 145 L-80 145Z" fill="${c}" ${O}/><path d="M-14 145 L14 145 L14 240 L-14 240Z" fill="#7c2d12" ${O}/><circle cy="255" r="22" fill="${c}" ${O}/>`,

  eye: (c) => `<path d="M-230 0 Q0 -170 230 0 Q0 170 -230 0Z" fill="#fff" ${O}/><circle r="85" fill="${c}" ${O}/><circle r="40" fill="#111"/><circle cx="25" cy="-25" r="15" fill="#fff"/>`,

  wave: (c) => `<path d="M-300 120 Q-240 -40 -120 -60 Q-20 -70 0 20 Q-70 -10 -80 60 Q-40 120 60 100 L300 120Z" fill="#0ea5e9" ${O}/><path d="M-110 -40 Q-40 -50 -20 10" fill="none" stroke="#fff" stroke-width="12"/>`,

  bird: (c, p) => `<path d="M-200 -20 Q-100 -140 0 0 Q100 -140 200 -20 Q100 -60 0 40 Q-100 -60 -200 -20Z" fill="${p.body || '#f59e0b'}" ${O}/><circle cx="0" cy="10" r="38" fill="${p.body || '#f59e0b'}" ${O}/><path d="M30 0 L80 15 L30 30Z" fill="#fde047" ${O}/>`,

  lightning: (c) => `<path d="M40 -260 L-90 20 L0 20 L-50 260 L110 -40 L20 -40 L80 -260Z" fill="${c}" ${O}/>`,

  egg: (c) => `<ellipse rx="150" ry="200" fill="${c}" ${O}/><path d="M-145 -20 L-80 -60 L-20 0 L40 -70 L100 -10 L148 -40" fill="none" ${O}/>`,

  turtle: (c, p) => `<ellipse cx="0" cy="40" rx="260" ry="120" fill="${p.body || '#4d7c0f'}" ${O}/><path d="M-200 40 Q0 -200 200 40Z" fill="#65a30d" ${O}/>
    <path d="M-120 20 L-60 -60 L60 -60 L120 20" fill="none" ${O}/><ellipse cx="300" cy="40" rx="70" ry="50" fill="#a3e635" ${O}/>${eye(320, 25, 13)}
    <ellipse cx="-180" cy="150" rx="50" ry="30" fill="#a3e635" ${O}/><ellipse cx="180" cy="150" rx="50" ry="30" fill="#a3e635" ${O}/>`,

  hammer: (c) => `<path d="M-20 -40 L20 -40 L20 240 L-20 240Z" fill="#7c2d12" ${O}/><path d="M-130 -180 L130 -180 L130 -40 L-130 -40Z" fill="#9ca3af" ${O}/><path d="M-130 -110 L130 -110" ${O}/>`,

  palace: (c) => `<path d="M-260 200 L-260 -40 L260 -40 L260 200Z" fill="#e7d6b0" ${O}/><path d="M-300 -40 L0 -220 L300 -40Z" fill="${c}" ${O}/>` +
    [-200, -100, 0, 100, 200].map(x => `<path d="M${x - 22} 200 L${x - 22} 0 L${x + 22} 0 L${x + 22} 200Z" fill="#fff" ${O}/>`).join(''),

  scroll: (c, p) => `<path d="M-200 -120 L200 -120 L200 140 L-200 140Z" fill="#f5e6c4" ${O}/><circle cx="-200" cy="10" r="30" fill="#d4b483" ${O}/><circle cx="200" cy="10" r="30" fill="#d4b483" ${O}/>
    <text y="${18 + Math.min(110, 640 / Math.max(1, (p.label || '?').length)) * 0.35}" text-anchor="middle" font-size="${Math.min(110, 640 / Math.max(1, (p.label || '?').length))}" font-family="Bangers, Impact, sans-serif" font-weight="900" fill="#111"${(p.label || "").length > 4 ? ' textLength="350" lengthAdjust="spacingAndGlyphs"' : ""}>${p.label || '?'}</text>`,

  heart: (c) => `<path d="M0 160 Q-260 -20 -150 -150 Q-60 -220 0 -100 Q60 -220 150 -150 Q260 -20 0 160Z" fill="#ef4444" ${O}/>`,

  skull: () => `<path d="M-130 -20 Q-130 -190 0 -190 Q130 -190 130 -20 Q130 60 80 80 L80 140 L-80 140 L-80 80 Q-130 60 -130 -20Z" fill="#f5f5f4" ${O}/><circle cx="-50" cy="-30" r="38" fill="#111"/><circle cx="50" cy="-30" r="38" fill="#111"/><path d="M0 20 L-18 55 L18 55Z" fill="#111"/>`,

  monkey: (c, p) => `<path d="M120 160 Q260 180 230 40 Q210 -20 250 -60" fill="none" stroke="#111" stroke-width="30" stroke-linecap="round"/><path d="M120 160 Q260 180 230 40 Q210 -20 250 -60" fill="none" stroke="${p.body || '#b45309'}" stroke-width="16" stroke-linecap="round"/>
    <ellipse cx="0" cy="130" rx="110" ry="100" fill="${p.body || '#b45309'}" ${O}/><circle cx="-120" cy="-40" r="45" fill="${p.body || '#b45309'}" ${O}/><circle cx="120" cy="-40" r="45" fill="${p.body || '#b45309'}" ${O}/>
    <circle cx="0" cy="-40" r="110" fill="${p.body || '#b45309'}" ${O}/><path d="M-75 -40 Q-75 -110 0 -95 Q75 -110 75 -40 Q80 50 0 55 Q-80 50 -75 -40Z" fill="#fcd9a8" ${O}/>
    ${eye(-32, -50, 16)}${eye(32, -50, 16)}<path d="M-30 15 Q0 35 30 15" fill="none" ${O}/>${p.crown ? `<path d="M-60 -140 L-60 -185 L-30 -160 L0 -195 L30 -160 L60 -185 L60 -140Z" fill="${c}" ${O}/>` : ''}`,

  dragon: (c, p) => `<path d="M-60 40 Q-240 -120 -160 -240 Q-120 -120 -40 -60Z" fill="${p.wing || '#991b1b'}" ${O}/>
    <ellipse cx="0" cy="80" rx="170" ry="110" fill="${p.body || '#dc2626'}" ${O}/><path d="M80 20 Q160 -120 240 -110 Q300 -100 300 -60 Q300 -20 240 -20 Q190 -10 150 60Z" fill="${p.body || '#dc2626'}" ${O}/>
    <path d="M230 -110 L210 -170 L255 -120 Z M270 -105 L270 -165 L290 -110Z" fill="#fde047" ${O}/>${eye(250, -70, 16, '#fde047')}
    <path d="M-160 120 Q-300 160 -280 40" fill="none" stroke="#111" stroke-width="40" stroke-linecap="round"/><path d="M-160 120 Q-300 160 -280 40" fill="none" stroke="${p.body || '#dc2626'}" stroke-width="24" stroke-linecap="round"/>
    <path d="M-80 0 L-60 -40 L-40 0 L-20 -40 L0 0 L20 -40 L40 0" fill="#fde047" ${O}/>`,

  bull: (c, p) => `<path d="M-150 -90 Q-230 -110 -220 -180 M150 -90 Q230 -110 220 -180" fill="none" stroke="#f5f5f4" stroke-width="34" stroke-linecap="round"/>
    <path d="M-140 -80 Q-150 -170 0 -170 Q150 -170 140 -80 Q140 60 70 140 L-70 140 Q-140 60 -140 -80Z" fill="${p.body || '#57534e'}" ${O}/>
    <ellipse cx="0" cy="110" rx="80" ry="50" fill="#d6b8a0" ${O}/><circle cx="-25" cy="110" r="10"/><circle cx="25" cy="110" r="10"/>${eye(-60, -60, 20, '#fff', '#b91c1c')}${eye(60, -60, 20, '#fff', '#b91c1c')}`,

  boulder: () => `<path d="M-180 120 Q-220 -40 -100 -130 Q40 -200 160 -90 Q230 20 160 120Z" fill="#78716c" ${O}/><path d="M-60 -60 Q0 -90 40 -50 M60 40 Q100 20 120 60" fill="none" ${O}/>`,

  pot: (c) => `<path d="M-130 -100 L130 -100 Q200 40 120 160 L-120 160 Q-200 40 -130 -100Z" fill="#b45309" ${O}/><path d="M-150 -130 L150 -130 L150 -100 L-150 -100Z" fill="#92400e" ${O}/><path d="M-150 20 L150 20" stroke="${c}" stroke-width="16"/>`,

  rope: (c) => `<path d="M-320 0 Q-160 -60 0 0 T320 0" fill="none" stroke="#111" stroke-width="40" stroke-linecap="round"/><path d="M-320 0 Q-160 -60 0 0 T320 0" fill="none" stroke="#d4a373" stroke-width="24" stroke-linecap="round" stroke-dasharray="20 14"/>`,
};
if (typeof module !== 'undefined') module.exports = PROPS;
