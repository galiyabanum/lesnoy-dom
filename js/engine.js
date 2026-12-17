/* =====================================================================
   engine.js — общий движок: сцена 16:9, слои, Рыжик, предметы, звук,
   прогресс, навигация, раннер заданий, система помощи, панель логопеда.
   ===================================================================== */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const CANCEL = { cancel: true };
  const W = 1920, H = 1080;
  const G = window.G = { epoch: 0, busy: 0, scale: 1, fox: null, screen: 'start', list: [], idx: 0, help: 0 };
  const stage = $('#stage'), world = $('#world'), bgL = $('#bg'), locL = $('#loc'), uiL = $('#ui');
  G.layers = { stage, world, bg: bgL, loc: locL, ui: uiL };

  /* ---------------- масштабирование ---------------- */
  function fit() {
    const panelW = document.body.classList.contains('panel-open') && innerWidth > 1000 ? 380 : 0;
    const aw = innerWidth - panelW, ah = innerHeight;
    const s = Math.min(aw / W, ah / H);
    G.scale = s;
    stage.style.transform = `translate(${(aw - W * s) / 2}px,${(ah - H * s) / 2}px) scale(${s})`;
  }
  addEventListener('resize', fit);
  function toStage(cx, cy) { const r = stage.getBoundingClientRect(); return { x: (cx - r.left) / G.scale, y: (cy - r.top) / G.scale }; }

  /* ---------------- утилиты ---------------- */
  const sleepRaw = ms => new Promise(r => setTimeout(r, ms));
  async function w(p) { const e = G.epoch; const r = await p; if (e !== G.epoch) throw CANCEL; return r; }
  const sleep = ms => w(sleepRaw(ms));
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function el(html, cls, parent = world) { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; parent.appendChild(d); return d; }
  /** Объект сцены. Точка привязки (x,y) — середина «низа» (rest — доля высоты). */
  function obj(html, o) {
    const d = el(html, 'obj ' + (o.cls || ''), o.parent || world);
    d.style.width = o.w + 'px'; d.style.height = o.h + 'px';
    d.style.left = o.x + 'px'; d.style.top = o.y + 'px';
    d.style.zIndex = o.z ?? 20;
    d.dataset.rest = o.rest ?? 1;
    d.style.translate = `-50% -${(o.rest ?? 1) * 100}%`;
    if (o.id) d.dataset.id = o.id;
    return d;
  }
  const posOf = d => ({ x: parseFloat(d.style.left), y: parseFloat(d.style.top) });
  function setPos(d, x, y) { d.style.left = x + 'px'; d.style.top = y + 'px'; }

  function moveTo(d, x, y, o = {}) {
    const p = posOf(d);
    const dist = Math.hypot(x - p.x, y - p.y);
    const dur = o.dur ?? Math.max(300, dist / (o.speed || 0.9));
    const kf = o.arc ? [{ left: p.x + 'px', top: p.y + 'px' }, { left: (p.x + x) / 2 + 'px', top: Math.min(p.y, y) - o.arc + 'px', offset: 0.5 }, { left: x + 'px', top: y + 'px' }] : [{ left: p.x + 'px', top: p.y + 'px' }, { left: x + 'px', top: y + 'px' }];
    const a = d.animate(kf, { duration: dur, easing: o.ease || 'ease-in-out', fill: 'forwards' });
    return w(a.finished.then(() => { setPos(d, x, y); a.cancel(); }).catch(() => { }));
  }
  function anim(d, kf, o) { const a = d.animate(kf, o); return w(a.finished.catch(() => { })); }
  function fade(d, to, dur = 400) { return anim(d, [{ opacity: getComputedStyle(d).opacity }, { opacity: to }], { duration: dur, fill: 'forwards' }); }

  /* ---------------- клики и блокировка ---------------- */
  function clickable(d, fn) {
    d.classList.add('hot');
    d.addEventListener('click', e => {
      e.stopPropagation();
      if (G.busy > 0 || d.classList.contains('off')) return;
      Snd.unlock();
      fn(e);
    });
    return d;
  }
  async function act(fn) {
    const e = G.epoch; G.busy++; stage.classList.add('busy');
    try { return await fn(); }
    finally { if (e === G.epoch) { G.busy = Math.max(0, G.busy - 1); if (!G.busy) stage.classList.remove('busy'); } }
  }

  /* ---------------- предметы и персонажи ---------------- */
  const ALIAS = { pencil_y: 'pencil' };
  function makeItem(kind, o = {}) {
    const k = ALIAS[kind] || kind;
    const ov = window.ASSET_OVERRIDES && window.ASSET_OVERRIDES['item:' + k];
    const html = ov ? `<img src="${ov}" alt="" draggable="false">` : ART.item(k, o.opts || {});
    let wd = o.w || 140, ht = o.h || o.w || 140;
    // рисованная картинка: рамка объекта по её пропорциям, вписанная в рамку w×h
    const asp = !ov && !o.keepBox && ART.aspect && ART.aspect(k, o.opts || {});
    if (asp) { const sc = Math.min(wd, ht / asp); wd = sc; ht = sc * asp; }
    const d = obj(html, { x: o.x, y: o.y, w: wd, h: ht, z: o.z ?? 30, rest: o.rest ?? ART.REST[k] ?? 0.95, cls: 'item ' + (o.cls || ''), id: o.id || kind });
    d.dataset.kind = kind;
    return d;
  }
  function setItemArt(d, kind, opts = {}) { const k = ALIAS[kind] || kind; d.innerHTML = ART.item(k, opts); }
  /** куда смотрят рисованные персонажи на исходной картинке (-1 — влево) */
  const CHAR_DIR = window.CHAR_DIR = { fox: 1, hare: 1, beaver: 1, wolf: -1, bear: 1, squirrel: 1, hedgehog: 1, mouse: 1, bird: -1, cat: 1, hen: 1, girl: 1, boy: 1, girl2: 1 };
  function makeChar(kind, o = {}) {
    const h = o.h || 330;
    const asp = ART.aspect && ART.aspect(kind);
    const wdt = asp ? h / asp : (kind === 'bird' ? h : h * 2 / 3);
    const ov = window.ASSET_OVERRIDES && window.ASSET_OVERRIDES['char:' + kind];
    const d = obj(ov ? `<img src="${ov}" alt="" draggable="false">` : ART.char(kind, o.opts || {}), { x: o.x, y: o.y, w: wdt, h, z: o.z ?? 22, rest: o.rest ?? 0.99, cls: 'char ' + kind + ' ' + (o.cls || ''), id: o.id || kind });
    const nativeLeft = asp ? CHAR_DIR[kind] === -1 : false;
    if (!!o.flip !== nativeLeft) d.firstElementChild.style.transform = 'scaleX(-1)';
    d.dataset.kind = kind;
    return d;
  }
  function hop(d, n = 2) { return anim(d, [{ transform: 'translateY(0)' }, { transform: 'translateY(-34px)', offset: 0.5 }, { transform: 'translateY(0)' }], { duration: 420, iterations: n, easing: 'ease-out' }); }
  function wiggle(d) { return anim(d, [{ rotate: '0deg' }, { rotate: '-6deg' }, { rotate: '6deg' }, { rotate: '0deg' }], { duration: 450 }); }
  function pulse(d) { return anim(d, [{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], { duration: 500 }); }
  function sparkle(x, y, n = 10) {
    for (let i = 0; i < n; i++) {
      const s = el(`<svg viewBox="0 0 20 20"><path d="M10,0 L12.5,7.5 L20,10 L12.5,12.5 L10,20 L7.5,12.5 L0,10 L7.5,7.5Z" fill="${rnd(['#FFD54A', '#FFF1A8', '#FFB74A', '#fff'])}"/></svg>`, 'spark', world);
      s.style.left = x + 'px'; s.style.top = y + 'px';
      const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 90;
      s.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r - 10}px,${Math.sin(a) * r - 10}px) scale(1.1) rotate(90deg)`, opacity: 0 }], { duration: 900 + Math.random() * 400, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => s.remove(), 1400);
    }
  }
  function center(d) { const p = posOf(d), h = parseFloat(d.style.height), r = +d.dataset.rest; return { x: p.x, y: p.y - h * r + h / 2 }; }

  /* ---------------- РЫЖИК ---------------- */
  /* Рыжик нарисован в четырёх позах (assets/sprites/fox_*.webp).
     dir — куда смотрит поза на исходной картинке; hand — точка лапы (доли ширины/высоты). */
  const FOX_POSE = {
    stand: { dir: 1, hand: [0.55, 0.62] },
    cheer: { dir: 1, hand: [0.9, 0.14] },
    give: { dir: -1, hand: [0.04, 0.43] },
    wave: { dir: -1, hand: [0.08, 0.37] }
  };
  class Fox {
    constructor(x = 260, y = 1010, o = {}) {
      this.k = o.k || 1;
      this.H = 380 * this.k;
      this.el = obj('<img class="fox-img" alt="" draggable="false">', { x, y, w: 220 * this.k, h: this.H, z: 25, cls: 'fox', rest: 0.985, id: 'fox' });
      this.img = this.el.firstElementChild;
      this.held = null; this.tool = false; this.pose = 'stand'; this.face = o.face || 1;
      this.setPose('stand');
      this._loop = this._loop.bind(this);
      requestAnimationFrame(this._loop);
    }
    get x() { return posOf(this.el).x; } get y() { return posOf(this.el).y; }
    setPose(n) {
      const S = window.SPRITES || {};
      this.pose = n;
      const sz = S['fox_' + n] || [460, 790];
      this.wid = this.H * sz[0] / sz[1];
      this.el.style.width = this.wid + 'px';
      this.img.src = 'assets/sprites/fox_' + n + '.webp';
      this.setFace(this.face);
    }
    setFace(d) { this.face = d; this.img.style.transform = d !== FOX_POSE[this.pose].dir ? 'scaleX(-1)' : ''; }
    /** старый интерфейс «поднять лапу»: выбирает подходящую позу */
    setArm(deg) { if (deg <= -100) this.setPose('wave'); else if (deg <= -40) this.setPose('give'); }
    handPos() {
      const P_ = FOX_POSE[this.pose];
      let fx = P_.hand[0]; if (this.face !== P_.dir) fx = 1 - fx;
      const top = this.y - this.H * 0.985;
      return { x: this.x - this.wid / 2 + fx * this.wid, y: top + P_.hand[1] * this.H };
    }
    _loop() {
      if (!this.el.isConnected) return;
      if (this.held) {
        const p = this.handPos(), d = this.held, h = parseFloat(d.style.height), r = +d.dataset.rest;
        d.style.left = p.x + 'px'; d.style.top = (p.y + r * h - h * (this.tool ? 0.5 : 0.62)) + 'px';
        d.style.rotate = (this.tool ? -25 * this.face : 0) + 'deg';
      }
      requestAnimationFrame(this._loop);
    }
    async walkTo(x, y = this.y) {
      const dx = x - this.x;
      if (Math.abs(dx) > 6) this.setFace(dx > 0 ? 1 : -1);
      if (Math.hypot(dx, y - this.y) < 8) return;
      this.el.classList.add('walk');
      try { await moveTo(this.el, x, y, { speed: 0.75, ease: 'linear', dur: Math.max(380, Math.hypot(dx, y - this.y) / 0.75) }); }
      finally { this.el.classList.remove('walk'); }
    }
    /** подойти к точке так, чтобы она оказалась «перед лапой» */
    async approach(tx, ty, gap = 130) {
      const side = tx >= this.x ? 1 : -1;
      let nx = tx - side * gap;
      nx = Math.max(130, Math.min(W - 130, nx));
      await this.walkTo(nx, Math.max(this.y, Math.min(ty + 120, 1050)));
      this.setFace(tx >= this.x ? 1 : -1);
    }
    /** показать лапой: поза «тянется» к цели (вверх — машет) */
    async pointAt(tx, ty) {
      this.setFace(tx >= this.x ? 1 : -1);
      this.setPose(ty < this.y - this.H * 0.75 ? 'wave' : 'give');
      await sleep(420);
    }
    rest() { this.setPose(this.held ? 'give' : 'stand'); }
    async pick(d, o = {}) {
      const c = center(d);
      await this.approach(c.x, posOf(d).y, o.gap || 120);
      this.el.classList.add('bend'); this.setPose('give'); Snd.play('pop');
      await sleep(320);
      this.hold(d, o.tool);
      this.el.classList.remove('bend');
      await sleep(250);
    }
    hold(d, tool = false) { this.held = d; this.tool = tool; this.setPose('give'); d.classList.add('held'); d.dataset.z = d.style.zIndex; d.style.zIndex = 40; }
    /** положить удерживаемый предмет в точку (x,y — точка привязки предмета) */
    async put(x, y, o = {}) {
      const d = this.held; if (!d) return;
      await this.approach(x, y, o.gap || 140);
      await sleep(220);
      this.held = null; d.classList.remove('held'); d.style.rotate = (o.rot || 0) + 'deg';
      d.style.zIndex = o.z ?? d.dataset.z ?? 30;
      await moveTo(d, x, y, { dur: 380, arc: 30 });
      Snd.play('pop');
      this.rest(); await sleep(120);
    }
    drop() { if (this.held) { this.held.classList.remove('held'); this.held.style.rotate = '0deg'; this.held.style.zIndex = this.held.dataset.z || 30; this.held = null; } this.rest(); }
    async give(d, target, o = {}) {
      // отдать удерживаемый предмет персонажу target (элемент)
      const p = posOf(target), h = parseFloat(target.style.height);
      await this.approach(p.x, p.y, o.gap || 230);
      this.setPose('give'); await sleep(260);
      const it = this.held; this.held = null; it.classList.remove('held'); it.style.rotate = '0deg';
      await moveTo(it, p.x + (o.dx || 0), p.y - h * (o.at ?? 0.38), { dur: 420, arc: 20 });
      Snd.play('pop'); this.rest();
      return it;
    }
    cheer() {
      if (this.held) { this.el.classList.remove('cheer'); void this.el.offsetWidth; this.el.classList.add('cheer'); return; }
      this.setPose('cheer'); this.el.classList.add('cheer');
      clearTimeout(this._ct); this._ct = setTimeout(() => { this.el.classList.remove('cheer'); if (this.el.isConnected && this.pose === 'cheer') this.rest(); }, 1300);
    }
    async nod() { this.el.classList.add('think'); await sleep(700); this.el.classList.remove('think'); }
    talk(on) { this.el.classList.toggle('talk', !!on); }
  }
  G.Fox = Fox;

  /* ---------------- ЗВУК: эффекты и музыка (WebAudio) ---------------- */
  const Snd = window.Snd = {
    ctx: null, music: null,
    unlock() { try { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { } },
    tone(f, t, d, type = 'sine', v = 0.06) {
      if (!this.ctx || !P.sound) return;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
      o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + d + 0.05);
    },
    play(k) {
      if (!this.ctx || !P.sound) return; const t = this.ctx.currentTime;
      if (k === 'pop') this.tone(660, t, 0.12, 'sine', 0.05);
      if (k === 'chime') [784, 988, 1175].forEach((f, i) => this.tone(f, t + i * 0.11, 0.5, 'triangle', 0.05));
      if (k === 'soft') this.tone(440, t, 0.25, 'sine', 0.035);
      if (k === 'open') { this.tone(330, t, 0.15, 'triangle', 0.04); this.tone(494, t + 0.08, 0.2, 'triangle', 0.04); }
      if (k === 'reward') [523, 659, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.12, 0.6, 'triangle', 0.06));
    },
    startMusic() {
      if (!this.ctx || !P.sound || this.music) return;
      const notes = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 988, 784, 659, 587];
      let i = 0;
      const tick = () => { if (!P.sound) return; this.tone(notes[i % notes.length], this.ctx.currentTime, 0.4, 'triangle', 0.025); if (i % 4 === 0) this.tone(notes[i % notes.length] / 2, this.ctx.currentTime, 0.8, 'sine', 0.02); i++; };
      this.music = setInterval(tick, 300); tick();
    },
    stopMusic() { clearInterval(this.music); this.music = null; }
  };

  /* ---------------- РЕПЛИКИ ----------------
     Озвучки нет: реплика появляется в облачке, логопед читает её вслух.
     Облачко держится столько, сколько нужно, чтобы прочитать фразу. */
  const Voice = window.Voice = {
    q: 0,
    init() { },
    source() { return 'без озвучки — реплики в облачке читает логопед'; },
    stop() { this.q++; talking(false); },
    async say(text, o = {}) {
      if (!text) return;
      this.stop(); Snd.stopMusic();
      const q = ++this.q, ep = G.epoch;
      bubble(text, o.who);
      talking(true, o.who);
      await sleepRaw(Math.min(4200, 900 + text.length * 40));
      if (q === this.q) { talking(false); bubbleFade(); }
      if (ep !== G.epoch) throw CANCEL;
    }
  };
  function talking(on, who) { if (G.fox) G.fox.talk(on && (!who || who === 'fox')); if (G.resident) G.resident.classList.toggle('talk', !!(on && who && who !== 'fox')); }
  const say = (t, o) => Voice.say(t, o);
  const ask = (t, o) => act(() => say(t, o));

  /* ---------------- облачко реплики ---------------- */
  const bub = $('#bubble');
  let bubT = 0;
  function bubble(text, who) { clearTimeout(bubT); bub.querySelector('.txt').textContent = text; bub.dataset.who = who || 'fox'; bub.classList.add('on'); }
  function bubbleFade() { clearTimeout(bubT); bubT = setTimeout(() => bub.classList.remove('on'), 6000); }

  /* ---------------- ПРОГРЕСС (localStorage) ---------------- */
  const KEY = 'ryzhik-progress-v1';
  const DEF = () => ({ v: 2, st: {}, cnt: {}, hall: {}, subs: {}, plaques: {}, party: { table: {}, glade: {} }, sound: true, mode: 'story', settings: { count: 'all', order: 'seq', sample: true }, started: false });
  let P;
  try { P = Object.assign(DEF(), migrate(JSON.parse(localStorage.getItem(KEY) || 'null')) || {}); } catch (e) { P = DEF(); }
  /** старые сохранения: у Медведя было четыре подзадания (10.A–10.D), осталось два.
      Отметки новых подзаданий берём из фактических ответов на оставшиеся стимулы. */
  function migrate(o) {
    if (!o || o.v >= 2) return o;
    const ok = (...ids) => ids.some(i => ['self', 'help'].includes((o.st || {})[i]));
    o.subs = o.subs || {}; o.plaques = o.plaques || {};
    const was = o.subs['10.D'];
    ['10.A', '10.B', '10.C', '10.D'].forEach(k => delete o.subs[k]);
    if (was && ok('10.03', '10.04', '10.05')) o.subs['10.A'] = true;
    if (was && ok('10.09', '10.10', '10.D.18', '10.D.19')) o.subs['10.B'] = true;
    if (o.subs['10.A'] && o.subs['10.B']) o.plaques[5] = true;
    o.v = 2;
    return o;
  }
  window.P = P;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } }
  function resetProgress() { const s = P.sound; Object.keys(P).forEach(k => delete P[k]); Object.assign(P, DEF(), { sound: s }); save(); }

  /* ---------------- ДАННЫЕ ---------------- */
  const D = window.SPEECH;
  const MOD = id => D.modules.find(m => m.id === id);
  const SUB = id => { for (const m of D.modules) for (const s of m.subs) if (s.id === id) return [m, s]; return []; };
  const U = D.universal;
  const plain = a => String(a || '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/[→]/g, ',').trim();

  /* ---------------- РАННЕР ЗАДАНИЙ ---------------- */
  const MECH = window.MECH = {};
  const LOC = window.LOC = {};

  function cancelAll() {
    G.epoch++; G.busy = 0; stage.classList.remove('busy');
    Voice.stop(); Snd.stopMusic();
    G.confirmRes = null; G.chooseRes = null;
    world.getAnimations && world.getAnimations({ subtree: true }).forEach(a => a.cancel());
    world.innerHTML = ''; G.fox = null; G.resident = null;
    hideOverlay();
    $('#nav-next').classList.remove('ready');
  }

  function buildList(sub, startId) {
    let l = sub.stimuli.slice();
    if (startId) return { list: l, idx: Math.max(0, l.findIndex(s => s.id === startId)) };
    const order = P.settings.order === 'default' ? (sub.shuffle ? 'shuffle' : 'seq') : P.settings.order;
    if (order === 'shuffle') l = shuffle(l);
    if (P.settings.count !== 'all') l = l.slice(0, +P.settings.count);
    return { list: l, idx: 0 };
  }

  async function openSub(subId, startId) {
    const [m, sub] = SUB(subId); if (!sub) return;
    const locChanged = G.locId !== (m.loc === 'flat' ? 'flat' + m.flat : m.loc);
    if (locChanged || G.screen !== m.loc) await enterLocation(m);
    G.mod = m; G.sub = sub;
    const b = buildList(sub, startId);
    G.list = b.list; G.prefacePending = !startId;
    G.runDone = new Set();
    renderSubChips();
    LOC.onOpen && LOC.onOpen();
    showStim(b.idx);
  }

  async function enterLocation(m) {
    cancelAll();
    const key = m.loc === 'flat' ? 'flat' + m.flat : m.loc;
    G.locId = key; G.screen = m.loc;
    locL.innerHTML = ''; bgL.innerHTML = '';
    (LOC[m.loc] || LOC.flat)(m);
    setNav(m.loc);
  }

  function showStim(i, keep) {
    const kept = { help: G.help, helped: G.helped, attempt: G.attempt };
    cancelAll();
    if (!G.list.length) return;
    G.idx = Math.max(0, Math.min(i, G.list.length - 1));
    G.stim = G.list[G.idx]; G.help = 0; G.helped = !!G.forceHelped; G.forceHelped = false; G.attempt = 0; G.done = false; G.q1done = false;
    if (keep) Object.assign(G, kept);
    const id = G.stim.id;
    if (!P.st[id]) { P.st[id] = 'shown'; save(); }
    renderSubChips(); updatePanel(); updateNavState();
    const mech = MECH[G.sub.mech];
    const ep = G.epoch;
    (async () => {
      try { await mech.stim(G.stim, G.sub, G.mod); }
      catch (e) { if (e !== CANCEL) console.error(e); }
      if (ep === G.epoch && G.busy === 0) stage.classList.remove('busy');
    })();
  }

  /** вступление к подзаданию: реплика модуля/подзадания и речевой образец */
  async function preface() {
    if (!G.prefacePending) return;
    G.prefacePending = false;
    const first = G.mod.subs[0] === G.sub;
    const line = G.sub.say0 || (first ? G.mod.intro : null) || G.mod.intro;
    if (line) await ask(line);
    if (G.mod.loc !== 'hall' && P.settings.sample && G.mod.model && first) await ask('Послушай, как я скажу: ' + G.mod.model);
  }

  function setStatus(kind) {
    const id = G.stim.id;
    P.st[id] = kind; save(); updatePanel();
  }
  /** успешное завершение стимула */
  async function success(kind) {
    if (G.done) return;
    kind = kind || (G.helped || G.attempt > 0 ? 'help' : 'self');
    G.done = true; G.runDone.add(G.stim.id);
    setStatus(kind);
    $('#nav-next').classList.add('ready');
    Snd.play('chime');
    if (G.fox) G.fox.cheer();
    await ask(kind === 'help' ? U.okHelp : rnd(U.ok));
  }
  /** спокойная реакция на ошибку (импрессивные задания) */
  async function miss() {
    G.attempt++;
    Snd.play('soft');
    if (G.fox) G.fox.nod();
    await ask(U.again);
  }
  function waitConfirm() {
    setAwait(true);
    return new Promise(res => { G.confirmRes = k => { setAwait(false); res(k); }; }).then(k => w(Promise.resolve(k)));
  }
  function setAwait(on) { document.body.classList.toggle('await-confirm', on); }
  function confirm(kind) {
    if (G.confirmRes) { const r = G.confirmRes; G.confirmRes = null; if (G.helped && kind === 'self') kind = 'self'; r(kind); return; }
    if (G.stim) { setStatus(kind); G.done = true; $('#nav-next').classList.add('ready'); }
  }

  function next() {
    if (G.screen === 'home' || G.screen === 'start' || !G.sub) return;
    if (G.idx < G.list.length - 1) showStim(G.idx + 1); else finishSub();
  }
  function back() {
    if (!G.sub || G.screen === 'home') return;
    if (G.idx > 0) showStim(G.idx - 1);
    else if (G.mod.loc === 'hall') hallIdle(); else goHome();
  }
  function repeatStim() { if (G.sub && G.stim) showStim(G.idx); }
  function skip() { if (!G.stim) return; if (P.st[G.stim.id] !== 'self' && P.st[G.stim.id] !== 'help') setStatus('skip'); next(); }

  async function finishSub() {
    const m = G.mod, sub = G.sub;
    const any = G.list.some(s => P.st[s.id] === 'self' || P.st[s.id] === 'help');
    if (any) P.subs[sub.id] = true;
    let reward = null;
    if (m.loc === 'hall' && any && !P.hall[m.id]) { P.hall[m.id] = true; reward = 'paw'; }
    const allSubs = m.subs.every(s => P.subs[s.id]);
    if (m.loc === 'flat' && allSubs && !P.plaques[m.flat]) { P.plaques[m.flat] = true; reward = 'plaque'; }
    save();
    cancelAll();
    if (G.fox == null) G.fox = new Fox(...(LOC.foxHome[m.loc] || [260, 1010]));
    const subIdx = m.subs.indexOf(sub), nextSub = m.subs[subIdx + 1];
    if (m.loc === 'final' && !nextSub) return LOC.celebrate();
    G.fox.cheer();
    try {
      await ask(sub.end || m.end);
      if (reward === 'paw') { await showReward('paw', m); }
      if (reward === 'plaque' || (m.loc === 'flat' && allSubs && !nextSub)) {
        if (G.resident) hop(G.resident);
        await ask(m.thanks, { who: m.resident });
        if (reward === 'plaque') await showReward('plaque', m);
      }
      const hallAll = ['01', '02', '03', '04', '05'].every(k => P.hall[k]);
      if (m.loc === 'hall' && reward === 'paw' && hallAll) await ask(D.story.hallDone);
      if (m.loc === 'flat' && Object.keys(P.plaques).length >= 8 && reward === 'plaque') await ask(D.story.toFinal);
      else if (m.loc === 'flat' && !nextSub) await ask(D.story.afterFlat);
    } catch (e) { if (e !== CANCEL) console.error(e); }
    endOverlay(m, nextSub);
  }

  async function showReward(kind, m) {
    // награда без большой картинки посреди экрана: звук, искры и отметка на доске/двери
    Snd.play('reward');
    if (G.fox) { const c = center(G.fox.el); sparkle(c.x, c.y - 120, 14); }
    LOC.refreshProgress && LOC.refreshProgress();
    await sleep(700);
  }

  /* ---------------- ОВЕРЛЕЙ ЗАВЕРШЕНИЯ ---------------- */
  const ov = $('#overlay');
  function hideOverlay() { ov.classList.remove('on'); ov.innerHTML = ''; }
  function overlay(btns, title) {
    ov.innerHTML = `<div class="ov-card">${title ? `<div class="ov-title">${esc(title)}</div>` : ''}<div class="ov-btns">${btns.map((b, i) => `<button class="ov-btn ${b.cls || ''}" data-i="${i}"><span class="ico">${ART.icon(b.icon)}</span><span class="lbl">${esc(b.label)}</span></button>`).join('')}</div></div>`;
    ov.classList.add('on');
    ov.querySelectorAll('.ov-btn').forEach(b => b.onclick = () => { Snd.unlock(); const f = btns[+b.dataset.i].fn; hideOverlay(); f(); });
  }
  function endOverlay(m, nextSub) {
    const btns = [];
    if (m.loc === 'hall') {
      const order = ['01', '02', '03', '04', '05'];
      const nm = MOD(order[order.indexOf(m.id) + 1]);
      if (nextSub) btns.push({ icon: 'next', label: 'Ещё задание', fn: () => openSub(nextSub.id), cls: 'main' });
      else if (nm) btns.push({ icon: 'next', label: 'Следующее поручение', fn: () => openSub(nm.subs[0].id), cls: 'main' });
      btns.push({ icon: 'board', label: 'Доска поручений', fn: hallIdle });
      btns.push({ icon: 'redo', label: 'Повторить', fn: () => openSub(G.sub.id) });
      btns.push({ icon: 'home', label: 'Домой', fn: goHome });
    } else if (m.loc === 'flat') {
      if (nextSub) btns.push({ icon: 'next', label: 'Следующее задание', fn: () => openSub(nextSub.id), cls: 'main' });
      else {
        const nf = D.modules.find(x => x.loc === 'flat' && x.flat === m.flat + 1);
        if (nf) btns.push({ icon: 'next', label: 'Следующая квартира', fn: () => openSub(nf.subs[0].id), cls: 'main' });
        else btns.push({ icon: 'next', label: 'На праздник', fn: () => LOC.tryFinal(), cls: 'main' });
      }
      btns.push({ icon: 'redo', label: 'Повторить задание', fn: () => openSub(G.sub.id) });
      if (!nextSub) btns.push({ icon: 'redo', label: 'Пройти квартиру заново', fn: () => openSub(m.subs[0].id) });
      btns.push({ icon: 'home', label: 'Домой', fn: goHome });
    } else {
      if (nextSub) btns.push({ icon: 'next', label: 'Дальше', fn: () => openSub(nextSub.id), cls: 'main' });
      btns.push({ icon: 'redo', label: 'Повторить', fn: () => openSub(G.sub.id) });
      btns.push({ icon: 'home', label: 'Домой', fn: goHome });
    }
    overlay(btns);
  }

  /* ---------------- ЭКРАНЫ ---------------- */
  function goHome() { G.sub = null; G.stim = null; G.list = []; LOC.home(); }
  function hallIdle() { G.sub = null; G.stim = null; G.list = []; LOC.hallIdle(); }

  /* ---------------- НАВИГАЦИЯ ---------------- */
  function setNav(screen) {
    document.body.dataset.screen = screen;
  }
  function updateNavState() {
    $('#nav-back').classList.toggle('off', !G.sub);
    $('#nav-redo').classList.toggle('off', !G.sub);
    $('#nav-next').classList.toggle('off', !G.sub);
  }
  function bindNav() {
    const on = (id, fn) => $(id).addEventListener('click', e => { e.stopPropagation(); Snd.unlock(); fn(); });
    on('#nav-home', goHome);
    on('#nav-speak', () => { if (G.stim) ask(instr(G.stim)); else if (G.screen === 'home') ask(D.story.greet); else if (G.screen === 'hall') ask(D.story.hall); });
    on('#nav-sound', () => toggleSound());
    on('#nav-full', toggleFull);
    on('#nav-board', hallIdle);
    on('#nav-back', back);
    on('#nav-redo', repeatStim);
    on('#nav-next', next);
  }
  function instr(s) { return s.q1 && !G.q1done ? s.q1 : s.say; }
  function toggleSound(v) {
    P.sound = v ?? !P.sound; save();
    if (!P.sound) { Voice.stop(); Snd.stopMusic(); }
    $('#nav-sound').innerHTML = ART.icon(P.sound ? 'sound' : 'mute');
    const c = $('#p-sound'); if (c) c.checked = P.sound;
    updateVoiceInfo();
  }
  function toggleFull() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen).call(document.documentElement).catch(() => { });
    } catch (e) { }
  }

  /* ---------------- ПОДЗАДАНИЯ (фишки сверху) ---------------- */
  function renderSubChips() {
    const box = $('#subchips');
    if (!G.mod || G.mod.subs.length < 2 || !G.sub) { box.innerHTML = ''; return; }
    box.innerHTML = G.mod.subs.map((s, i) => `<button class="chip ${s === G.sub ? 'cur' : ''} ${P.subs[s.id] ? 'done' : ''}" data-id="${s.id}" title="${esc(s.title)}"><span class="dots">${'●'.repeat(i + 1)}</span></button>`).join('');
    box.querySelectorAll('.chip').forEach(b => b.onclick = e => { e.stopPropagation(); openSub(b.dataset.id); });
  }

  /* ---------------- ПОМОЩЬ (ступени) ---------------- */
  const HELP_STEPS = ['Повтор инструкции целиком', 'Словесная / наглядная помощь', 'Образец или показ', 'Совместное выполнение', 'Новая самостоятельная попытка'];
  async function helpStep() {
    if (!G.stim) return;
    const s = G.stim, mech = MECH[G.sub.mech];
    G.help = Math.min(5, G.help + 1);
    if (G.help >= 2) G.helped = true;
    updatePanel();
    const expressive = !!mech.expressive;
    try {
      switch (G.help) {
        case 1: await ask(U.again + ' ' + instr(s)); break;
        case 2:
          if (mech.visual) mech.visual(s);
          if (s.hint) await ask(s.hint);
          else if (mech.hint) await ask(mech.hint(s));
          else await ask(U.again + ' ' + instr(s));
          break;
        case 3:
          if (expressive) { await ask('Послушай, как я скажу: ' + (s.model || G.mod.model || plain(s.answer))); }
          else { await ask(U.watch); if (mech.demo) await mech.demo(s, true); }
          break;
        case 4:
          await ask(U.together);
          if (expressive) await ask('Скажем вместе: ' + plain(s.answer));
          else if (mech.demo) await mech.demo(s, false);
          break;
        case 5:
          await ask(U.self);
          G.forceHelped = true; showStim(G.idx);
          break;
      }
    } catch (e) { if (e !== CANCEL) console.error(e); }
  }
  async function sample() { if (!G.stim) return; G.helped = true; try { await ask('Послушай, как я скажу: ' + (G.stim.model || G.mod.model || '')); } catch (e) { } }
  async function demo() { const mech = G.sub && MECH[G.sub.mech]; if (!mech || !mech.demo) return; G.helped = true; try { await mech.demo(G.stim, false); } catch (e) { if (e !== CANCEL) console.error(e); } }

  /* ---------------- ПАНЕЛЬ ЛОГОПЕДА ---------------- */
  const STL = { '': 'не предъявлялось', shown: 'предъявлено, не завершено', self: 'выполнено самостоятельно', help: 'выполнено после помощи', skip: 'пропущено' };
  function buildPanel() {
    const p = $('#panel');
    const locs = [['hall', 'Подъезд'], ['flat', 'Квартиры'], ['final', 'Новоселье']];
    p.querySelector('#p-body').innerHTML = `
      <section class="p-cur">
        <div class="p-row"><b id="p-id">—</b><span id="p-status" class="st"></span></div>
        <div class="p-lbl">Инструкция</div><div id="p-instr" class="p-text">Выберите задание</div>
        <div class="p-lbl">Ожидаемый ответ</div><div id="p-answer" class="p-text ans">—</div>
        <div id="p-extra" class="p-small"></div>
        <div class="p-grid2">
          <button id="p-ok" class="pb ok" title="Клавиша 1">✓ Сам</button>
          <button id="p-okh" class="pb okh" title="Клавиша 2">✓ С помощью</button>
        </div>
        <div class="p-grid3">
          <button id="p-help" class="pb" title="Клавиша H">Помощь <span id="p-hstep">1</span>/5</button>
          <button id="p-rep" class="pb" title="Пробел">Повтор инструкции</button>
          <button id="p-model" class="pb">Речевой образец</button>
          <button id="p-demo" class="pb">Показать действие</button>
          <button id="p-again" class="pb" title="R">Повтор стимула</button>
          <button id="p-skip" class="pb" title="S">Пропуск</button>
        </div>
        <div id="p-hname" class="p-small"></div>
        <div class="p-grid2"><button id="p-prev" class="pb">← Назад</button><button id="p-next" class="pb">Далее →</button></div>
        <div id="p-cnt" class="p-grid2 hidden"><button id="p-cnt-ok" class="pb">Счёт верно</button><button id="p-cnt-h" class="pb">Счёт с помощью</button></div>
        <div id="p-support" class="hidden"><button id="p-sup" class="pb wide">Вернуть визуальную опору (материал)</button></div>
      </section>
      <section>
        <div class="p-lbl">Стимулы подзадания</div>
        <div id="p-list" class="p-list"></div>
        <div class="legend"><i class="s-"></i>не было <i class="s-shown"></i>начато <i class="s-self"></i>сам <i class="s-help"></i>с помощью <i class="s-skip"></i>пропуск</div>
      </section>
      <section>
        <div class="p-lbl">Выбор материала</div>
        <select id="p-loc">${locs.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>
        <select id="p-mod"></select><select id="p-sub"></select><select id="p-stim"></select>
        <div class="p-grid2"><label>Кол-во стимулов<select id="p-count"><option value="all">все</option>${[3, 4, 5, 6, 8, 10].map(n => `<option>${n}</option>`).join('')}</select></label>
        <label>Порядок<select id="p-order"><option value="default">как в задании</option><option value="seq">по порядку</option><option value="shuffle">перемешать</option></select></label></div>
        <label class="chk"><input type="checkbox" id="p-sample"> Речевой образец перед началом</label>
        <div class="p-grid2"><button id="p-open" class="pb main">Открыть подзадание</button><button id="p-openstim" class="pb">Открыть стимул</button></div>
        <button id="p-party" class="pb wide">Перейти к празднику</button>
      </section>
      <section>
        <div class="p-lbl">Режим и звук</div>
        <label class="chk"><input type="radio" name="mode" value="story" id="p-story"> Сюжетный (сначала подъезд, потом квартиры; праздник открыт всегда)</label>
        <label class="chk"><input type="radio" name="mode" value="free" id="p-free"> Свободный режим логопеда (всё доступно)</label>
        <label class="chk"><input type="checkbox" id="p-sound"> Звуки и музыка</label>
        <div id="p-voice" class="p-small"></div>
        <button id="p-reset" class="pb danger wide">Сбросить прогресс…</button>
        <div id="p-confirm-reset" class="hidden p-warn">Сбросить весь прогресс и статусы? <button id="p-reset-yes" class="pb danger">Да, сбросить</button> <button id="p-reset-no" class="pb">Отмена</button></div>
        <div class="p-small keys">Клавиши: 1 — сам, 2 — с помощью, H — помощь, пробел — повтор инструкции, R — повтор стимула, → / N — далее, ← — назад, S — пропуск, L — панель.</div>
      </section>`;
    const $p = s => p.querySelector(s);
    const fillMods = () => { const l = $p('#p-loc').value; $p('#p-mod').innerHTML = D.modules.filter(m => m.loc === l).map(m => `<option value="${m.id}">${esc(m.id + '. ' + (m.name ? m.name : m.title))}</option>`).join(''); fillSubs(); };
    const fillSubs = () => { const m = MOD($p('#p-mod').value); $p('#p-sub').innerHTML = m.subs.map(s => `<option value="${s.id}">${esc(s.id + ' ' + s.title)}</option>`).join(''); fillStims(); };
    const fillStims = () => { const [, s] = SUB($p('#p-sub').value); $p('#p-stim').innerHTML = s.stimuli.map((x, i) => `<option value="${x.id}|${i}">${esc(x.id + ' — ' + (x.answer || x.say || ''))}</option>`).join(''); };
    $p('#p-loc').onchange = fillMods; $p('#p-mod').onchange = fillSubs; $p('#p-sub').onchange = fillStims;
    fillMods();
    $p('#p-count').value = P.settings.count; $p('#p-order').value = P.settings.order; $p('#p-sample').checked = P.settings.sample;
    $p('#p-count').onchange = e => { P.settings.count = e.target.value; save(); };
    $p('#p-order').onchange = e => { P.settings.order = e.target.value; save(); };
    $p('#p-sample').onchange = e => { P.settings.sample = e.target.checked; save(); };
    $p('#p-open').onclick = () => { Snd.unlock(); openSub($p('#p-sub').value); };
    $p('#p-openstim').onclick = () => { Snd.unlock(); openSub($p('#p-sub').value, $p('#p-stim').value.split('|')[0]); };
    $p('#p-party').onclick = () => { Snd.unlock(); LOC.tryFinal(); };
    $p('#p-story').checked = P.mode === 'story'; $p('#p-free').checked = P.mode === 'free';
    p.querySelectorAll('input[name=mode]').forEach(r => r.onchange = () => { P.mode = r.value; save(); LOC.refreshProgress && LOC.refreshProgress(); });
    $p('#p-sound').checked = P.sound; $p('#p-sound').onchange = e => toggleSound(e.target.checked);
    $p('#p-reset').onclick = () => $p('#p-confirm-reset').classList.remove('hidden');
    $p('#p-reset-no').onclick = () => $p('#p-confirm-reset').classList.add('hidden');
    $p('#p-reset-yes').onclick = () => { resetProgress(); $p('#p-confirm-reset').classList.add('hidden'); updatePanel(); goHome(); };
    $p('#p-ok').onclick = () => confirm('self');
    $p('#p-okh').onclick = () => confirm('help');
    $p('#p-help').onclick = helpStep;
    $p('#p-rep').onclick = () => G.stim && ask(U.again + ' ' + instr(G.stim)).catch(() => { });
    $p('#p-model').onclick = sample;
    $p('#p-demo').onclick = demo;
    $p('#p-again').onclick = repeatStim;
    $p('#p-skip').onclick = skip;
    $p('#p-prev').onclick = back; $p('#p-next').onclick = next;
    $p('#p-cnt-ok').onclick = () => { if (G.stim) { P.cnt[G.stim.id] = 'self'; save(); updatePanel(); } };
    $p('#p-cnt-h').onclick = () => { if (G.stim) { P.cnt[G.stim.id] = 'help'; save(); updatePanel(); } };
    $p('#p-sup').onclick = () => { const m = G.sub && MECH[G.sub.mech]; m && m.visual && m.visual(G.stim); };
    $('#panel-tab').onclick = () => togglePanel();
    $('#tab-ok').onclick = e => { e.stopPropagation(); confirm('self'); };
    $('#tab-okh').onclick = e => { e.stopPropagation(); confirm('help'); };
  }
  function togglePanel(v) { document.body.classList.toggle('panel-open', v ?? !document.body.classList.contains('panel-open')); fit(); }
  function updateVoiceInfo() { const e = $('#p-voice'); if (e) e.textContent = 'Реплики: ' + Voice.source(); }
  function updatePanel() {
    const s = G.stim, p = $('#panel');
    $('#p-hstep').textContent = Math.min(5, G.help + 1);
    $('#p-hname').textContent = 'Следующая ступень помощи: ' + HELP_STEPS[Math.min(4, G.help)];
    if (!s) { $('#p-id').textContent = '—'; $('#p-instr').textContent = G.screen === 'home' ? 'Главный экран: дом лесных жителей' : 'Выберите задание'; $('#p-answer').textContent = '—'; $('#p-list').innerHTML = ''; $('#p-status').textContent = ''; $('#p-extra').textContent = ''; return; }
    const mech = MECH[G.sub.mech];
    $('#p-id').textContent = s.id + ' · ' + G.sub.title;
    const st = P.st[s.id] || '';
    $('#p-status').textContent = STL[st]; $('#p-status').className = 'st s-' + st;
    $('#p-instr').textContent = (s.q1 ? s.q1 + ' → ' : '') + (s.say || (G.sub.mech === 'collect' ? 'Собери ' + s.n + ' и скажи, что собрал.' : ''));
    $('#p-answer').textContent = (s.answer || '—') + (s.alts ? '  (допустимо: ' + s.alts + ')' : '');
    $('#p-extra').textContent = [G.mod.aim, s.alt ? 'Другой вопрос: «' + s.alt + '»' : '', s.note || '', mech.expressive ? 'Экспрессивная речь: подтвердите ответ кнопкой.' : 'Импрессивная речь: проверка автоматическая.', s.n && P.cnt[s.id] ? 'Счёт: ' + STL[P.cnt[s.id]] : ''].filter(Boolean).join(' · ');
    $('#p-list').innerHTML = G.list.map((x, i) => `<button class="sq s-${P.st[x.id] || ''} ${i === G.idx ? 'cur' : ''}" data-i="${i}" title="${esc(x.id + ': ' + STL[P.st[x.id] || ''])}">${esc(x.id.replace(/^\d\d\./, ''))}</button>`).join('');
    p.querySelectorAll('.sq').forEach(b => b.onclick = () => showStim(+b.dataset.i));
    $('#p-cnt').classList.toggle('hidden', G.sub.mech !== 'collect');
    $('#p-support').classList.toggle('hidden', !mech.visual || G.sub.mech !== 'shelfName');
    $('#p-demo').disabled = !mech.demo;
  }

  function bindKeys() {
    addEventListener('keydown', e => {
      if (e.target.closest('select,input')) return;
      const k = e.key.toLowerCase();
      if (k === '1') confirm('self'); else if (k === '2') confirm('help');
      else if (k === 'h' || k === 'р') helpStep();
      else if (k === ' ') { e.preventDefault(); G.stim && ask(instr(G.stim)).catch(() => { }); }
      else if (k === 'r' || k === 'к') repeatStim();
      else if (k === 'arrowright' || k === 'n' || k === 'т') next();
      else if (k === 'arrowleft') back();
      else if (k === 's' || k === 'ы') skip();
      else if (k === 'l' || k === 'д') togglePanel();
      else if (k === 'escape') togglePanel(false);
    });
  }

  Object.assign(G, {
    $, CANCEL, W, H, w, sleep, sleepRaw, rnd, shuffle, esc, el, obj, posOf, setPos, moveTo, anim, fade, clickable, act, makeItem, setItemArt, makeChar, hop, wiggle, pulse, sparkle, center,
    say, ask, preface, success, miss, waitConfirm, confirm, setStatus, openSub, showStim, next, back, skip, finishSub, goHome, hallIdle, overlay, hideOverlay, cancelAll, enterLocation,
    setNav, updatePanel, updateNavState, renderSubChips, buildPanel, bindNav, bindKeys, fit, toggleSound, togglePanel, save, MOD, SUB, D, U, plain, showReward, updateVoiceInfo, toStage, Voice
  });
})();
