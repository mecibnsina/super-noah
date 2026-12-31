// Every file the game needs, and the version. The page saves them on the phone (app.js) and sw.js serves them. Change V with every version.
const V = 'noah-0.5', A = 'assets/'
const FILES = ['./', 'index.html', 'style.css', 'puzzle.js', 'numbers.js', 'surahs.js', 'quran.js', 'app.js', 'files.js', 'manifest.json', A + 'cairo.woff2', A + 'andika.woff2', A + 'amiri.woff2', A + 'icon-180.png', A + 'icon-512.png',
  ...'jungle street sea space farm dino train sky garden party snow build'.split(' ').map(k => `${A}scenes/${k}.webp`),
  ...'apple star car fish duck banana flower rocket strawberry dino lion ball bee cat balloon bus puzzle moon train speaker hero-stand hero-wave hero-cheer'.split(' ').map(k => `${A}pics/${k}.webp`),
  A + 'sounds.json']
