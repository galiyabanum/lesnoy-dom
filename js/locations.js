/* =====================================================================
   locations.js — локации: стартовый экран, лесной дом (карта), подъезд,
   квартиры, праздничная поляна, финальная сцена.
   ===================================================================== */
(function () {
  const { $, el, obj, makeItem, makeChar, clickable, act, ask, sleep, moveTo, anim, hop, sparkle, D } = G;
  const L = window.LOC;
  L.foxHome = { hall: [330, 1000], flat: [250, 1010], final: [250, 1035], home: [230, 1050] };
  const HALL = ['01', '02', '03', '04', '05'];
  const hallAll = () => HALL.every(k => P.hall[k]);
  const plaquesN = () => Object.keys(P.plaques).filter(k => P.plaques[k]).length;
  const free = () => P.mode === 'free';

  /* Окна дома (координаты по иллюстрации из презентации, сцена 1920×1080) */
  const WINDOWS = [
    { flat: 1, mod: '06', x: 480, y: 178, w: 290, h: 222 }, { flat: 2, mod: '07', x: 832, y: 178, w: 300, h: 222 }, { flat: 3, mod: '08', x: 1195, y: 178, w: 300, h: 222 },
    { flat: 4, mod: '09', x: 480, y: 425, w: 290, h: 200 }, { flat: 5, mod: '10', x: 832, y: 425, w: 300, h: 200 }, { flat: 6, mod: '11', x: 1195, y: 425, w: 300, h: 200 },
    { flat: 7, mod: '12', x: 480, y: 668, w: 290, h: 210 }, { flat: 8, mod: '13', x: 1195, y: 668, w: 300, h: 210 }
  ];
  const DOOR = { x: 893, y: 700, w: 196, h: 250 };

  function fader() { return $('#fader'); }
  async function fadeOut() { const f = fader(); f.classList.add('on'); await G.sleepRaw(380); }
  function fadeIn() { fader().classList.remove('on'); }

  /* ---------------- СТАРТОВЫЙ ЭКРАН ---------------- */
  L.start = function () {
    G.cancelAll(); G.screen = 'start'; G.locId = 'start'; G.setNav('start'); G.mod = null; G.sub = null; G.stim = null; G.renderSubChips(); G.updatePanel();
    G.layers.bg.innerHTML = `<img class="bgimg blur" src="assets/backgrounds/house.webp" alt="">`;
    G.layers.loc.innerHTML = '';
    G.fox = new G.Fox(470, 1040, { k: 1.45 });
    const t = el(`<h1>Лесной многоквартирный дом</h1><p>Приключения Лисёнка Рыжика</p>`, 'title-card', G.layers.loc);
    const has = P.started;
    const b = el(`<button class="big-btn play" id="btn-play"><span>${ART.icon('play')}</span>${has ? 'Новое занятие' : 'Начать игру'}</button>${has ? `<button class="big-btn cont" id="btn-cont"><span>${ART.icon('next')}</span>Продолжить путешествие</button>` : ''}<div id="new-confirm" class="hidden mini-confirm">Начать заново? Прогресс будет сброшен. <button id="nc-yes">Да</button><button id="nc-no">Нет</button></div>`, 'start-btns', G.layers.loc);
    const go = () => { Snd.unlock(); P.started = true; G.save(); fadeOut().then(() => { L.home(true); fadeIn(); }); };
    $('#btn-play').onclick = () => { Snd.unlock(); if (has) $('#new-confirm').classList.remove('hidden'); else go(); };
    if (has) { $('#btn-cont').onclick = () => { Snd.unlock(); fadeOut().then(() => { L.home(false, true); fadeIn(); }); }; $('#nc-yes').onclick = () => { const s = P.sound, m = P.mode; Object.keys(P).forEach(k => delete P[k]); Object.assign(P, JSON.parse(JSON.stringify({ v: 2, st: {}, cnt: {}, hall: {}, subs: {}, plaques: {}, party: { table: {}, glade: {} }, settings: { count: 'all', order: 'default', sample: true } })), { sound: s, mode: m }); go(); }; $('#nc-no').onclick = () => $('#new-confirm').classList.add('hidden'); }
    // тихая музыка вступления — только после первого нажатия
    G.layers.stage.addEventListener('pointerdown', function once() { Snd.unlock(); if (G.screen === 'start') Snd.startMusic(); G.layers.stage.removeEventListener('pointerdown', once); });
  };

  /* ---------------- ГЛАВНЫЙ ЭКРАН: ЛЕСНОЙ ДОМ ---------------- */
  L.home = function (intro, back) {
    G.cancelAll(); G.screen = 'home'; G.locId = 'home'; G.setNav('home'); G.mod = null; G.sub = null; G.stim = null; G.list = [];
    G.renderSubChips(); G.updatePanel(); G.updateNavState();
    G.layers.bg.innerHTML = `<img class="bgimg" src="assets/backgrounds/house.webp" alt="">`;
    const loc = G.layers.loc; loc.innerHTML = '';
    G.fox = new G.Fox(230, 1050);
    for (const wd of WINDOWS) {
      const m = G.MOD(wd.mod);
      const d = el(`<span class="plaque ${P.plaques[wd.flat] ? 'on' : ''}">${wd.flat}</span>`, 'hotspot win', loc);
      Object.assign(d.style, { left: wd.x + 'px', top: wd.y + 'px', width: wd.w + 'px', height: wd.h + 'px' });
      d.title = m.name;
      clickable(d, () => enterFlat(wd, d));
    }
    const door = el(`<div class="door-open"><div class="door-in"></div><div class="door-leaf"></div></div>`, 'hotspot door', loc);
    Object.assign(door.style, { left: DOOR.x + 'px', top: DOOR.y + 'px', width: DOOR.w + 'px', height: DOOR.h + 'px' });
    clickable(door, () => enterHall(door));
    // праздничная поляна — указатель
    const sign = el(`<svg viewBox="0 0 200 260"><rect x="92" y="90" width="16" height="170" fill="#8a5a2b" stroke="#4a2f1c" stroke-width="4"/><rect x="20" y="70" width="160" height="70" rx="14" fill="#E8C08A" stroke="#4a2f1c" stroke-width="5"/>${[['#E3483A', 50, 30], ['#F5C531', 100, 14], ['#3D73D6', 150, 30]].map(([c, x, y]) => `<path d="M${x},${y + 40} Q${x - 6},${y + 60} ${x},${y + 70}" stroke="#666" stroke-width="2" fill="none"/><ellipse cx="${x}" cy="${y}" rx="22" ry="28" fill="${c}" stroke="#4a2f1c" stroke-width="3"/>`).join('')}<g transform="translate(100,105)">${[0, 1, 2, 3, 4].map(i => `<path d="M${-60 + i * 30},-10 l10,20 l10,-20" fill="${['#E3483A', '#F5C531', '#4DAA4A', '#3D73D6', '#F7A6C9'][i]}" stroke="#4a2f1c" stroke-width="2"/>`).join('')}</g></svg>`, 'hotspot sign ready', loc);
    Object.assign(sign.style, { left: '1660px', top: '760px', width: '200px', height: '260px' });
    sign.onclick = e => { e.stopPropagation(); Snd.unlock(); L.tryFinal(); };
    const pb = el(`<button class="big-btn party" id="btn-party"><span>${ART.icon('next')}</span><b>Перейти<br>к празднику</b></button>`, 'party-btn', loc);
    pb.firstChild.onclick = e => { e.stopPropagation(); Snd.unlock(); L.tryFinal(); };
    // прогресс
    el(`<div class="hud-row">${HALL.map(k => `<span class="hud-paw ${P.hall[k] ? 'on' : ''}">${ART.icon('paw')}</span>`).join('')}</div><div class="hud-row">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<span class="hud-pl ${P.plaques[n] ? 'on' : ''}">${n}</span>`).join('')}</div>`, 'hud', loc);
    G.act(async () => {
      if (intro) { await ask(D.story.greet); await ask(D.story.toDoor); }
      else if (back) await ask(D.story.welcomeBack);
      else if (hallAll() && plaquesN() >= 8) await ask(D.story.toFinal);
      else if (hallAll()) await ask(plaquesN() ? D.story.afterFlat : D.story.toFlats);
      else await ask(D.story.toDoor);
    }).catch(() => { });
  };
  L.refreshProgress = function () { if (G.screen === 'home') { /* перерисовать прогресс */ const keep = G.fox; L.home(false); } };

  async function enterHall(door) {
    await act(async () => {
      await G.fox.walkTo(990, 1040);
      door.classList.add('opening'); Snd.play('open');
      await sleep(700);
      await G.fox.walkTo(990, 990);
    }).catch(() => { });
    await fadeOut(); L.hallIdle(true); fadeIn();
  }
  async function enterFlat(wd, d) {
    if (!free() && !hallAll()) { G.wiggle(d).catch(() => { }); ask(D.story.lockedFlats).catch(() => { }); return; }
    const m = G.MOD(wd.mod);
    await act(async () => { await G.fox.walkTo(wd.x + wd.w / 2, 1050); sparkle(wd.x + wd.w / 2, wd.y + wd.h / 2, 12); Snd.play('open'); await sleep(500); }).catch(() => { });
    await fadeOut();
    const first = m.subs.find(s => !P.subs[s.id]) || m.subs[0];
    await G.openSub(first.id); fadeIn();
  }
  /* праздник открыт всегда: сколько заданий выполнить до него, решает логопед */
  let goingFinal = false;
  L.tryFinal = async function () {
    if (goingFinal) return;
    goingFinal = true;
    await fadeOut(); goingFinal = false;
    const m = G.MOD('14'); const first = m.subs.find(s => !P.subs[s.id]) || m.subs[0];
    await G.openSub(first.id); fadeIn();
  };

  /* ---------------- ПОДЪЕЗД ---------------- */
  const BOARD_ICON = {
    errands: () => ART.item('house') + '',
    notices: () => `<svg viewBox="0 0 100 100"><path d="M14,40 H30 L66,18 V82 L30,60 H14Z" fill="#3D73D6" stroke="#4a2f1c" stroke-width="3" stroke-linejoin="round"/><path d="M76,36 Q86,50 76,64 M82,26 Q98,50 82,74" fill="none" stroke="#4a2f1c" stroke-width="4" stroke-linecap="round"/></svg>`,
    story: () => ART.item('book', { open: true }),
    who: () => `<svg viewBox="0 0 100 100"><g transform="translate(2,10) scale(.9)">${''}</g></svg>`,
    cat: () => `<svg viewBox="-80 -110 160 170">${ART.head('cat')}</svg>`
  };
  function hallBg() {
    const stairs = `<g>${Array.from({ length: 9 }, (_, i) => `<rect x="${-40 + i * 34}" y="${740 - i * 70}" width="${300 - i * 10}" height="24" fill="#C98F55" stroke="#59391F" stroke-width="4"/><rect x="${-40 + i * 34}" y="${764 - i * 70}" width="${300 - i * 10}" height="46" fill="#B07A45" stroke="#59391F" stroke-width="3"/>`).join('')}
      <path d="M20,600 L330,120" stroke="#8a5a2b" stroke-width="18" stroke-linecap="round"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${40 + i * 38},${570 - i * 60} V${690 - i * 70}" stroke="#8a5a2b" stroke-width="9"/>`).join('')}</g>`;
    const lamp = `<path d="M560,40 V120" stroke="#59391F" stroke-width="6"/><path d="M520,120 H600 L590,190 H530Z" fill="#F7D27A" stroke="#59391F" stroke-width="5"/><circle cx="560" cy="200" r="70" fill="rgba(255,230,150,.25)"/>`;
    const pic = `<rect x="700" y="170" width="110" height="130" fill="#E8C08A" stroke="#59391F" stroke-width="5"/><path d="M755,190 L790,270 H720Z" fill="#4E9A4B"/>`;
    const plant = `<rect x="1360" y="660" width="70" height="90" rx="10" fill="#5A9BD8" stroke="#4a2f1c" stroke-width="4"/>${[[-30, -60], [0, -90], [30, -60], [-15, -40], [20, -35]].map(([x, y]) => `<ellipse cx="${1395 + x}" cy="${660 + y}" rx="16" ry="34" fill="#4E9A4B" stroke="#2f6b37" stroke-width="3" transform="rotate(${x} ${1395 + x} ${660 + y})"/>`).join('')}`;
    return ART.room({ id: 'hall', wall: '#F6E7CC', floor: '#CF965A', window: false, rug: [900, 960, 520], rugc: '#7FA65F', paws: [[900, 300], [1000, 420], [640, 520], [1200, 250]], extra: stairs + lamp + pic + plant });
  }
  L.hall = function (m) {
    G.layers.bg.innerHTML = hallBg();
    const board = el(`<div class="board-top">${ART.icon('paw')}</div><div class="board-cards"></div>`, 'board', G.layers.loc);
    renderBoard(board);
  };
  function renderBoard(board) {
    board.style.display = G.sub ? 'none' : '';
    const box = board.querySelector('.board-cards');
    box.innerHTML = HALL.map(k => {
      const m = G.MOD(k);
      return `<button class="bcard ${P.hall[k] ? 'done' : ''} ${G.mod && G.mod.id === k && G.sub ? 'cur' : ''}" data-m="${k}"><span class="bico">${boardIcon(m.icon)}</span><span class="btxt">${G.esc(m.title)}</span><span class="stamp">${ART.icon('paw')}</span></button>`;
    }).join('');
    box.querySelectorAll('.bcard').forEach(b => b.onclick = e => { e.stopPropagation(); Snd.unlock(); G.openSub(G.MOD(b.dataset.m).subs[0].id); });
  }
  function boardIcon(k) {
    if (k === 'errands') return ART.item('house');
    if (k === 'notices') return BOARD_ICON.notices();
    if (k === 'story') return ART.item('book', { open: true });
    if (k === 'who') return `<div class="bico-who"><span class="w-fl">${ART.item('flower', { c: '#F7A6C9' })}</span><span class="w-bd">${ART.char('bird')}</span></div>`;
    if (k === 'cat') return BOARD_ICON.cat();
    return '';
  }
  L.hallIdle = function (first) {
    const m = G.MOD('01');
    if (G.locId !== 'hall') { G.cancelAll(); G.locId = 'hall'; G.screen = 'hall'; G.layers.loc.innerHTML = ''; L.hall(m); }
    G.cancelAll(); G.screen = 'hall'; G.setNav('hall'); G.mod = null; G.sub = null; G.stim = null; G.list = [];
    G.renderSubChips(); G.updatePanel(); G.updateNavState();
    renderBoard(G.layers.loc.querySelector('.board'));
    G.fox = new G.Fox(...L.foxHome.hall);
    G.act(async () => {
      if (hallAll()) { await ask(D.story.toFlats); G.overlay([{ icon: 'home', label: 'К дому', fn: () => L.home(false), cls: 'main' }, { icon: 'board', label: 'Остаться в подъезде', fn: () => { } }]); }
      else await ask(D.story.hall);
    }).catch(() => { });
  };
  // перерисовка доски при открытии задания
  L.onOpen = function () { const b = G.layers.loc.querySelector('.board'); if (b) renderBoard(b); };

  /* ---------------- КВАРТИРЫ ---------------- */
  const ROOMS = {
    hare: { wall: '#EAF2DE', floor: '#D7A66A', rug: [1000, 980, 560], rugc: '#E8A0B4', paws: [[700, 200], [1500, 260]] },
    fox: { wall: '#F9E3D6', floor: '#D29A5E', rug: [900, 980, 560], rugc: '#9C6BCB', stripes: true },
    beaver: { wall: '#EAD8BC', floor: '#C08A52', rug: null, paws: [[900, 160]] },
    bear: { wall: '#FFF0D2', floor: '#D7A66A', rug: [1100, 1000, 520], rugc: '#E36B5B' },
    squirrel: { wall: '#F4E6F2', floor: '#D7A66A', rug: [900, 980, 520], rugc: '#4DAA4A', stripes: true },
    hedgehog: { wall: '#EFE3CB', floor: '#C79358', rug: [900, 990, 500], rugc: '#C8904F' },
    mouse: { wall: '#F2E5D0', floor: '#C79358', rug: [800, 990, 480], rugc: '#F29BB7', window: false }
  };
  function roomExtra(res) {
    if (res === 'fox') return `<g transform="translate(1180,420)"><path d="M0,330 L60,0 L120,330 M60,0 V340" stroke="#8a5a2b" stroke-width="12" fill="none"/><rect x="-10" y="60" width="140" height="170" fill="#fff" stroke="#59391F" stroke-width="6"/><path d="M10,200 Q40,120 70,170 T120,110" stroke="#F07F33" stroke-width="8" fill="none"/><circle cx="40" cy="110" r="16" fill="#F5C531"/></g>`;
    if (res === 'beaver') return `<rect x="560" y="640" width="640" height="40" rx="6" fill="#9B6A35" stroke="#59391F" stroke-width="5"/><rect x="590" y="680" width="30" height="300" fill="#8a5a2b" stroke="#59391F" stroke-width="4"/><rect x="1140" y="680" width="30" height="300" fill="#8a5a2b" stroke="#59391F" stroke-width="4"/><g transform="translate(1260,80)"><rect width="330" height="640" fill="#B07A45" stroke="#59391F" stroke-width="6"/><rect x="12" y="12" width="306" height="616" fill="#E8C99A"/>${[150, 300, 450, 600].map(y => `<rect x="4" y="${y}" width="322" height="16" fill="#9B6A35" stroke="#59391F" stroke-width="3"/>`).join('')}</g><g opacity=".8">${[[700, 300], [800, 260], [880, 320]].map(([x, y]) => `<rect x="${x}" y="${y}" width="16" height="70" fill="#8a5a2b"/><rect x="${x - 14}" y="${y - 14}" width="44" height="22" fill="#9aa2aa" stroke="#59391F" stroke-width="3"/>`).join('')}</g>`;
    if (res === 'bear') return `<g>${Array.from({ length: 12 }, (_, i) => `<rect x="${i * 160}" y="520" width="160" height="240" fill="${i % 2 ? '#FFFFFF' : '#F6E6CC'}" opacity=".6"/>`).join('')}</g><rect x="300" y="200" width="560" height="22" fill="#9B6A35" stroke="#59391F" stroke-width="4"/>${[340, 420, 500, 600, 700, 780].map((x, i) => `<rect x="${x}" y="${150 - (i % 2) * 20}" width="50" height="${50 + (i % 2) * 20}" rx="8" fill="${['#E3483A', '#F5C531', '#3D73D6', '#4DAA4A'][i % 4]}" stroke="#59391F" stroke-width="3"/>`).join('')}<rect x="1420" y="260" width="200" height="500" rx="10" fill="#9B5B2E" stroke="#59391F" stroke-width="6"/><circle cx="1600" cy="520" r="10" fill="#F5C531"/>`;
    if (res === 'squirrel') return '';
    if (res === 'hedgehog') return `<g opacity=".9"><rect x="40" y="300" width="160" height="440" fill="#B07A45" stroke="#59391F" stroke-width="5"/>${[400, 520, 640].map(y => `<rect x="40" y="${y}" width="160" height="12" fill="#9B6A35"/>`).join('')}</g>`;
    return '';
  }
  L.flat = function (m) {
    const r = ROOMS[m.resident] || ROOMS.hare;
    if (m.resident === 'wolf') { G.layers.bg.innerHTML = ART.outdoor({ id: 'wolf', road: 860, roadEnd: 1840 }); return; }
    if (m.resident === 'bear') { G.layers.bg.innerHTML = `<img class="bgimg" src="assets/backgrounds/kitchen.webp" alt="">`; return; }
    G.layers.bg.innerHTML = ART.room(Object.assign({ id: m.resident, extra: roomExtra(m.resident), wx: m.resident === 'beaver' ? 160 : 140 }, r));
  };

  /* ---------------- ПРАЗДНИЧНАЯ ПОЛЯНА ---------------- */
  L.final = function () {
    G.layers.bg.innerHTML = `<img class="bgimg" src="assets/backgrounds/glade.webp" alt="">`;
  };
  /** праздничные слои, зависящие от прогресса (стол, украшения, собранное на поляне) */
  L.partyLayer = function (o = {}) {
    const deco = el('', 'party-deco', G.layers.world);
    const garland = (y) => `<svg viewBox="0 0 1920 160" preserveAspectRatio="none" class="garland" style="top:${y}px"><path d="M0,20 Q480,140 960,40 T1920,30" stroke="#59391F" stroke-width="4" fill="none"/>${Array.from({ length: 22 }, (_, i) => { const x = 40 + i * 88, yy = 20 + Math.sin(i / 3.4) * 60 + 30; return `<path d="M${x},${yy} l18,40 l18,-40Z" fill="${['#E3483A', '#F5C531', '#4DAA4A', '#3D73D6', '#F7A6C9'][i % 5]}" stroke="#4a2f1c" stroke-width="2"/>`; }).join('')}</svg>`;
    if (P.subs['14.A'] || o.all) deco.innerHTML += garland(30);
    if (P.subs['14.B'] || o.all) deco.innerHTML += garland(120);
    // стол: рисованный, со скатертью; предметы стоят на столешнице в два ряда
    const table = makeItem('table_party', { x: 1180, y: 1000, w: 860, z: 12, id: 'ptable' }); table.classList.add('ptable', 'furn');
    G.partyTable = table;
    const TS = { glass: 0, pie_whole: 1, cup: 2, plate: 3, candy: 4, apple: 5, saucer: 6, egg: 7, pear: 8, spoon: 9 };
    const tab = o.table || P.party.table;
    for (const [k, n] of Object.entries(tab)) {
      if (k === 'gift') continue;
      const i = TS[k] ?? 0, sx = 840 + (i % 5) * 170, sy = i < 5 ? 695 : 765;
      group(k, n, sx, sy, k === 'pie_whole' ? 105 : 74, 13 + (i < 5 ? 0 : 3));
    }
    const gifts = tab.gift || 0;
    for (let i = 0; i < gifts; i++) makeItem('gift', { x: 520 + (i % 3) * 90, y: 1060 - Math.floor(i / 3) * 70, w: 110, z: 14 + i, cls: 'mini', opts: { c: ['#E34B6B', '#3D73D6', '#4DAA4A', '#F5A445', '#9C6BCB'][i % 5] } });
    // собранное на поляне
    const GS = { chair: [1180, 1080], apple: [1500, 1080], cup: [860, 1080], balloon: [560, 740], flower: [330, 900] };
    for (const [k, n] of Object.entries(o.glade || P.party.glade)) {
      const [x, y] = GS[k] || [500, 1000];
      if (k === 'balloon') for (let i = 0; i < n; i++) makeItem('balloon', { x: x + i * 46 - n * 20, y: y - (i % 2) * 40, w: 80, h: 110, z: 9, opts: { c: ['#E3483A', '#F5C531', '#3D73D6', '#4DAA4A', '#F7A6C9'][i % 5] }, cls: 'floaty mini' });
      else group(k, n, x, y, k === 'chair' ? 84 : 64, 11);
    }
    return deco;
  };
  function group(k, n, x, y, size, z) {
    const per = n > 3 ? 3 : n, cols = Math.min(n, per);
    for (let i = 0; i < n; i++) { const row = Math.floor(i / per), inRow = Math.min(per, n - row * per); makeItem(k, { x: x + ((i % per) - (inRow - 1) / 2) * size * 0.8, y: y - row * size * 0.55, w: size, z: z - row + (i % per), cls: 'mini' }); }
  }
  L.group = group;

  L.celebrate = async function () {
    G.cancelAll();
    const ep = G.epoch;
    if (G.locId !== 'final') { G.locId = 'final'; G.screen = 'final'; L.final(); }
    G.setNav('final'); G.sub = G.SUB('14.C')[1]; G.mod = G.MOD('14'); G.stim = null; G.list = [];
    G.renderSubChips(); G.updatePanel();
    P.party.done = true; G.save();
    // если стол и полянку не накрывали в заданиях, праздник всё равно накрыт (в прогресс это не пишется)
    const full = o => Object.values(o || {}).some(Boolean);
    L.partyLayer({ all: true, table: full(P.party.table) ? null : { cup: 5, pie_whole: 2, gift: 1 }, glade: full(P.party.glade) ? null : { balloon: 5, flower: 2 } });
    const res = ['hare', 'fox', 'beaver', 'wolf', 'bear', 'squirrel', 'hedgehog', 'mouse'];
    const chars = res.map((k, i) => makeChar(k, { x: 760 + i * 110, y: 660, h: 230, z: 11 }));
    G.fox = new G.Fox(330, 1040);
    const conf = el('', 'confetti', G.layers.world);
    conf.innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${Math.random() * 100}%;animation-delay:${(Math.random() * 3).toFixed(2)}s;background:${['#E3483A', '#F5C531', '#4DAA4A', '#3D73D6', '#F7A6C9', '#fff'][i % 6]}"></i>`).join('');
    try {
      chars.forEach((c, i) => setTimeout(() => c.isConnected && c.classList.add('dance'), i * 120));
      Snd.play('reward');
      G.fox.cheer();
      await ask(D.story.final);
      Snd.startMusic();
      setTimeout(() => Snd.stopMusic(), 9000);
    } catch (e) { }
    if (ep !== G.epoch) return;   // с праздника уже ушли на другой экран
    G.overlay([{ icon: 'home', label: 'Домой', fn: () => L.home(false), cls: 'main' }, { icon: 'redo', label: 'Повторить', fn: () => L.celebrate() }]);
  };

  /* регистрация строителей локаций для движка */
  L.flatBuilder = L.flat;
  const enter = G.enterLocation;
})();
