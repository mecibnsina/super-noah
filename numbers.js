// Counting in English. DONE = the last number Noah knows; it starts at 12, and the next one opens when he gets 4 of 6 questions right first time.
const COL = ['#1f4fd1', '#d92b2b'], THINGS = ['apple', 'star', 'car', 'fish', 'duck', 'banana', 'flower', 'rocket', 'strawberry', 'dino', 'lion', 'ball', 'bee', 'cat', 'balloon', 'bus']
const known = () => load('done', 12), pickOne = a => a[Math.floor(Math.random() * a.length)]

function pathScreen() {
  const d = known(), now = Math.min(20, d + 1)
  const el = scr('path', `<div class="bar"><button class="rnd" data-back aria-label="رجوع">${I.back}</button></div><div class="g">${Array.from({ length: 20 }, (_, i) => i + 1).map(n => `<button class="num ${n > now ? 'lock' : ''} ${n === now && d < 20 ? 'now' : ''}" style="--c:${COL[(n + Math.floor((n - 1) / 4)) % 2]}" data-n="${n}">${n}${n === now && d < 20 ? '<img src="assets/pics/hero-wave.webp" alt="">' : ''}</button>`).join('')}</div>`, homeScreen)
  el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const n = +b.dataset.n; n > now ? sfx('back') : go(() => countGame(n)) })
}

function countGame(n) {
  const thing = THINGS[n % THINGS.length], dots = k => `<div class="dots">${Array.from({ length: 7 }, (_, i) => `<i class="${i < k ? 'y' : ''}"></i>`).join('')}</div>`
  const bar = (k, ear) => `<div class="bar"><button class="rnd" data-back aria-label="رجوع">${I.back}</button>${dots(k)}${ear ? '<button class="rnd" data-ear aria-label="اسمع تاني"><img src="assets/pics/speaker.webp" alt=""></button>' : '<span style="width:46px"></span>'}</div>`
  let first = 0
  // 1: touch the things one by one. Every ten sits in its own frame, so 13 looks like ten and three.
  function touch() {
    const frame = (a, size) => `<div class="frame">${Array.from({ length: size }, (_, i) => i < a ? `<button aria-label="${thing}"><img src="assets/pics/${thing}.webp" alt=""></button>` : '<i></i>').join('')}</div>`
    const el = scr('game', `${bar(0)}<div class="tot num" aria-live="polite"></div>${frame(Math.min(10, n), n > 5 ? 10 : 5)}${n > 10 ? frame(n - 10, n > 15 ? 10 : 5) : ''}`, pathScreen); let k = 0; const tot = el.querySelector('.tot')
    n > known() ? play('new', 'n' + n, 'count') : play('count')
    el.querySelectorAll('.frame button').forEach(b => b.onclick = () => { if (b.className) return; b.className = 't'; k++; b.insertAdjacentHTML('beforeend', `<b class="num">${k}</b>`); tot.textContent = k; sfx('pop')
      if (k < n) play('n' + k); else { play('all' + n); later(() => ask(0), 3400) } })
  }
  const others = shuffle(Array.from({ length: Math.max(3, n - 1) }, (_, i) => i + 1).filter(x => x !== n && x > n - 8 && x > 1)), Q = [['find', n], ['find', others[0]], ['find', n], ['next', Math.max(2, n)], ['next', others[1] || others[0]], ['next', Math.max(2, n)]]
  function ask(i) {
    if (i === Q.length) return finish()
    const [kind, x] = Q[i], near = shuffle([x - 3, x - 2, x - 1, x + 1, x + 2, x + 10, x - 10].filter(v => v > 0 && v <= Math.max(4, Math.min(20, n + 1)))).slice(0, 2), c = shuffle([x, ...near]), before = [x - 3, x - 2, x - 1].filter(v => v > 0)
    const voice = () => kind === 'find' ? play('find' + x) : play(...before.map(v => 'n' + v), 'next')
    const el = scr('game ' + (kind === 'find' ? 'b' : 'c'), `${bar(i + 1, 1)}<div class="mid">${kind === 'find' ? '<img src="assets/pics/hero-wave.webp" alt=""><button class="ear" data-ear aria-label="اسمع تاني"><img src="assets/pics/speaker.webp" alt=""></button>' : `<div class="train"><img src="assets/pics/train.webp" alt="">${before.map((v, j) => `<div class="w num" style="--c:${COL[v % 2]}">${v}</div>`).join('')}<div class="w q num">?</div></div>`}</div><div class="three">${c.map(v => `<button class="tile num" data-v="${v}">${v}</button>`).join('')}</div>`, pathScreen)
    let miss = 0, over = false; voice(); el.querySelectorAll('[data-ear]').forEach(b => b.onclick = voice)
    el.querySelectorAll('.tile').forEach(b => b.onclick = () => { if (over) return
      if (+b.dataset.v === x) { over = true; if (!miss) first++; b.classList.add('ok'); const q = el.querySelector('.q'); if (q) { q.textContent = x; q.classList.add('f') } sfx('right'); play('n' + x, pickOne(['yes', 'good', 'great'])); later(() => ask(i + 1), 2600) }
      else { miss++; b.classList.add('no'); sfx('back'); play('again', ...(kind === 'find' ? ['find' + x] : [])) } })
  }
  function finish() {
    const pass = first >= 4, opened = pass && n === known() + 1; if (opened) save('done', n)
    const log = load('nums', {}); log[n] = first; save('nums', log)
    const el = scr('game b', `${bar(7)}<div class="tot num" style="height:auto;font-size:min(54vw,230px);line-height:1.2">${n}</div>`, pathScreen)
    party(el, () => pass && n < 20 && n < known() + 1 ? go(() => countGame(n + 1)) : go(() => countGame(n)), pathScreen)
  }
  touch()
}
