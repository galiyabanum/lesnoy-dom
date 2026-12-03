/* =====================================================================
   sprites.js — рисованные картинки (assets/sprites/*.webp) поверх
   векторной графики art.js. Если для предмета есть картинка, она
   используется; иначе остаётся векторный рисунок.
   Размеры картинок — в data/sprites-manifest.js (window.SPRITES).
   Белые заготовки (одежда, мяч, шарик…) окрашиваются фильтром «умножение»,
   поэтому один рисунок даёт все пять цветов из заданий.
   ===================================================================== */
(function () {
  const S = window.SPRITES || {};
  const DIR = 'assets/sprites/';
  const base = { item: ART.item, char: ART.char, portrait: ART.portrait };
  // белые заготовки, которые окрашиваются
  const TINT = new Set(['scarf', 'hat', 'vest', 'mittens', 'skirt', 'dress', 'coat', 'shirt', 'tshirt', 'sweater', 'sock', 'kerchief', 'bag', 'towel', 'armchair', 'bucket', 'ball', 'balloon', 'gift', 'cube', 'candy']);
  const DEF_C = { ball: '#E8584A', balloon: '#E3483A', gift: '#E34B6B', cube: '#F5C531', candy: '#F07FA6', armchair: '#DB4437', bucket: '#3D73D6', bag: '#9C6BCB', towel: '#7FB2E5', scarf: '#DB4437', hat: '#3D73D6', vest: '#4DAA4A', mittens: '#F5A445', skirt: '#9C6BCB', dress: '#F07FA6', coat: '#8B6B4A', shirt: '#FFFFFF', tshirt: '#F5C531', sweater: '#4DAA4A', sock: '#FFFFFF', kerchief: '#3D73D6' };

  /** имя картинки для предмета с параметрами */
  function resolve(k, o = {}) {
    let n = k;
    const AL = { pencil_y: 'pencil', chair_wood: 'chair', wardrobe_wood: 'wardrobe', wolfcar: 'car_wolf', donebox: 'box', chair_broken: 'chair' };
    if (AL[k]) n = AL[k];
    if (k === 'book' && o.open) n = 'book_open';
    if (k === 'box' && o.open) n = 'box_open';
    if (k === 'wardrobe' && o.open) n = 'wardrobe_open';
    if (k === 'plate' && o.dirty) n = 'plate_dirty';
    if (k === 'bread' && o.cut) n = 'bread_cut';
    if (k === 'pot') n = o.lid ? 'pot_lid' : 'pot_soup';
    if (k === 'cup' && o.handle === false) n = 'cup_nohandle';
    if (k === 'cart' && o.wheel === false) n = 'cart_nowheel';
    if (k === 'basket' && o.cloth) n = 'basket_cloth';
    if (k === 'chair' && o.mat === 'wood') n = 'chair';
    if (k === 'table' && o.mat === 'wood') n = 'table';
    if (k === 'spoon' && o.mat) n = 'spoon_' + (o.mat === 'wood' ? 'wood' : 'metal');
    if (k === 'key' && o.mat) n = o.mat === 'iron' ? 'key_iron' : 'key_metal';
    if (k === 'ball' && o.mat === 'rubber') n = 'ball_rubber';
    if (k === 'apple' && o.c === 'yellow') n = 'apple_yellow';
    if (k === 'flower' && o.c && !S['flower']) n = 'flower';
    return S[n] ? n : null;
  }
  function colorHex(c) { if (!c) return null; if (ART.COLORS[c]) return ART.COLORS[c].hex; return /^#/.test(c) ? c : null; }
  /** фильтр-тонировка: создаётся один раз на цвет */
  function tintId(hex) {
    const id = 'tint-' + hex.replace('#', '').toLowerCase();
    if (!document.getElementById(id)) {
      let defs = document.getElementById('tintdefs');
      if (!defs) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('width', 0); s.setAttribute('height', 0); s.style.position = 'absolute'; s.innerHTML = '<defs id="tintdefs"></defs>'; document.body.appendChild(s); defs = s.firstChild; }
      defs.insertAdjacentHTML('beforeend', `<filter id="${id}" color-interpolation-filters="sRGB"><feFlood flood-color="${hex}" result="f"/><feBlend in="SourceGraphic" in2="f" mode="multiply" result="m"/><feComposite in="m" in2="SourceAlpha" operator="in"/></filter>`);
    }
    return id;
  }
  function img(n, o = {}) {
    const [w, h] = S[n]; const src = DIR + n + '.webp';
    if (TINT.has(n)) {
      const hex = colorHex(o.c) || DEF_C[n];
      if (hex && hex.toUpperCase() !== '#FFFFFF') return `<svg class="spr" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax meet"><image href="${src}" width="${w}" height="${h}" filter="url(#${tintId(hex)})"/></svg>`;
    }
    return `<img class="spr" src="${src}" alt="" draggable="false">`;
  }
  ART.item = (k, o = {}) => { const n = resolve(k, o); return n ? img(n, o) : base.item(k, o); };
  ART.char = (k, o = {}) => S[k] ? img(k) : base.char(k, o);
  ART.portrait = (k, o = {}) => S[k] ? `<div class="portrait-in"><img src="${DIR + k}.webp" alt="" draggable="false"></div>` : base.portrait(k, o);
  ART.sprite = resolve;
  ART.baseItem = base.item;   // векторный рисунок без замены (полки-стеллажи, растягиваемые по месту)

  /* ---------- картинки для заданий «выбери картинку» из рисунков ---------- */
  // фрагмент <image> внутри svg 500×380: x,y — середина низа, h — высота
  function si(n, x, y, h, o = {}) {
    if (!S[n]) return '';
    // h — больший размер картинки (вписывается в квадрат h×h)
    const [sw, sh] = S[n], k = h / Math.max(sw, sh), wd = sw * k; h = sh * k;
    const tint = TINT.has(n) ? (colorHex(o.c) || DEF_C[n]) : null;
    const f = tint && tint.toUpperCase() !== '#FFFFFF' ? ` filter="url(#${tintId(tint)})"` : '';
    if (o.center) y += h / 2;
    let tr = '';
    if (o.rot) tr += ` rotate(${o.rot} ${x} ${y - h / 2})`;
    if (o.flip) tr += ` translate(${2 * x} 0) scale(-1 1)`;
    return `<image href="${DIR + n}.webp" x="${x - wd / 2}" y="${y - h}" width="${wd}" height="${h}"${f}${tr ? ` transform="${tr.trim()}"` : ''} ${o.style ? `style="${o.style}"` : ''}/>`;
  }
  const SKY = `<rect width="500" height="380" fill="#BFE6F7"/><ellipse cx="400" cy="60" rx="60" ry="20" fill="#fff"/><ellipse cx="110" cy="80" rx="45" ry="15" fill="#fff"/>`;
  const GRASS = y => `<path d="M0,${y} Q250,${y - 22} 500,${y} V380 H0Z" fill="#8CC66A"/>`;
  const ROOM = `<rect width="500" height="380" fill="#FBEBD3"/><rect y="290" width="500" height="90" fill="#D9A867"/>`;
  // направление острия предмета на рисунке (градусы, 0 — вправо, 90 — вниз)
  const TIP = { pen: 135, pencil: 0, spoon: -90, fork: -90, knife: -90, brush: -45, ruler: 25, hammer: -150, key: 180 };
  ART.TIP = TIP;
  const basePicture = ART.picture, baseCat = ART.catPicture;
  ART.picture = function (kind, many) {
    let s = '';
    if (kind === 'bird' && S.bird) {
      s = SKY + GRASS(330) + si('tree', 440, 345, 230);
      const pos = many ? [[110, 150], [230, 100], [330, 190], [170, 250]] : [[220, 170]];
      s += pos.map(([x, y], i) => `<g class="pic-bird" style="--d:${i * 0.15}s">${si('bird', x, y, 120)}</g>`).join('');
    } else if (kind === 'flower' && S.flower) {
      s = SKY + GRASS(290);
      const pos = many ? [80, 190, 300, 410] : [245];
      s += pos.map((x, i) => `<g class="pic-grow" style="--d:${i * 0.12}s;transform-origin:${x}px 330px">${si('flower', x, 335, 190, { style: i ? `filter:hue-rotate(${i * 70}deg)` : '' })}</g>`).join('');
    } else if (kind === 'girl' && S.girl) {
      s = ROOM;
      const pos = many ? [95, 255, 415] : [230];
      s += pos.map((x, i) => `<g>${si('girl', x - 20, 345, 250, { flip: i === 1 })}<rect x="${x + 20}" y="180" width="66" height="86" fill="#fff" stroke="#59391F" stroke-width="3" rx="3"/><path d="M${x + 30},275 L${x + 40},266 M${x + 76},266 L${x + 86},300" stroke="#8a5a2b" stroke-width="5"/><g class="pic-draw" style="--d:${i * 0.2}s"><path d="M${x + 30},226 q10,-20 22,0 t22,0" fill="none" stroke="${['#E8505B', '#3D73D6', '#4DAA4A'][i]}" stroke-width="5" stroke-linecap="round"/></g>${si('pencil', x + 18, 236, 26, { rot: -40 })}</g>`).join('');
    } else if (kind === 'boy' && S.boy) {
      s = SKY + GRASS(260);
      const pos = many ? [95, 255, 415] : [250];
      s += pos.map((x, i) => `<g>${si('boy', x - 15, 350, 240, { flip: i === 1 })}<g class="pic-ball" style="--d:${i * 0.18}s">${si('ball', x + 45, 352, 54, { c: '#F5C531' })}</g></g>`).join('');
    } else if (kind === 'point' && S[many[0]] && S[many[1]]) {
      // первый предмет касается второго: «вторым показывают на первый» (many = [tool, target])
      const [tool, tgt] = many;
      s = ROOM + `<ellipse cx="330" cy="300" rx="130" ry="18" fill="#c39457"/>`;
      // длинные узкие предметы (ложка, вилка) лежат на столе горизонтально и крупно
      const [tw, th] = S[tgt], tall = th > tw * 1.5, big = tall ? 250 : 180, tk = big / Math.max(tw, th);
      const dw = (tall ? th : tw) * tk, dh = (tall ? tw : th) * tk;
      s += si(tgt, 330, 300 - dh / 2, big, { center: true, rot: tall ? -90 : 0 });
      const hx = 330 - dw * 0.22, hy = 300 - dh * (tall ? 0.85 : 0.62);   // точка касания
      const rot = 30 - (TIP[tool] ?? 0), [ow, oh] = S[tool], L = Math.hypot(ow, oh) * 190 / Math.max(ow, oh) * 0.5;
      s += si(tool, hx - Math.cos(Math.PI / 6) * L, hy - Math.sin(Math.PI / 6) * L, 190, { rot, center: true });
      s += `<g stroke="#F5A445" stroke-width="6" stroke-linecap="round"><path d="M${hx - 6},${hy - 22} l-10,-14"/><path d="M${hx + 8},${hy - 26} l0,-20"/><path d="M${hx + 24},${hy - 18} l12,-12"/></g><circle cx="${hx}" cy="${hy}" r="11" fill="#FFE27A" fill-opacity=".85" stroke="#F5A445" stroke-width="4"/>`;
    } else return basePicture(kind, many);
    return `<svg viewBox="0 0 500 380" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
  };
  ART.catPicture = function (obj, pos) {
    if (!S.cat) return baseCat(obj, pos);
    let s = `<rect width="500" height="380" fill="#E6F5FB"/><path d="M0,310 H500 V380 H0Z" fill="#9CCB73"/>`;
    const cat = (x, y, h = 120, flip) => si('cat', x, y, h, { flip });
    if (obj === 'house') {
      const house = si('forest_house', 250, 330, 300);
      if (pos === 'front') s += house + cat(250, 365, 130);
      if (pos === 'behind') s += cat(392, 262, 95, true) + house;
      if (pos === 'side') s += house + cat(445, 340, 120, true);
    } else if (obj === 'chair') {
      const ch = si('chair_side', 230, 340, 230);
      if (pos === 'front') s += ch + cat(370, 345, 120, true);
      if (pos === 'behind') s += ch + cat(90, 345, 120);
    } else if (obj === 'door') {
      s = `<rect width="500" height="380" fill="#F3DDBA"/><rect y="310" width="500" height="70" fill="#D9A867"/>` + si('house_door', 250, 315, 260);
      if (pos === 'front') s += cat(250, 360, 125);
      if (pos === 'side') s += cat(430, 330, 120, true);
    } else if (obj === 'car') {
      const car = si('car_side', 250, 320, 330);
      if (pos === 'back') s += car + cat(60, 345, 115);
      if (pos === 'front') s += car + cat(440, 345, 115, true);
    } else return baseCat(obj, pos);
    return `<svg viewBox="0 0 500 380" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
  };
  /** высота/ширина картинки (для размеров объекта на сцене) */
  ART.aspect = (k, o) => { const n = resolve(k, o) || (S[k] ? k : null); return n ? S[n][1] / S[n][0] : null; };
  ART.spriteSize = n => S[n];
  // нижняя точка картинки — её низ
  for (const n of Object.keys(S)) ART.REST[n] = 1;
  for (const k of Object.keys(ART.ITEMS)) if (resolve(k)) ART.REST[k] = 1;
})();
