/* =====================================================================
   art.js — векторная графика игры (персонажи, предметы, декор).
   ВРЕМЕННЫЕ РЕСУРСЫ: все рисунки здесь сделаны кодом (SVG) в единой
   стилистике и подлежат замене на финальные иллюстрации.
   Замена: в ASSET_OVERRIDES (js/main.js) указать путь к PNG/WebP для
   нужного ключа, например  'item:pencil': 'assets/objects/pencil.webp'.
   ===================================================================== */
(function () {
  const OL = '#4a2f1c';
  const S = (w = 3, c = OL) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const N = 'fill="none"';
  const shadow = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry || rx * 0.2}" fill="rgba(70,40,15,.18)"/>`;

  function shade(hex, amt) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const n = parseInt(c, 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  /* ---------------- ЦВЕТА (Белочка) ---------------- */
  const COLORS = {
    yellow: { hex: '#F5C531', name: 'жёлтый' },
    red: { hex: '#DB4437', name: 'красный' },
    blue: { hex: '#3D73D6', name: 'синий' },
    green: { hex: '#4DAA4A', name: 'зелёный' },
    white: { hex: '#FFFFFF', name: 'белый' }
  };
  const col = c => (COLORS[c] ? COLORS[c].hex : c);

  /* ---------------- ПЕРСОНАЖИ ---------------- */
  const PRE = {
    ryzhik: { fur: '#EF7B2D', light: '#FFF4E6', dark: '#3b2414', ears: 'fox', muzzle: 'fox', tail: 'fox', inner: '#F8C9AE' },
    fox: { fur: '#F07F33', light: '#FFF4E6', dark: '#3b2414', ears: 'fox', muzzle: 'fox', tail: 'fox', outfit: 'dress', cloth: '#9C6BCB', flower: true, inner: '#F8C9AE' },
    hare: { fur: '#C9C2BC', light: '#F8F5F1', dark: '#9b928b', ears: 'hare', muzzle: 'round', tail: 'puff', outfit: 'hoodie', cloth: '#3E7BC6', inner: '#F2B9C2', nose: '#E58C9A' },
    beaver: { fur: '#8C5A33', light: '#DDB88E', dark: '#5b3a20', ears: 'small', muzzle: 'beaver', tail: 'beaver', outfit: 'apron', cloth: '#6E9150' },
    wolf: { fur: '#8F959C', light: '#E7E9EB', dark: '#5f656b', ears: 'wolf', muzzle: 'wolf', tail: 'wolf', outfit: 'postman', cloth: '#2F5E9E', inner: '#d9b2a8' },
    bear: { fur: '#8B5530', light: '#D9AE7E', dark: '#5d391f', ears: 'bear', muzzle: 'bear', tail: 'stub', outfit: 'hoodie', cloth: '#F3E7D0' },
    squirrel: { fur: '#E2792B', light: '#FCE8D0', dark: '#9a4a17', ears: 'squirrel', muzzle: 'fox', tail: 'squirrel', inner: '#F6C2A6' },
    hedgehog: { fur: '#C99A6B', light: '#F2D9B8', dark: '#6B4A32', ears: 'small', muzzle: 'hedgehog', tail: 'none', spikes: '#6E4C33' },
    mouse: { fur: '#A8A8B4', light: '#EEEAF0', dark: '#7d7d8a', ears: 'mouse', muzzle: 'round', tail: 'mouse', outfit: 'dress', cloth: '#F29BB7', inner: '#F4B8C6', nose: '#E58C9A' },
    cat: { fur: '#F2973F', light: '#FFF1E0', dark: '#c4691f', ears: 'cat', muzzle: 'cat', tail: 'cat', inner: '#F8C9AE', stripes: true }
  };

  function ears(P) {
    let s = '';
    for (const k of [-1, 1]) {
      if (['fox', 'cat', 'squirrel', 'wolf'].includes(P.ears)) {
        const big = P.ears === 'wolf' ? 1.05 : 1;
        s += `<path d="M${k * 20},-38 L${k * 50 * big},-96 L${k * 60},-18 Z" fill="${P.fur}" ${S()}/>` +
          `<path d="M${k * 28},-38 L${k * 48 * big},-80 L${k * 52},-28 Z" fill="${P.inner || '#f3c3b0'}"/>`;
        if (P.ears === 'fox') s += `<path d="M${k * 42},-76 L${k * 50},-96 L${k * 55},-70 Z" fill="${P.dark}"/>`;
        if (P.ears === 'squirrel') s += `<path d="M${k * 48},-92 q${k * 4},-16 ${k * 12},-14 q${-k * 2},10 ${-k * 8},18 z" fill="${shade(P.fur, -0.15)}"/>`;
      } else if (P.ears === 'hare') {
        s += `<g transform="rotate(${k * 10} ${k * 24} -40)"><ellipse cx="${k * 24}" cy="-92" rx="16" ry="52" fill="${P.fur}" ${S()}/><ellipse cx="${k * 24}" cy="-88" rx="8" ry="40" fill="${P.inner}"/></g>`;
      } else if (P.ears === 'bear') {
        s += `<circle cx="${k * 44}" cy="-36" r="18" fill="${P.fur}" ${S()}/><circle cx="${k * 44}" cy="-36" r="9" fill="${P.light}"/>`;
      } else if (P.ears === 'mouse') {
        s += `<circle cx="${k * 50}" cy="-34" r="32" fill="${P.fur}" ${S()}/><circle cx="${k * 50}" cy="-34" r="21" fill="${P.inner}"/>`;
      } else if (P.ears === 'small') {
        s += `<circle cx="${k * 42}" cy="-36" r="11" fill="${P.fur}" ${S()}/>`;
      }
    }
    return s;
  }

  function head(kind, o = {}) {
    const P = Object.assign({}, PRE[kind], o);
    let s = ears(P);
    if (P.muzzle === 'hedgehog') {
      // колючки вокруг головы
      let sp = '';
      for (let i = 0; i < 13; i++) {
        const a = Math.PI * (0.95 + i * 0.085), r1 = 50, r2 = 78;
        const x1 = Math.cos(a - 0.13) * r1, y1 = Math.sin(a - 0.13) * r1 - 4, x2 = Math.cos(a) * r2, y2 = Math.sin(a) * r2 - 4, x3 = Math.cos(a + 0.13) * r1, y3 = Math.sin(a + 0.13) * r1 - 4;
        sp += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} L${x3.toFixed(1)},${y3.toFixed(1)}Z" fill="${P.spikes}" ${S(2.5)}/>`;
      }
      s = sp + s;
    }
    s += `<ellipse cx="0" cy="0" rx="58" ry="52" fill="${P.muzzle === 'hedgehog' ? P.light : P.fur}" ${S()}/>`;
    if (P.muzzle === 'hedgehog') s += `<path d="M-56,-10 Q-20,-58 30,-50 Q58,-40 58,-6 Q30,-30 0,-28 Q-30,-26 -56,-10Z" fill="${P.spikes}"/>`;
    if (['fox', 'cat'].includes(P.muzzle)) s += `<path d="M-58,4 Q-44,46 0,48 Q44,46 58,4 Q30,20 0,15 Q-30,20 -58,4Z" fill="${P.light}"/><path d="M-58,4 L-66,16 L-52,14Z M58,4 L66,16 L52,14Z" fill="${P.light}" ${S(2)}/>`;
    if (P.muzzle === 'wolf') s += `<path d="M-52,-2 Q-42,50 0,52 Q42,50 52,-2 Q26,12 0,8 Q-26,12 -52,-2Z" fill="${P.light}"/>`;
    if (['bear', 'round', 'beaver'].includes(P.muzzle)) s += `<ellipse cx="0" cy="20" rx="27" ry="21" fill="${P.light}"/>`;
    if (P.stripes) s += `<path d="M-10,-50 l4,14 M0,-52 l0,14 M10,-50 l-4,14" ${S(3, shade(P.fur, -0.25))}/>`;
    // глаза
    for (const k of [-1, 1]) s += `<ellipse cx="${k * 21}" cy="-4" rx="9" ry="11.5" fill="#2a1a10"/><circle cx="${k * 21 + 3}" cy="-8.5" r="3.4" fill="#fff"/><circle cx="${k * 21 - 2.5}" cy="0" r="1.6" fill="#fff"/>`;
    // щёчки
    s += `<circle cx="-36" cy="20" r="9" fill="rgba(240,110,110,.3)"/><circle cx="36" cy="20" r="9" fill="rgba(240,110,110,.3)"/>`;
    // нос
    const nose = P.nose || '#2a1a10';
    s += P.muzzle === 'round' ? `<ellipse cx="0" cy="12" rx="6" ry="4.5" fill="${nose}"/>` : `<ellipse cx="0" cy="${P.muzzle === 'bear' || P.muzzle === 'beaver' ? 12 : 14}" rx="8.5" ry="6" fill="${nose}"/>`;
    // рот
    s += `<g class="mouth">${o.happy ? `<path d="M-12,24 Q0,42 12,24 Z" fill="#8a2a2a" ${S(2)}/>` : `<path d="M-11,23 Q-5,31 0,24 Q5,31 11,23" ${N} ${S(2.5, '#2a1a10')}/>`}</g>`;
    if (P.muzzle === 'beaver') s += `<rect x="-8" y="27" width="16" height="13" rx="2" fill="#fff" ${S(2)}/><path d="M0,27 V40" ${S(1.5)}/>`;
    if (P.flower) s += `<g transform="translate(-40,-46)">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-9" rx="6" ry="9" fill="#F7A6C9" transform="rotate(${a})" ${S(1.5)}/>`).join('')}<circle r="5" fill="#F9D34A"/></g>`;
    if (P.outfit === 'postman' || o.cap) s += `<path d="M-50,-34 Q-46,-72 0,-74 Q46,-72 50,-34 Z" fill="${P.cloth}" ${S()}/><path d="M-56,-34 Q0,-20 66,-36 L70,-28 Q0,-10 -58,-26Z" fill="${shade(P.cloth, -0.25)}" ${S(2.5)}/><circle cx="0" cy="-58" r="7" fill="#F5C531" ${S(2)}/>`;
    return s;
  }

  function tail(P) {
    switch (P.tail) {
      case 'fox': return `<path d="M128,230 Q190,210 192,150 Q196,110 176,96 Q172,150 132,196Z" fill="${P.fur}" ${S()}/><path d="M176,96 Q196,110 192,150 Q184,138 170,130 Q178,114 176,96Z" fill="#fff" ${S(2.5)}/>`;
      case 'squirrel': return `<path d="M126,238 Q206,236 204,150 Q202,70 150,58 Q118,56 122,92 Q150,84 160,110 Q172,150 128,200Z" fill="${P.fur}" ${S()}/><path d="M150,70 Q190,84 190,140" ${N} ${S(3, shade(P.fur, -0.2))}/>`;
      case 'wolf': return `<path d="M128,236 Q186,226 196,170 Q198,138 182,124 Q174,180 132,204Z" fill="${P.fur}" ${S()}/><path d="M182,124 Q198,138 196,166 Q186,152 176,146Z" fill="${P.dark}"/>`;
      case 'beaver': return `<g transform="rotate(-25 150 250)"><ellipse cx="166" cy="250" rx="38" ry="20" fill="#5b3a20" ${S()}/><path d="M138,244 h56 M140,254 h54 M160,232 v36 M176,234 v32" ${S(1.5, '#3e2614')}/></g>`;
      case 'puff': return `<circle cx="146" cy="236" r="17" fill="#fff" ${S()}/>`;
      case 'stub': return `<circle cx="142" cy="236" r="12" fill="${P.fur}" ${S()}/>`;
      case 'mouse': return `<path d="M136,250 Q186,256 186,220 Q186,190 206,186" ${N} ${S(5, '#E9A6B6')}/>`;
      case 'cat': return `<path d="M136,246 Q190,246 190,196 Q190,170 176,160" ${N} ${S(16, OL)}/><path d="M136,246 Q190,246 190,196 Q190,170 176,160" ${N} stroke="${P.fur}" stroke-width="10" stroke-linecap="round"/>`;
      default: return '';
    }
  }

  function outfit(P) {
    const c = P.cloth;
    switch (P.outfit) {
      case 'dress': return `<path d="M62,160 Q58,205 46,262 Q100,284 154,262 Q142,205 138,160 Q100,146 62,160Z" fill="${c}" ${S()}/><path d="M78,156 Q100,172 122,156" ${N} ${S(3, '#fff')}/><path d="M70,236 Q100,246 130,236" ${N} ${S(2, shade(c, -0.2))}/>`;
      case 'hoodie': return `<path d="M58,160 Q52,228 60,252 L140,252 Q148,228 142,160 Q100,140 58,160Z" fill="${c}" ${S()}/><path d="M74,214 h52 v26 h-52Z" fill="${shade(c, -0.08)}" ${S(2)}/><circle cx="100" cy="186" r="7" fill="${shade(c, -0.3)}"/>`;
      case 'apron': return `<path d="M76,170 h48 v26 q14,30 10,62 h-68 q-4,-32 10,-62Z" fill="${c}" ${S()}/><path d="M76,172 L64,150 M124,172 L136,150" ${S(4, shade(c, -0.25))}/><rect x="88" y="208" width="24" height="16" rx="3" fill="${shade(c, -0.12)}" ${S(2)}/>`;
      case 'postman': return `<path d="M64,150 L140,236" ${S(7, '#7a4b2a')}/><rect x="120" y="220" width="42" height="34" rx="6" fill="#B07A45" ${S()}/><path d="M120,230 h42" ${S(2)}/>`;
      default: return '';
    }
  }

  function arm(x, a, P) {
    return `<g transform="translate(${x},166) rotate(${a})"><rect x="-11" y="-6" width="22" height="60" rx="11" fill="${P.fur}" ${S()}/><circle cx="0" cy="52" r="12" fill="${P.dark}" ${S(2.5)}/></g>`;
  }

  /** Полный рост, viewBox 0 0 200 300, точка опоры — (100,296). opts: arms:[l,r], happy */
  function animal(kind, o = {}) {
    const P = Object.assign({}, PRE[kind], o);
    const [aL, aR] = o.arms || [18, -18];
    let s = shadow(100, 294, 60, 9) + tail(P);
    s += `<g class="legs"><ellipse class="legL" cx="80" cy="270" rx="19" ry="24" fill="${P.fur}" ${S()}/><ellipse class="legR" cx="120" cy="270" rx="19" ry="24" fill="${P.fur}" ${S()}/>` +
      `<ellipse cx="78" cy="288" rx="22" ry="9" fill="${P.dark}" ${S(2.5)}/><ellipse cx="122" cy="288" rx="22" ry="9" fill="${P.dark}" ${S(2.5)}/></g>`;
    if (kind === 'hedgehog') s += `<path d="M56,178 Q40,230 62,262 L138,262 Q160,230 144,178Z" fill="${P.spikes}" ${S()}/>`;
    s += `<path d="M56,160 Q50,268 100,272 Q150,268 144,160 Q120,140 100,140 Q80,140 56,160Z" fill="${P.fur}" ${S()}/>`;
    s += `<ellipse cx="100" cy="214" rx="31" ry="42" fill="${P.light}"/>`;
    s += outfit(P);
    s += `<g class="armL">${arm(60, aL, P)}</g><g class="armR">${arm(140, aR, P)}</g>`;
    s += `<g class="head" transform="translate(100,92)">${head(kind, o)}</g>`;
    if (o.extra) s += o.extra;
    return s;
  }

  /* Рыжик — отдельный «риг» с подвижной лапой и якорем для предмета */
  function ryzhik(o = {}) {
    const P = PRE.ryzhik;
    let s = shadow(110, 314, 64, 10);
    s += `<g class="r-tail">${tail(Object.assign({}, P)).replace(/(\d+),/g, (m) => m)}</g>`;
    // рюкзак (выглядывает слева)
    s += `<path d="M40,164 Q24,170 26,214 Q30,246 56,246 L62,170Z" fill="#7C8B3B" ${S()}/><path d="M30,196 h22" ${S(2.5)}/>`;
    s += `<g class="r-legL"><ellipse cx="88" cy="286" rx="19" ry="26" fill="${P.fur}" ${S()}/><ellipse cx="86" cy="306" rx="23" ry="9" fill="${P.dark}" ${S(2.5)}/></g>`;
    s += `<g class="r-legR"><ellipse cx="132" cy="286" rx="19" ry="26" fill="${P.fur}" ${S()}/><ellipse cx="134" cy="306" rx="23" ry="9" fill="${P.dark}" ${S(2.5)}/></g>`;
    s += `<g class="r-body"><path d="M64,170 Q56,286 110,290 Q164,286 156,170 Q132,150 110,150 Q88,150 64,170Z" fill="${P.fur}" ${S()}/>` +
      `<ellipse cx="110" cy="228" rx="32" ry="44" fill="${P.light}"/>` +
      `<path d="M70,166 L92,250 M150,166 L128,250" ${S(6, '#5f6d2a')}/>` +
      `<path d="M62,148 Q110,176 158,148 L160,166 Q110,192 60,166Z" fill="#4E9A4B" ${S()}/>` +
      `<path d="M126,166 L146,226 L126,230 L114,172Z" fill="#4E9A4B" ${S()}/>` +
      `<path d="M128,206 l12,-2 M131,216 l12,-2 M76,160 l6,6 M96,166 l4,7" ${S(2.5, '#9fd27e')}/></g>`;
    s += `<g class="r-armB"><g transform="translate(68,176) rotate(16)"><rect x="-11" y="-6" width="22" height="62" rx="11" fill="${P.fur}" ${S()}/><circle cx="0" cy="54" r="12" fill="${P.dark}" ${S(2.5)}/></g></g>`;
    s += `<g class="r-head" transform="translate(110,100)">${head('ryzhik', { happy: o.happy })}</g>`;
    s += `<g class="r-armF"><g transform="translate(152,176)"><rect x="-11" y="-6" width="22" height="64" rx="11" fill="${P.fur}" ${S()}/><circle cx="0" cy="56" r="12.5" fill="${P.dark}" ${S(2.5)}/><circle class="r-hand" cx="0" cy="58" r="2" fill="none"/></g></g>`;
    return s;
  }

  /* Дети и прочие персонажи (viewBox 0 0 200 300) */
  function kid(girl, o = {}) {
    const skin = '#F6D2B6', hair = girl ? '#8B4A2B' : '#5a3a22', cloth = o.cloth || (girl ? '#F08AA9' : '#4C86D4');
    const [aL, aR] = o.arms || [18, -18];
    let s = shadow(100, 294, 52, 8);
    s += `<rect x="78" y="236" width="18" height="50" rx="8" fill="${girl ? skin : '#3d5a8a'}" ${S()}/><rect x="104" y="236" width="18" height="50" rx="8" fill="${girl ? skin : '#3d5a8a'}" ${S()}/>`;
    s += `<ellipse cx="84" cy="288" rx="16" ry="8" fill="#7a3b2a" ${S(2)}/><ellipse cx="116" cy="288" rx="16" ry="8" fill="#7a3b2a" ${S(2)}/>`;
    s += girl ? `<path d="M70,150 Q60,210 52,250 Q100,266 148,250 Q140,210 130,150 Q100,140 70,150Z" fill="${cloth}" ${S()}/>` : `<path d="M68,150 Q64,200 70,244 L130,244 Q136,200 132,150 Q100,140 68,150Z" fill="${cloth}" ${S()}/>`;
    s += `<g transform="translate(70,160) rotate(${aL})"><rect x="-9" y="-4" width="18" height="56" rx="9" fill="${cloth}" ${S()}/><circle cx="0" cy="54" r="10" fill="${skin}" ${S(2)}/></g>`;
    s += `<g transform="translate(130,160) rotate(${aR})"><rect x="-9" y="-4" width="18" height="56" rx="9" fill="${cloth}" ${S()}/><circle cx="0" cy="54" r="10" fill="${skin}" ${S(2)}/></g>`;
    s += `<g transform="translate(100,96)">`;
    if (girl) s += `<path d="M-50,-10 Q-70,40 -56,70 L-36,60 Q-46,20 -40,0Z M50,-10 Q70,40 56,70 L36,60 Q46,20 40,0Z" fill="${hair}" ${S()}/>`;
    s += `<circle r="48" fill="${skin}" ${S()}/>`;
    s += girl ? `<path d="M-50,-4 Q-50,-56 0,-56 Q50,-56 50,-4 Q30,-30 0,-30 Q-26,-30 -50,-4Z" fill="${hair}" ${S()}/><circle cx="34" cy="-42" r="9" fill="#F5C531" ${S(2)}/>` :
      `<path d="M-48,-8 Q-50,-54 0,-54 Q48,-54 48,-8 Q20,-28 -8,-26 Q-30,-24 -48,-8Z" fill="${hair}" ${S()}/>`;
    for (const k of [-1, 1]) s += `<ellipse cx="${k * 17}" cy="2" rx="6" ry="8" fill="#2a1a10"/><circle cx="${k * 17 + 2}" cy="-1" r="2.2" fill="#fff"/>`;
    s += `<circle cx="-30" cy="18" r="7" fill="rgba(240,110,110,.35)"/><circle cx="30" cy="18" r="7" fill="rgba(240,110,110,.35)"/><path d="M-9,22 Q0,30 9,22" ${N} ${S(2.5, '#7a2a2a')}/></g>`;
    return s;
  }

  function hen(o = {}) {
    return shadow(100, 292, 56, 8) + `<path d="M84,250 v36 M116,250 v36 M74,288 h20 M106,288 h20" ${S(5, '#E8A33A')}/>` +
      `<path d="M150,150 Q190,120 180,180 Q170,210 150,200Z" fill="#fff" ${S()}/>` +
      `<ellipse cx="100" cy="200" rx="64" ry="56" fill="#fff" ${S()}/><path d="M80,190 Q110,170 132,196 Q110,214 82,206Z" fill="#f1ece4" ${S(2)}/>` +
      `<circle cx="82" cy="120" r="40" fill="#fff" ${S()}/><path d="M66,84 q6,-18 14,-4 q6,-16 14,0 q8,-12 10,6Z" fill="#E0463A" ${S(2.5)}/>` +
      `<path d="M44,120 L26,128 L44,136Z" fill="#F2B233" ${S(2.5)}/><path d="M50,138 q-6,12 4,16 q6,-6 2,-16z" fill="#E0463A"/>` +
      `<ellipse cx="68" cy="114" rx="6" ry="8" fill="#2a1a10"/><circle cx="70" cy="111" r="2.2" fill="#fff"/><circle cx="60" cy="130" r="7" fill="rgba(240,110,110,.35)"/>`;
  }

  /** птичка: viewBox 0 0 100 100, wings — анимируются классом .wing */
  function bird(o = {}) {
    const c = o.c || '#5B9BD8';
    return `<g class="wing w2"><path d="M50,50 Q40,18 18,22 Q30,42 46,56Z" fill="${shade(c, -0.15)}" ${S(2.5)}/></g>` +
      `<path d="M20,58 Q34,34 62,40 Q86,44 84,60 Q80,78 52,78 Q30,78 20,58Z" fill="${c}" ${S(2.5)}/>` +
      `<path d="M24,60 L6,52 L12,66Z" fill="${shade(c, -0.2)}" ${S(2.5)}/><path d="M48,64 Q62,74 76,62 Q70,76 52,76Z" fill="#FCE9C8"/>` +
      `<circle cx="72" cy="48" r="4" fill="#2a1a10"/><circle cx="73.4" cy="46.6" r="1.3" fill="#fff"/><path d="M84,52 L96,56 L84,60Z" fill="#F2B233" ${S(2)}/>` +
      `<g class="wing"><path d="M52,52 Q56,20 34,10 Q32,36 42,58Z" fill="${shade(c, 0.12)}" ${S(2.5)}/></g>`;
  }

  /* ---------------- ПРЕДМЕТЫ (viewBox 0 0 100 100) ---------------- */
  // rest — доля высоты, на которой находится «низ» предмета (для укладывания на поверхность)
  const REST = { pen: 0.6, pencil: 0.6, spoon: 0.64, fork: 0.62, brush: 0.6, ruler: 0.62, knife: 0.62, key: 0.66, nail: 0.66, hammer: 0.82, ribbon: 0.78, button: 0.88, star: 0.92, handle: 0.84, lid: 0.7, wheel: 0.92 };

  const I = {};
  I.pen = (o) => { const c = o.c || '#2F6FD6'; return `<rect x="8" y="44" width="70" height="12" rx="6" fill="${c}" ${S(2.5)}/><path d="M78,44 L94,50 L78,56Z" fill="#E7E7E7" ${S(2.5)}/><rect x="8" y="44" width="16" height="12" rx="5" fill="${shade(c, -0.3)}" ${S(2.5)}/><path d="M24,41 h26" ${S(4, shade(c, -0.35))}/><path d="M30,47 h40" ${S(2, 'rgba(255,255,255,.6)')}/>`; };
  I.pencil = (o) => `<path d="M16,43 H76 V57 H16Z" fill="#F4B832" ${S(2.5)}/><path d="M16,50 H76" ${S(1.5, '#d9971b')}/><path d="M76,43 L94,50 L76,57Z" fill="#EBC795" ${S(2.5)}/><path d="M88,47.6 L94,50 L88,52.4Z" fill="#333"/><rect x="5" y="43" width="9" height="14" rx="3" fill="#F28A8A" ${S(2.5)}/><rect x="12" y="43" width="5" height="14" fill="#C4C4C4" ${S(2)}/>`;
  I.notebook = () => `${shadow(52, 94, 36, 5)}<rect x="20" y="14" width="62" height="78" rx="5" fill="#5DB25A" ${S()}/><rect x="40" y="28" width="32" height="16" rx="2" fill="#fff" ${S(2)}/><path d="M44,34 h24 M44,39 h18" ${S(1.5, '#9bbf98')}/>${[22, 34, 46, 58, 70, 82].map(y => `<circle cx="21" cy="${y}" r="4" ${N} ${S(2.5, '#777')}/>`).join('')}`;
  I.book = (o) => o.open ?
    `${shadow(50, 92, 46, 5)}<path d="M4,40 Q26,30 50,40 Q74,30 96,40 L96,86 Q74,78 50,88 Q26,78 4,86Z" fill="#D9542A" ${S()}/><path d="M8,36 Q28,26 50,38 L50,82 Q28,72 8,80Z" fill="#FFFDF4" ${S(2.5)}/><path d="M92,36 Q72,26 50,38 L50,82 Q72,72 92,80Z" fill="#FFFDF4" ${S(2.5)}/><path d="M16,46 Q30,40 44,48 M16,56 Q30,50 44,58 M56,48 Q70,40 84,46 M56,58 Q70,50 84,56" ${S(1.5, '#c9bfa8')}/>` :
    `${shadow(50, 92, 44, 5)}<path d="M10,50 L70,40 L92,52 L92,72 L32,84 L10,72Z" fill="#F7F0DE" ${S(2.5)}/><path d="M10,50 L70,40 L90,50 L30,62Z" fill="#E25B2C" ${S(2.5)}/><path d="M10,50 L30,62 L30,84 L10,72Z" fill="#C2461F" ${S(2.5)}/><path d="M34,66 L90,56 M34,72 L90,62 M34,78 L90,68" ${S(1.2, '#cfc3a5')}/><path d="M60,44 l4,-1 l2,22 l-3,-3 l-3,4Z" fill="#F5C531"/>`;
  I.table = (o) => { const f = o.mat === 'wood' ? 'url(#wood)' : '#C88A4F'; return `${shadow(50, 96, 48, 4)}<rect x="12" y="44" width="8" height="50" rx="2" fill="${shade('#C88A4F', -0.15)}" ${S(2.5)}/><rect x="80" y="44" width="8" height="50" rx="2" fill="${shade('#C88A4F', -0.15)}" ${S(2.5)}/><rect x="4" y="34" width="92" height="12" rx="3" fill="${f}" ${S(2.5)}/><rect x="10" y="46" width="80" height="7" fill="${shade('#C88A4F', -0.25)}" ${S(2)}/>`; };
  I.box = (o) => o.open ?
    `${shadow(50, 96, 44, 4)}<path d="M14,40 L4,22 L30,30Z M86,40 L96,22 L70,30Z" fill="#D8A465" ${S(2.5)}/><path d="M14,40 H86 V94 H14Z" fill="#C8904F" ${S(2.5)}/><path d="M14,40 L24,30 H76 L86,40Z" fill="#7a5530" ${S(2.5)}/><path d="M44,40 v54" ${S(2, '#a87437')}/>` :
    `${shadow(50, 96, 44, 4)}<path d="M14,44 H86 V94 H14Z" fill="#C8904F" ${S(2.5)}/><path d="M10,34 H90 V48 H10Z" fill="#D8A465" ${S(2.5)}/><path d="M38,34 v14 h24 v-14" ${S(2, '#a87437')} ${N}/>`;
  I.box_front = () => `<path d="M14,40 H86 V94 H14Z" fill="#C8904F" ${S(2.5)}/><path d="M44,40 v54" ${S(2, '#a87437')}/>`;
  I.spoon = (o) => { const c = o.mat === 'wood' ? '#C98A4B' : '#C6CED6'; return `<rect x="6" y="46" width="54" height="8" rx="4" fill="${c}" ${S(2.5)}/><ellipse cx="74" cy="50" rx="19" ry="12" fill="${c}" ${S(2.5)}/><ellipse cx="72" cy="47" rx="8" ry="4" fill="rgba(255,255,255,.55)"/>`; };
  I.fork = () => `<rect x="6" y="46" width="52" height="8" rx="4" fill="#C6CED6" ${S(2.5)}/><path d="M56,42 H70 V58 H56Z" fill="#C6CED6" ${S(2.5)}/><path d="M70,43 H94 M70,48 H94 M70,52 H94 M70,57 H94" ${S(3.2, '#8f99a3')}/>`;
  I.brush = () => `<rect x="6" y="46" width="50" height="8" rx="4" fill="#B5733A" ${S(2.5)}/><rect x="56" y="43" width="12" height="14" rx="2" fill="#C6CED6" ${S(2.5)}/><path d="M68,43 Q86,44 96,50 Q86,56 68,57Z" fill="#3a2a20" ${S(2.5)}/><path d="M84,46 Q92,48 96,50 Q92,52 84,54Z" fill="#E24B3B"/>`;
  I.ruler = () => `<rect x="4" y="40" width="92" height="20" rx="3" fill="#F7D25A" ${S(2.5)}/>${Array.from({ length: 11 }, (_, i) => `<path d="M${10 + i * 8},40 v${i % 2 ? 6 : 10}" ${S(1.5)}/>`).join('')}`;
  I.key = (o) => { const c = o.mat === 'iron' ? '#7d858c' : o.mat === 'metal' ? '#B9C2CA' : '#E5B93A'; return `<circle cx="24" cy="50" r="15" ${N} ${S(13)}/><circle cx="24" cy="50" r="15" ${N} stroke="${c}" stroke-width="8"/><rect x="38" y="45" width="54" height="10" rx="3" fill="${c}" ${S(2.5)}/><path d="M78,55 v10 h6 v-10 M66,55 v8 h6 v-8" fill="${c}" ${S(2.5)}/>`; };
  I.ball = (o) => { const c = o.c ? col(o.c) : (o.mat === 'rubber' ? '#D9423A' : '#E8553E'); return `${shadow(50, 94, 32, 5)}<circle cx="50" cy="56" r="37" fill="${c}" ${S()}/><path d="M18,44 Q50,64 82,44" ${N} ${S(5, o.mat === 'rubber' ? '#3a3a3a' : '#fff')}/><path d="M50,19 Q36,56 50,93" ${N} ${S(4, o.mat === 'rubber' ? '#3a3a3a' : '#F5C531')}/><ellipse cx="36" cy="36" rx="9" ry="6" fill="rgba(255,255,255,.55)"/>`; };
  I.chair = (o) => { const f = o.mat === 'wood' ? 'url(#wood)' : (o.c ? col(o.c) : '#C27B3F'); return `${shadow(50, 96, 38, 4)}<rect x="22" y="58" width="7" height="38" fill="${f}" ${S(2.5)}/><rect x="71" y="58" width="7" height="38" fill="${f}" ${S(2.5)}/><rect x="24" y="8" width="52" height="44" rx="8" fill="${f}" ${S(2.5)}/><rect x="32" y="16" width="36" height="12" rx="4" fill="rgba(0,0,0,.08)"/><rect x="16" y="50" width="68" height="12" rx="4" fill="${f}" ${S(2.5)}/>`; };
  I.cup = (o) => { const c = o.c ? col(o.c) : '#F2F2F2', h = o.handle !== false; return `${shadow(46, 94, 30, 4)}${h ? `<path d="M72,46 Q94,46 92,62 Q90,78 70,76" ${N} ${S(12)}/><path d="M72,46 Q94,46 92,62 Q90,78 70,76" ${N} stroke="${c}" stroke-width="7"/>` : ''}<path d="M18,34 H76 L70,84 Q46,96 24,84Z" fill="${c}" ${S(2.5)}/><ellipse cx="47" cy="34" rx="29" ry="7" fill="${shade(c, -0.15)}" ${S(2.5)}/><path d="M28,52 q20,8 40,0" ${N} ${S(4, '#E35A4A')}/>`; };
  I.handle = () => `<path d="M30,30 Q66,30 64,56 Q62,80 30,78" ${N} ${S(13)}/><path d="M30,30 Q66,30 64,56 Q62,80 30,78" ${N} stroke="#F2F2F2" stroke-width="8"/>`;
  I.star = () => `${shadow(50, 95, 30, 4)}<path d="M50,8 L61,38 L93,39 L67,58 L77,90 L50,71 L23,90 L33,58 L7,39 L39,38Z" fill="#F7C93A" ${S()}/><path d="M50,22 L56,40" ${S(3, 'rgba(255,255,255,.7)')}/>`;
  I.ribbon = () => `<path d="M50,54 Q20,24 10,40 Q2,58 50,58 Q98,58 90,40 Q80,24 50,54Z" fill="#EB6FA0" ${S(2.5)}/><path d="M46,58 L30,84 L40,82 L44,90 L50,62 L56,90 L60,82 L70,84 L54,58Z" fill="#D9558A" ${S(2.5)}/><circle cx="50" cy="56" r="7" fill="#F28DB5" ${S(2.5)}/>`;
  I.button = () => `${shadow(50, 92, 30, 4)}<circle cx="50" cy="52" r="36" fill="#3F8FD8" ${S()}/><circle cx="50" cy="52" r="26" ${N} ${S(3, '#2d6fb0')}/>${[[42, 44], [58, 44], [42, 60], [58, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#1f4f80"/>`).join('')}`;
  I.house = () => `${shadow(50, 96, 44, 4)}<path d="M16,48 H84 V94 H16Z" fill="#F3D9A4" ${S(2.5)}/><path d="M8,50 L50,12 L92,50Z" fill="#D9573B" ${S(2.5)}/><rect x="42" y="64" width="18" height="30" rx="3" fill="#9B5B2E" ${S(2.5)}/><rect x="22" y="58" width="14" height="14" fill="#BFE3F5" ${S(2.5)}/><rect x="66" y="58" width="12" height="14" fill="#BFE3F5" ${S(2.5)}/>`;
  I.wardrobe = (o) => { const f = o.mat === 'wood' ? 'url(#wood)' : '#C27B3F'; return o.open ?
    `${shadow(50, 97, 46, 3)}<rect x="22" y="4" width="56" height="90" rx="3" fill="#5c3a22" ${S(2.5)}/><path d="M30,16 H70" ${S(3, '#a8a8a8')}/><rect x="22" y="80" width="56" height="14" fill="${f}" ${S(2.5)}/><path d="M22,4 L4,12 L4,90 L22,94Z M78,4 L96,12 L96,90 L78,94Z" fill="${f}" ${S(2.5)}/>` :
    `${shadow(50, 97, 40, 3)}<rect x="18" y="4" width="64" height="90" rx="3" fill="${f}" ${S(2.5)}/><path d="M50,4 V94" ${S(2.5)}/><circle cx="45" cy="50" r="3" fill="#F5C531" ${S(1.5)}/><circle cx="55" cy="50" r="3" fill="#F5C531" ${S(1.5)}/><path d="M18,86 H82" ${S(2)}/>`; };
  I.bed = () => `${shadow(50, 96, 46, 4)}<rect x="6" y="30" width="12" height="64" rx="3" fill="#B5733A" ${S(2.5)}/><rect x="84" y="52" width="10" height="42" rx="3" fill="#B5733A" ${S(2.5)}/><rect x="14" y="62" width="76" height="16" rx="4" fill="#fff" ${S(2.5)}/><rect x="18" y="50" width="22" height="14" rx="6" fill="#fff" ${S(2.5)}/><path d="M38,60 H90 V80 H38Z" fill="#6FA8DC" ${S(2.5)}/><path d="M46,66 h36" ${S(2, '#9ec5ea')}/>`;
  I.cube = (o) => { const c = o.c || '#E8553E'; return `${shadow(50, 95, 34, 4)}<path d="M50,20 L84,34 L50,48 L16,34Z" fill="${shade(c, 0.25)}" ${S(2.5)}/><path d="M16,34 L50,48 L50,92 L16,78Z" fill="${c}" ${S(2.5)}/><path d="M84,34 L50,48 L50,92 L84,78Z" fill="${shade(c, -0.15)}" ${S(2.5)}/><circle cx="33" cy="62" r="6" fill="#fff"/><circle cx="67" cy="62" r="6" fill="#fff"/>`; };
  I.toycar = (o) => { const c = o.mat === 'iron' ? '#8E979F' : (o.c || '#E3483A'); return `${shadow(50, 94, 44, 4)}<path d="M6,74 V58 Q8,50 20,48 L30,32 Q34,28 42,28 H64 Q70,28 74,34 L82,48 Q94,50 94,60 V74Z" fill="${c}" ${S(2.5)}/><path d="M34,34 H48 V48 H28Z M54,34 H66 L74,48 H54Z" fill="#CFEFFF" ${S(2)}/>${o.mat === 'iron' ? '<circle cx="16" cy="62" r="2" fill="#555"/><circle cx="84" cy="62" r="2" fill="#555"/><circle cx="50" cy="64" r="2" fill="#555"/>' : ''}<circle cx="26" cy="78" r="11" fill="#333" ${S(2.5)}/><circle cx="74" cy="78" r="11" fill="#333" ${S(2.5)}/><circle cx="26" cy="78" r="4" fill="#bbb"/><circle cx="74" cy="78" r="4" fill="#bbb"/>`; };
  I.flower = (o) => { const c = o.c || '#E8505B'; return `<path d="M50,94 Q48,70 50,46" ${N} ${S(5, '#3f8a3c')}/><path d="M50,74 Q30,62 24,70 Q34,82 50,78Z M50,66 Q68,54 76,62 Q66,74 50,70Z" fill="#59ad4f" ${S(2)}/>${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="50" cy="20" rx="9" ry="14" fill="${c}" transform="rotate(${a} 50 34)" ${S(2)}/>`).join('')}<circle cx="50" cy="34" r="8" fill="#F7C93A" ${S(2)}/>`; };
  I.gift = (o) => { const c = o.c || '#E34B6B'; return `${shadow(50, 96, 40, 4)}<rect x="14" y="44" width="72" height="50" rx="3" fill="${c}" ${S(2.5)}/><rect x="10" y="32" width="80" height="16" rx="3" fill="${shade(c, 0.15)}" ${S(2.5)}/><rect x="44" y="32" width="12" height="62" fill="#F7D25A" ${S(2)}/><path d="M50,32 Q30,10 26,24 Q24,34 50,32 Q76,34 74,24 Q70,10 50,32Z" fill="#F7D25A" ${S(2.5)}/>`; };

  // Лисичка: карточки-рисунки (условные детали рисунка)
  I.tail_fox = () => `<path d="M14,80 Q20,30 60,20 Q90,14 92,34 Q70,30 60,44 Q44,66 14,80Z" fill="#F07F33" ${S()}/><path d="M60,20 Q90,14 92,34 Q80,32 72,34 Q70,24 60,20Z" fill="#fff" ${S(2.5)}/>`;
  I.tail_wolf = () => `<path d="M12,78 Q20,36 58,24 Q86,18 90,34 Q70,32 58,46 Q42,66 12,78Z" fill="#8F959C" ${S()}/><path d="M74,22 Q86,18 90,34 Q82,32 76,32Z" fill="#5f656b"/>`;
  I.tail_hare = () => `<circle cx="50" cy="54" r="26" fill="#fff" ${S()}/><path d="M34,46 q6,-8 14,-4 M52,64 q8,2 12,-6" ${S(2, '#ddd')}/>`;
  I.tail_squirrel = () => `<path d="M24,88 Q6,60 20,36 Q36,8 66,14 Q92,22 86,46 Q80,64 60,56 Q72,40 58,34 Q40,32 40,54 Q42,74 56,88Z" fill="#E2792B" ${S()}/><path d="M30,40 Q44,22 66,24" ${N} ${S(3, '#b9581a')}/>`;
  I.ears_hare = () => `<g transform="rotate(-12 38 80)"><ellipse cx="38" cy="46" rx="12" ry="38" fill="#C9C2BC" ${S()}/><ellipse cx="38" cy="48" rx="6" ry="28" fill="#F2B9C2"/></g><g transform="rotate(12 62 80)"><ellipse cx="62" cy="46" rx="12" ry="38" fill="#C9C2BC" ${S()}/><ellipse cx="62" cy="48" rx="6" ry="28" fill="#F2B9C2"/></g>`;
  I.ear_hare = () => `<ellipse cx="50" cy="48" rx="14" ry="40" fill="#C9C2BC" ${S()}/><ellipse cx="50" cy="50" rx="7" ry="30" fill="#F2B9C2"/>`;
  const pawDraw = (x, y, c, d) => `<g transform="translate(${x},${y})"><rect x="-12" y="-34" width="24" height="44" rx="12" fill="${c}" ${S(2.5)}/><ellipse cx="0" cy="10" rx="15" ry="11" fill="${d}" ${S(2.5)}/><circle cx="-7" cy="4" r="3" fill="${shade(d, 0.3)}"/><circle cx="0" cy="2" r="3" fill="${shade(d, 0.3)}"/><circle cx="7" cy="4" r="3" fill="${shade(d, 0.3)}"/></g>`;
  I.paws_bear = () => pawDraw(32, 60, '#8B5530', '#5d391f') + pawDraw(68, 60, '#8B5530', '#5d391f');
  I.paw_fox = () => pawDraw(50, 60, '#F07F33', '#3b2414');
  I.paw_wolf = () => pawDraw(50, 60, '#8F959C', '#4f555b');
  I.head_bear = () => `<g transform="translate(50,56) scale(.62)">${head('bear')}</g>`;

  // Одежда (цвет c)
  I.scarf = (o) => { const c = col(o.c || 'green'); return `<path d="M14,30 Q50,46 86,30 L88,44 Q50,60 12,44Z" fill="${c}" ${S(2.5)}/><path d="M60,46 L70,88 L54,90 L48,50Z" fill="${c}" ${S(2.5)}/><path d="M56,88 v6 M62,88 v6 M68,87 v6" ${S(2)}/><path d="M24,38 l4,8 M40,42 l2,9 M54,74 h12" ${S(3, shade(c, o.c === 'white' ? -0.15 : 0.3))}/>`; };
  I.hat = (o) => { const c = col(o.c || 'blue'); return `${shadow(50, 92, 36, 4)}<path d="M16,74 Q14,28 50,24 Q86,28 84,74Z" fill="${c}" ${S(2.5)}/><rect x="12" y="68" width="76" height="20" rx="8" fill="${shade(c, o.c === 'white' ? -0.08 : -0.15)}" ${S(2.5)}/><circle cx="50" cy="20" r="11" fill="${shade(c, 0.35)}" ${S(2.5)}/><path d="M30,40 v26 M50,32 v34 M70,40 v26" ${S(2, shade(c, -0.12))}/>`; };
  I.vest = (o) => { const c = col(o.c || '#7B5BA6'); return `<path d="M30,10 L18,24 L16,90 H48 V38 L40,14Z M70,10 L82,24 L84,90 H52 V38 L60,14Z" fill="${c}" ${S(2.5)}/><circle cx="46" cy="52" r="3" fill="#F5C531"/><circle cx="46" cy="66" r="3" fill="#F5C531"/><circle cx="46" cy="80" r="3" fill="#F5C531"/>`; };
  I.mittens = (o) => { const c = col(o.c || 'red'), m = (x) => `<path d="M${x},88 V40 Q${x},20 ${x + 16},20 Q${x + 32},20 ${x + 32},40 V88Z" fill="${c}" ${S(2.5)}/><path d="M${x + 30},52 q10,-6 12,6 q0,10 -12,10" fill="${c}" ${S(2.5)}/><rect x="${x - 2}" y="76" width="36" height="12" rx="4" fill="#fff" ${S(2)}/>`; return m(8) + m(52); };
  I.skirt = (o) => { const c = col(o.c || 'blue'); return `<rect x="28" y="18" width="44" height="12" rx="3" fill="${shade(c, -0.15)}" ${S(2.5)}/><path d="M28,30 H72 L90,86 Q50,96 10,86Z" fill="${c}" ${S(2.5)}/><path d="M40,32 L30,88 M60,32 L70,88 M50,32 V92" ${S(2, shade(c, -0.15))}/>`; };
  I.dress = (o) => { const c = col(o.c || 'red'); return `<path d="M34,8 L28,16 L36,40 L14,90 Q50,98 86,90 L64,40 L72,16 L66,8 Q50,20 34,8Z" fill="${c}" ${S(2.5)}/><path d="M36,40 Q50,46 64,40" ${N} ${S(2.5)}/><path d="M24,80 Q50,88 76,80" ${N} ${S(2, o.c === 'white' ? '#ccc' : '#fff')}/>`; };
  I.coat = (o) => { const c = col(o.c || 'blue'); return `<path d="M34,8 L14,18 L8,62 L18,64 L22,36 L22,92 H78 L78,36 L82,64 L92,62 L86,18 L66,8 L50,30Z" fill="${c}" ${S(2.5)}/><path d="M50,30 V92" ${S(2.5)}/>${[44, 58, 72].map(y => `<circle cx="56" cy="${y}" r="3" fill="#333"/>`).join('')}<path d="M34,8 L42,26 L50,30 L58,26 L66,8" fill="${shade(c, -0.15)}" ${S(2.5)}/>`; };
  I.shirt = (o) => { const c = col(o.c || 'white'); return `<path d="M34,10 L14,20 L6,46 L20,50 L24,38 V90 H76 V38 L80,50 L94,46 L86,20 L66,10 L50,22Z" fill="${c}" ${S(2.5)}/><path d="M34,10 L42,24 L50,22 L58,24 L66,10" fill="${shade(c, -0.08)}" ${S(2.5)}/><path d="M50,24 V90" ${S(2)}/>${[38, 52, 66, 80].map(y => `<circle cx="54" cy="${y}" r="2.5" fill="#888"/>`).join('')}`; };
  I.tshirt = (o) => { const c = col(o.c || 'yellow'); return `<path d="M30,8 Q34,26 50,26 Q66,26 70,8 L80,12 L76,40 L80,92 H20 L24,40 L20,12Z" fill="${c}" ${S(2.5)}/><path d="M30,8 Q34,26 50,26 Q66,26 70,8" ${N} ${S(2.5)}/>`; };
  I.sweater = (o) => { const c = col(o.c || 'red'); return `<path d="M32,8 L12,18 L4,74 L18,76 L24,36 V90 H76 V36 L82,76 L96,74 L88,18 L68,8 Q50,22 32,8Z" fill="${c}" ${S(2.5)}/><rect x="24" y="82" width="52" height="8" fill="${shade(c, -0.15)}" ${S(2)}/><path d="M30,46 h40 M30,56 h40" ${S(2, shade(c, 0.25))}/>`; };
  I.sock = (o) => { const c = col(o.c || 'white'); return `<path d="M36,8 H64 V58 L82,70 Q92,80 82,90 Q72,96 54,88 L36,74Z" fill="${c}" ${S(2.5)}/><rect x="34" y="8" width="32" height="12" fill="${shade(c, -0.1)}" ${S(2.5)}/><path d="M66,82 q8,-2 10,6" ${S(2, '#bbb')}/>`; };
  I.kerchief = (o) => { const c = col(o.c || 'blue'); return `<path d="M10,20 H90 V86 H10Z" fill="${c}" ${S(2.5)}/><path d="M18,28 H82 V78 H18Z" ${N} ${S(3, '#fff')} stroke-dasharray="6 5"/><circle cx="50" cy="53" r="9" fill="${shade(c, 0.35)}"/>`; };
  I.bag = (o) => { const c = col(o.c || 'blue'); return `${shadow(50, 94, 34, 4)}<path d="M34,40 Q34,14 50,14 Q66,14 66,40" ${N} ${S(5, shade(c, -0.3))}/><path d="M16,40 H84 L78,92 H22Z" fill="${c}" ${S(2.5)}/><path d="M16,40 H84 L80,56 H20Z" fill="${shade(c, -0.12)}" ${S(2.5)}/><circle cx="50" cy="56" r="4" fill="#F5C531" ${S(1.5)}/>`; };
  I.towel = (o) => { const c = col(o.c || 'blue'); return `${shadow(50, 92, 40, 4)}<rect x="10" y="30" width="80" height="58" rx="6" fill="${c}" ${S(2.5)}/><path d="M10,46 H90 M10,72 H90" ${S(5, shade(c, 0.35))}/><path d="M14,88 v6 M24,88 v6 M34,88 v6 M44,88 v6 M54,88 v6 M64,88 v6 M74,88 v6 M84,88 v6" ${S(2)}/>`; };
  I.rose = (o) => { const c = col(o.c || 'red'); return `<path d="M50,96 Q52,70 50,44" ${N} ${S(5, '#3f8a3c')}/><path d="M50,72 Q30,60 26,70 Q38,80 50,76Z" fill="#59ad4f" ${S(2)}/><circle cx="50" cy="32" r="22" fill="${c}" ${S(2.5)}/><path d="M38,30 Q50,16 62,30 Q56,42 44,40 Q40,34 50,28" ${N} ${S(2.5, shade(c, -0.3))}/>`; };
  I.armchair = (o) => { const c = col(o.c || 'red'); return `${shadow(50, 96, 46, 4)}<rect x="22" y="12" width="56" height="52" rx="12" fill="${c}" ${S(2.5)}/><rect x="8" y="40" width="18" height="44" rx="8" fill="${shade(c, -0.12)}" ${S(2.5)}/><rect x="74" y="40" width="18" height="44" rx="8" fill="${shade(c, -0.12)}" ${S(2.5)}/><rect x="22" y="56" width="56" height="24" rx="6" fill="${shade(c, 0.12)}" ${S(2.5)}/><path d="M18,84 v10 M82,84 v10" ${S(5)}/>`; };
  I.bucket = (o) => { const c = o.c ? col(o.c) : '#9FB4C4'; return `${shadow(50, 95, 30, 4)}<path d="M22,38 Q50,0 78,38" ${N} ${S(4, '#666')}/><path d="M18,36 H82 L74,92 H26Z" fill="${c}" ${S(2.5)}/><ellipse cx="50" cy="36" rx="32" ry="7" fill="${shade(c, -0.2)}" ${S(2.5)}/><path d="M22,56 H78" ${S(2, shade(c, -0.15))}/>`; };
  I.apple = (o) => { const c = o.c ? col(o.c) : '#E0443A'; return `${shadow(50, 94, 28, 4)}<path d="M50,30 Q28,16 18,40 Q10,70 32,88 Q42,94 50,88 Q58,94 68,88 Q90,70 82,40 Q72,16 50,30Z" fill="${c}" ${S(2.5)}/><path d="M50,30 Q48,18 54,10" ${N} ${S(3.5, '#6a4426')}/><path d="M54,20 Q68,8 76,16 Q66,26 54,20Z" fill="#59ad4f" ${S(2)}/><ellipse cx="34" cy="46" rx="6" ry="10" fill="rgba(255,255,255,.45)"/>`; };
  I.pear = () => `${shadow(50, 94, 24, 4)}<path d="M50,16 Q40,16 40,34 Q40,44 30,56 Q18,76 34,90 Q50,98 66,90 Q82,76 70,56 Q60,44 60,34 Q60,16 50,16Z" fill="#C9D44A" ${S(2.5)}/><path d="M50,16 Q50,8 54,4" ${N} ${S(3.5, '#6a4426')}/><ellipse cx="40" cy="62" rx="5" ry="10" fill="rgba(255,255,255,.45)"/>`;
  I.cherry = () => `${shadow(50, 94, 26, 4)}<path d="M36,62 Q40,30 60,12 M66,64 Q62,34 60,12" ${N} ${S(3.5, '#5a3a22')}/><path d="M60,12 Q76,4 82,16 Q70,22 60,12Z" fill="#59ad4f" ${S(2)}/><circle cx="34" cy="72" r="18" fill="#B5172C" ${S(2.5)}/><circle cx="68" cy="74" r="18" fill="#C21D33" ${S(2.5)}/><circle cx="28" cy="66" r="4" fill="rgba(255,255,255,.55)"/><circle cx="62" cy="68" r="4" fill="rgba(255,255,255,.55)"/>`;
  I.saucer = () => `${shadow(50, 80, 42, 5)}<ellipse cx="50" cy="70" rx="44" ry="14" fill="#F5F5F5" ${S(2.5)}/><ellipse cx="50" cy="68" rx="20" ry="6" fill="#e3e3e3"/><path d="M12,72 Q50,86 88,72" ${N} ${S(2.5, '#5AA0D8')}/>`;
  I.plate = (o) => `${shadow(50, 84, 46, 5)}<ellipse cx="50" cy="70" rx="46" ry="17" fill="#FDFDFD" ${S(2.5)}/><ellipse cx="50" cy="68" rx="30" ry="10" fill="#efefef" ${S(1.5)}/>${o.dirty ? '<ellipse cx="40" cy="66" rx="9" ry="4" fill="#B5793A" opacity=".8"/><ellipse cx="60" cy="72" rx="7" ry="3" fill="#8d5a2b" opacity=".7"/>' : ''}<path d="M8,72 Q50,92 92,72" ${N} ${S(2.5, '#5AA0D8')}/>`;
  I.glass = (o) => `${shadow(50, 95, 24, 4)}<path d="M26,16 H74 L68,92 H32Z" fill="rgba(190,230,248,.55)" ${S(2.5, '#5d8fa8')}/><ellipse cx="50" cy="16" rx="24" ry="5" fill="rgba(220,245,255,.7)" ${S(2, '#5d8fa8')}/><path d="M34,26 L38,84" ${S(4, 'rgba(255,255,255,.85)')}/>${o.juice ? '<path d="M30,50 H70 L68,92 H32Z" fill="rgba(245,170,40,.7)"/>' : ''}`;
  I.jar = () => `${shadow(50, 95, 28, 4)}<rect x="30" y="8" width="40" height="12" rx="3" fill="#D9A33A" ${S(2.5)}/><path d="M28,20 H72 Q80,28 80,40 V84 Q80,94 70,94 H30 Q20,94 20,84 V40 Q20,28 28,20Z" fill="rgba(190,230,248,.55)" ${S(2.5, '#5d8fa8')}/><path d="M30,34 V82" ${S(5, 'rgba(255,255,255,.85)')}/>`;
  I.pot_clay = () => `${shadow(50, 95, 30, 4)}<path d="M26,26 H74 Q76,34 70,38 Q86,56 76,80 Q68,94 50,94 Q32,94 24,80 Q14,56 30,38 Q24,34 26,26Z" fill="#C2653A" ${S(2.5)}/><path d="M28,56 Q50,64 72,56" ${N} ${S(3, '#e08d60')}/><ellipse cx="38" cy="64" rx="4" ry="10" fill="rgba(255,255,255,.25)"/>`;
  I.boat = () => `${shadow(50, 92, 42, 4)}<path d="M6,60 H94 L78,86 H22Z" fill="#FBFBF6" ${S(2.5)}/><path d="M30,60 L50,14 L70,60Z" fill="#F2F2EA" ${S(2.5)}/><path d="M50,14 V60 M22,86 L36,60 M78,86 L64,60" ${S(1.5, '#c9c9bb')}/>`;
  I.toy = () => `${shadow(50, 96, 30, 4)}<rect x="46" y="10" width="8" height="80" rx="3" fill="#E8C24A" ${S(2)}/><ellipse cx="50" cy="84" rx="34" ry="10" fill="#E3483A" ${S(2.5)}/><ellipse cx="50" cy="68" rx="28" ry="9" fill="#F59E2B" ${S(2.5)}/><ellipse cx="50" cy="53" rx="22" ry="8" fill="#F5D13A" ${S(2.5)}/><ellipse cx="50" cy="39" rx="16" ry="7" fill="#4DAA4A" ${S(2.5)}/><ellipse cx="50" cy="26" rx="11" ry="6" fill="#3D73D6" ${S(2.5)}/><circle cx="50" cy="14" r="7" fill="#9C6BCB" ${S(2.5)}/><ellipse cx="38" cy="66" rx="5" ry="2" fill="rgba(255,255,255,.7)"/>`;
  I.napkin = () => `${shadow(50, 90, 38, 4)}<path d="M12,58 L50,30 L88,58 L50,86Z" fill="#FFFDF8" ${S(2.5)}/><path d="M50,30 V86 M12,58 H88" ${S(1.5, '#d9d0bf')}/><path d="M20,58 L50,36 L80,58 L50,80Z" ${N} ${S(2, '#e7b3b3')} stroke-dasharray="3 4"/>`;
  I.lamp = () => `${shadow(50, 96, 26, 4)}<path d="M28,10 H72 L84,48 H16Z" fill="#F5C531" ${S(2.5)}/><rect x="46" y="48" width="8" height="34" fill="#8a6a4a" ${S(2)}/><ellipse cx="50" cy="88" rx="24" ry="7" fill="#8a6a4a" ${S(2.5)}/>`;
  I.window = () => `<rect x="12" y="10" width="76" height="80" rx="4" fill="#BFE3F5" ${S(3)}/><path d="M50,10 V90 M12,50 H88" ${S(4, '#fff')}/><path d="M12,10 Q28,40 18,90 H12Z M88,10 Q72,40 82,90 H88Z" fill="#E8705A" ${S(2)}/>`;
  I.egg = () => `${shadow(50, 94, 22, 4)}<path d="M50,12 Q26,14 24,56 Q24,92 50,92 Q76,92 76,56 Q74,14 50,12Z" fill="#FBF3E2" ${S(2.5)}/><ellipse cx="40" cy="44" rx="5" ry="10" fill="rgba(255,255,255,.8)"/>`;
  I.doll = () => `${shadow(50, 96, 24, 4)}<path d="M34,50 L22,92 H78 L66,50Z" fill="#EB6FA0" ${S(2.5)}/><circle cx="50" cy="34" r="18" fill="#F6D2B6" ${S(2.5)}/><path d="M32,30 Q34,10 50,12 Q66,10 68,30 Q60,20 50,20 Q40,20 32,30Z" fill="#F5C531" ${S(2)}/><circle cx="44" cy="34" r="2.5" fill="#2a1a10"/><circle cx="56" cy="34" r="2.5" fill="#2a1a10"/><path d="M45,42 Q50,46 55,42" ${N} ${S(2, '#a33')}/>`;
  I.cucumber = () => `${shadow(50, 90, 38, 4)}<path d="M10,64 Q14,44 50,44 Q86,44 90,60 Q88,80 50,80 Q14,80 10,64Z" fill="#4C9A3E" ${S(2.5)}/>${[[30, 56], [50, 52], [70, 58], [40, 68], [62, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#2e6b25"/>`).join('')}`;
  I.mushroom = () => `${shadow(50, 94, 26, 4)}<path d="M38,56 Q36,90 42,92 H58 Q64,90 62,56Z" fill="#FBF3E2" ${S(2.5)}/><path d="M10,58 Q14,18 50,16 Q86,18 90,58 Q50,66 10,58Z" fill="#9B5B2E" ${S(2.5)}/><ellipse cx="38" cy="32" rx="8" ry="4" fill="rgba(255,255,255,.3)"/>`;
  I.nut = () => `${shadow(50, 92, 24, 4)}<path d="M50,30 Q24,32 24,62 Q26,90 50,90 Q74,90 76,62 Q76,32 50,30Z" fill="#B87A3F" ${S(2.5)}/><path d="M24,40 Q50,14 76,40 Q50,30 24,40Z" fill="#7A4E25" ${S(2.5)}/><ellipse cx="40" cy="60" rx="5" ry="10" fill="rgba(255,255,255,.3)"/>`;
  I.carrot = () => `<path d="M30,30 Q20,14 30,6 M36,28 Q38,10 48,8 M40,32 Q54,22 58,30" ${N} ${S(4, '#4c9a3e')}/><path d="M26,32 Q44,22 52,36 L86,88 Q80,94 74,90Z" fill="#F08A2C" ${S(2.5)}/><path d="M44,44 l6,-3 M56,58 l6,-3 M66,72 l5,-3" ${S(2, '#c9661a')}/>`;
  I.grains = () => `${shadow(50, 92, 36, 5)}<path d="M14,90 Q50,40 86,90Z" fill="#E8C66A" ${S(2.5)}/>${[[34, 76], [48, 66], [62, 74], [42, 84], [56, 84], [70, 84], [30, 86]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.5" ry="2.2" fill="#b98a2a"/>`).join('')}`;
  I.bread = (o) => o.cut ? `${shadow(50, 92, 44, 5)}<path d="M8,80 Q6,50 30,48 H34 V86 H12Z" fill="#D9963F" ${S(2.5)}/>${[40, 56, 72].map(x => `<rect x="${x}" y="50" width="13" height="36" rx="4" fill="#F7D79B" ${S(2.5)}/>`).join('')}` : `${shadow(50, 92, 44, 5)}<path d="M8,84 Q4,48 50,46 Q96,48 92,84Z" fill="#D9963F" ${S(2.5)}/><path d="M28,58 l8,-6 M48,56 l8,-6 M68,58 l8,-6" ${S(3, '#a8681f')}/>`;
  I.knife = () => `<rect x="6" y="45" width="36" height="10" rx="4" fill="#5a3a22" ${S(2.5)}/><path d="M42,44 H86 Q96,46 94,52 L42,56Z" fill="#D6DCE2" ${S(2.5)}/><path d="M48,48 H84" ${S(2, '#fff')}/>`;
  I.hammer = () => `<rect x="44" y="30" width="10" height="64" rx="4" fill="#B5733A" ${S(2.5)}/><path d="M22,16 H78 Q84,16 84,24 V36 H22 Q16,30 22,16Z" fill="#7d858c" ${S(2.5)}/>`;
  I.nail = () => `<rect x="20" y="40" width="10" height="20" rx="2" fill="#9aa2aa" ${S(2.5)}/><path d="M30,47 H86 L94,50 L86,53 H30Z" fill="#B9C2CA" ${S(2.5)}/>`;
  I.pot = (o) => `${shadow(50, 94, 40, 5)}<path d="M8,40 H18 M82,40 H92" ${S(7)}/><path d="M18,34 H82 V84 Q82,92 74,92 H26 Q18,92 18,84Z" fill="#9FB4C4" ${S(2.5)}/><ellipse cx="50" cy="34" rx="32" ry="7" fill="${o.soup ? '#E6A13A' : '#6f8290'}" ${S(2.5)}/>${o.lid ? `<ellipse cx="50" cy="31" rx="34" ry="8" fill="#B8C9D6" ${S(2.5)}/><circle cx="50" cy="22" r="5" fill="#333" ${S(2)}/>` : ''}${o.soup ? '<g class="steam"><path d="M38,22 q-6,-8 0,-14 q6,-6 0,-14 M54,22 q-6,-8 0,-14 q6,-6 0,-14" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="3" stroke-linecap="round"/></g>' : ''}`;
  I.lid = () => `<ellipse cx="50" cy="62" rx="34" ry="8" fill="#B8C9D6" ${S(2.5)}/><circle cx="50" cy="53" r="5" fill="#333" ${S(2)}/>`;
  I.cart = (o) => `${shadow(50, 96, 42, 4)}<path d="M84,40 L96,22" ${S(5, '#5a3a22')}/><path d="M10,36 H86 L80,74 H16Z" fill="#E3B455" ${S(2.5)}/><path d="M18,48 H80 M20,60 H78" ${S(2, '#b88a2a')}/><circle cx="30" cy="84" r="11" fill="#5a3a22" ${S(2.5)}/><circle cx="30" cy="84" r="4" fill="#bbb"/>${o.wheel !== false ? '<circle cx="70" cy="84" r="11" fill="#5a3a22" stroke="#4a2f1c" stroke-width="2.5"/><circle cx="70" cy="84" r="4" fill="#bbb"/>' : '<path d="M66,78 l8,0" stroke="#4a2f1c" stroke-width="3"/>'}`;
  I.wheel = () => `<circle cx="50" cy="70" r="22" fill="#5a3a22" ${S(3)}/><circle cx="50" cy="70" r="8" fill="#bbb" ${S(2)}/><path d="M50,48 V92 M28,70 H72" ${S(2, '#8a6a4a')}/>`;
  I.pie = () => `${shadow(50, 86, 46, 5)}<ellipse cx="50" cy="74" rx="46" ry="14" fill="#FDFDFD" ${S(2.5)}/><path d="M16,66 Q16,40 50,40 Q84,40 84,66 Q50,80 16,66Z" fill="#E0A04A" ${S(2.5)}/><path d="M28,54 L72,54 M32,62 L68,46 M32,46 L68,62" ${S(2.5, '#b8742a')}/>`;
  I.pie_whole = () => `${shadow(50, 90, 40, 5)}<path d="M10,70 Q10,40 50,40 Q90,40 90,70 Q50,86 10,70Z" fill="#E0A04A" ${S(2.5)}/><path d="M22,58 L78,58 M28,66 L72,50 M28,50 L72,66" ${S(2.5, '#b8742a')}/><path d="M10,70 Q50,86 90,70 L88,78 Q50,94 12,78Z" fill="#c9862f" ${S(2.5)}/>`;
  I.candy = (o) => { const c = o.c || '#E3483A'; return `<path d="M30,50 L10,36 L14,64Z M70,50 L90,36 L86,64Z" fill="${shade(c, 0.2)}" ${S(2.5)}/><ellipse cx="50" cy="50" rx="24" ry="16" fill="${c}" ${S(2.5)}/><path d="M38,40 L46,60 M50,36 L58,62" ${S(3, 'rgba(255,255,255,.6)')}/>`; };
  I.balloon = (o) => { const c = o.c || '#E3483A'; return `<path d="M50,72 Q44,84 52,94 Q58,100 50,104" ${N} ${S(2, '#666')}/><ellipse cx="50" cy="40" rx="26" ry="32" fill="${c}" ${S(2.5)}/><path d="M46,72 L54,72 L50,66Z" fill="${c}" ${S(2)}/><ellipse cx="40" cy="28" rx="6" ry="10" fill="rgba(255,255,255,.5)"/>`; };
  I.sink = () => `<rect x="4" y="40" width="92" height="56" fill="#C9935A" ${S(2.5)}/><rect x="4" y="34" width="92" height="10" rx="3" fill="#E6D3B8" ${S(2.5)}/><path d="M24,40 Q50,58 76,40" fill="#9FB4C4" ${S(2.5)}/><path d="M50,34 V18 H62 V24" ${N} ${S(5, '#9aa2aa')}/><path d="M28,56 V88 M72,56 V88" ${S(2, '#a87437')}/><circle cx="42" cy="72" r="2.5" fill="#5a3a22"/><circle cx="58" cy="72" r="2.5" fill="#5a3a22"/>`;
  I.stove = () => `<rect x="8" y="30" width="84" height="66" rx="4" fill="#E9E4DA" ${S(2.5)}/><rect x="8" y="26" width="84" height="10" rx="3" fill="#5a5a5a" ${S(2.5)}/><rect x="20" y="48" width="60" height="36" rx="4" fill="#3d3d3d" ${S(2.5)}/><circle cx="22" cy="40" r="3" fill="#c33"/><circle cx="34" cy="40" r="3" fill="#333"/>`;
  I.basket = (o) => `${shadow(50, 96, 42, 4)}<path d="M20,46 Q50,0 80,46" ${N} ${S(5, '#8a5a2b')}/><path d="M10,44 H90 L80,94 H20Z" fill="#C8904F" ${S(2.5)}/><path d="M14,58 H86 M16,72 H84 M18,86 H82" ${S(2, '#9b6a35')}/><path d="M30,44 L32,94 M50,44 V94 M70,44 L68,94" ${S(2, '#9b6a35')}/>${o.cloth ? `<path d="M8,44 Q30,30 50,40 Q70,30 92,44 L90,52 Q50,60 10,52Z" fill="#E36B5B" ${S(2.5)}/><path d="M20,46 h8 M40,44 h8 M60,44 h8 M78,46 h8" ${S(3, '#fff')}/>` : ''}`;
  I.cheese = () => `${shadow(50, 92, 40, 4)}<path d="M10,82 L22,40 L90,60 L90,86 L10,86Z" fill="#F5C531" ${S(2.5)}/><path d="M22,40 L90,60 L10,82Z" fill="#F9DA5E" ${S(2)}/><circle cx="34" cy="70" r="5" fill="#d9a61f"/><circle cx="62" cy="76" r="4" fill="#d9a61f"/><circle cx="76" cy="70" r="3" fill="#d9a61f"/>`;
  I.chair_broken = () => `${shadow(50, 96, 38, 4)}<rect x="22" y="58" width="7" height="38" fill="#C27B3F" ${S(2.5)}/><rect x="74" y="78" width="7" height="18" fill="#C27B3F" ${S(2.5)} transform="rotate(25 77 87)"/><rect x="71" y="58" width="7" height="16" fill="#C27B3F" ${S(2.5)}/><rect x="24" y="8" width="52" height="44" rx="8" fill="#C27B3F" ${S(2.5)}/><rect x="16" y="50" width="68" height="12" rx="4" fill="#C27B3F" ${S(2.5)}/>`;
  I.cloud = () => `<circle cx="16" cy="92" r="5" fill="#fff" ${S(2)}/><circle cx="26" cy="80" r="8" fill="#fff" ${S(2)}/><path d="M24,58 Q12,40 30,30 Q34,10 56,14 Q74,4 86,22 Q100,30 94,50 Q100,68 80,72 Q66,84 50,74 Q30,80 24,58Z" fill="#fff" ${S(2.5)}/>`;
  I.plank = () => `<rect x="6" y="34" width="88" height="36" rx="4" fill="url(#wood)" ${S(2.5)}/><ellipse cx="62" cy="52" rx="6" ry="4" fill="#9b6630"/>`;
  // материалы
  I.mat_wood = () => `${shadow(50, 92, 42, 4)}<rect x="8" y="58" width="84" height="16" rx="3" fill="url(#wood)" ${S(2.5)}/><rect x="14" y="42" width="76" height="16" rx="3" fill="url(#wood)" ${S(2.5)}/><rect x="8" y="74" width="84" height="16" rx="3" fill="url(#wood)" ${S(2.5)}/><circle cx="12" cy="82" r="5" fill="#E8C08A" ${S(2)}/><circle cx="88" cy="66" r="5" fill="#E8C08A" ${S(2)}/>`;
  I.mat_metal = () => `${shadow(50, 92, 40, 4)}<path d="M12,66 L32,52 H90 L70,66Z" fill="#E3E8ED" ${S(2.5)}/><path d="M12,66 H70 V86 H12Z" fill="url(#metal)" ${S(2.5)}/><path d="M70,66 L90,52 V72 L70,86Z" fill="#9AA4AE" ${S(2.5)}/><path d="M20,72 H60" ${S(3, 'rgba(255,255,255,.8)')}/>`;
  I.mat_iron = () => `${shadow(50, 92, 40, 4)}<rect x="10" y="40" width="80" height="48" rx="3" fill="#6F777E" ${S(2.5)}/><path d="M10,52 H90" ${S(2, '#555c62')}/>${[[18, 46], [82, 46], [18, 80], [82, 80], [50, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#4b5157" ${S(1.5)}/>`).join('')}<path d="M24,62 L60,62" ${S(3, 'rgba(255,255,255,.35)')}/>`;
  I.mat_glass = () => `${shadow(50, 92, 36, 4)}<path d="M18,24 H82 V88 H18Z" fill="rgba(190,230,248,.5)" ${S(2.5, '#5d8fa8')}/><path d="M28,34 L44,30 M26,44 L58,34 M60,78 L74,64" ${S(4, 'rgba(255,255,255,.95)')}/>`;
  I.mat_paper = () => `${shadow(50, 92, 40, 4)}<path d="M14,40 L80,32 L86,84 L20,90Z" fill="#F4F1E6" ${S(2.5)}/><path d="M18,34 L84,28 L88,78 L22,84Z" fill="#FFFFFF" ${S(2.5)}/><path d="M88,78 L76,66 L74,80Z" fill="#e8e3d0" ${S(2)}/>`;
  I.mat_rubber = () => `${shadow(50, 92, 40, 4)}<circle cx="50" cy="60" r="32" fill="#3B3B3F" ${S(2.5)}/><circle cx="50" cy="60" r="14" fill="#F0E8DA" ${S(2.5)}/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<rect x="47" y="26" width="6" height="8" fill="#55555a" transform="rotate(${a} 50 60)"/>`).join('')}`;
  I.mat_plastic = () => `${shadow(50, 92, 40, 4)}<rect x="12" y="56" width="36" height="30" rx="4" fill="#3D73D6" ${S(2.5)}/><rect x="52" y="56" width="36" height="30" rx="4" fill="#F5C531" ${S(2.5)}/><rect x="32" y="26" width="36" height="30" rx="4" fill="#E3483A" ${S(2.5)}/>${[[22, 52], [38, 52], [62, 52], [78, 52], [42, 22], [58, 22]].map(([x, y]) => `<rect x="${x - 4}" y="${y}" width="8" height="5" rx="2" fill="rgba(255,255,255,.5)"/>`).join('')}`;
  I.mat_clay = () => `${shadow(50, 92, 40, 4)}<path d="M14,84 Q8,56 30,46 Q46,30 68,40 Q92,50 88,84Z" fill="#C2653A" ${S(2.5)}/><path d="M30,60 q10,-8 22,-4 M54,72 q10,-4 18,2" ${S(2.5, '#9b4a25')}/><ellipse cx="40" cy="54" rx="6" ry="3" fill="rgba(255,255,255,.3)"/>`;

  // Деревянные изделия Бобра — с текстурой
  I.table_wood = () => I.table({ mat: 'wood' });
  I.chair_wood = () => I.chair({ mat: 'wood' });
  I.wardrobe_wood = () => I.wardrobe({ mat: 'wood' });
  I.spoon_wood = () => `<rect x="10" y="46" width="50" height="8" rx="4" fill="url(#wood)" ${S(2.5)}/><ellipse cx="74" cy="50" rx="19" ry="12" fill="url(#wood)" ${S(2.5)}/>`;
  I.spoon_metal = () => `<rect x="10" y="46" width="50" height="8" rx="4" fill="url(#metal)" ${S(2.5)}/><ellipse cx="74" cy="50" rx="19" ry="12" fill="url(#metal)" ${S(2.5)}/><ellipse cx="72" cy="46" rx="8" ry="3.5" fill="rgba(255,255,255,.8)"/>`;
  I.key_metal = () => I.key({ mat: 'metal' });
  I.key_iron = () => I.key({ mat: 'iron' });
  I.car_iron = () => I.toycar({ mat: 'iron' });
  I.ball_rubber = () => I.ball({ mat: 'rubber' });
  I.book_paper = () => I.book({});

  /* Машина сбоку (05.04): капот с фарой справа, багажник с фонарём слева */
  I.car_side = () => `${shadow(50, 92, 48, 4)}<path d="M4,74 V52 Q4,46 12,46 L26,44 L36,26 Q38,22 46,22 H64 Q70,22 74,28 L82,44 L92,46 Q98,48 98,58 V74Z" fill="#3D73D6" ${S(2.5)}/><path d="M40,28 H54 V44 H30Z M58,28 H68 L76,44 H58Z" fill="#CFEFFF" ${S(2)}/><path d="M4,52 H22 M4,60 H20" ${S(2)}/><rect x="2" y="52" width="6" height="10" rx="2" fill="#E3483A" ${S(1.5)}/><ellipse cx="95" cy="56" rx="4" ry="6" fill="#FFE27A" ${S(1.5)}/><path d="M82,48 H96" ${S(2)}/><circle cx="24" cy="76" r="11" fill="#333" ${S(2.5)}/><circle cx="78" cy="76" r="11" fill="#333" ${S(2.5)}/><circle cx="24" cy="76" r="4" fill="#bbb"/><circle cx="78" cy="76" r="4" fill="#bbb"/>`;
  /* Стул сбоку (05.05): спинка слева, сиденье открыто вправо */
  I.chair_side = () => `${shadow(50, 96, 36, 4)}<rect x="22" y="6" width="10" height="90" rx="3" fill="#C27B3F" ${S(2.5)}/><rect x="22" y="52" width="58" height="10" rx="3" fill="#C27B3F" ${S(2.5)}/><rect x="72" y="60" width="8" height="36" fill="#C27B3F" ${S(2.5)}/><path d="M32,20 h-6 M32,34 h-6" ${S(2)}/>`;
  /* Открытые полки (шкафчик Зайчика, кладовые) */
  I.shelf = (o) => { const n = o.n || 3; let s = `<rect x="4" y="2" width="92" height="96" rx="3" fill="#B07A45" ${S(2.5)}/><rect x="10" y="6" width="80" height="88" fill="#E8C99A"/>`; for (let i = 1; i <= n; i++) s += `<rect x="6" y="${4 + i * (90 / n) - 3}" width="88" height="5" fill="#9B6A35" ${S(1.5)}/>`; return s; };
  /* Маленький домик Зайчика в разрезе */
  I.dollhouse = () => `${shadow(50, 98, 48, 3)}<path d="M8,34 L50,4 L92,34Z" fill="#D9573B" ${S(2.5)}/><rect x="10" y="32" width="80" height="64" fill="#FFF1D8" ${S(2.5)}/><rect x="10" y="62" width="80" height="4" fill="#B07A45"/><rect x="10" y="92" width="80" height="4" fill="#B07A45"/><rect x="14" y="38" width="16" height="14" fill="#BFE3F5" ${S(1.5)}/><path d="M60,40 q6,-6 12,0" fill="none" ${S(1.5, '#c9a46e')}/>`;
  I.tray = () => `${shadow(50, 90, 48, 4)}<path d="M4,70 H96 L88,86 H12Z" fill="#C98B4E" ${S(2.5)}/><path d="M4,70 H96" ${S(3, '#9b6630')}/>`;
  I.donebox = (o) => `${shadow(50, 96, 40, 4)}<path d="M14,40 H86 V94 H14Z" fill="#C8904F" ${S(2.5)}/><path d="M10,30 H90 V44 H10Z" fill="#D8A465" ${S(2.5)}/><circle cx="50" cy="68" r="16" fill="#FFF1D8" ${S(2)}/>`;

  /* Транспорт и объекты маршрутов (Волк) */
  I.wolfcar = () => `${shadow(50, 96, 46, 4)}<path d="M4,78 V60 Q6,52 18,50 L28,34 Q32,30 40,30 H62 Q68,30 72,36 L80,50 Q94,52 96,62 V78Z" fill="#E3483A" ${S(2.5)}/><path d="M32,36 H46 V50 H26Z" fill="#CFEFFF" ${S(2)}/><g transform="translate(62,42) scale(.17)">${head('wolf', { cap: true })}</g><path d="M50,36 H66 L74,50 H50Z" fill="rgba(207,239,255,.45)" ${S(2)}/><rect x="80" y="58" width="12" height="5" fill="#F5C531"/><rect x="40" y="56" width="22" height="12" rx="2" fill="#C8904F" ${S(1.5)}/><circle cx="24" cy="80" r="11" fill="#333" ${S(2.5)}/><circle cx="76" cy="80" r="11" fill="#333" ${S(2.5)}/><circle cx="24" cy="80" r="4" fill="#bbb"/><circle cx="76" cy="80" r="4" fill="#bbb"/>`;
  I.parcel = () => `${shadow(50, 94, 36, 4)}<rect x="16" y="36" width="68" height="56" rx="3" fill="#C8904F" ${S(2.5)}/><path d="M16,58 H84 M50,36 V92" ${S(4, '#E8D3A8')}/>`;
  I.plane = () => `<path d="M8,52 Q10,40 30,40 H74 Q92,42 94,52 Q92,60 74,62 H30 Q10,62 8,52Z" fill="#F2F2F2" ${S(2.5)}/><path d="M40,46 L30,14 H42 L60,46Z" fill="#E3483A" ${S(2.5)}/><path d="M40,58 L30,88 H42 L60,58Z" fill="#E3483A" ${S(2.5)}/><path d="M12,50 L6,30 H16 L24,44Z" fill="#E3483A" ${S(2.5)}/>${[56, 66, 76].map(x => `<circle cx="${x}" cy="50" r="3.5" fill="#9fd6f2" ${S(1.5)}/>`).join('')}<path d="M94,52 L98,52" ${S(3)}/>`;
  I.flag = () => `<rect x="47" y="6" width="6" height="92" fill="#8a6a4a" ${S(2)}/><path d="M53,8 L92,18 L53,30Z" fill="#E3483A" ${S(2.5)}/>`;
  I.stump = () => `${shadow(50, 94, 34, 4)}<path d="M22,54 V88 Q50,98 78,88 V54Z" fill="#9B6A3A" ${S(2.5)}/><ellipse cx="50" cy="54" rx="28" ry="10" fill="#E3BE85" ${S(2.5)}/><ellipse cx="50" cy="54" rx="14" ry="5" ${N} ${S(1.5, '#b88a50')}/>`;
  I.tree = () => `${shadow(50, 97, 30, 4)}<rect x="44" y="62" width="12" height="36" fill="#8a5a2b" ${S(2.5)}/><circle cx="50" cy="40" r="32" fill="#5FA548" ${S(2.5)}/><circle cx="34" cy="50" r="18" fill="#6fb456" ${S(2)}/><circle cx="64" cy="30" r="14" fill="#7cc163"/>`;
  I.fir = () => `${shadow(50, 97, 26, 4)}<rect x="45" y="80" width="10" height="18" fill="#8a5a2b" ${S(2)}/><path d="M50,4 L78,44 H64 L86,82 H14 L36,44 H22Z" fill="#3E8A4A" ${S(2.5)}/>`;
  I.forest_house = (o) => `${shadow(50, 97, 46, 3)}<path d="M12,44 H88 V96 H12Z" fill="${o.c || '#E9C48F'}" ${S(2.5)}/><path d="M4,46 L50,8 L96,46Z" fill="#C95A3B" ${S(2.5)}/><rect x="22" y="56" width="16" height="16" fill="#BFE3F5" ${S(2)}/><rect x="62" y="56" width="16" height="16" fill="#BFE3F5" ${S(2)}/><rect x="40" y="66" width="20" height="30" rx="3" fill="#2d1d12"/>`;
  I.house_door = (o) => o.open ? `<path d="M0,0 H8 V100 H0Z" fill="#9B5B2E" stroke="#4a2f1c" stroke-width="2"/>` : `<rect x="0" y="0" width="100" height="100" rx="6" fill="#9B5B2E" stroke="#4a2f1c" stroke-width="3"/><circle cx="80" cy="56" r="6" fill="#F5C531"/>`;
  I.garage = () => `<path d="M4,34 L50,10 L96,34 V98 H4Z" fill="#B9A58A" ${S(2.5)}/><path d="M18,44 H82 V98 H18Z" fill="#2d2a26" ${S(2.5)}/>`;
  I.garage_front = () => `<path d="M4,34 L50,10 L96,34 V98 H82 V44 H18 V98 H4Z" fill="#B9A58A" ${S(2.5)}/><path d="M50,10 L4,34 L0,30 L50,4 L100,30 L96,34Z" fill="#8a5a3b" ${S(2.5)}/>`;
  I.garage_door = () => `<rect x="0" y="0" width="100" height="100" fill="#D6C8B0" stroke="#4a2f1c" stroke-width="3"/>${[20, 40, 60, 80].map(y => `<path d="M0,${y} H100" stroke="#a99a80" stroke-width="3"/>`).join('')}`;
  I.birdhouse = () => `<rect x="46" y="60" width="8" height="40" fill="#8a5a2b" ${S(2)}/><path d="M22,30 H78 V66 H22Z" fill="#E3BE85" ${S(2.5)}/><path d="M16,32 L50,8 L84,32Z" fill="#C95A3B" ${S(2.5)}/><circle cx="50" cy="44" r="9" fill="#2d1d12"/>`;
  I.birdhouse_front = () => `<path d="M22,30 H78 V66 H22Z M50,35 a9,9 0 1,0 0.1,0Z" fill="#E3BE85" fill-rule="evenodd" ${S(2.5)}/><path d="M16,32 L50,8 L84,32Z" fill="#C95A3B" ${S(2.5)}/><rect x="40" y="56" width="20" height="4" fill="#8a5a2b"/>`;
  I.hangar = () => `<path d="M4,98 V60 Q4,14 50,14 Q96,14 96,60 V98Z" fill="#9FB4C4" ${S(2.5)}/><path d="M22,98 V66 Q22,38 50,38 Q78,38 78,66 V98Z" fill="#26303a" ${S(2.5)}/>`;
  I.hangar_front = () => `<path d="M4,98 V60 Q4,14 50,14 Q96,14 96,60 V98 H78 V66 Q78,38 50,38 Q22,38 22,66 V98Z" fill="#9FB4C4" ${S(2.5)}/><path d="M12,58 Q14,24 50,22 Q86,24 88,58" ${N} ${S(2, '#7f95a6')}/>`;
  I.glade = () => `<ellipse cx="50" cy="70" rx="48" ry="20" fill="#86C462" ${S(2.5)}/>${[[24, 64, '#F7A6C9'], [50, 58, '#F5C531'], [72, 70, '#fff'], [38, 76, '#E8505B']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}" ${S(1.2)}/>`).join('')}`;

  /* ---------------- ДЕКОР КОМНАТ ---------------- */
  function room(o = {}) {
    const wall = o.wall || '#F6E3C2', floor = o.floor || '#D9A867';
    let s = `<defs><linearGradient id="wg${o.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(wall, 0.15)}"/><stop offset="1" stop-color="${wall}"/></linearGradient></defs>`;
    s += `<rect width="1920" height="1080" fill="url(#wg${o.id})"/>`;
    if (o.stripes) s += Array.from({ length: 24 }, (_, i) => `<rect x="${i * 80}" y="0" width="40" height="760" fill="${shade(wall, -0.04)}"/>`).join('');
    s += `<rect y="0" width="1920" height="40" fill="${shade(floor, -0.25)}"/>`;
    s += `<path d="M0,40 H1920" stroke="#59391F" stroke-width="6"/>`;
    // балки
    for (const x of o.beams || [0, 640, 1280, 1880]) s += `<rect x="${x}" y="40" width="40" height="720" fill="${shade(floor, -0.1)}" opacity=".55"/>`;
    // окно
    if (o.window !== false) {
      const wx = o.wx || 120, wy = 120;
      s += `<rect x="${wx - 14}" y="${wy - 14}" width="268" height="248" rx="12" fill="#B07A45" stroke="#59391F" stroke-width="5"/><rect x="${wx}" y="${wy}" width="240" height="220" fill="#BFE6F7"/>` +
        `<path d="M${wx},${wy + 160} Q${wx + 60},${wy + 100} ${wx + 120},${wy + 150} T${wx + 240},${wy + 130} V${wy + 220} H${wx}Z" fill="#7FBF62"/><circle cx="${wx + 50}" cy="${wy + 140}" r="34" fill="#4E9A4B"/><circle cx="${wx + 190}" cy="${wy + 120}" r="40" fill="#5FA548"/>` +
        `<path d="M${wx + 120},${wy} V${wy + 220} M${wx},${wy + 110} H${wx + 240}" stroke="#B07A45" stroke-width="10"/>`;
    }
    // пол
    s += `<rect y="760" width="1920" height="320" fill="${floor}"/>`;
    for (let i = 0; i < 9; i++) s += `<path d="M0,${790 + i * 36} H1920" stroke="${shade(floor, -0.12)}" stroke-width="3"/>`;
    s += `<rect y="752" width="1920" height="16" fill="${shade(floor, -0.3)}"/>`;
    if (o.rug) s += `<ellipse cx="${o.rug[0]}" cy="${o.rug[1]}" rx="${o.rug[2]}" ry="${o.rug[2] * 0.18}" fill="${o.rugc || '#7FA65F'}" stroke="${shade(o.rugc || '#7FA65F', -0.25)}" stroke-width="6"/>`;
    // лапки-узор на стене
    for (const [x, y] of o.paws || []) s += paw(x, y, 0.8, shade(wall, -0.08));
    return `<svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${s}${o.extra || ''}</svg>`;
  }
  function paw(x, y, k = 1, c = '#59391F') { return `<g transform="translate(${x},${y}) scale(${k})" fill="${c}"><ellipse cx="0" cy="8" rx="14" ry="11"/><circle cx="-13" cy="-8" r="6"/><circle cx="-4" cy="-15" r="6"/><circle cx="6" cy="-15" r="6"/><circle cx="14" cy="-7" r="6"/></g>`; }

  function outdoor(o = {}) {
    let s = `<defs><linearGradient id="sky${o.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FD3F2"/><stop offset="1" stop-color="#E6F5FB"/></linearGradient></defs>`;
    s += `<rect width="1920" height="1080" fill="url(#sky${o.id})"/>`;
    s += `<g fill="#fff" opacity=".9"><ellipse cx="300" cy="140" rx="90" ry="34"/><ellipse cx="370" cy="120" rx="60" ry="34"/><ellipse cx="1300" cy="110" rx="100" ry="36"/><ellipse cx="1380" cy="96" rx="60" ry="30"/></g>`;
    s += `<path d="M0,620 Q300,540 640,600 T1280,580 T1920,600 V1080 H0Z" fill="#9CCB73"/>`;
    for (let i = 0; i < 16; i++) { const x = i * 130 + 20, h = 120 + (i * 37) % 70; s += `<path d="M${x},${620 - h} L${x + 40},${610} H${x - 40}Z" fill="${i % 2 ? '#3E8A4A' : '#4E9A54'}"/>`; }
    s += `<path d="M0,700 Q480,650 960,690 T1920,680 V1080 H0Z" fill="#86C462"/>`;
    if (o.road) s += `<path d="M0,${o.road} H${o.roadEnd || 1920} V${o.road + 90} H0Z" fill="#D8B888" stroke="#a5865a" stroke-width="4"/><path d="M0,${o.road + 45} H${o.roadEnd || 1920}" stroke="#fff" stroke-width="5" stroke-dasharray="40 30" opacity=".8"/>`;
    if (o.path) s += `<path d="M0,900 Q500,820 960,860 T1920,840 V960 Q1400,930 960,970 T0,980Z" fill="#E1C394" stroke="#b89868" stroke-width="4"/>`;
    for (const [x, y, c] of o.flowers || [[200, 980, '#F7A6C9'], [520, 1010, '#F5C531'], [1500, 1000, '#fff'], [1760, 960, '#E8505B'], [900, 1040, '#F7A6C9']]) s += `<circle cx="${x}" cy="${y}" r="9" fill="${c}" stroke="#4a2f1c" stroke-width="2"/>`;
    return `<svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${s}${o.extra || ''}</svg>`;
  }

  /* ---------------- СЮЖЕТНЫЕ КАДРЫ (03) ---------------- */
  const g = (inner, x, y, k, vbw = 200) => `<g transform="translate(${x},${y}) scale(${k})">${inner}</g>`;
  const it = (k, x, y, s, o = {}) => g(I[k](o), x, y, s / 100);
  function frameBg(type) {
    if (type === 'room') return `<rect width="640" height="414" fill="#F7E6CA"/><rect y="300" width="640" height="114" fill="#D9A867"/><rect x="420" y="40" width="160" height="150" fill="#BFE6F7" stroke="#B07A45" stroke-width="10"/><path d="M500,40 V190 M420,115 H580" stroke="#B07A45" stroke-width="6"/>`;
    return `<rect width="640" height="414" fill="#BFE6F7"/><ellipse cx="120" cy="60" rx="60" ry="22" fill="#fff"/><path d="M0,290 Q320,250 640,290 V414 H0Z" fill="#86C462"/><circle cx="560" cy="70" r="34" fill="#F9D34A"/>${[40, 100, 160].map(x => `<path d="M${x},300 v-60" stroke="#b07a45" stroke-width="10"/>`).join('')}<path d="M20,262 H190" stroke="#b07a45" stroke-width="8"/>`;
  }
  const STORY = {
    '03_03_first': () => frameBg('room') + g(animal('squirrel', { arms: [30, -150] }), 150, 60, 1.05) + it('box', 330, 200, 170, { open: true }) + `<g transform="translate(330,170) rotate(-30)"><rect width="170" height="26" rx="5" fill="#D8A465" stroke="${OL}" stroke-width="3"/></g>`,
    '03_03_second': () => frameBg('room') + g(animal('squirrel', { arms: [-150, -150], happy: true }), 130, 60, 1.05) + it('box', 360, 220, 150, { open: true }) + it('gift', 180, 40, 110, { c: '#4DA0E8' }),
    '03_04_first': () => frameBg('room') + g(animal('hare', { arms: [-40, -120] }), 110, 80, 1.0) + `<rect x="300" y="300" width="230" height="90" rx="12" fill="#9FC9E6" stroke="${OL}" stroke-width="4"/><path d="M310,310 H520" stroke="#cfe8f7" stroke-width="10"/>` + `<g transform="translate(320,215) rotate(20)">${g(I.carrot({}), 0, 0, 1.3)}</g>` + `<g fill="#6EC1F0">${[[350, 200], [400, 180], [450, 205], [380, 240]].map(([x, y]) => `<path d="M${x},${y} q8,14 0,18 q-8,-4 0,-18z"/>`).join('')}</g><path d="M470,150 v60" stroke="#9aa2aa" stroke-width="14"/><path d="M440,150 h40" stroke="#9aa2aa" stroke-width="14"/>`,
    '03_04_second': () => frameBg('room') + g(animal('hare', { arms: [18, -150], happy: true }), 200, 70, 1.05) + `<g transform="translate(372,90) rotate(-60)">${g(I.carrot({}), 0, 0, 1.0)}</g><path d="M300,140 l14,-10 M306,160 l16,-4" stroke="#F08A2C" stroke-width="6" stroke-linecap="round"/>`,
    '03_05_first': () => frameBg('room') + g(ryzhik(), 150, 40, 1.05) + `<g transform="translate(250,170)"><path d="M0,10 L50,0 L80,20 L80,160 L-10,160 L-12,30Z" fill="#E3483A" stroke="${OL}" stroke-width="4"/><path d="M60,20 L100,140 L120,130 L84,6Z" fill="#E3483A" stroke="${OL}" stroke-width="4"/></g>` + `<rect x="480" y="210" width="120" height="190" rx="8" fill="#9B5B2E" stroke="${OL}" stroke-width="4"/><circle cx="580" cy="310" r="8" fill="#F5C531"/>`,
    '03_05_second': () => frameBg('out') + g(ryzhik({ happy: true }), 230, 40, 1.05) + `<path d="M296,190 Q340,176 384,190 L392,320 L288,320Z" fill="#E3483A" stroke="${OL}" stroke-width="4"/><path d="M340,190 V320" stroke="${OL}" stroke-width="3"/>` + `<g transform="translate(40,170)">${I.forest_house({})}</g>`,
    '03_06_first': () => frameBg('out') + g(animal('hare', { arms: [18, -95] }), 60, 70, 1.0) + it('apple', 248, 196, 70) + g(animal('hedgehog', { arms: [70, -18] }), 360, 90, 0.95),
    '03_06_second': () => frameBg('out') + g(animal('hedgehog', { arms: [18, -150], happy: true }), 220, 70, 1.05) + `<g transform="translate(330,130)">${g(I.apple({}), 0, 0, 0.8)}<path d="M8,20 q14,10 10,30 q-14,-10 -10,-30z" fill="#fff6d8" stroke="${OL}" stroke-width="2"/></g>`
  };
  function story(id) { return `<svg viewBox="0 0 640 414" xmlns="http://www.w3.org/2000/svg">${STORY[id]()}</svg>`; }

  /* ---------------- КАРТИНКИ «КТО ЧТО ДЕЛАЕТ?» (04) и сюжетные «объявления» (02Б) ---------------- */
  function picture(kind, many) {
    let s = '';
    if (kind === 'bird') {
      s = `<rect width="500" height="380" fill="#BFE6F7"/><ellipse cx="380" cy="70" rx="70" ry="24" fill="#fff"/><path d="M0,320 Q250,290 500,320 V380 H0Z" fill="#86C462"/>`;
      const pos = many ? [[90, 110], [220, 170], [330, 90], [150, 240], [360, 210]] : [[200, 140]];
      s += pos.map(([x, y], i) => `<g class="pic-bird" style="--d:${i * 0.15}s" transform="translate(${x},${y}) scale(1.05)"><g class="flap">${bird({ c: '#5B9BD8' })}</g></g>`).join('');
    } else if (kind === 'flower') {
      s = `<rect width="500" height="380" fill="#E6F5FB"/><path d="M0,280 H500 V380 H0Z" fill="#9C6B3E"/><path d="M0,280 Q250,262 500,280" stroke="#7a4f2a" stroke-width="6" fill="none"/>`;
      const pos = many ? [70, 170, 270, 370] : [205];
      s += pos.map((x, i) => `<g class="pic-grow" style="--d:${i * 0.12}s;transform-origin:${x + 45}px 285px"><g transform="translate(${x},140) scale(.95 1.5)">${I.flower({ c: ['#E8505B', '#F5C531', '#F7A6C9', '#9C6BCB'][i % 4] })}</g></g>`).join('');
    } else if (kind === 'girl') {
      s = `<rect width="500" height="380" fill="#FBEBD3"/><rect y="290" width="500" height="90" fill="#D9A867"/>`;
      const pos = many ? [[10, 70], [170, 70], [330, 70]] : [[170, 70]];
      s += pos.map(([x, y], i) => `<g transform="translate(${x},${y})"><g transform="scale(.95)">${kid(true, { arms: [18, -70], cloth: ['#F08AA9', '#9C6BCB', '#F5A445'][i] })}</g><rect x="110" y="180" width="70" height="90" fill="#fff" stroke="${OL}" stroke-width="3"/><g class="pic-draw" style="--d:${i * 0.2}s"><path d="M120,220 q12,-20 24,0 t24,0" fill="none" stroke="${['#E8505B', '#3D73D6', '#4DAA4A'][i]}" stroke-width="5" stroke-linecap="round"/></g></g>`).join('');
    } else if (kind === 'boy') {
      s = `<rect width="500" height="380" fill="#BFE6F7"/><path d="M0,250 Q250,230 500,250 V380 H0Z" fill="#86C462"/>`;
      const pos = many ? [[0, 70], [160, 70], [320, 70]] : [[160, 70]];
      s += pos.map(([x, y], i) => `<g transform="translate(${x},${y})"><g transform="scale(.95)">${kid(false, { arms: [70, -18], cloth: ['#4C86D4', '#4DAA4A', '#E3483A'][i] })}</g><g class="pic-ball" style="--d:${i * 0.18}s"><g transform="translate(20,210) scale(.6)">${I.ball({ c: '#F5C531' })}</g></g></g>`).join('');
    } else if (kind === 'point') {
      // many = [tool, target]
      const [tool, tgt] = many;
      s = `<rect width="500" height="380" fill="#FBEBD3"/><rect y="270" width="500" height="110" fill="#D9A867"/>`;
      s += `<g transform="translate(300,190) scale(1.7)">${I[tgt]({})}</g>`;
      s += `<g transform="translate(40,150) rotate(8)"><rect x="0" y="30" width="80" height="34" rx="16" fill="#EF7B2D" stroke="${OL}" stroke-width="3"/><circle cx="84" cy="47" r="18" fill="#3b2414" stroke="${OL}" stroke-width="3"/><g transform="translate(70,-6) scale(1.8)">${I[tool]({})}</g></g>`;
    }
    return `<svg viewBox="0 0 500 380" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
  }

  /* Кот в разных положениях (05Б) */
  function catPicture(obj, pos) {
    let s = `<rect width="500" height="380" fill="#E6F5FB"/><path d="M0,300 H500 V380 H0Z" fill="#9CCB73"/>`;
    const cat = (x, y, k = 0.42) => g(animal('cat'), x, y, k);
    if (obj === 'house') {
      const house = g(I.forest_house({}), 140, 70, 2.3);
      if (pos === 'front') s += house + cat(210, 210);
      if (pos === 'behind') s += cat(280, 130, 0.36) + house;
      if (pos === 'side') s += house + cat(390, 200);
    } else if (obj === 'chair') {
      const chair = `<g transform="translate(180,150) scale(1.7)"><rect x="0" y="0" width="12" height="80" fill="#C27B3F" stroke="${OL}" stroke-width="3"/><rect x="0" y="66" width="80" height="12" fill="#C27B3F" stroke="${OL}" stroke-width="3"/><rect x="70" y="78" width="8" height="52" fill="#C27B3F" stroke="${OL}" stroke-width="3"/><rect x="2" y="78" width="8" height="52" fill="#C27B3F" stroke="${OL}" stroke-width="3"/></g>`;
      if (pos === 'front') s += chair + cat(330, 200);
      if (pos === 'behind') s += chair + cat(60, 200);
    } else if (obj === 'door') {
      s = `<rect width="500" height="380" fill="#F3DDBA"/><rect y="300" width="500" height="80" fill="#D9A867"/><rect x="170" y="60" width="150" height="240" rx="8" fill="#9B5B2E" stroke="${OL}" stroke-width="4"/><circle cx="300" cy="190" r="8" fill="#F5C531"/>`;
      if (pos === 'front') s += cat(200, 200);
      if (pos === 'side') s += cat(360, 200);
    } else if (obj === 'car') {
      const car = g(I.toycar({ c: '#3D73D6' }), 140, 110, 2.3);
      if (pos === 'back') s += car + cat(40, 210);
      if (pos === 'front') s += car + cat(380, 210);
    }
    return `<svg viewBox="0 0 500 380" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
  }

  /* Иконки интерфейса */
  const ICON = {
    home: `<path d="M12,30 L32,12 L52,30 V52 H38 V38 H26 V52 H12Z" fill="#fff" stroke="#59391F" stroke-width="4" stroke-linejoin="round"/>`,
    speaker: `<path d="M12,26 H22 L34,14 V50 L22,38 H12Z" fill="#fff" stroke="#59391F" stroke-width="4" stroke-linejoin="round"/><path d="M42,22 Q50,32 42,42 M46,16 Q58,32 46,48" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
    sound: `<path d="M10,24 H20 L32,12 V52 L20,40 H10Z" fill="#fff" stroke="#59391F" stroke-width="4" stroke-linejoin="round"/><path d="M40,24 Q46,32 40,40" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M44,18 Q56,32 44,46" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" class="ico-waves"/>`,
    mute: `<path d="M10,24 H20 L32,12 V52 L20,40 H10Z" fill="#fff" stroke="#59391F" stroke-width="4" stroke-linejoin="round"/><path d="M40,24 L54,40 M54,24 L40,40" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
    full: `<path d="M12,24 V12 H24 M40,12 H52 V24 M52,40 V52 H40 M24,52 H12 V40" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
    board: `<rect x="10" y="10" width="44" height="40" rx="5" fill="#E8C08A" stroke="#59391F" stroke-width="4"/><rect x="16" y="16" width="14" height="12" fill="#fff"/><rect x="34" y="16" width="14" height="12" fill="#fff"/><rect x="16" y="32" width="14" height="12" fill="#fff"/><path d="M28,50 L24,58 M36,50 L40,58" stroke="#59391F" stroke-width="4"/>`,
    back: `<path d="M38,14 L20,32 L38,50" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,
    next: `<path d="M26,14 L44,32 L26,50" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,
    redo: `<path d="M46,32 A16,16 0 1,1 38,18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M32,8 L44,16 L32,26Z" fill="#fff"/>`,
    bubble: `<path d="M10,14 H54 V42 H30 L18,54 V42 H10Z" fill="#fff" stroke="#59391F" stroke-width="4" stroke-linejoin="round"/><path d="M18,24 H46 M18,32 H38" stroke="#59391F" stroke-width="4" stroke-linecap="round"/>`,
    check: `<path d="M14,34 L28,46 L50,20" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,
    paw: paw(32, 34, 1.1, '#fff'),
    play: `<path d="M22,14 L50,32 L22,50Z" fill="#fff" stroke="#59391F" stroke-width="3" stroke-linejoin="round"/>`
  };
  const icon = (k) => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${ICON[k]}</svg>`;

  function item(kind, o = {}) {
    if (!I[kind]) { console.warn('нет рисунка', kind); return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#ccc"/></svg>`; }
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" overflow="visible">${I[kind](o)}</svg>`;
  }
  function char(kind, o = {}) {
    let inner;
    if (kind === 'ryzhik') inner = ryzhik(o);
    else if (kind === 'hen') inner = hen(o);
    else if (kind === 'girl' || kind === 'boy') inner = kid(kind === 'girl', o);
    else if (kind === 'bird') return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" overflow="visible"><g class="flap">${bird(o)}</g></svg>`;
    else inner = animal(kind, o);
    const vb = kind === 'ryzhik' ? '0 0 220 320' : '0 0 200 300';
    return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" overflow="visible">${inner}</svg>`;
  }
  function portrait(kind, o = {}) {
    return `<svg viewBox="-80 -110 160 170" xmlns="http://www.w3.org/2000/svg" overflow="visible"><circle cx="0" cy="-20" r="78" fill="#FFF1D8" stroke="#B07A45" stroke-width="6"/><g transform="translate(0,-8) scale(.92)">${head(kind, o)}</g></svg>`;
  }

  window.ART = { item, char, portrait, room, outdoor, story, picture, catPicture, icon, paw, shade, COLORS, REST, ITEMS: I, head, animal };
})();
