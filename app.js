const $ = document.getElementById('app'), SCENES = ['jungle', 'street', 'sea', 'space', 'farm', 'dino', 'train', 'sky', 'garden', 'party', 'snow', 'build']
const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const I = { back: ic('<path d="M14 5l-7 7 7 7M7 12h11"/>'), next: ic('<path d="M10 5l7 7-7 7M17 12H5"/>'), list: ic('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>'), eye: ic('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'), ear: ic('<path d="M11 5L6 9H3v6h3l5 4zM15 9a4 4 0 010 6M18 6a8 8 0 010 12"/>'), rep: ic('<path d="M4 11V9a3 3 0 013-3h12M16 3l3 3-3 3M20 13v2a3 3 0 01-3 3H5M8 21l-3-3 3-3"/>'), photo: ic('<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>') }
const mem = {}, load = (k, d) => { try { const v = localStorage.getItem('noah.' + k); return v === null ? (k in mem ? mem[k] : d) : JSON.parse(v) } catch { return k in mem ? mem[k] : d } }
const save = (k, v) => { mem[k] = v; try { localStorage.setItem('noah.' + k, JSON.stringify(v)) } catch { } }

// ---- sound: two <audio> players, because these play even when the iPhone's side switch is on silent ----
const src = {}, talk = new Audio(), fx = new Audio(); let line = [], live = 0
const sfx = n => { if (!src['s' + n]) return; fx.src = src['s' + n]; fx.volume = .6; fx.play().catch(() => { }) }
function play(...names) { line = names; next() }
function next() { const n = line.shift(); if (!n) return; talk.src = src[n]; talk.play().catch(() => { }) }
talk.onended = next
const hush = () => { line = []; talk.pause() }
let woke = false; addEventListener('pointerup', () => { if (woke) return; woke = true; for (const a of [talk, fx]) if (!a.src) { a.src = src.spop; a.volume = a === talk ? 0.01 : .6; a.play().then(() => { talk.volume = 1 }).catch(() => { talk.volume = 1 }) } }, true)

// ---- screens ----
const later = (f, ms) => { const s = live; setTimeout(() => s === live && f(), ms) }          // dropped if the screen has changed
let backTo = null
function scr(cls, html, back) { live++; hush(); quiet(); backTo = back || pickScreen; $.innerHTML = `<section class="scr ${cls}">${html}</section>`; const el = $.firstChild; el.querySelectorAll('[data-back]').forEach(b => b.onclick = () => go(backTo)); return el }
function party(el, onNext, onList) {
  sfx('win'); setTimeout(() => play('win'), 700)
  for (let i = 0; i < 46; i++) { const c = document.createElement('i'); c.className = 'cf'; c.style.cssText = `left:${Math.random() * 100}%;background:${['#d92b2b', '#1f4fd1', '#ffffff', '#ffd23f', '#d92b2b'][i % 5]};animation-duration:${2 + Math.random() * 2}s;animation-delay:${Math.random() * .8}s`; el.append(c) }
  const d = document.createElement('div'); d.className = 'scr end'; d.innerHTML = `<img class="hero" src="assets/pics/hero-cheer.webp" alt=""><div class="r"><button data-l aria-label="القايمة">${I.list}</button><button class="n" data-n aria-label="اللي بعده">${I.next}</button></div>`
  setTimeout(() => { el.append(d); d.querySelector('[data-l]').onclick = () => go(onList); d.querySelector('[data-n]').onclick = onNext }, 1300)
}

// ---- play time: after the limit Noah finishes what he is in, then rests for 30 minutes ----
const REST = 30 * 60e3
setInterval(() => { if (document.hidden || !document.querySelector('.puz,.game,.pick,.path')) return; const t = load('time', { used: 0, last: 0 }), now = Date.now(); save('time', { used: now - t.last > REST ? 5e3 : t.used + 5e3, last: now }) }, 5e3)
const tired = () => { const l = load('limit', 10), t = load('time', { used: 0, last: 0 }); return l > 0 && t.used >= l * 60e3 && Date.now() - t.last < REST }
const go = f => tired() ? restScreen() : f()
function hold(b, f) { let t; b.addEventListener('pointerdown', () => { b.classList.add('holding'); t = setTimeout(() => { b.classList.remove('holding'); f() }, 2000) }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, () => { clearTimeout(t); b.classList.remove('holding') }) }
function restScreen() {
  const el = scr('rest', `<img class="m" src="assets/pics/moon.webp" alt=""><h2>وقت الراحة يا بطل</h2><img class="h" src="assets/pics/hero-stand.webp" alt=""><button class="par"><span class="hold"></span>للأهل: دوس مطوّل عشان يكمّل</button>`)
  play('bye'); hold(el.querySelector('.par'), () => { save('time', { used: 0, last: 0 }); homeScreen() })
}

// ---- saving the game on the phone, with a line on the home screen that says how far it is, or why it cannot ----
let note = ['', false]
function tell(t, retry) { note = [t, !!retry]; const o = document.getElementById('off'); if (o) { o.textContent = t; o.disabled = !retry } }
const wait = (p, ms, why) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(why)), ms))])
async function keep() {
  if (self.top !== self) return tell('النسخة دي محتاجة نت')
  if (!('serviceWorker' in navigator) || !('caches' in self)) return tell('عشان تشتغل من غير نت، افتحها من Safari العادي، مش الخاص')
  // iPhone keeps the Home Screen game's storage apart from Safari's, so a copy saved in Safari never reaches the icon
  if (navigator.standalone === false) return tell('ضيفها على الشاشة الرئيسية وافتحها من هناك')
  let step = 'sw'
  try {
    await wait(navigator.serviceWorker.register('sw.js?v=' + V, { updateViaCache: 'none' }), 20e3, 'timeout'); step = 'cache'
    const c = await caches.open(V), left = []; for (const f of FILES) if (!await c.match(f)) left.push(f)
    let n = FILES.length - left.length; const show = () => tell(`بتتحفظ على الموبايل: ${Math.floor(n / FILES.length * 100)}٪`)
    if (left.length) { show(); const one = async () => { for (let f; f = left.shift();) { step = f; for (let i = 0; ; i++) try { const r = await fetch(f, { cache: 'reload' }); if (!r.ok) throw new Error(r.status); await c.put(f, r); break } catch (e) { if (i === 2) throw e } n++; show() } }; await Promise.all([one(), one(), one()]) }
    step = 'ready'; await wait((async () => { while (!((await navigator.serviceWorker.getRegistration())?.active?.scriptURL || '').endsWith(V) || !navigator.serviceWorker.controller) await new Promise(r => setTimeout(r, 200)) })(), 20e3, 'timeout')
    for (const k of await caches.keys()) if (k.startsWith('noah-') && k !== V) await caches.delete(k)
    tell('✓ جاهزة من غير نت')
  } catch (e) { tell(navigator.onLine === false ? 'مفيش نت، والحفظ لسه ما كملش' : `الحفظ ما كملش، دوس هنا يعيد (${step}: ${String(e.message || e).slice(0, 40)})`, true) }
}
function homeScreen() {
  const el = scr('home', `<svg class="sky" viewBox="0 0 414 736" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="414" height="736" fill="#1f4fd1"/><circle cx="207" cy="315" r="190" fill="#3f6df0"/><circle cx="207" cy="315" r="145" fill="#ffd23f"/>${[[40, 90], [370, 120], [60, 230], [350, 240], [385, 40], [25, 160], [330, 70], [90, 130]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${2 + i % 3}" fill="#fff"/>`).join('')}<path d="M0 480h40v-60h50v40h34v-90h52v70h40v-40h48v60h34v-100h46v80h30v-40h40V736H0z" fill="#14307f"/>${Array.from({ length: 22 }, (_, i) => `<rect x="${12 + i * 97 % 390}" y="${470 + i * 31 % 90}" width="9" height="12" rx="2" fill="#ffd23f" opacity=".75"/>`).join('')}<path d="M0 560Q207 500 414 560V736H0z" fill="#b01f24"/></svg>
<h1>سوبر نوح</h1><button id="off" ${note[1] ? '' : 'disabled'}>${note[0]}</button><div class="hero"><img src="assets/pics/hero-cheer.webp" alt=""></div><div class="two"><button class="big" data-p><img src="assets/pics/puzzle.webp" alt="">بازل</button><button class="big" data-c><span class="num">123</span>أرقام</button></div><button class="quran" data-q>القرآن</button><button class="par"><span class="hold"></span>للأهل: دوس مطوّل</button>`)
  el.querySelector('#off').onclick = keep; el.querySelector('[data-q]').onclick = surahsScreen; el.querySelector('[data-p]').onclick = () => go(pickScreen); el.querySelector('[data-c]').onclick = () => go(pathScreen); hold(el.querySelector('.par'), parentsScreen)
}

function parentsScreen() {
  const won = load('won', {}), limit = load('limit', 10), d = known(), nums = load('nums', {})
  const el = scr('pp', `<div class="bar"><h2>للأهل</h2><button class="rnd" data-back style="background:var(--pale)" aria-label="رجوع">${I.back}</button></div><div class="in">
<h3>البازل اللي خلّصه</h3><div class="lv">${SIZES.map(n => `<div><div class="num">${n}</div><small>${(won[n] || []).length} مرة</small></div>`).join('')}</div>
<h3>بيعدّ لحد كام؟</h3><p>التطبيق بيبدأ معاه من الرقم اللي بعده.${nums[Math.min(20, d + 1)] !== undefined && d < 20 ? ` آخر مرة في رقم ${d + 1} جاوب ${nums[d + 1]} من 6 من أول مرة، ومحتاج 4.` : ''}</p><div class="step"><button data-d="1" aria-label="زوّد">+</button><span class="num">${d}</span><button data-d="-1" aria-label="قلّل">−</button></div>
<h3>مدة اللعب</h3><p>لما الوقت يخلص، يكمّل اللي في إيده وبعدين التطبيق يرتاح نص ساعة.</p><div class="seg">${[[10, '10 دقايق'], [15, '15'], [20, '20'], [0, 'مفتوح']].map(([m, t]) => `<button data-m="${m}" class="${m === limit ? 'on' : ''}">${t}</button>`).join('')}</div>
<h3>صور البازل بتاعتكم</h3><p>${mine.size ? 'الصور محفوظة على الموبايل ده بس.' : 'لسه مفيش صور. ضيفوها من شاشة البازل، وبتتحفظ على الموبايل ده بس.'}</p><div class="phs">${[...mine.values()].map(p => `<div><img src="${p.img.src}" alt=""><button data-x="${p.id}">امسح</button></div>`).join('')}</div><p style="margin-top:28px;font-size:13px;color:#666">نسخة 0.5. نص القرآن: quran-json (CC BY 4.0). الرسومات: Twemoji (CC BY 4.0) وشخصية «سوبر نوح» من عندنا.</p></div>`, homeScreen)
  const again = () => { const y = el.querySelector('.in').scrollTop; parentsScreen(); document.querySelector('.pp .in').scrollTop = y }
  el.querySelector('[data-back]').onclick = homeScreen
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { save('done', Math.max(0, Math.min(20, d + +b.dataset.d))); again() })
  el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { save('limit', +b.dataset.m); again() })
  el.querySelectorAll('[data-x]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'متأكد؟'; return } mine.delete(b.dataset.x); await db('readwrite', s => s.delete(b.dataset.x)).catch(() => { }); again() })
}

// ---- photos from the phone: cut to the board's shape and kept in this browser only ----
const pics = {}, mine = new Map()
const db = (mode, f, store = 'photos') => new Promise((ok, no) => { const o = indexedDB.open('noah', 2); o.onupgradeneeded = () => { for (const n of ['photos', 'sound']) if (!o.result.objectStoreNames.contains(n)) o.result.createObjectStore(n) }; o.onerror = () => no(o.error); o.onsuccess = () => { const t = o.result.transaction(store, mode), q = f(t.objectStore(store)); t.oncomplete = () => { ok(q.result); o.result.close() }; t.onerror = () => no(t.error) } })
const picture = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u })
function addPhoto(then) {
  const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.style.display = 'none'; document.body.append(f)
  f.onchange = async () => { const file = f.files[0]; f.remove(); if (!file) return
    try {
      const u = URL.createObjectURL(file), i = await picture(u), c = document.createElement('canvas'); c.width = 1080; c.height = 1170; const k = Math.max(1080 / i.width, 1170 / i.height), w = i.width * k, h = i.height * k
      c.getContext('2d').drawImage(i, (1080 - w) / 2, (1170 - h) / 3, w, h); URL.revokeObjectURL(u)
      const data = c.toDataURL('image/jpeg', .86), id = 'me' + Date.now(); mine.set(id, { id, img: await picture(data) }); await db('readwrite', s => s.put(data, id)).catch(() => { }); then(id)
    } catch { const a = document.querySelector('.add'); if (a) a.lastChild.textContent = 'الصورة ما فتحتش، جرّب غيرها' } }
  f.click()
}

for (const e of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(e, x => x.preventDefault())
document.addEventListener('touchmove', e => { if (!e.target.closest('.grid,.pp .in,.ql,.page')) e.preventDefault() }, { passive: false })
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); quiet() } })
;(async () => {
  $.innerHTML = '<section class="scr rest" style="background:var(--violet)"><img class="h" src="assets/pics/hero-stand.webp" alt=""><h2 id="pct" class="num">0</h2></section>'
  let n = 0; const all = SCENES.length + 4, tick = () => { const p = document.getElementById('pct'); if (p) p.textContent = Math.round(++n / all * 100) }
  const sounds = async () => { const s = await (await fetch('assets/sounds.json')).json(); for (const k in s) src[k] = URL.createObjectURL(new Blob([Uint8Array.from(atob(s[k]), c => c.charCodeAt(0))], { type: 'audio/mpeg' })); for (let i = 0; i < 4; i++) tick() }
  await Promise.all([...SCENES.map(async k => { pics[k] = await picture(`assets/scenes/${k}.webp`); tick() }), sounds().catch(() => { })])
  try { const [ids, v] = [await db('readonly', s => s.getAllKeys()), await db('readonly', s => s.getAll())]; for (let i = 0; i < ids.length; i++) mine.set(ids[i], { id: ids[i], img: await picture(v[i]) }) } catch { }
  try { await loadVoice() } catch { }
  homeScreen()
  keep()
})()
