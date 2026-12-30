// Puzzle: rows of interlocking pieces. ROWS says how many pieces each row has, so 10 and 18 work without thin pieces.
const ROWS = { 10: [3, 4, 3], 12: [3, 3, 3, 3], 15: [3, 3, 3, 3, 3], 16: [4, 4, 4, 4], 18: [3, 4, 4, 4, 3], 20: [4, 4, 4, 4, 4] }, SIZES = Object.keys(ROWS).map(Number)
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const shuffle = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }

/** One edge from a to b. d = 0 is straight; otherwise a round knob of size t, pushed to the d side (+1 = down or right). The curve is the same from both ends, so neighbours match. */
function edge(c, ax, ay, bx, by, d, t) {
  if (d) {
    const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, mx = (ax + bx) / 2, my = (ay + by) / 2, nx = uy ? d : 0, ny = ux ? d : 0
    const P = (u, v) => [mx + ux * u * t + nx * v * t, my + uy * u * t + ny * v * t]
    c.lineTo(...P(-.42, 0)); c.bezierCurveTo(...P(-.2, .25), ...P(-.75, .4), ...P(-.6, .78)); c.bezierCurveTo(...P(-.42, 1.14), ...P(.42, 1.14), ...P(.6, .78)); c.bezierCurveTo(...P(.75, .4), ...P(.2, .25), ...P(.42, 0))
  }
  c.lineTo(bx, by)
}
/** Cuts a W x H board. Each piece: its box, and draw(ctx) that traces its outline in board coordinates. */
function cut(n, W, H, seed) {
  const r = rng(seed), rows = ROWS[n], h = H / rows.length, sign = () => r() < .5 ? 1 : -1, t = .235 * Math.min(h, W / Math.max(...rows))
  const at = rows.map(k => Array.from({ length: k + 1 }, (_, i) => W * i / k))
  const across = rows.slice(1).map((_, i) => { const x = [...new Set([...at[i], ...at[i + 1]].map(v => Math.round(v * 100) / 100))].sort((a, b) => a - b); return x.slice(1).map((b, j) => ({ a: x[j], b, d: b - x[j] > W * .13 ? sign() : 0 })) })
  const down = rows.map(k => Array.from({ length: k - 1 }, sign)), out = []
  rows.forEach((k, i) => { for (let j = 0; j < k; j++) {
    const x0 = at[i][j], x1 = at[i][j + 1], y0 = i * h, y1 = y0 + h, inside = l => (l || []).filter(s => s.a > x0 - 1 && s.b < x1 + 1), top = inside(across[i - 1]), bot = inside(across[i]).reverse()
    out.push({ i: out.length, x: x0, y: y0, w: x1 - x0, h, pad: Math.ceil(t * 1.12) + 2, draw(c) {
      c.beginPath(); c.moveTo(x0, y0)
      top.length ? top.forEach(s => edge(c, s.a, y0, s.b, y0, s.d, t)) : c.lineTo(x1, y0)
      edge(c, x1, y0, x1, y1, down[i][j] || 0, t)
      bot.length ? bot.forEach(s => edge(c, s.b, y1, s.a, y1, s.d, t)) : c.lineTo(x0, y1)
      edge(c, x0, y1, x0, y0, down[i][j - 1] || 0, t); c.closePath()
    } })
  } })
  return out
}

function puzzleScreen(pic, n) {
  const el = scr('puz', `<div class="bar"><button class="rnd" data-back aria-label="رجوع">${I.back}</button><div class="count num" aria-live="polite"></div><button class="rnd" data-look aria-label="شوف الصورة">${I.eye}</button></div><div class="stage"></div>`)
  const st = el.querySelector('.stage'), label = el.querySelector('.count'), old = load('pz', null), same = old && old.id === pic.id && old.n === n && old.placed.length < n
  const seed = same ? old.seed : Math.floor(Math.random() * 1e9), placed = new Set(same ? old.placed : [])
  const vw = el.clientWidth, vh = el.clientHeight, top = 56, rowsN = ROWS[n].length
  // The board is as wide as the screen allows, and always leaves room under it for one row of pieces.
  let W = vw - 20, H = W * 13 / 12; const hMax = (vh - top - 26) / (1 + .92 / rowsN + .07); if (H > hMax) { H = hMax; W = H * 12 / 13 }
  const bx = (vw - W) / 2, by = top + 4, pieces = cut(n, W, H, seed), dpr = Math.min(3, window.devicePixelRatio || 1)
  const board = document.createElement('div'); board.className = 'board'; board.style.cssText = `left:${bx}px;top:${by}px;width:${W}px;height:${H}px`
  const g = document.createElement('canvas'); g.width = W * dpr; g.height = H * dpr; const gc = g.getContext('2d')
  function ghost(glow) { gc.setTransform(dpr, 0, 0, dpr, 0, 0); gc.clearRect(0, 0, W, H); gc.globalAlpha = .2; gc.drawImage(pic.img, 0, 0, W, H); gc.globalAlpha = 1; gc.strokeStyle = '#6f86c055'; gc.lineWidth = 1.2; pieces.forEach(p => { p.draw(gc); gc.stroke() }); if (glow) { glow.draw(gc); gc.fillStyle = '#ffd23f99'; gc.fill(); gc.strokeStyle = '#d92b2b'; gc.lineWidth = 4; gc.stroke() } }
  ghost(); board.append(g); st.append(board)
  // tray: as many slots as fit; the other pieces come when a slot is free
  const ty = by + H + 12, th = vh - ty - 4, mw = Math.max(...pieces.map(p => p.w)), ph = pieces[0].h, s = Math.min(.86, th / (ph * 1.16)), cols = Math.max(3, Math.min(4, Math.floor(vw / (mw * s + 16)))), rows = Math.max(1, Math.floor(th / (ph * s * 1.3))), slots = Array(cols * rows).fill(null)
  const slotXY = k => [vw * (k % cols + .5) / cols, ty + th * (Math.floor(k / cols) + .5) / rows], fit = p => Math.min(s, (vw / cols - 6) / (p.w + p.pad * 1.8))
  const queue = shuffle(pieces.filter(p => !placed.has(p.i)), rng(seed + 1)), home = p => [bx + p.x + p.w / 2, by + p.y + p.h / 2]
  const move = (p, x, y, k) => { p.cx = x; p.cy = y; p.el.style.transform = `translate(${x - p.w / 2 - p.pad}px,${y - p.h / 2 - p.pad}px) scale(${k})` }
  function make(p) {
    const c = document.createElement('canvas'), w = p.w + 2 * p.pad, h = p.h + 2 * p.pad; c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px'; c.className = 'pc'; c.dataset.i = p.i
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, (p.pad - p.x) * dpr, (p.pad - p.y) * dpr); p.draw(x); x.save(); x.clip(); x.drawImage(pic.img, 0, 0, W, H); p.draw(x); x.lineWidth = 4; x.strokeStyle = '#ffffff88'; x.stroke(); x.restore(); p.draw(x); x.lineWidth = 1.2; x.strokeStyle = '#2b235c99'; x.stroke()
    p.el = c; st.append(c); return c
  }
  function deal() { slots.forEach((q, k) => { if (!q && queue.length) { const p = queue.shift(); slots[k] = p; p.slot = k; p.miss = 0; make(p); const [x, y] = slotXY(k); move(p, x, y, fit(p)); p.el.addEventListener('pointerdown', e => grab(e, p)) } }) }
  const put = p => { move(p, ...home(p), 1); p.el.classList.add('in'); board.after(p.el) }
  pieces.filter(p => placed.has(p.i)).forEach(p => { make(p); put(p) })
  const say = () => { label.textContent = `${placed.size} / ${n}` }, keep = () => save('pz', { id: pic.id, n, seed, placed: [...placed] })
  let held = null, timer
  function grab(e, p) {
    if (held || placed.has(p.i)) return; e.preventDefault(); held = { p, id: e.pointerId }; try { p.el.setPointerCapture(e.pointerId) } catch { }
    p.el.classList.remove('fly'); p.el.classList.add('up'); sfx('pop'); drag(e)
  }
  const LIFT = Math.min(46, ph * .5)                         // the piece rides above the finger, so the finger does not hide it
  function drag(e) { if (!held || e.pointerId !== held.id) return; const b = st.getBoundingClientRect(); held.fx = e.clientX - b.left; held.fy = e.clientY - b.top; move(held.p, held.fx, held.fy - LIFT, 1) }
  function drop(e) {
    if (!held || e.pointerId !== held.id) return; const { p, fx, fy } = held; held = null; p.el.classList.remove('up'); p.el.classList.add('fly')
    const [hx, hy] = home(p), near = .5 * Math.min(p.w, p.h), ok = e.type === 'pointerup' && (Math.hypot(p.cx - hx, p.cy - hy) < near || Math.hypot(fx - hx, fy - hy) < near)
    if (ok) {
      placed.add(p.i); slots[p.slot] = null; put(p); sfx('right'); keep(); say(); deal()
      if (placed.size === n) done()
    } else {
      const [x, y] = slotXY(p.slot), onBoard = p.cy < by + H; move(p, x, y, fit(p)); if (onBoard) { sfx('back'); if (++p.miss >= 2) { ghost(p); clearTimeout(timer); timer = setTimeout(ghost, 2600) } }
    }
  }
  st.addEventListener('pointermove', drag); st.addEventListener('pointerup', drop); st.addEventListener('pointercancel', drop)
  function done() {
    const w = load('won', {}); (w[n] = w[n] || []).push(pic.id); save('won', w); save('pz', null)
    if (new Set(w[n]).size >= 2 && load('size', 10) === n && n < 20) save('size', SIZES[SIZES.indexOf(n) + 1])       // two different pictures at this size: suggest the next size
    later(() => { const im = new Image(); im.src = pic.img.src; im.alt = ''; board.append(im); st.querySelectorAll('.pc').forEach(c => c.remove()); party(el, () => { const l = [...SCENES], k = l.indexOf(pic.id); const id = l[(k + 1) % l.length]; go(() => puzzleScreen({ id, img: pics[id] }, load('size', 10))) }, pickScreen) }, 500)
  }
  el.querySelector('[data-look]').onclick = () => { if (el.querySelector('.peek')) return; const im = new Image(); im.src = pic.img.src; im.className = 'peek'; im.style.zIndex = 8; const b = board.cloneNode(false); b.append(im); b.style.zIndex = 8; st.append(b); setTimeout(() => b.remove(), 2500) }
  say(); deal(); keep()
}

function pickScreen() {
  const size = load('size', 10), won = load('won', {}), cur = load('pz', null), photos = [...mine.values()]
  const card = (id, src) => `<button data-id="${id}" aria-label="بازل ${id}"><img class="p" src="${src}" alt="">${(won[size] || []).includes(id) ? '<img class="s" src="assets/pics/star.webp" alt="">' : ''}${cur && cur.id === id && cur.n === size && cur.placed.length ? `<span class="go num">${cur.placed.length} / ${size}</span>` : ''}</button>`
  const el = scr('pick', `<div class="bar"><button class="rnd" data-back aria-label="رجوع">${I.back}</button></div><div class="sizes">${SIZES.map(n => `<button class="num ${n === size ? 'on' : ''}" data-n="${n}" aria-label="${n} قطعة">${n}</button>`).join('')}</div><div class="grid"><button class="add" aria-label="صورة من الموبايل">${I.photo}صورة من الموبايل</button>${photos.map(p => card(p.id, p.img.src)).join('')}${SCENES.map(k => card(k, pics[k].src)).join('')}</div>`, homeScreen)
  el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const y = el.querySelector('.grid').scrollTop; save('size', +b.dataset.n); play('n' + b.dataset.n); pickScreen(); document.querySelector('.grid').scrollTop = y })
  el.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { const id = b.dataset.id; go(() => puzzleScreen({ id, img: mine.has(id) ? mine.get(id).img : pics[id] }, size)) })
  el.querySelector('.add').onclick = () => addPhoto(id => puzzleScreen(mine.get(id), size))
}
