// Short surahs: hear the surah, or repeat each ayah three times. The sound is the family's own: recorded on this phone, or audio files they pick. It never leaves the phone.
// No music, voices or play sounds here. A surah counts as known when a parent says so.
const BASMALA = '001001', key = (s, i) => String(s.n).padStart(3, '0') + String(i + 1).padStart(3, '0'), ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d])
const voice = new Map(), reciter = new Audio(), TIMES = 3                                  // voice: ayah key -> blob URL
const ayatOf = s => [...(s.n === 1 ? [] : [{ k: BASMALA, t: SURAHS[0].v[0], b: 1 }]), ...s.v.map((t, i) => ({ k: key(s, i), t, i }))]
const missing = s => ayatOf(s).filter(a => !voice.has(a.k)).length
async function loadVoice() { const [k, v] = [await db('readonly', s => s.getAllKeys(), 'sound'), await db('readonly', s => s.getAll(), 'sound')]; k.forEach((x, i) => setVoice(x, v[i])) }
function setVoice(k, v) { if (voice.has(k)) URL.revokeObjectURL(voice.get(k)); voice.set(k, URL.createObjectURL(new Blob([v.data], { type: v.type }))) }
const keepVoice = async (k, blob) => { const v = { data: await blob.arrayBuffer(), type: blob.type || 'audio/mpeg' }; await db('readwrite', s => s.put(v, k), 'sound'); setVoice(k, v) }
const quiet = () => { reciter.onended = reciter.onerror = null; reciter.pause() }

function surahsScreen() {
  const known = load('surahs', [])
  const el = scr('qlist', `<div class="bar"><button class="rnd" data-back aria-label="رجوع">${I.back}</button></div><div class="ql">${SURAHS.map(s => `<button data-n="${s.n}" class="${known.includes(s.n) ? 'ok' : ''}"><span class="st">${known.includes(s.n) ? '<img src="assets/pics/star.webp" alt="محفوظة">' : ''}</span><b>${s.name}</b><small>${ar(s.v.length)} آيات</small></button>`).join('')}</div>`, homeScreen)
  el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => surahScreen(SURAHS.find(s => s.n === +b.dataset.n)))
}

function surahScreen(s) {
  const list = ayatOf(s), known = load('surahs', []).includes(s.n), miss = missing(s)
  const el = scr('sura', `<div class="bar"><button class="rnd" data-back aria-label="رجوع">${I.back}</button><h2>${s.name}</h2><span style="width:46px"></span></div>
<div class="page">${list.map((a, j) => `<button class="ay ${a.b ? 'bas' : ''}" data-j="${j}">${a.t}${a.b ? '' : ` <span class="no">\u06dd${ar(a.i + 1)}</span>`}</button>`).join('')}</div>
${miss ? `<p class="need">${miss === list.length ? 'السورة دي لسه محتاجة صوت.' : `ناقص صوت ${ar(miss)} من ${ar(list.length)}.`} <button data-add>ضيفوا الصوت</button></p>` : ''}
<div class="turnline" aria-live="polite"></div>
<div class="two"><button class="big" data-hear>${I.ear}اسمع</button><button class="big" data-rep>${I.rep}ردّد ورايا</button></div>
<div class="pr"><button class="par" data-know><span class="hold"></span>${known ? 'للأهل: دوس مطوّل لو نسيها' : 'للأهل: دوس مطوّل لو حفظها'}</button><button class="par" data-add>صوت السورة</button></div>`, surahsScreen)
  const line = el.querySelector('.turnline'), rows = [...el.querySelectorAll('.ay')]; let mode = null, at = 0, run = 0
  const light = (j, c) => rows.forEach((r, i) => { r.classList.toggle('on', i === j); r.classList.toggle('your', i === j && c === 'your') })
  const face = () => { el.querySelector('[data-hear]').classList.toggle('live', mode === 'hear'); el.querySelector('[data-rep]').classList.toggle('live', mode === 'rep') }
  function stop() { run++; quiet(); mode = null; line.textContent = ''; light(-1); face() }
  function sound(j, then) { const r = run; quiet(); if (!voice.has(list[j].k)) return then(0); reciter.src = voice.get(list[j].k); reciter.onended = () => r === run && then(reciter.duration || 3); reciter.onerror = () => r === run && then(0); reciter.play().catch(() => { if (r === run) stop() }) }
  function hear(j) { if (j >= list.length) return stop(); at = j; light(j); rows[j].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); sound(j, d => d ? hear(j + 1) : hear(j + 1)) }
  // plays the ayah, then leaves him enough quiet time to say it, three times, then the next ayah
  function repeat(j, k = 1) {
    if (j >= list.length) return stop(); if (!voice.has(list[j].k)) return repeat(j + 1); at = j; light(j); rows[j].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); line.textContent = `اسمع ${ar(k)} من ${ar(TIMES)}`
    const r = run; sound(j, d => { if (!d) return repeat(j + 1); light(j, 'your'); line.textContent = 'دورك يا نوح'; setTimeout(() => r === run && live === scrId && (k < TIMES ? repeat(j, k + 1) : repeat(j + 1)), Math.max(2500, d * 1500 + 800)) })
  }
  const scrId = live, start = (m, f) => { const again = mode === m; stop(); if (again || miss === list.length) return; mode = m; face(); f() }
  el.querySelector('[data-hear]').onclick = () => start('hear', () => hear(0)); el.querySelector('[data-rep]').onclick = () => start('rep', () => repeat(0))
  rows.forEach((r, j) => r.onclick = () => { const m = mode === 'rep' ? 'rep' : 'one'; stop(); if (!voice.has(list[j].k)) return; if (m === 'rep') { mode = 'rep'; face(); repeat(j) } else { light(j); sound(j, stop) } })
  el.querySelectorAll('[data-add]').forEach(b => b.onclick = () => voiceScreen(s))
  hold(el.querySelector('[data-know]'), () => { const l = load('surahs', []); save('surahs', known ? l.filter(n => n !== s.n) : [...l, s.n]); surahsScreen() })
}

/** For parents: one row for each ayah, to record it, hear it, or bring files named like 112001.mp3 (surah 112, ayah 1). */
function voiceScreen(s, msg = '') {
  const el = scr('pp vs', `<div class="bar"><h2>صوت ${s.name}</h2><button class="rnd" data-back style="background:var(--pale)" aria-label="رجوع">${I.back}</button></div><div class="in">
<p>سجّلوا كل آية بصوت حد قراءته سليمة، في مكان هادي. التسجيل بيفضل على الموبايل ده بس.</p><p class="msg" role="status">${msg}</p>
${ayatOf(s).map(a => `<div class="vr"><div class="q">${a.t}</div><div class="vb"><button data-rec="${a.k}">${voice.has(a.k) ? 'سجّل تاني' : 'سجّل'}</button><button data-play="${a.k}" ${voice.has(a.k) ? '' : 'disabled'}>اسمع</button></div></div>`).join('')}
<h3>عندكم ملفات تلاوة؟</h3><p>اختاروا ملفات اسمها رقم السورة والآية، زي <span class="num">112001.mp3</span>. ينفع تختاروا كل السور مرة واحدة.</p><button class="wide" data-files>اختار ملفات</button></div>`, () => surahScreen(s))
  const m = el.querySelector('.msg'), top = () => el.querySelector('.in').scrollTop, again = t => { const y = top(); voiceScreen(s, t); document.querySelector('.vs .in').scrollTop = y }, id = live; let rec = null
  el.querySelector('[data-back]').onclick = () => { if (rec) { rec.drop = true; rec.stop() } surahScreen(s) }
  el.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { quiet(); reciter.src = voice.get(b.dataset.play); reciter.play().catch(() => { m.textContent = 'التسجيل ده ما اشتغلش، سجّله تاني.' }) })
  el.querySelectorAll('[data-rec]').forEach(b => b.onclick = async () => {
    if (rec) { if (rec.btn === b) rec.stop(); return }
    quiet(); if (!navigator.mediaDevices || !self.MediaRecorder) { m.textContent = 'التسجيل مش متاح هنا. افتحوا اللعبة من Safari أو من الأيقونة.'; return }
    let st; try { rec = { btn: b, stop() { } }; st = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { rec = null; m.textContent = 'الميكروفون مقفول. اسمحوا بيه لما الموبايل يسأل.'; return }
    if (id !== live) { st.getTracks().forEach(t => t.stop()); return }
    const parts = [], r = new MediaRecorder(st); rec = r; r.btn = b; b.textContent = '■ وقّف'; b.classList.add('live'); r.ondataavailable = e => e.data.size && parts.push(e.data)
    r.onstop = async () => { st.getTracks().forEach(t => t.stop()); clearTimeout(cap); rec = null; if (r.drop || id !== live) return; try { const bl = new Blob(parts, { type: r.mimeType || 'audio/mp4' }); if (bl.size < 400) throw 0; await keepVoice(b.dataset.rec, bl); if (id === live) again('اتسجلت. اسمعوها قبل ما تكمّلوا.') } catch { if (id === live) again('التسجيل ما اتحفظش، جرّبوا تاني.') } }
    const cap = setTimeout(() => r.state === 'recording' && r.stop(), 40e3); r.start()
  })
  el.querySelector('[data-files]').onclick = () => { const f = document.createElement('input'); f.type = 'file'; f.multiple = true; f.accept = 'audio/*,.mp3,.m4a'; f.style.display = 'none'; document.body.append(f)
    f.onchange = async () => { const ok = new Set(SURAHS.flatMap(x => ayatOf(x).map(a => a.k))); let n = 0, bad = 0; for (const x of f.files) { const k = (x.name.match(/^(\d{6})\D/) || [])[1]; if (ok.has(k)) try { await keepVoice(k, x); n++ } catch { bad++ } else bad++ } f.remove(); if (id === live) again(`اتضاف ${ar(n)} ملف.${bad ? ` و${ar(bad)} ما اتضافوش: الاسم مش زي 112001.mp3 أو السورة مش هنا.` : ''}`) }; f.click() }
}
