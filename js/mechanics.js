/* =====================================================================
   mechanics.js — переиспользуемые игровые механики.
   Каждая механика получает стимул из data/speech.js и строит сцену;
   одна механика обслуживает все однотипные стимулы.
   ===================================================================== */
(function () {
  const { el, obj, posOf, setPos, moveTo, anim, fade, clickable, act, makeItem, setItemArt, makeChar, hop, wiggle, pulse, sparkle, center, ask, say, preface, success, miss, waitConfirm, sleep, w, shuffle, rnd } = G;
  const M = window.MECH;
  const LOC = window.LOC;

  /* ---------- общие помощники ---------- */
  const topOf = d => posOf(d).y - (+d.dataset.rest) * parseFloat(d.style.height);
  const hOf = d => parseFloat(d.style.height), wOf = d => parseFloat(d.style.width);
  const surf = (d, f) => topOf(d) + f * hOf(d);
  /** точка внутри рамки объекта по долям ширины/высоты */
  const at = (d, fx, fy) => ({ x: posOf(d).x - wOf(d) / 2 + fx * wOf(d), y: topOf(d) + fy * hOf(d) });
  /** верх столешницы (рисованный стол: доска сверху) */
  const tableY = t => topOf(t) + (ART.sprite && ART.sprite('table') ? 0.15 : 0.36) * hOf(t);
  /** изменить размер предмета, сохраняя пропорции рисунка (рамка n×n) */
  function sz(d, n) {
    const a = !d.classList.contains('card') && ART.aspect && ART.aspect(d.dataset.kind || '', {});
    if (a) { const w_ = Math.min(n, n / a); d.style.width = w_ + 'px'; d.style.height = w_ * a + 'px'; }
    else { d.style.width = d.style.height = n + 'px'; }
  }
  function fox(x, y) { const h = LOC.foxHome[G.mod.loc] || [250, 1010]; G.fox = new G.Fox(x ?? h[0], y ?? h[1]); return G.fox; }
  function resident(x = 1700, y = 1010, h = 360, flip = true) { const r = makeChar(G.mod.resident, { x, y, h, flip, z: 21 }); G.resident = r; return r; }
  /** ждать нажатия на один из элементов (однократно) */
  function tapOnce(els) {
    return w(new Promise(res => { let done = false; els.forEach(e => clickable(e, () => { if (done) return; done = true; res(e); })); }));
  }
  /** выбор стимула нажатием на предмет (механики «выбери и назови») */
  async function chooseStim(map /* stimId -> element */) {
    const els = Object.values(map);
    const e = await tapOnce(els);
    const id = Object.keys(map).find(k => map[k] === e);
    if (id !== G.stim.id) {
      const j = G.list.findIndex((s, i) => s.id === id && i > G.idx);
      if (j > 0) { [G.list[G.idx], G.list[j]] = [G.list[j], G.list[G.idx]]; }
      else { const [, sub] = G.SUB(G.sub.id); G.list[G.idx] = sub.stimuli.find(s => s.id === id); }
      G.stim = G.list[G.idx];
      if (!P.st[G.stim.id]) P.st[G.stim.id] = 'shown';
      G.save(); G.updatePanel();
    }
    return [G.stim, e];
  }
  /** уже выполненные в этом прохождении (до текущего) */
  const doneBefore = () => G.list.slice(0, G.idx).filter(s => G.runDone.has(s.id));
  const remaining = (sub) => { const ids = new Set(doneBefore().map(s => s.id)); return G.list.filter(s => !ids.has(s.id)); };
  async function expressive(s, before, after) {
    await preface();
    if (before) await act(before);
    await ask(s.say);
    const k = await waitConfirm();
    if (after) await act(() => after(k));
    await success(k);
  }
  function card(kind, o) {
    const d = obj(`<div class="cardface">${ART.item(kind, o.opts || {})}</div>`, { x: o.x, y: o.y, w: o.w || 220, h: o.h || o.w || 220, z: o.z ?? 30, rest: 0.98, cls: 'item card ' + (o.cls || ''), id: o.id || kind });
    d.dataset.kind = kind; return d;
  }
  function zoneEl(x, y, r = 90) {
    const d = obj(`<div class="zone-in">${ART.icon('paw')}</div>`, { x, y, w: r * 2, h: r * 2, z: 45, rest: 0.5, cls: 'zone' });
    return d;
  }

  /* =====================================================================
     01. Поручения: взять предмет → положить на/в выбранную поверхность
     ===================================================================== */
  const PL = {
    pen: { x: 430, y: 1012, w: 140 }, pencil: { x: 590, y: 1012, w: 150 }, notebook: { x: 770, y: 1018, w: 150 }, book: { x: 950, y: 1022, w: 160 },
    box: { x: 1140, y: 1030, w: 210 }, table: { x: 1530, y: 1010, w: 620 }
  };
  const DUAL = { book: true, box: true };
  M.place = {
    build(s) {
      fox(220, 1000);
      // коврик, на котором лежат предметы
      obj(`<svg viewBox="0 0 800 140" preserveAspectRatio="none"><ellipse cx="400" cy="70" rx="396" ry="66" fill="#E7B66B" stroke="#8a5a2b" stroke-width="6"/><ellipse cx="400" cy="70" rx="350" ry="48" fill="none" stroke="#C9893F" stroke-width="6" stroke-dasharray="18 12"/></svg>`, { x: 690, y: 1060, w: 760, h: 130, z: 9, cls: 'furn' });
      const it = {};
      for (const k of ['pen', 'pencil', 'notebook', 'book']) it[k] = makeItem(k, { x: PL[k].x, y: PL[k].y, w: PL[k].w, z: 30, id: k });
      it.box = makeItem('box', { x: PL.box.x, y: PL.box.y, w: PL.box.w, z: 28, id: 'box' });
      it.table = makeItem('table', { x: PL.table.x, y: PL.table.y, w: PL.table.w, z: 12, id: 'table' });
      return it;
    },
    targetPoint(it, tk, rel, item) {
      const t = it[tk];
      if (tk === 'table') return { x: posOf(t).x + (item === 'book' ? -110 : item === 'notebook' ? 110 : 0), y: tableY(t) + 6 };
      if (tk === 'notebook') return { x: posOf(t).x, y: surf(t, 0.55) };
      if (tk === 'book') return rel === 'in' ? { x: posOf(t).x, y: surf(t, 0.6) } : { x: posOf(t).x, y: surf(t, 0.5) };
      if (tk === 'box') return rel === 'in' ? { x: posOf(t).x, y: surf(t, 0.62) } : { x: posOf(t).x, y: surf(t, 0.28) };
    },
    async doPlace(it, ik, tk, rel) {
      const f = G.fox, d = it[ik], t = it[tk];
      const p = this.targetPoint(it, tk, rel, ik);
      const tz = +t.style.zIndex;
      if (tk === 'book' && rel === 'in') { setItemArt(t, 'book', { open: true }); Snd.play('open'); await sleep(350); }
      if (tk === 'box' && rel === 'in') { setItemArt(t, 'box', { open: true }); Snd.play('open'); await sleep(300); }
      // «в коробку» — предмет за передней стенкой (виден только верх)
      await f.put(p.x, p.y, { z: rel === 'in' && tk === 'box' ? tz - 1 : tz + 3, gap: 150 });
      d.dataset.on = tk; d.dataset.rel = rel;
    },
    async stim(s) {
      const it = this.build(s);
      await preface();
      await ask(s.say);
      let held = null;
      const reset = async () => {
        if (G.fox.held) G.fox.drop();
        await act(async () => {
          for (const k of ['pen', 'pencil', 'notebook', 'book']) { const d = it[k]; d.style.rotate = '0deg'; d.style.zIndex = 30; await moveTo(d, PL[k].x, PL[k].y, { dur: 350 }); }
          setItemArt(it.book, 'book', {}); setItemArt(it.box, 'box', {});
          await G.fox.walkTo(220, 1000);
        });
        held = null;
      };
      const onTap = async (k) => {
        const d = it[k];
        if (!held) {
          if (k === 'table' || k === 'box') { wiggle(d).catch(() => { }); return; }
          held = k; await act(() => G.fox.pick(d));
          return;
        }
        if (k === held) return;
        if (!['notebook', 'book', 'table', 'box'].includes(k)) { wiggle(d).catch(() => { }); return; }
        let rel = 'on';
        if (DUAL[k]) { rel = await chooseRel(k, it[held]); if (!rel) return; }
        await act(() => this.doPlace(it, held, k, rel));
        const ok = held === s.item && k === s.target && rel === s.rel;
        held = null;
        if (ok) { sparkle(posOf(it[k]).x, topOf(it[k]) + 40); await success(); }
        else { await act(() => sleep(500)); await miss(); await reset(); await ask(s.say); }
      };
      for (const k of Object.keys(it)) clickable(it[k], () => { if (!G.done) onTap(k).catch(() => { }); });
    },
    async demo(s, analog) {
      const t = analog ? (G.list.find(x => x.item !== s.item && x.id !== s.id) || s) : s;
      document.querySelectorAll('.relpick').forEach(e => e.remove());
      G.showStim(G.idx, true); await sleep(60);
      const it = {}; document.querySelectorAll('#world .item').forEach(d => it[d.dataset.id] = d);
      await act(async () => { await G.fox.pick(it[t.item]); await this.doPlace(it, t.item, t.target, t.rel); });
      if (analog) { await sleep(1200); G.showStim(G.idx, true); }
      else { G.helped = true; await success('help'); }
    }
  };
  /** выбор «на» / «в» — две равнозначные пиктограммы над целью */
  function chooseRel(tk, itemEl) {
    const t = document.querySelector(`#world [data-id=${tk}]`); const c = center(t);
    // две карточки: «предмет лежит сверху» и «предмет внутри» — на картинке тот же предмет, что держит Рыжик
    const held = itemEl ? itemEl.dataset.kind : 'pencil';
    const mk = (rel, dx) => {
      const art = ART.item(tk, rel === 'in' ? { open: true } : {});
      const it = `<div class="rp-item ${rel}">${ART.item(held)}</div>`;
      const b = obj(`<div class="rp-in"><div class="rp-base">${art}</div>${it}</div>`, { x: Math.max(560, c.x) + dx, y: 640, w: 210, h: 210, z: 60, rest: 1, cls: 'relpick' });
      return b;
    };
    const a = mk('on', -125), b = mk('in', 125);
    return w(new Promise(res => {
      const end = r => { a.remove(); b.remove(); res(r); };
      a.addEventListener('click', e => { e.stopPropagation(); end('on'); });
      b.addEventListener('click', e => { e.stopPropagation(); end('in'); });
    }));
  }

  /* =====================================================================
     02.A Покажи предметом: орудие → объект
     ===================================================================== */
  M.toolTarget = {
    // Новая подача: первый выбранный предмет поднимается и светится,
    // по нажатию на второй он сам «летит» к нему и дважды касается его кончиком.
    build(s) {
      fox(240, 1010);
      const table = makeItem('table', { x: 1020, y: 1030, w: 860, id: 'table' });
      table.style.zIndex = 10; table.classList.add('furn');
      const pair = shuffle([s.tool, s.target]);
      const y = tableY(table) + 8;
      const it = {};
      pair.forEach((k, i) => { it[k] = makeItem(k, { x: 800 + i * 440, y, w: 230, z: 30, id: k }); });
      return it;
    },
    /** кончик tool касается target */
    async touch(tool, target) {
      const tc = center(target), kind = tool.dataset.kind;
      const from = posOf(tool).x <= tc.x ? -1 : 1;   // с какой стороны подлетает
      const ang = from < 0 ? 50 : 130;                // направление острия: вниз к предмету
      const rot = ang - ((ART.TIP || {})[kind] ?? 0);
      const len = Math.max(wOf(tool), hOf(tool)) * 0.5;
      const rad = ang * Math.PI / 180;
      const hit = { x: tc.x + from * wOf(target) * 0.12, y: tc.y - hOf(target) * 0.12 };
      const cx = hit.x - Math.cos(rad) * len, cy = hit.y - Math.sin(rad) * len;
      const ax = cx, ay = cy + hOf(tool) * (+tool.dataset.rest) - hOf(tool) / 2;
      tool.style.zIndex = 45;
      tool.animate([{ rotate: tool.style.rotate || '0deg' }, { rotate: rot + 'deg' }], { duration: 500, fill: 'forwards' });
      tool.style.rotate = rot + 'deg';
      await moveTo(tool, ax, ay - 40, { dur: 650, arc: 90 });
      for (let i = 0; i < 2; i++) {
        await moveTo(tool, ax + Math.cos(rad) * 22, ay - 40 + Math.sin(rad) * 22 + 40, { dur: 180 });
        Snd.play('pop'); target.classList.add('touched'); sparkle(hit.x, hit.y, 5);
        await moveTo(tool, ax, ay - 40, { dur: 200 });
      }
    },
    async stim(s) {
      const it = this.build(s);
      await preface(); await ask(s.say);
      let first = null;
      const home = {}; for (const k in it) home[k] = posOf(it[k]);
      const reset = async () => {
        for (const k in it) { const d = it[k]; d.classList.remove('lifted', 'touched'); d.getAnimations().forEach(a => a.cancel()); d.style.rotate = '0deg'; d.style.zIndex = 30; await moveTo(d, home[k].x, home[k].y, { dur: 350 }); }
        first = null;
      };
      for (const k of Object.keys(it)) clickable(it[k], async () => {
        if (G.done) return;
        if (!first) { first = k; Snd.play('pop'); it[k].classList.add('lifted'); await act(() => moveTo(it[k], home[k].x, home[k].y - 120, { dur: 350 })); return; }
        if (k === first) { await act(reset); return; }
        await act(() => this.touch(it[first], it[k]));
        const ok = first === s.tool;
        if (ok) { G.fox.cheer(); await success(); }
        else { await miss(); await act(reset); await ask(s.say); }
      });
    },
    async demo(s, analog) {
      G.showStim(G.idx, true); await sleep(60);
      const it = {}; document.querySelectorAll('#world .item').forEach(d => it[d.dataset.id] = d);
      await act(async () => { it[s.tool].classList.add('lifted'); await moveTo(it[s.tool], posOf(it[s.tool]).x, posOf(it[s.tool]).y - 120, { dur: 350 }); await this.touch(it[s.tool], it[s.target]); await sleep(600); });
      if (analog) { G.showStim(G.idx, true); } else await success('help');
    },
    hint: () => 'Сначала нажми на то, ЧЕМ показываем. Потом — на то, ЧТО показываем.'
  };

  /* =====================================================================
     Выбор картинки (02.B, 04, 05.B)
     ===================================================================== */
  function picHTML(art) {
    if (art[0] === 'cat') return ART.catPicture(art[1], art[2]);
    return ART.picture(art[0], art[1]);
  }
  M.pickPicture = {
    async stim(s) {
      fox(300, 1010);
      const n = s.pics.length, pw = n === 3 ? 380 : 470, ph = pw * 0.76, gap = n === 3 ? 420 : 540;
      const order = shuffle(s.pics);
      const x0 = 960 - (gap * (n - 1)) / 2 + 60;
      const els = order.map((p, i) => { const d = obj(`<div class="frame ${G.mod.id === '04' ? 'window' : ''}">${picHTML(p.art)}</div>`, { x: x0 + i * gap, y: 760, w: pw, h: ph, z: 30, rest: 1, cls: 'pic', id: p.id }); return d; });
      await preface(); await ask(s.say);
      for (const d of els) clickable(d, async () => {
        if (G.done) return;
        const c = center(d);
        await act(async () => { await G.fox.approach(c.x, 1010, 260); await G.fox.pointAt(c.x, c.y); });
        if (d.dataset.id === s.correct) { d.classList.add('play', 'right'); sparkle(c.x, c.y - 100); await act(() => sleep(1200)); await success(); }
        else { await miss(); G.fox.rest(); }
      });
    },
    async demo(s, analog) {
      const d = document.querySelector(`#world .pic[data-id="${s.correct}"]`); if (!d) return;
      const c = center(d);
      await act(async () => { await G.fox.approach(c.x, 1010, 260); await G.fox.pointAt(c.x, c.y); d.classList.add('play'); await sleep(1400); });
      if (!analog) await success('help'); else { d.classList.remove('play'); G.fox.rest(); }
    },
    hint: s => s.model || 'Послушай внимательно, как я скажу.'
  };

  /* =====================================================================
     03. Перепутанная история: сначала / потом
     ===================================================================== */
  const PAINTED = { '03_01_first': 1, '03_01_second': 1, '03_02_first': 1, '03_02_second': 1 };
  function storyHTML(id) { return PAINTED[id] ? `<img src="assets/stories/${id}.webp" alt="" draggable="false">` : ART.story(id); }
  M.storyOrder = {
    async stim(s) {
      fox(260, 1010);
      // картинки всегда перепутаны: слева то, что было потом
      const cards = [['second', s.second], ['first', s.first]];
      const homes = [[700, 600], [1220, 600]];
      const els = cards.map(([role, id], i) => obj(`<div class="frame story">${storyHTML(id)}</div>`, { x: homes[i][0], y: homes[i][1], w: 440, h: 285, z: 30, rest: 1, cls: 'pic scard', id: role }));
      const slots = [[700, 1040], [1220, 1040]].map(([x, y], i) => obj(`<div class="slot-in"></div>`, { x, y, w: 450, h: 295, z: 14, rest: 1, cls: 'slot' }));
      [['Сначала', 700, ''], ['Потом', 1220, 'then']].forEach(([t, x, c]) => obj(`<div class="slot-lbl ${c}">${t}</div>`, { x, y: 735, w: 300, h: 74, z: 15, rest: 1, cls: 'furn' }));
      await preface(); await ask(s.say);
      const placed = [null, null];
      const home = el => homes[els.indexOf(el)];
      for (const d of els) clickable(d, async () => {
        if (G.done) return;
        const si = placed.indexOf(d);
        if (si >= 0) { placed[si] = null; await act(() => moveTo(d, ...home(d), { dur: 400 })); return; }
        const free = placed.indexOf(null); if (free < 0) return;
        placed[free] = d;
        await act(async () => {
          const c = center(d);
          await G.fox.pointAt(c.x, c.y);
          Snd.play('pop');
          await moveTo(d, posOf(slots[free]).x, posOf(slots[free]).y - 12, { dur: 600, arc: 40 });
          G.fox.rest();
        });
        if (placed[0] && placed[1]) {
          const ok = placed[0].dataset.id === 'first';
          if (ok) { sparkle(960, 860); await success(); }
          else { await miss(); await act(async () => { for (const e of els) await moveTo(e, ...home(e), { dur: 400 }); }); placed[0] = placed[1] = null; await ask(s.say); }
        }
      });
    },
    async demo(s, analog) {
      G.showStim(G.idx, true); await sleep(60);
      const f = document.querySelector('#world .scard[data-id=first]'), sc = document.querySelector('#world .scard[data-id=second]');
      await act(async () => { await moveTo(f, 700, 1028, { dur: 600, arc: 40 }); await moveTo(sc, 1220, 1028, { dur: 600, arc: 40 }); await sleep(900); });
      if (analog) G.showStim(G.idx, true); else await success('help');
    },
    hint: () => 'Что случилось сначала? А что потом?'
  };
  M.storyFirst = {
    async stim(s) {
      fox(260, 1010);
      const cards = [['second', s.second], ['first', s.first]];
      const els = cards.map(([role, id], i) => obj(`<div class="frame story">${storyHTML(id)}</div>`, { x: 720 + i * 540, y: 820, w: 500, h: 324, z: 30, rest: 1, cls: 'pic', id: role }));
      await preface(); await ask(s.say);
      for (const d of els) clickable(d, async () => {
        if (G.done) return;
        const c = center(d);
        await act(async () => { await G.fox.approach(c.x, 1010, 280); await G.fox.pointAt(c.x, c.y); });
        if (d.dataset.id === 'first') { d.classList.add('right'); sparkle(c.x, c.y); await success(); }
        else { await miss(); G.fox.rest(); }
      });
    },
    async demo(s, analog) { const d = document.querySelector('#world .pic[data-id=first]'); const c = center(d); await act(async () => { await G.fox.approach(c.x, 1010, 280); await G.fox.pointAt(c.x, c.y); await sleep(900); }); if (!analog) await success('help'); }
  };

  /* =====================================================================
     05.A Кот ищет квартиру: выбрать зону
     ===================================================================== */
  // сцены 05.A: точки, куда можно поставить кота [x, y, z]; круги-подсказки не показываются
  const CATSC = {
    door: () => {
      obj(`<svg viewBox="0 0 600 600" preserveAspectRatio="none"><rect width="600" height="600" fill="#E9D2AE" stroke="#59391F" stroke-width="6"/>${[100, 200, 300, 400, 500].map(y => `<path d="M0,${y} H600" stroke="#d8bc93" stroke-width="4"/>`).join('')}</svg>`, { x: 1000, y: 965, w: 640, h: 640, z: 8, cls: 'furn' });
      makeItem('house_door', { x: 1000, y: 965, w: 330, h: 470, z: 10, rest: 1, id: 'door' }).classList.add('furn');
      return { front: [1000, 1045, 32], side: [1260, 975, 9] };
    },
    house: () => { makeItem('forest_house', { x: 1000, y: 975, w: 600, h: 500, z: 20, id: 'house' }).classList.add('furn'); return { front: [1000, 1045, 32], behind: [1130, 640, 12], side: [1390, 975, 22] }; },
    wardrobe: () => {
      const d = makeItem('wardrobe', { x: 960, y: 990, w: 380, h: 470, z: 12, id: 'wardrobe' }); d.classList.add('furn');
      const p = at(d, 0.62, 0.86);
      return { in: [p.x, p.y, 14], front: [960, 1055, 32], side: [1270, 995, 13] };
    },
    car: () => { makeItem('car_side', { x: 980, y: 995, w: 640, h: 360, z: 20, id: 'car' }).classList.add('furn'); return { back: [580, 1010, 21], front: [1380, 1010, 21] }; },
    chair: () => { makeItem('chair_side', { x: 980, y: 995, w: 320, h: 400, z: 20, id: 'chair' }).classList.add('furn'); return { front: [1180, 1010, 21], behind: [770, 1010, 19] }; }
  };
  const CAT_HOME = [430, 1035];
  M.catZone = {
    // кота перетаскивают пальцем/мышью и отпускают рядом с предметом
    async stim(s) {
      fox(200, 1020);
      const zones = CATSC[s.scene]();
      const cat = makeChar('cat', { x: CAT_HOME[0], y: CAT_HOME[1], h: 190, z: 26, id: 'cat' });
      await preface(); await ask(s.say);
      this.drag(s, cat, zones);
    },
    drag(s, cat, zones) {
      cat.classList.add('drag');
      let st = null;
      const nearest = (x, y) => {
        let best = null, bd = 1e9;
        for (const k in zones) { const [zx, zy] = zones[k]; const d = Math.hypot(zx - x, (zy - y) * 1.3); if (d < bd) { bd = d; best = k; } }
        return bd < 230 ? best : null;
      };
      cat.addEventListener('pointerdown', e => {
        if (G.done || G.busy > 0) return;
        e.preventDefault(); e.stopPropagation();
        Snd.unlock();
        const p = G.toStage(e.clientX, e.clientY), c = posOf(cat);
        st = { dx: c.x - p.x, dy: c.y - p.y, id: e.pointerId, x0: c.x, y0: c.y };
        cat.setPointerCapture(e.pointerId);
        cat.classList.add('dragging'); cat.style.zIndex = 50;
        if (s.scene === 'wardrobe') { const wd = document.querySelector('#world [data-id=wardrobe]'); setItemArt(wd, 'wardrobe', {}); }
      });
      cat.addEventListener('pointermove', e => {
        if (!st || e.pointerId !== st.id) return;
        const p = G.toStage(e.clientX, e.clientY);
        G.setPos(cat, Math.max(80, Math.min(1840, p.x + st.dx)), Math.max(260, Math.min(1075, p.y + st.dy)));
      });
      const up = async e => {
        if (!st || e.pointerId !== st.id) return;
        const moved = Math.hypot(posOf(cat).x - st.x0, posOf(cat).y - st.y0);
        st = null; cat.classList.remove('dragging');
        const c = posOf(cat), k = moved > 60 ? nearest(c.x, c.y) : null;
        if (!k) { cat.style.zIndex = 26; await act(() => moveTo(cat, CAT_HOME[0], CAT_HOME[1], { dur: 450 })).catch(() => { }); return; }
        try {
          await this.place(s, cat, zones[k], k);
          if (k === s.correct) { sparkle(zones[k][0], zones[k][1] - 100); hop(cat, 1).catch(() => { }); G.fox.cheer(); await success(); }
          else { await miss(); await act(() => this.home(s, cat)); }
        } catch (err) { if (err !== G.CANCEL) console.error(err); }
      };
      cat.addEventListener('pointerup', up);
      cat.addEventListener('pointercancel', up);
    },
    async home(s, cat) {
      cat.style.zIndex = 26;
      if (s.scene === 'wardrobe') setItemArt(document.querySelector('#world [data-id=wardrobe]'), 'wardrobe', {});
      await moveTo(cat, CAT_HOME[0], CAT_HOME[1], { dur: 600 });
    },
    async place(s, cat, [x, y, z], k) {
      await act(async () => {
        if (s.scene === 'wardrobe' && k === 'in') { setItemArt(document.querySelector('#world [data-id=wardrobe]'), 'wardrobe', { open: true }); Snd.play('open'); await sleep(250); }
        cat.style.zIndex = z;
        Snd.play('pop');
        await moveTo(cat, x, y, { dur: 300 });
      });
    },
    async demo(s, analog) {
      const cat = document.querySelector('#world [data-id=cat]'); if (!cat) return;
      // точка правильного ответа (как в CATSC)
      const z = { door: { front: [1000, 1045, 32] }, house: { front: [1000, 1045, 32] }, car: { back: [580, 1010, 21] }, chair: { front: [1180, 1010, 21] } }[s.scene];
      let target = z && z[s.correct];
      if (s.scene === 'wardrobe') { const wd = document.querySelector('#world [data-id=wardrobe]'); const p = at(wd, 0.62, 0.86); target = [p.x, p.y, 14]; }
      await act(async () => { cat.style.zIndex = 50; await moveTo(cat, target[0], target[1] - 60, { dur: 900, arc: 60 }); });
      await this.place(s, cat, target, s.correct);
      if (!analog) await success('help');
      else { await act(async () => { await sleep(900); await this.home(s, cat); }); }
    }
  };

  /* =====================================================================
     06. Зайчик
     ===================================================================== */
  const SLOT6 = (i) => ({ x: 1330 + (i % 3) * 95, y: 560 + Math.floor(i / 3) * 150 });
  M.bigSmall = {
    expressive: true,
    async stim(s) {
      fox(240, 1010); const r = resident(1760, 1010, 340);
      const tbl = makeItem('table', { x: 820, y: 1010, w: 700, z: 10, id: 'tbl' }); tbl.classList.add('furn');
      const shelf = makeItem('shelf', { x: 1425, y: 930, w: 330, h: 520, z: 9, opts: { n: 3 }, id: 'shelf' });
      doneBefore().forEach((x, i) => makeItem(x.big, { ...SLOT6(i), w: 80, z: 11 }));
      const ty = tableY(tbl) + 8;
      const big = makeItem(s.big, { x: 680, y: ty, w: 250, z: 30, id: 'big' });
      const small = makeItem(s.big, { x: 950, y: ty, w: 125, z: 30, id: 'small' });
      clickable(small, () => wiggle(small).catch(() => { }));
      await expressive(s, async () => { await G.fox.walkTo(380, 1010); await G.fox.pointAt(680, ty - 120); await sleep(300); await G.fox.pointAt(950, ty - 60); }, async () => {
        await G.fox.pick(small, { gap: 150 });
        const p = SLOT6(doneBefore().length);
        await G.fox.put(p.x, p.y, { z: 11, gap: 170 });
        sz(small, 80);
        sparkle(p.x, p.y - 40); hop(r, 1).catch(() => { });
      });
    }
  };
  // комнаты кукольного домика: доли рамки домика (x — середина комнаты, y — пол)
  const HOUSE_ROOMS = { bed: [0.31, 0.47, 210], table: [0.69, 0.47, 190], chair: [0.31, 0.93, 130], wardrobe: [0.69, 0.93, 170] };
  function houseSlot(dh, k) { const r = HOUSE_ROOMS[k] || [0.5, 0.93, 140]; const p = at(dh, r[0], r[1]); return { x: p.x, y: p.y, w: r[2] }; }
  M.furnish = {
    expressive: true,
    async stim(s) {
      fox(240, 1010); resident(1790, 1010, 330);
      const dh = makeItem('dollhouse', { x: 1280, y: 1045, w: 700, h: 760, z: 9, id: 'dh' }); dh.classList.add('furn');
      const done = new Set(doneBefore().map(x => x.obj));
      for (const k of done) { const p = houseSlot(dh, k); makeItem(k, { x: p.x, y: p.y, w: p.w, z: 11 }); }
      const map = {}; let i = 0;
      for (const st of remaining()) { if (map[st.id]) continue; map[st.id] = makeItem(st.obj, { x: 480 + i * 160, y: 1030, w: 140, z: 30, id: st.id }); i++; }
      await preface();
      await ask(G.U.choose);
      const [cur, d] = await chooseStim(map);
      await act(() => G.fox.pick(d, { gap: 130 }));
      await ask(cur.say);
      const k = await waitConfirm();
      await act(async () => { const p = houseSlot(dh, cur.obj); await G.fox.put(p.x, p.y, { z: 11, gap: 220 }); sz(d, p.w); sparkle(p.x, p.y - 60); });
      await success(k);
    }
  };
  M.giftBox = {
    expressive: true,
    async stim(s) {
      fox(240, 1010); const r = resident(1640, 1010, 360);
      const box = makeItem('gift', { x: 900, y: 1010, w: 240, z: 20, id: 'gift' });
      doneBefore().forEach((x, i) => makeItem(x.obj, { x: 1430 + (i % 4) * 60 - 60, y: 1050 - Math.floor(i / 4) * 50, w: 70, z: 25 }));
      await preface();
      await tapOnce([box]);
      await act(async () => { await G.fox.approach(900, 1010, 190); G.fox.setArm(-60); setItemArt(box, 'box', { open: true }); Snd.play('open'); await sleep(250); });
      const it = makeItem(s.obj, { x: 900, y: 900, w: 170, z: 19, id: 'obj' });
      await act(() => moveTo(it, 900, 720, { dur: 600 }));
      it.style.zIndex = 31; G.fox.rest();
      await ask(s.say);
      const k = await waitConfirm();
      await act(async () => { await G.fox.pick(it, { gap: 150 }); await G.fox.give(it, r, { gap: 230, at: 0.3 }); sparkle(1640, 760); await hop(r, 1); const n = doneBefore().length; await moveTo(it, 1430 + (n % 4) * 60 - 60, 1050 - Math.floor(n / 4) * 50, { dur: 300 }); sz(it, 70); });
      await success(k);
    }
  };

  /* =====================================================================
     07. Лисичка: чьи вещи
     ===================================================================== */
  const OWNERS = ['fox', 'hare', 'wolf', 'bear', 'squirrel'];
  M.ownerCard = {
    expressive: true,
    async stim(s) {
      fox(240, 1010); resident(1780, 1010, 330);
      makeItem('basket', { x: 560, y: 1030, w: 220, z: 20, id: 'basket' });
      const ports = {};
      shuffle(OWNERS).forEach((k, i) => { const d = obj(ART.portrait(k), { x: 820 + i * 190, y: 480, w: 170, h: 180, z: 20, rest: 1, cls: 'portrait', id: k }); ports[k] = d; });
      const c = card(s.card, { x: 560, y: 960, w: 220, z: 19, id: 'card' });
      await preface();
      await act(async () => { Snd.play('pop'); await moveTo(c, 820, 860, { dur: 700, arc: 120 }); c.style.zIndex = 31; });
      await ask(s.say);
      const k = await waitConfirm();
      await ask('Кому отдадим? Нажми на хозяина.');
      while (true) {
        const p = await tapOnce(Object.values(ports));
        if (p.dataset.id === s.owner) {
          await act(async () => { await G.fox.pick(c, { gap: 150 }); const pp = posOf(p); await G.fox.put(pp.x, pp.y + 210, { gap: 160, z: 31 }); sz(c, 120); await hop(p, 1); sparkle(pp.x, pp.y - 80); });
          break;
        }
        await act(() => wiggle(p)); await ask('Посмотри ещё раз. Чей это?');
      }
      await success(k);
    }
  };
  function wearPos(owner, kind) {
    const p = posOf(owner), h = hOf(owner), wd = wOf(owner);
    const t = { scarf: [0.0, 0.48, 0.62], hat: [0.0, 0.14, 0.5], vest: [0.0, 0.68, 0.5], mittens: [0.0, 0.76, 0.75] }[kind] || [0, 0.6, 0.5];
    return { x: p.x + t[0] * wd, y: p.y - h + t[1] * h, w: t[2] * wd };
  }
  M.clothes = {
    expressive: true,
    async stim(s) {
      fox(240, 1010); resident(1780, 1010, 320);
      const owner = makeChar(s.owner, { x: 1240, y: 1010, h: 400, z: 20, id: 'owner' });
      const wp = wearPos(owner, s.obj);
      const g = makeItem(s.obj, { x: wp.x, y: wp.y, w: wp.w, z: 24, rest: 0.5, opts: { c: s.c }, id: 'garment' });
      await preface();
      await act(async () => { await sleep(900); await hop(owner, 1); await moveTo(g, 760, 820, { dur: 800, arc: 80 }); sz(g, 190); });
      await ask(s.say);
      const k = await waitConfirm();
      await act(async () => { await G.fox.pick(g, { gap: 150 }); await G.fox.approach(1240, 1010, 260); G.fox.setArm(-80); G.fox.drop(); sz(g, wp.w); g.style.zIndex = 24; await moveTo(g, wp.x, wp.y, { dur: 500 }); sparkle(wp.x, wp.y); await hop(owner, 1); });
      await success(k);
    }
  };
  M.returnPath = {
    expressive: true,
    async stim(s) {
      G.layers.bg.innerHTML = ART.outdoor({ id: 'path', path: true });
      fox(300, 980);
      const it = s.card ? card(s.obj, { x: 420, y: 900, w: 170 }) : makeItem(s.obj, { x: 420, y: 900, w: 170, opts: { c: s.c } });
      G.fox.hold(it, false); G.fox.setArm(-55);
      const owner = makeChar(s.owner, { x: 2100, y: 980, h: 380, z: 20, flip: true, id: 'owner' });
      await preface();
      await act(async () => { owner.classList.add('walking'); await moveTo(owner, 1400, 980, { dur: 1600, ease: 'ease-out' }); owner.classList.remove('walking'); });
      await ask(s.say);
      const k = await waitConfirm();
      await act(async () => { await G.fox.give(it, owner, { gap: 240, at: 0.4 }); sparkle(1400, 700); await hop(owner, 2); });
      await success(k);
    },
    leave() { }
  };
  // при выходе из 07.C вернуть фон комнаты Лисички
  const _ownerStim = M.ownerCard.stim, _clothesStim = M.clothes.stim;
  M.ownerCard.stim = function (s) { LOC.flat(G.mod); return _ownerStim.call(this, s); };
  M.clothes.stim = function (s) { LOC.flat(G.mod); return _clothesStim.call(this, s); };

  /* =====================================================================
     08. Бобр: материалы
     ===================================================================== */
  const MATS = ['wood', 'metal', 'iron', 'glass', 'paper', 'rubber', 'plastic', 'clay'];
  const SHELF8 = i => ({ x: 1310 + (i % 3) * 110, y: 230 + Math.floor(i / 3) * 150 });
  function beaverRoom() { fox(240, 1010); return resident(1760, 1010, 340); }
  function placedProducts() { doneBefore().forEach((x, i) => makeItem(x.obj, { ...SHELF8(i), w: 95, z: 11 })); }
  M.material = {
    expressive: true,
    async stim(s) {
      beaverRoom(); placedProducts();
      const prod = makeItem(s.obj, { x: 880, y: 640, w: 230, z: 20, id: 'prod' });
      const opts = shuffle([s.mat, ...shuffle(MATS.filter(m => m !== s.mat && !(s.mat === 'metal' && m === 'iron') && !(s.mat === 'iron' && m === 'metal'))).slice(0, 2)]);
      const mats = opts.map((m, i) => makeItem('mat_' + m, { x: 560 + i * 250, y: 1040, w: 170, z: 25, id: m }));
      await preface();
      await ask(s.q1);
      while (true) {
        const m = await tapOnce(mats);
        if (m.dataset.id === s.mat) { await act(async () => { await G.fox.pick(m, { gap: 140 }); await G.fox.put(1060, 640, { gap: 190, z: 21 }); sparkle(970, 560); }); break; }
        await act(() => wiggle(m)); await ask('Посмотри ещё раз. ' + s.q1);
      }
      G.q1done = true; G.updatePanel();
      await ask(s.say);
      const k = await waitConfirm();
      await act(async () => { await G.fox.pick(prod, { gap: 150 }); const p = SHELF8(doneBefore().length); await G.fox.put(p.x, p.y, { gap: 200, z: 11 }); sz(prod, 95); sparkle(p.x, p.y - 40); });
      await success(k);
    },
    hint: s => 'Посмотри на материал. ' + (s.q1 || '')
  };
  /* 08.B: сначала только заказ (кто заказал). Материал выбирают, отдают Бобру — он мастерит,
     и лишь тогда готовая вещь появляется на верстаке. */
  M.order = {
    expressive: true,
    async stim(s) {
      const bv = resident(1640, 1010, 340); fox(240, 1010);
      // готовая вещь появится на большом столе мастерской
      const PX = 880, benchY = 646;
      // карточка заказа: только портрет заказчика
      obj(`<div class="order only">${ART.portrait(s.who)}</div>`, { x: 1080, y: 380, w: 230, h: 230, z: 20, rest: 1, cls: 'ordercard' });
      const opts = shuffle([s.mat, ...shuffle(['wood', 'metal', 'glass', 'paper', 'rubber'].filter(m => m !== s.mat)).slice(0, 3)]);
      const mats = opts.map((m, i) => makeItem('mat_' + m, { x: 520 + i * 200, y: 1040, w: 160, z: 25, id: m }));
      await preface();
      await ask(s.q1);
      let m;
      while (true) { m = await tapOnce(mats); if (m.dataset.id === s.mat) break; await act(() => wiggle(m)); await ask('Послушай заказ ещё раз. ' + s.q1); }
      G.q1done = true; G.updatePanel();
      let prod;
      await act(async () => {
        await G.fox.pick(m, { gap: 140 });
        await G.fox.give(m, bv, { gap: 250, at: 0.35 });
        bv.classList.add('work'); for (let i = 0; i < 5; i++) { sparkle(PX, benchY - 60, 6); Snd.play('pop'); await sleep(300); } bv.classList.remove('work');
        m.remove();
        prod = makeItem(s.obj, { x: PX, y: benchY, w: 230, z: 30, id: 'prod' });
        await anim(prod, [{ scale: .2, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 400 });
        sparkle(PX, benchY - 120, 10); await pulse(prod);
      });
      await ask(s.say);
      const k = await waitConfirm();
      await act(async () => { hop(bv, 1).catch(() => { }); sparkle(PX, benchY - 120); });
      await success(k);
    }
  };
  M.shelfName = {
    expressive: true,
    async stim(s) {
      beaverRoom();
      const map = {};
      const all = G.SUB(G.sub.id)[1].stimuli;
      const done = new Set(doneBefore().map(x => x.id));
      all.forEach((st, i) => { const p = SHELF8(i); const d = makeItem(st.obj, { x: p.x, y: p.y, w: 100, z: 11, id: st.id }); if (done.has(st.id)) d.classList.add('star'); else if (G.list.some(x => x.id === st.id)) map[st.id] = d; else d.classList.add('dim'); });
      await preface();
      await ask(G.U.choose);
      const [cur, d] = await chooseStim(map);
      const home = posOf(d);
      await act(async () => { await G.fox.pick(d, { gap: 160 }); await G.fox.put(860, 720, { gap: 190, z: 30 }); sz(d, 230); });
      G.cur8 = d;
      await ask(cur.say);
      const k = await waitConfirm();
      await act(async () => { document.querySelectorAll('.matsup').forEach(e => e.remove()); await G.fox.pick(d, { gap: 160 }); await G.fox.put(home.x, home.y, { gap: 200, z: 11 }); sz(d, 100); d.classList.add('star'); sparkle(home.x, home.y - 50); });
      await success(k);
    },
    visual(s) { if (document.querySelector('.matsup')) return; makeItem('mat_' + s.mat, { x: 1080, y: 760, w: 150, z: 31, cls: 'matsup' }); }
  };

  /* =====================================================================
     09. Волк: маршруты и приставочные глаголы
     ===================================================================== */
  const P9 = {
    house: [1180, 870], garage: [560, 875], flag: [1790, 905], stump: [1560, 960], glade: [540, 1010], tree: [1470, 700], birdhouse: [880, 700], hangar: [260, 690]
  };
  function wolfScene() {
    const SP = k => ART.sprite && ART.sprite(k);
    obj(`<svg viewBox="0 0 480 150" preserveAspectRatio="none"><ellipse cx="240" cy="78" rx="232" ry="66" fill="#C6E88A" stroke="#5f8f3a" stroke-width="5"/><ellipse cx="240" cy="78" rx="200" ry="50" fill="#D5F09C"/><g transform="translate(60,70)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#F7A6C9" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#F7A6C9" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#F7A6C9" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#F7A6C9" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(110,48)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#F5C531" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#F5C531" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#F5C531" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#F5C531" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(170,40)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#FFFFFF" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#FFFFFF" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#FFFFFF" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#FFFFFF" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(240,36)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#E8505B" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#E8505B" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#E8505B" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#E8505B" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(310,42)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#B48CE0" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#B48CE0" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#B48CE0" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#B48CE0" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(370,52)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#F7A6C9" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#F7A6C9" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#F7A6C9" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#F7A6C9" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(420,72)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#F5C531" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#F5C531" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#F5C531" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#F5C531" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(90,100)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#FFFFFF" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#FFFFFF" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#FFFFFF" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#FFFFFF" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(150,110)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#E8505B" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#E8505B" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#E8505B" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#E8505B" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(330,108)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#B48CE0" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#B48CE0" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#B48CE0" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#B48CE0" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(390,98)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#F7A6C9" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#F7A6C9" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#F7A6C9" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#F7A6C9" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(200,62)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#F5C531" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#F5C531" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#F5C531" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#F5C531" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(270,64)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#FFFFFF" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#FFFFFF" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#FFFFFF" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#FFFFFF" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g><g transform="translate(230,112)"><path d="M0,0 V16" stroke="#3f8a3a" stroke-width="3"/><circle cx="-6" cy="-2" r="6" fill="#E8505B" stroke="#59391F" stroke-width="1.5"/><circle cx="6" cy="-2" r="6" fill="#E8505B" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="-8" r="6" fill="#E8505B" stroke="#59391F" stroke-width="1.5"/><circle cx="0" cy="4" r="6" fill="#E8505B" stroke="#59391F" stroke-width="1.5"/><circle r="4" fill="#F5C531" stroke="#59391F" stroke-width="1"/></g></svg>`, { x: P9.glade[0], y: P9.glade[1] + 30, w: 480, h: 150, z: 5, cls: 'furn', id: 'glade' });
    makeItem('tree', { x: P9.tree[0], y: P9.tree[1], w: 300, z: 6, id: 'tree' });
    makeItem('hangar', { x: P9.hangar[0], y: P9.hangar[1], w: 380, h: 300, z: 6, id: 'hangar' });
    if (!SP('hangar')) makeItem('hangar_front', { x: P9.hangar[0], y: P9.hangar[1], w: 380, h: 300, z: 26, id: 'hangarF' }).style.pointerEvents = 'none';
    makeItem('birdhouse', { x: P9.birdhouse[0], y: P9.birdhouse[1], w: 190, h: 280, z: 6, id: 'birdhouse' });
    if (!SP('birdhouse')) makeItem('birdhouse_front', { x: P9.birdhouse[0], y: P9.birdhouse[1], w: 190, h: 260, z: 27, id: 'bhF' }).style.pointerEvents = 'none';
    makeItem('forest_house', { x: P9.house[0], y: P9.house[1], w: 340, z: 8, id: 'house', opts: { c: '#E9C48F' } });
    if (!SP('forest_house')) { const hd = makeItem('house_door', { x: P9.house[0], y: P9.house[1] - 8, w: 66, h: 94, z: 28, rest: 1, id: 'hdoor', keepBox: true }); hd.querySelector('svg')?.setAttribute('preserveAspectRatio', 'none'); }
    makeItem('garage', { x: P9.garage[0], y: P9.garage[1], w: 340, h: 300, z: 8, id: 'garage' });
    if (!SP('garage')) {
      makeItem('garage_front', { x: P9.garage[0], y: P9.garage[1], w: 330, h: 300, z: 26, id: 'garageF' }).style.pointerEvents = 'none';
      const gd = makeItem('garage_door', { x: P9.garage[0], y: P9.garage[1] - 6, w: 210, h: 160, z: 27, rest: 1, id: 'gdoor', keepBox: true }); gd.querySelector('svg')?.setAttribute('preserveAspectRatio', 'none'); gd.style.transformOrigin = '50% 0';
    }
    makeItem('flag', { x: P9.flag[0], y: P9.flag[1], w: 200, h: 520, z: 9, rest: 0.98, id: 'flag' });
    makeItem('stump', { x: P9.stump[0], y: P9.stump[1], w: 150, z: 9, id: 'stump' });
    const tr = el(`<svg viewBox="0 0 1920 1080"><defs><marker id="arr" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10Z" fill="#59391F"/></marker></defs><g class="traces"></g><g class="arrowg"></g></svg>`, 'routes', G.layers.world);
    return tr;
  }
  // маршруты: агент → { from, to, pre(), post(), z }
  function route(agent, r) {
    const A = {
      car: { toHouse: [[150, 912], [1000, 912]], fromHouse: [[1000, 912], [2150, 912]], intoGarage: [[1050, 912], [560, 868]], outGarage: [[560, 868], [1050, 912]], toFlag: [[160, 912], [1690, 912]] },
      hare: { toHouse: [[520, 1010], [1060, 1010]], fromGlade: [[540, 1000], [-200, 1010]], intoHouse: [[880, 1010], [1180, 880]], outHouse: [[1180, 880], [880, 1010]], toStump: [[520, 1010], [1450, 1010]] },
      bird: { toTree: [[200, 260], [1420, 560]], away: [[960, 1000], [2100, 80]], intoBirdhouse: [[420, 300], [880, 548]], outBirdhouse: [[880, 548], [1280, 260]], toFlag: [[200, 240], [1730, 430]] },
      plane: { toHouse: [[-200, 240], [1000, 560]], away: [[800, 420], [2250, 100]], intoHangar: [[1000, 420], [260, 640]], outHangar: [[260, 640], [1100, 300]], toFlag: [[-150, 300], [1680, 440]] }
    };
    return A[agent][r];
  }
  function agentEl(agent, x, y) {
    if (agent === 'car') return makeItem('wolfcar', { x, y, w: 230, h: 170, z: 20, id: 'agent' });
    if (agent === 'plane') return makeItem('plane', { x, y, w: 240, h: 150, z: 20, rest: 0.6, id: 'agent' });
    if (agent === 'bird') return makeChar('bird', { x, y, h: 110, z: 20, rest: 0.6, id: 'agent' });
    return makeChar('hare', { x, y, h: 270, z: 20, id: 'agent' });
  }
  function faceDir(a, from, to) {
    const sv = a.firstElementChild, k = a.dataset.kind, left = to[0] < from[0];
    const spr = ART.aspect && ART.aspect(k);
    const nativeLeft = spr ? (window.CHAR_DIR || {})[k] === -1 : k === 'hare';
    sv.style.transform = left !== nativeLeft ? 'scaleX(-1)' : '';
  }
  async function runRoute(a, agent, r, from, to) {
    faceDir(a, from, to);
    const gdoor = document.querySelector('#world [data-id=gdoor]'), hdoor = document.querySelector('#world [data-id=hdoor]');
    // «въехать/войти внутрь»: с дверью — дверь закрывается; без двери — предмет уменьшается и исчезает в проёме
    const fadeIn = r === 'intoBirdhouse' || r === 'intoHangar' || (r === 'intoGarage' && !gdoor) || (r === 'intoHouse' && !hdoor);
    const fadeOut = r === 'outBirdhouse' || r === 'outHangar' || (r === 'outGarage' && !gdoor) || (r === 'outHouse' && !hdoor);
    a.classList.add('moving');
    if (r === 'outGarage' && gdoor) { await anim(gdoor, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.06)' }], { duration: 600, fill: 'forwards' }); }
    if (r === 'outHouse' && hdoor) { hdoor.style.transformOrigin = '0 50%'; await anim(hdoor, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.12)' }], { duration: 400, fill: 'forwards' }); a.style.opacity = 1; }
    if (r === 'intoHouse' && hdoor) { hdoor.style.transformOrigin = '0 50%'; anim(hdoor, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.12)' }], { duration: 400, fill: 'forwards' }).catch(() => { }); }
    if (fadeOut) { a.style.opacity = 0; await anim(a, [{ opacity: 0, scale: .4 }, { opacity: 1, scale: 1 }], { duration: 400, fill: 'forwards' }); }
    const dur = Math.max(1400, Math.hypot(to[0] - from[0], to[1] - from[1]) * 1.9);
    if (agent === 'hare') a.classList.add('hopping');
    await moveTo(a, to[0], to[1], { dur, ease: r.startsWith('to') || r.startsWith('into') ? 'ease-out' : 'ease-in' });
    a.classList.remove('hopping');
    if (r === 'intoGarage' && gdoor) { await sleep(150); await anim(gdoor, [{ transform: 'scaleY(.06)' }, { transform: 'scaleY(1)' }], { duration: 600, fill: 'forwards' }); }
    if (r === 'intoHouse' && hdoor) { await anim(a, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }); await anim(hdoor, [{ transform: 'scaleX(.12)' }, { transform: 'scaleX(1)' }], { duration: 400, fill: 'forwards' }); }
    if (fadeIn) { await anim(a, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: .35 }], { duration: 450, fill: 'forwards' }); }
    a.classList.remove('moving');
  }
  function drawPath(svg, from, to, cls) {
    const g = svg.querySelector(cls === 'arrow' ? '.arrowg' : '.traces');
    const mx = (from[0] + to[0]) / 2, my = Math.min(from[1], to[1]) - 60;
    g.insertAdjacentHTML('beforeend', `<path d="M${from[0]},${from[1] - 40} Q${mx},${my - 40} ${to[0]},${to[1] - 40}" class="${cls}" ${cls === 'arrow' ? 'marker-end="url(#arr)"' : ''}/>`);
  }
  function goalRing(to) { return obj('<div class="ring"></div>', { x: to[0], y: to[1] - 50, w: 170, h: 170, z: 7, rest: 0.5, cls: 'goal' }); }
  function initAgent(a, r) {
    const gdoor = document.querySelector('#world [data-id=gdoor]');
    if (r === 'outHouse' || r === 'outGarage') a.style.opacity = 0;
    if (r === 'outBirdhouse' || r === 'outHangar') a.style.opacity = 0;
    if (gdoor && (r === 'intoGarage' || r === 'outGarage')) gdoor.style.transform = r === 'intoGarage' ? 'scaleY(.06)' : 'scaleY(1)';
  }
  M.route = {
    expressive: true,
    async stim(s) {
      const tr = wolfScene(); fox(150, 1060); G.fox.el.style.zIndex = 30;
      const wolfR = resident(1830, 1060, 260);
      const [from, to] = route(s.agent, s.route);
      const a = agentEl(s.agent, from[0], from[1]); initAgent(a, s.route);
      await preface();
      if (!s.past) {
        drawPath(tr, from, to, 'arrow'); goalRing(to);
        await ask(s.say);
        const k = await waitConfirm();
        tr.querySelector('.arrowg').innerHTML = ''; document.querySelectorAll('.goal').forEach(e => e.remove());
        await act(() => runRoute(a, s.agent, s.route, from, to));
        drawPath(tr, from, to, 'trace');
        await success(k);
      } else {
        await ask('Смотри!');
        await act(() => runRoute(a, s.agent, s.route, from, to));
        drawPath(tr, from, to, 'trace');
        await ask(s.say);
        const k = await waitConfirm();
        await success(k);
      }
    },
    hint: s => s.past ? 'Посмотри ещё раз, что произошло.' : 'Посмотри, куда показывает стрелка.',
    visual(s) { const [from, to] = route(s.agent, s.route); goalRing(to); }
  };
  M.routeStory = {
    expressive: true,
    async stim(s) {
      const tr = wolfScene(); fox(150, 1060); G.fox.el.style.zIndex = 30; resident(1830, 1060, 260);
      for (const x of doneBefore()) { const [f, t] = route(x.agent, x.route); drawPath(tr, f, t, 'trace'); }
      const [from, to] = route(s.agent, s.route);
      const a = agentEl(s.agent, from[0], from[1]); initAgent(a, s.route);
      await preface();
      if (!doneBefore().length || true) { await ask('Нажми, и посмотрим маршрут.'); await tapOnce([a]); }
      await act(() => runRoute(a, s.agent, s.route, from, to));
      drawPath(tr, from, to, 'trace');
      await ask(s.say);
      const k = await waitConfirm();
      await success(k);
    }
  };

  /* =====================================================================
     10. Медведь: кухня
     ===================================================================== */
  /* кухня: рисованный фон (столешница у стены, дверь справа), стол посередине */
  const COUNTER_Y = 512, DOOR_X = 1500;
  function kitchen(o = {}) {
    fox(220, 1015);
    const bear = resident(o.bearX || 1760, 1015, 380);
    const t = makeItem(o.party ? 'table_party' : 'table', { x: o.tx || 960, y: 1040, w: o.tw || 760, z: 10, id: 'ktable' }); t.classList.add('furn');
    return { bear, table: t, ty: tableY(t) + 8 };
  }
  const tableSlot = (i, ty) => ({ x: 700 + i * 135, y: ty });
  M.bearChoose = {
    expressive: true,
    async stim(s) {
      const { bear, ty } = kitchen();
      doneBefore().forEach((x, i) => { if (x.act === 'bear') return; makeItem(x.obj, { ...tableSlot(i, ty), w: 125, z: 12 }); });
      // всё, что можно взять, стоит на кухонной столешнице у стены
      const map = {}; let i = 0;
      for (const st of remaining()) { if (map[st.id]) continue; map[st.id] = makeItem(st.obj, { x: 500 + i * 190, y: COUNTER_Y + 4, w: 150, z: 6, id: st.id }); i++; }
      await preface(); await ask(G.U.choose);
      const [cur, d] = await chooseStim(map);
      d.style.zIndex = 30;
      await act(() => G.fox.pick(d, { gap: 130 }));
      await ask(cur.say);
      const k = await waitConfirm();
      await act(async () => {
        if (cur.act === 'bear') { await G.fox.give(d, bear, { gap: 240, at: 0.45 }); await hop(bear, 1); }
        else { const p = tableSlot(doneBefore().length, ty); await G.fox.put(p.x, p.y, { z: 12, gap: 170 }); sz(d, 125); }
        sparkle(posOf(d).x, posOf(d).y - 40);
      });
      await success(k);
    }
  };
  M.bearBasket = {
    expressive: true,
    async stim(s) {
      const { bear, ty } = kitchen({ tx: 1060, tw: 700 });
      const basket = makeItem('basket', { x: 500, y: 1040, w: 250, z: 20, id: 'basket', opts: { cloth: !doneBefore().length } });
      for (const x of doneBefore()) { if (x.act === 'table') makeItem(x.obj, { x: 900, y: ty, w: 170, z: 12 }); if (x.act === 'out') makeItem(x.obj, { x: 1080, y: ty, w: 120, z: 12 }); if (x.act === 'search') L2.group('pear', 3, 1240, ty, 110, 12); }
      await preface();
      if (!doneBefore().length) { await tapOnce([basket]); await act(async () => { await G.fox.approach(500, 1040, 190); setItemArt(basket, 'basket', {}); Snd.play('open'); await sleep(300); }); }
      if (s.act === 'search') {
        // груши спрятались за кухонной столешницей у стены
        const pears = makeItem('pear', { x: 1180, y: COUNTER_Y + 4, w: 120, z: 6, id: 'pears' }); pears.style.opacity = 0;
        await act(async () => { await G.fox.walkTo(400, 1015); G.fox.setFace(1); await sleep(400); G.fox.setFace(-1); await sleep(400); G.fox.setFace(1); await G.fox.nod(); });
        await ask(s.say);
        const k = await waitConfirm();
        await act(async () => { pears.style.opacity = 1; await anim(pears, [{ scale: .3 }, { scale: 1 }], { duration: 300 }); pears.style.zIndex = 30; await G.fox.pick(pears, { gap: 130 }); await G.fox.put(1240, ty, { z: 12, gap: 170 }); sparkle(1240, ty - 40); });
        return success(k);
      }
      const it = makeItem(s.obj, { x: 500, y: 960, w: 160, z: 19, id: 'it' });
      await act(async () => {
        await G.fox.approach(500, 1040, 190); await moveTo(it, 500, 860, { dur: 400 }); it.style.zIndex = 31;
        await G.fox.pick(it, { gap: 130 });
        if (s.act === 'table') await G.fox.put(900, ty, { z: 12, gap: 170 });
        if (s.act === 'bear') { await G.fox.give(it, bear, { gap: 240, at: 0.45 }); await hop(bear, 1); }
        if (s.act === 'out') { G.fox.setArm(-150); await sleep(600); }
      });
      await ask(s.say);
      const k = await waitConfirm();
      await act(async () => { if (s.act === 'out') await G.fox.put(1080, ty, { z: 12, gap: 170 }); sparkle(900, ty - 60); });
      await success(k);
    }
  };
  M.bearDescribe = {
    expressive: true,
    async stim(s) {
      const { bear, ty } = kitchen({ party: true, tw: 820 });
      const els = {
        cup: makeItem('cup', { x: 720, y: ty, w: 130, z: 12 }), plate: makeItem('plate', { x: 930, y: ty + 6, w: 190, z: 12 }),
        bread: makeItem('bread', { x: 1170, y: ty, w: 170, z: 12 }), bear
      };
      makeItem('apple', { x: 930, y: ty - 14, w: 85, z: 13 });
      const spoon = makeItem('spoon', { x: posOf(bear).x - 100, y: 740, w: 140, z: 25 }); spoon.style.rotate = '-60deg';
      const sy = topOf(G.layers.world.querySelector('[data-id=ktable]')) + 140;
      els.guests = makeChar('hare', { x: 760, y: sy, h: 310, z: 9 }); makeChar('squirrel', { x: 1150, y: sy, h: 310, z: 9, flip: true });
      await preface();
      const f = els[s.focus]; if (f) { const c = center(f); await act(async () => { await G.fox.pointAt(c.x, c.y); await pulse(f); }); }
      await ask(s.say);
      const k = await waitConfirm();
      sparkle(960, 700); hop(bear, 1).catch(() => { });
      await success(k);
    }
  };
  /* места за праздничным столом Медведя: гости сидят за столом (ноги скрыты скатертью) */
  const SEAT = i => ({ x: 650 + i * 230 });
  M.kitchen = {
    expressive: true,
    async stim(s) {
      const invite = s.sc === 'invite';
      const { bear, table, ty } = kitchen({ bearX: 1780, party: invite, tw: invite ? 860 : 700, tx: invite ? 960 : 900 });
      let after;
      const door = () => makeChar(s.who, { x: DOOR_X, y: 1010, h: s.who === 'hen' ? 230 : 300, z: 9, id: 'guest', flip: true });
      switch (s.sc) {
        case 'show': { const d = makeItem(s.obj, { x: 900, y: ty, w: 220, z: 12 }); after = async () => { await G.fox.pick(d, { gap: 160 }); G.fox.setArm(-140); await sleep(600); }; break; }
        case 'fix': {
          const base = makeItem(s.obj, { x: 820, y: ty, w: 240, z: 12, opts: { handle: false, lid: false, wheel: false } });
          if (s.obj === 'pot') setItemArt(base, 'pot', {});
          if (s.obj === 'cart') setItemArt(base, 'cart', { wheel: false });
          const part = makeItem(s.part, { x: 1110, y: ty, w: 140, z: 13 });
          after = async () => {
            await G.fox.pick(part, { gap: 160 });
            const p = posOf(base);
            await G.fox.put(p.x + (s.part === 'handle' ? 80 : s.part === 'wheel' ? 50 : 0), s.part === 'lid' ? p.y - 150 : p.y - (s.part === 'wheel' ? 8 : 50), { gap: 190, z: 14 });
            part.remove();
            if (s.obj === 'cup') setItemArt(base, 'cup', {}); if (s.obj === 'pot') setItemArt(base, 'pot', { lid: true }); if (s.obj === 'cart') setItemArt(base, 'cart', {});
            sparkle(p.x, p.y - 100); await pulse(base);
          };
          break;
        }
        case 'give': { const d = makeItem(s.obj, { x: 900, y: ty, w: 170, z: 12 }); const g = door(); after = async () => { await G.fox.pick(d, { gap: 160 }); await G.fox.give(d, g, { gap: 220, at: 0.45 }); await hop(g, 2); }; break; }
        case 'invite': {
          // уже приглашённые гости сидят за столом
          const seated = doneBefore().filter(x => x.sc === 'invite');
          const seatY = topOf(table) + 140;
          seated.forEach((x, i) => makeChar(x.who, { x: SEAT(i).x, y: seatY, h: 310, z: 9, flip: i % 2 === 1 }));
          const g = door();
          after = async () => {
            await G.fox.walkTo(1250, 1015); G.fox.setFace(1); G.fox.setArm(-150); await sleep(400); G.fox.rest();
            const p = SEAT(seated.length);
            const back = G.fox.walkTo(300, 1015);
            g.classList.add('walking'); await moveTo(g, p.x, 1010, { dur: 1500 }); g.classList.remove('walking'); await back;
            g.style.zIndex = 9; await moveTo(g, p.x, seatY, { dur: 450 }); Snd.play('pop');
            sparkle(p.x, ty - 120); await hop(g, 1);
          };
          break;
        }
        case 'wash': { makeItem('sink', { x: 1480, y: 1015, w: 330, h: 260, z: 9 }); const d = makeItem('plate', { x: 900, y: ty + 6, w: 190, z: 12, opts: { dirty: true } }); after = async () => { await G.fox.pick(d, { gap: 160 }); await G.fox.put(1480, 860, { gap: 200, z: 12 }); for (let i = 0; i < 3; i++) { sparkle(1480, 820, 6); await wiggle(d); } setItemArt(d, 'plate', {}); await pulse(d); }; break; }
        case 'tool': {
          const tool = makeItem(s.tool, { x: 700, y: ty, w: 170, z: 13 });
          let tgt;
          if (s.on === 'soup') { makeItem('stove', { x: 1480, y: 1015, w: 300, h: 300, z: 9 }); tgt = makeItem('pot', { x: 1480, y: 760, w: 220, z: 12, opts: { soup: true } }); }
          if (s.on === 'bread') tgt = makeItem('bread', { x: 1060, y: ty, w: 230, z: 12 });
          if (s.on === 'chair') { tgt = makeItem('chair_broken', { x: 1480, y: 1015, w: 260, z: 12 }); makeItem('nail', { x: 960, y: ty, w: 100, z: 13 }); }
          after = async () => {
            await G.fox.pick(tool, { gap: 160, tool: true });
            const c = center(tgt); await G.fox.approach(c.x, posOf(tgt).y, 240);
            for (let i = 0; i < 3; i++) { await G.fox.pointAt(c.x, c.y - 30); await G.fox.pointAt(c.x, c.y + 30); Snd.play('pop'); }
            if (s.on === 'bread') setItemArt(tgt, 'bread', { cut: true });
            if (s.on === 'chair') { setItemArt(tgt, 'chair', {}); document.querySelectorAll('#world .item[data-kind=nail]').forEach(e => e.remove()); }
            sparkle(c.x, c.y); G.fox.rest();
          };
          break;
        }
        case 'where': {
          let d;
          if (s.obj === 'pot') { makeItem('stove', { x: 1480, y: 1015, w: 300, h: 300, z: 9 }); d = makeItem('pot', { x: 1480, y: 760, w: 230, z: 12, opts: { soup: true } }); }
          else { makeItem('plate', { x: 900, y: ty + 6, w: 280, z: 12 }); d = makeItem('pie', { x: 900, y: ty - 10, w: 220, z: 13 }); }
          after = async () => { const c = center(d); await G.fox.approach(c.x, 1010, 260); await G.fox.pointAt(c.x, c.y); await pulse(d); sparkle(c.x, c.y); };
          break;
        }
        case 'dream': {
          const m = makeChar('mouse', { x: 1460, y: 1015, h: 270, z: 20, flip: true });
          const cl = makeItem('cloud', { x: 1300, y: 720, w: 340, z: 21 });
          makeItem('doll', { x: 1300, y: 650, w: 150, z: 22 });
          after = async () => { const c = center(cl); await G.fox.approach(c.x, 1010, 320); await G.fox.pointAt(c.x, c.y); await pulse(cl); sparkle(c.x, c.y); await hop(m, 1); };
          break;
        }
      }
      await expressive(s, null, after);
    }
  };

  /* =====================================================================
     11. Белочка: цвет и род
     ===================================================================== */
  const SHELVES = ['yellow', 'red', 'blue', 'green', 'white'];
  const shelfY = i => 330 + i * 145;
  function colorShelves() {
    const unit = obj(`<svg viewBox="0 0 400 760" preserveAspectRatio="none"><rect x="0" y="0" width="400" height="760" rx="8" fill="#B07A45" stroke="#4a2f1c" stroke-width="6"/><rect x="14" y="14" width="372" height="732" fill="#F1DDBE"/>${SHELVES.map((c, i) => `<rect x="6" y="${i * 145 + 130}" width="388" height="20" fill="${ART.COLORS[c].hex}" stroke="#4a2f1c" stroke-width="3"/>`).join('')}</svg>`, { x: 1420, y: 1000, w: 400, h: 760, z: 8, cls: 'furn' });
    const zones = SHELVES.map((c, i) => { const z = obj('', { x: 1420, y: shelfY(i) + 10, w: 380, h: 135, z: 9, rest: 1, cls: 'shelfzone', id: c }); return z; });
    return zones;
  }
  M.colorShelf = {
    expressive: true,
    async stim(s) {
      fox(220, 1010); resident(1780, 1010, 330);
      const zones = colorShelves();
      const cnt = {}; doneBefore().forEach(x => { const n = cnt[x.c] = (cnt[x.c] || 0) + 1; makeItem(x.obj, { x: 1280 + n * 70, y: shelfY(SHELVES.indexOf(x.c)) + 5, w: 85, z: 10, opts: { c: x.c } }); });
      obj(`<svg viewBox="0 0 200 200" preserveAspectRatio="none"><rect x="20" y="20" width="160" height="22" rx="6" fill="#C98F55" stroke="#4a2f1c" stroke-width="4"/><rect x="88" y="42" width="24" height="150" fill="#9B6A35" stroke="#4a2f1c" stroke-width="4"/><ellipse cx="100" cy="192" rx="70" ry="12" fill="#9B6A35" stroke="#4a2f1c" stroke-width="4"/></svg>`, { x: 820, y: 1030, w: 300, h: 260, z: 10, cls: 'furn' });
      const it = makeItem(s.obj, { x: 820, y: 790, w: 230, z: 20, opts: { c: s.c }, id: 'it' });
      await expressive(s, null, null).catch(e => { throw e; });
      // после подтверждения ответа — выбор полки (проверка цвета, отдельно от речи)
    }
  };
  // переопределяем: колорШелф требует шаг выбора полки после подтверждения, но до отметки «успех»
  M.colorShelf.stim = async function (s) {
    fox(220, 1010); resident(1780, 1010, 330);
    const zones = colorShelves();
    const cnt = {}; doneBefore().forEach(x => { const n = cnt[x.c] = (cnt[x.c] || 0) + 1; makeItem(x.obj, { x: 1260 + n * 75, y: shelfY(SHELVES.indexOf(x.c)) + 5, w: 85, z: 10, opts: { c: x.c } }); });
    obj(`<svg viewBox="0 0 200 200" preserveAspectRatio="none"><rect x="20" y="20" width="160" height="22" rx="6" fill="#C98F55" stroke="#4a2f1c" stroke-width="4"/><rect x="88" y="42" width="24" height="150" fill="#9B6A35" stroke="#4a2f1c" stroke-width="4"/><ellipse cx="100" cy="192" rx="70" ry="12" fill="#9B6A35" stroke="#4a2f1c" stroke-width="4"/></svg>`, { x: 820, y: 1030, w: 300, h: 260, z: 10, cls: 'furn' });
    const it = makeItem(s.obj, { x: 820, y: 790, w: 230, z: 20, opts: { c: s.c }, id: 'it' });
    await preface();
    await ask(s.say);
    const k = await waitConfirm();
    await ask('Куда положим? Выбери полку.');
    while (true) {
      const z = await tapOnce(zones);
      if (z.dataset.id === s.c) {
        await act(async () => { await G.fox.pick(it, { gap: 160 }); const n = (cnt[s.c] || 0) + 1; await G.fox.put(1260 + n * 75, shelfY(SHELVES.indexOf(s.c)) + 5, { gap: 260, z: 10 }); sz(it, 85); sparkle(1340, shelfY(SHELVES.indexOf(s.c)) - 40); });
        break;
      }
      await act(() => wiggle(z)); await ask('Посмотри на цвет ещё раз.');
    }
    await success(k);
  };
  M.colorShelf.hint = s => 'Посмотри, какого цвета вещь. Назови её вместе с цветом.';
  M.dressUp = {
    expressive: true,
    async stim(s) {
      fox(220, 1010);
      const sq = resident(1420, 1010, 400);
      obj(`<svg viewBox="0 0 600 400" preserveAspectRatio="none"><path d="M20,40 H580" stroke="#8a5a2b" stroke-width="14" stroke-linecap="round"/><path d="M40,40 V400 M560,40 V400" stroke="#8a5a2b" stroke-width="12"/></svg>`, { x: 780, y: 1000, w: 640, h: 560, z: 8, cls: 'furn' });
      obj(`<svg viewBox="0 0 300 80" preserveAspectRatio="none"><rect x="0" y="10" width="300" height="26" rx="6" fill="#C98F55" stroke="#4a2f1c" stroke-width="4"/><rect x="20" y="36" width="16" height="44" fill="#9B6A35"/><rect x="264" y="36" width="16" height="44" fill="#9B6A35"/></svg>`, { x: 1730, y: 1040, w: 300, h: 110, z: 9, cls: 'furn' });
      doneBefore().forEach((x, i) => makeItem(x.obj, { x: 1640 + (i % 3) * 90, y: 950 - Math.floor(i / 3) * 70, w: 100, z: 12 + i, opts: { c: x.c } }));
      const map = {}; let i = 0;
      for (const st of remaining()) { if (map[st.id]) continue; const d = makeItem(st.obj, { x: 520 + i * 105, y: 620, w: 130, z: 20, rest: 0.1, opts: { c: st.c }, id: st.id }); map[st.id] = d; i++; }
      await preface(); await ask(G.U.choose);
      const [cur, d] = await chooseStim(map);
      d.dataset.rest = 0.5; d.style.translate = '-50% -50%';
      await act(() => G.fox.pick(d, { gap: 140 }));
      await ask(cur.say);
      const k = await waitConfirm();
      await act(async () => { const n = doneBefore().length; await G.fox.give(d, sq, { gap: 230, at: 0.5 }); await hop(sq, 1); d.style.translate = '-50% -95%'; d.dataset.rest = 0.95; await moveTo(d, 1640 + (n % 3) * 90, 950 - Math.floor(n / 3) * 70, { dur: 400 }); sz(d, 100); });
      await success(k);
    }
  };
  M.wardrobeLook = {
    expressive: true,
    async stim(s) {
      fox(220, 1010); resident(1700, 1010, 340);
      makeItem('wardrobe', { x: 960, y: 1020, w: 620, h: 820, z: 8, opts: { open: true } });
      const POS = [[880, 360], [1040, 360], [880, 620], [1040, 620]];
      const map = {}; const done = new Set(doneBefore().map(x => x.id));
      G.SUB(G.sub.id)[1].stimuli.forEach((st, i) => { const d = makeItem(st.obj, { x: POS[i][0], y: POS[i][1], w: 150, z: 12, rest: 0.1, opts: { c: st.c }, id: st.id }); if (done.has(st.id)) d.classList.add('star'); else map[st.id] = d; });
      await preface(); await ask(G.U.choose);
      const [cur, d] = await chooseStim(map);
      await act(async () => { const c = center(d); await G.fox.approach(c.x, 1010, 330); await G.fox.pointAt(c.x, c.y); await pulse(d); });
      await ask(cur.say);
      const k = await waitConfirm();
      d.classList.add('star'); sparkle(posOf(d).x, posOf(d).y + 60); G.fox.rest();
      await success(k);
    }
  };

  /* =====================================================================
     12. Ёжик: один — много
     ===================================================================== */
  // стеллаж кладовой растягивается под раскладку, поэтому он векторный (рисованная полка с книгами сюда не подходит)
  function pantryShelf(x, y, wdt, h, n) { const d = obj((ART.baseItem || ART.item)('shelf', { n }), { x, y, w: wdt, h, z: 8, rest: ART.REST.shelf ?? 1, cls: 'item furn' }); d.querySelector('svg')?.setAttribute('preserveAspectRatio', 'none'); return d; }
  function itemOrCard(kind, o) { return o.card ? card(kind, o) : makeItem(kind, o); }
  /* 12.A: первая коробка открывается — из неё выскакивает один предмет (целиком, над коробкой);
     после ответа ребёнка нажимают на вторую — выскакивает несколько предметов. */
  const DONEBOX = i => ({ x: 1440 + (i % 3) * 95, y: 1045 - Math.floor(i / 3) * 80 });
  M.boxes = {
    expressive: true,
    async stim(s) {
      fox(200, 1010); const hh = resident(1790, 1010, 320);
      doneBefore().forEach((x, i) => makeItem('box', { ...DONEBOX(i), w: 90, z: 10 + i }));
      const table = makeItem('table', { x: 860, y: 1030, w: 1040, z: 9 }); table.classList.add('furn');
      const ty = tableY(table) + 10;
      const b1 = makeItem('box', { x: 560, y: ty, w: 230, z: 20, id: 'b1' });
      const b2 = makeItem('box', { x: 1120, y: ty, w: 230, z: 20, id: 'b2' });
      const out = [];
      const pop = async (bx, n) => {
        setItemArt(bx, 'box', { open: true }); Snd.play('open');
        const p = posOf(bx), top = topOf(bx);
        const size = n > 1 ? 125 : 190, gap = n > 1 ? 138 : 0;
        const items = [];
        for (let i = 0; i < n; i++) {
          const d = makeItem(s.obj, { x: p.x, y: top + 60, w: size, z: 19 });
          items.push(d); out.push(d);
        }
        // выскакивают по очереди и встают рядком над коробкой, не заслоняя друг друга
        for (let i = 0; i < n; i++) {
          const d = items[i], tx = p.x + (i - (n - 1) / 2) * gap;
          d.style.zIndex = 31;
          moveTo(d, tx, top - 18, { dur: 520, arc: 160 }).catch(() => { });
          Snd.play('pop');
          await sleep(170);
        }
        await sleep(450);
        items.forEach(d => sparkle(posOf(d).x, posOf(d).y - hOf(d) / 2, 4));
      };
      await preface();
      await ask('Открой первую коробку!');
      await tapOnce([b1]);
      await act(() => pop(b1, 1));
      await ask('Что здесь?');
      await ask('Теперь открой вторую коробку!');
      await tapOnce([b2]);
      await act(() => pop(b2, s.obj === 'window' || s.obj === 'table' || s.obj === 'chair' ? 3 : 4));
      await ask(s.say);
      const k = await waitConfirm();
      await act(async () => {
        await Promise.all(out.map(d => moveTo(d, posOf(d).x < 840 ? 560 : 1120, ty - 30, { dur: 400 })));
        out.forEach(d => d.remove());
        setItemArt(b1, 'box', {}); setItemArt(b2, 'box', {}); Snd.play('pop');
        await G.fox.pick(b2, { gap: 160 }); const p = DONEBOX(doneBefore().length); await G.fox.put(p.x, p.y, { gap: 220, z: 10 + doneBefore().length });
        sz(b2, 90); sparkle(p.x, p.y - 40); hop(hh, 1).catch(() => { });
      });
      await success(k);
    }
  };
  const GRP = (kind, x, y, size = 80, n = 3, z = 20) => {
    const g = el('', 'grp', G.layers.world); const items = [];
    for (let i = 0; i < n; i++) items.push(makeItem(kind, { x: x + (i - (n - 1) / 2) * size * 0.62, y: y - (i % 2) * 10, w: size, z: z + i }));
    return items;
  };
  const SHELF12 = i => ({ x: 1430 + (i % 2) * 220, y: 300 + Math.floor(i / 2) * 190 });
  function groupHandle(items) { const xs = items.map(d => posOf(d).x); const x = (Math.min(...xs) + Math.max(...xs)) / 2, y = Math.max(...items.map(d => posOf(d).y)); const h = obj('', { x, y: y + 10, w: Math.max(...xs) - Math.min(...xs) + 100, h: 120, z: 40, rest: 1, cls: 'grphit' }); return h; }
  async function carryGroup(items, tx, ty) {
    const lead = items[0]; const p0 = posOf(lead);
    const offs = items.map(d => ({ d, dx: posOf(d).x - p0.x, dy: posOf(d).y - p0.y }));
    await G.fox.approach(p0.x, p0.y, 140); G.fox.setArm(-40); await sleep(250);
    G.fox.setArm(-55);
    await G.fox.walkTo(tx - 200, Math.max(1000, G.fox.y));
    await Promise.all(offs.map(o => moveTo(o.d, tx + o.dx * 0.7, ty + o.dy, { dur: 500, arc: 40 })));
    G.fox.rest(); Snd.play('pop');
  }
  M.groupShelf = {
    expressive: true,
    async stim(s) {
      fox(220, 1010); resident(1800, 1010, 300);
      pantryShelf(1540, 960, 460, 820, 4);
      doneBefore().forEach((x, i) => { const p = SHELF12(i); GRP(x.obj, p.x, p.y, 78, 3, 10); });
      const map = {}; let i = 0;
      for (const st of remaining()) { if (map[st.id]) continue; const items = GRP(st.obj, 470 + i * 195, 960, 96, 3, 20); const h = groupHandle(items); h.items = items; map[st.id] = h; i++; }
      await preface(); await ask('Нажми на вещи, которые отнесём на полку.');
      const [cur, h] = await chooseStim(map);
      // Рыжик сразу относит выбранные вещи на полку, потом вопрос «Что ты собрал?»
      await act(async () => { await pulse(h.items[1]); const p = SHELF12(doneBefore().length); await carryGroup(h.items, p.x, p.y); h.items.forEach(d => sz(d, 78)); sparkle(p.x, p.y - 40); await G.fox.walkTo(220, 1010); });
      await ask(cur.say);
      const k = await waitConfirm();
      await act(async () => { const p = SHELF12(doneBefore().length); await Promise.all(h.items.map(d => pulse(d))); hop(G.resident, 1).catch(() => { }); });
      await success(k);
    }
  };
  M.groupLook = {
    expressive: true,
    async stim(s) {
      fox(220, 1010); resident(1800, 1010, 300);
      pantryShelf(1100, 960, 760, 820, 3);
      const all = G.SUB(G.sub.id)[1].stimuli; const map = {}; const done = new Set(doneBefore().map(x => x.id));
      all.forEach((st, i) => { const x = 860 + (i % 3) * 240, y = 410 + Math.floor(i / 3) * 270; const items = GRP(st.obj, x, y, 92, 3, 10); const h = groupHandle(items); h.items = items; if (done.has(st.id)) h.classList.add('star'); else map[st.id] = h; });
      await preface(); await ask('Нажми на вещи на полке.');
      const [cur, h] = await chooseStim(map);
      await act(async () => { const c = center(h.items[1]); await G.fox.approach(c.x, 1010, 300); await G.fox.pointAt(c.x, c.y); await Promise.all(h.items.map(d => pulse(d))); });
      await ask(cur.say);
      const k = await waitConfirm();
      h.classList.add('star'); sparkle(center(h.items[1]).x, center(h.items[1]).y); G.fox.rest();
      await success(k);
    }
  };

  /* =====================================================================
     13. Мышка: родительный падеж множественного числа
     ===================================================================== */
  const SLOT13 = i => ({ x: 640 + (i % 5) * 190, y: 410 + Math.floor(i / 5) * 230 });
  function mousePantry(kinds, missingKind) {
    pantryShelf(1020, 940, 1020, 740, 3);
    const groups = {};
    kinds.forEach((k, i) => { const p = SLOT13(i); groups[k] = GRP(k, p.x, p.y, k === 'bucket' ? 84 : 78, 3, 10); });
    return groups;
  }
  M.missing = {
    expressive: true,
    async stim(s) {
      fox(200, 1020); const mo = resident(1770, 1010, 300);
      const kinds = G.SUB(G.sub.id)[1].stimuli.map(x => x.obj);
      const groups = mousePantry(kinds);
      // «было»: уменьшенная копия полок
      const thumb = el(`<div class="was-lbl">${ART.icon('redo')}</div>`, 'was', G.layers.world);
      await preface();
      await act(async () => {
        const shelfClone = G.layers.world.cloneNode(true);
        thumb.innerHTML += `<div class="was-in">${[...shelfClone.querySelectorAll('.item')].filter(e => posOf(e).y < 950 && posOf(e).x > 480).map(e => e.outerHTML).join('')}</div>`;
        await sleep(900); Snd.play('soft');
        await Promise.all(groups[s.obj].map(d => fade(d, 0, 700)));
      });
      const p = SLOT13(kinds.indexOf(s.obj));
      const empty = obj('<div class="empty-in"></div>', { x: p.x, y: p.y + 10, w: 200, h: 150, z: 30, rest: 1, cls: 'emptyspot' });
      await act(async () => { await G.fox.approach(p.x, 1000, 200); await G.fox.pointAt(p.x, p.y - 40); });
      await ask(s.say);
      const k = await waitConfirm();
      G.fox.rest();
      // после ответа: нажать на пустое место — вещи возвращаются
      await ask('Нажми на пустое место — вернём пропажу!');
      await tapOnce([empty]);
      await act(async () => { empty.remove(); for (const d of groups[s.obj]) { d.style.opacity = 1; Snd.play('pop'); await anim(d, [{ scale: .3 }, { scale: 1 }], { duration: 250 }); } sparkle(p.x, p.y - 40); hop(mo, 1).catch(() => { }); });
      await success(k);
    }
  };
  const BASK = ['apple', 'pear', 'mushroom', 'nut', 'cube'];
  M.baskets = {
    expressive: true,
    async stim(s) {
      fox(200, 1020); const mo = resident(1780, 1010, 300);
      const doneK = new Set(doneBefore().map(x => x.obj));
      const map = {};
      // предметы лежат В корзинах: стоят позади корзины, видна только верхняя часть над краем
      const fill = (b, k) => { const x = posOf(b).x, y = topOf(b) + 0.3 * hOf(b); return GRP(k, x, y, 100, 3, 18); };
      BASK.forEach((k, i) => {
        const x = 470 + i * 245, y = 1010;
        const b = makeItem(k === 'cube' ? 'box' : 'basket', { x, y, w: 245, z: 20, id: 'bk_' + k, opts: { open: k === 'cube' } });
        obj(`<div class="tag">${ART.item(k)}</div>`, { x: x + 78, y: y - 12, w: 84, h: 84, z: 23, rest: 1, cls: 'tagw' });
        if (k !== s.obj || doneK.has(k)) fill(b, k);
        if (k === s.obj && !doneK.has(k)) map.target = b;
      });
      await preface();
      await tapOnce([map.target]);
      await act(async () => { const p = posOf(map.target); await G.fox.approach(p.x, 1020, 190); await G.fox.pointAt(p.x, topOf(map.target) + 20); });
      await ask(s.say);
      const k = await waitConfirm();
      await act(async () => { const p = posOf(map.target); G.fox.setArm(-90); await sleep(250); const items = fill(map.target, s.obj); for (const d of items) { Snd.play('pop'); await anim(d, [{ scale: .3, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 250 }); } sparkle(p.x, p.y - 200); G.fox.rest(); hop(mo, 1).catch(() => { }); });
      await success(k);
    }
  };
  const SHOP = ['apple', 'pear', 'mushroom', 'nut', 'cucumber'];
  M.shopList = {
    expressive: true,
    async stim(s) {
      fox(200, 1020); const mo = resident(1370, 1010, 280);
      const have = ['cherry', 'bucket', 'saucer', 'plate', 'cup', 'spoon', 'glass', 'egg', 'pencil', 'book'];
      const all = [...SHOP, ...have];
      pantryShelf(840, 940, 900, 740, 3);
      const map = {}; const done = new Set(doneBefore().map(x => x.obj));
      const slot = i => ({ x: 500 + (i % 5) * 170, y: 410 + Math.floor(i / 5) * 230 });
      all.forEach((k, i) => {
        const p = slot(i);
        if (SHOP.includes(k)) { const e = obj(`<div class="empty-in ghost">${ART.item(k)}</div>`, { x: p.x, y: p.y + 10, w: 160, h: 140, z: 20, rest: 1, cls: 'emptyspot', id: k }); const st = G.list.find(x => x.obj === k); if (st && !done.has(k)) map[st.id] = e; else e.classList.add('dim'); }
        else GRP(k, p.x, p.y, 70, 3, 10);
      });
      const list = obj(`<div class="shoplist"><div class="sl-title">Купить</div>${SHOP.map(k => `<div class="row" data-k="${k}">${done.has(k) ? ART.item(k) + ART.item(k) : ''}</div>`).join('')}</div>`, { x: 1650, y: 1000, w: 340, h: 650, z: 15, rest: 1, cls: 'listw' });
      await preface(); await ask('Нажми на пустое место на полке.');
      const [cur, e] = await chooseStim(map);
      await act(async () => { const c = center(e); await G.fox.approach(c.x, 1010, 220); await G.fox.pointAt(c.x, c.y); await pulse(e); });
      await ask(cur.say);
      const k = await waitConfirm();
      await act(async () => { await G.fox.walkTo(1420, 1015); G.fox.setFace(1); G.fox.setArm(-100); const row = list.querySelector(`[data-k=${cur.obj}]`); row.innerHTML = ART.item(cur.obj) + ART.item(cur.obj); Snd.play('pop'); await pulse(list); sparkle(1650, 600); G.fox.rest(); hop(mo, 1).catch(() => { }); });
      await success(k);
    }
  };

  /* =====================================================================
     14. Новоселье: числительные 1, 2, 5
     ===================================================================== */
  function numCard(n) { return obj(`<div class="numcard"><b>${n}</b><span>${'●'.repeat(n)}</span></div>`, { x: 760, y: 470, w: 230, h: 240, z: 20, rest: 1, cls: 'numw' }); }
  M.collect = {
    expressive: true,
    async stim(s) {
      LOC.partyLayer({ glade: {} }); fox(230, 1035);
      numCard(s.n);
      const tray = makeItem('tray', { x: 1160, y: 680, w: 580, h: 270, z: 14, id: 'tray' });
      const pile = []; const N = 7;
      for (let i = 0; i < N; i++) pile.push(makeItem(s.obj, { x: 500 + i * 140, y: 1060, w: 125, z: 30 + i, opts: s.obj === 'balloon' ? { c: ['#E3483A', '#F5C531', '#3D73D6', '#4DAA4A', '#F7A6C9'][i % 5] } : {} }));
      const inTray = [];
      const trayPos = i => ({ x: 960 + (i % 5) * 100, y: 650 - Math.floor(i / 5) * 50 });
      const relayout = () => inTray.forEach((d, i) => { const p = trayPos(i); moveTo(d, p.x, p.y, { dur: 250 }).catch(() => { }); });
      const doneBtn = obj(`<div class="okbtn">${ART.icon('check')}</div>`, { x: 1560, y: 600, w: 130, h: 130, z: 50, rest: 1, cls: 'okw' });
      await preface();
      await ask('Собери ' + ['', 'один предмет', 'два предмета', '', '', 'пять предметов'][s.n] + ' — сколько на карточке. Потом нажми на галочку.');
      const home = pile.map(d => posOf(d));
      pile.forEach((d, i) => clickable(d, () => {
        const j = inTray.indexOf(d);
        if (j >= 0) { inTray.splice(j, 1); moveTo(d, home[i].x, home[i].y, { dur: 300 }).catch(() => { }); sz(d, 125); }
        else { inTray.push(d); sz(d, 105); Snd.play('pop'); }
        relayout();
      }));
      await tapOnce([doneBtn]);
      doneBtn.remove();
      let cnt = 'self';
      if (inTray.length !== s.n) {
        cnt = 'help';
        await ask('Давай посчитаем вместе.');
        await act(async () => {
          while (inTray.length > s.n) { const d = inTray.pop(); const i = pile.indexOf(d); sz(d, 125); await moveTo(d, home[i].x, home[i].y, { dur: 300 }); }
          for (const d of pile) { if (inTray.length >= s.n) break; if (!inTray.includes(d)) { inTray.push(d); sz(d, 105); relayout(); await sleep(260); } }
        });
      }
      const words = ['Один', 'Два', 'Три', 'Четыре', 'Пять'];
      for (let i = 0; i < inTray.length; i++) { pulse(inTray[i]).catch(() => { }); await G.sleep(320); }
      P.cnt[s.id] = cnt; G.save(); G.updatePanel();
      await ask('Расскажи, что ты собрал.');
      const k = await waitConfirm();
      await act(async () => { await G.fox.approach(1160, 680, 280); G.fox.setArm(-60); await sleep(200); for (const d of pile) if (!inTray.includes(d)) d.remove(); tray.remove(); inTray.forEach(d => d.remove()); P.party.glade[s.obj] = s.n; G.save(); sparkle(600, 900, 16); });
      // перерисовать поляну с новым набором
      document.querySelectorAll('.party-deco,.ptable,#world .mini').forEach(e => e.remove());
      LOC.partyLayer();
      await success(k);
    }
  };
  M.countName = {
    expressive: true,
    async stim(s) {
      LOC.partyLayer(); fox(230, 1035);
      const items = [];
      const sz = s.obj === 'gift' ? 125 : s.obj === 'pie_whole' ? 150 : 118;
      const tray = makeItem('tray', { x: 560, y: 1020, w: Math.max(380, s.n * (sz + 8) + 140), h: 260, z: 20, id: 'tray' });
      for (let i = 0; i < s.n; i++) items.push(makeItem(s.obj, { x: 560 + (i - (s.n - 1) / 2) * (sz + 8), y: 970, w: sz, z: 22 + i, opts: s.obj === 'gift' || s.obj === 'candy' ? { c: ['#E34B6B', '#3D73D6', '#4DAA4A', '#F5A445', '#9C6BCB'][i % 5] } : {} }));
      await preface();
      await ask(s.say);
      const k = await waitConfirm();
      await act(async () => {
        await G.fox.approach(560, 1000, 240); G.fox.setArm(-50); await sleep(200);
        const tx = s.obj === 'gift' ? 620 : 1180, ty = s.obj === 'gift' ? 1060 : 745;
        await G.fox.walkTo(tx - 260, 1035);
        await Promise.all([moveTo(tray, tx, ty + 40, { dur: 600, arc: 50 }), ...items.map((d, i) => moveTo(d, tx + (i - (s.n - 1) / 2) * (sz + 8), ty, { dur: 600, arc: 50 }))]);
        P.party.table[s.obj === 'pie_whole' ? 'pie_whole' : s.obj] = s.n; G.save(); sparkle(tx, ty - 60, 14); G.fox.rest();
      });
      await success(k);
    }
  };
  M.partyTalk = {
    expressive: true,
    async stim(s) {
      LOC.partyLayer({ all: true, table: { cup: 5, pie_whole: 2, gift: 1 }, glade: { balloon: 5, flower: 2 } });
      makeItem('basket', { x: 1520, y: 770, w: 170, z: 16 }); L2.group('apple', 2, 1520, 715, 66, 15);
      ['hare', 'fox', 'beaver', 'wolf', 'bear', 'squirrel', 'hedgehog', 'mouse'].forEach((k, i) => makeChar(k, { x: 760 + i * 110, y: 660, h: 230, z: 11 }));
      fox(250, 1035);
      const focus = { cup: [1180, 650], apple: [1520, 700], gift: [560, 1000], pie: [1015, 640], all: [1180, 650] }[s.focus];
      await preface();
      if (focus) await act(async () => { await G.fox.pointAt(focus[0], focus[1]); sparkle(focus[0], focus[1], 6); });
      await ask(s.say);
      const k = await waitConfirm();
      G.fox.rest();
      await success(k);
    }
  };
  const L2 = LOC;
})();
