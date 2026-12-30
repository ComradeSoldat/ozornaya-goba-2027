(() => {
const $ = id => document.getElementById(id), S = window.SCENES;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const framed = (() => { try { return window.top !== window; } catch { return true; } })();
const src = i => `img/${String(i + 1).padStart(3, '0')}.webp`;
let deck = [], cur = null, next = null, busy = false, sound = true, ac;
const used = S.map(() => []);

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pickText(i) {
  if (used[i].length === S[i][1].length) used[i] = [];
  const free = S[i][1].map((_, n) => n).filter(n => !used[i].includes(n));
  const n = free[Math.random() * free.length | 0]; used[i].push(n); return n;
}
function load(i) { return new Promise((ok, no) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = no; im.src = src(i); }); }
function prepare(fixed) {
  if (fixed) deck = deck.filter(i => i !== fixed.i);
  else if (!deck.length) { deck = shuffle(S.map((_, i) => i)); if (cur && deck[deck.length - 1] === cur.i) deck.reverse(); }
  const p = fixed || { i: deck.pop() };
  if (p.n === undefined) p.n = pickText(p.i); else used[p.i].push(p.n);
  p.img = load(p.i); p.img.catch(() => {}); next = p;
}

// Ссылка вида #p=12.2 открывает конкретное предсказание
deck = shuffle(S.map((_, i) => i));
const m = location.hash.match(/^#p=(\d+)\.(\d)$/);
const gifted = m && S[m[1] - 1] && S[m[1] - 1][1][m[2] - 1] ? { i: m[1] - 1, n: m[2] - 1 } : null;
if (gifted) { $('title').textContent = 'Тебе подарок от Гобы'; $('lead').textContent = 'Друг вытянул для тебя предсказание на 2027 год. Оно ждёт в мешке.'; $('pull').textContent = 'Достать подарок'; }
prepare(gifted);

function tone(f, t, d, v, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
function play(kind) {
  if (!sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const t = ac.currentTime;
    if (kind === 'shake') for (let k = 0; k < 8; k++) { tone(2100 + Math.random() * 500, t + k * .1, .12, .035); tone(3300 + Math.random() * 600, t + k * .1, .09, .02); }
    else [784, 988, 1175, 1568].forEach((f, k) => { tone(f, t + k * .09, .9, .08); tone(f * 2.76, t + k * .09, .3, .018); });
  } catch {}
}
const run = (el, k, o) => el.animate(k, o).finished;

async function pull() {
  if (busy) return; busy = true; $('pull').disabled = true;
  const p = next; play('shake');
  try {
    if (!calm) {
      const duck = $('goba').animate([{ transform: 'translate(0, 0) scaleX(1)' }, { transform: 'translate(90px, 270px) scaleX(.55)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
      $('hands').style.opacity = 0;
      await run($('sack'), [0, -5, 6, -7, 7, -5, 4, 0].map((r, k) => ({ transform: `rotate(${r}deg) scale(${k % 2 ? '1.03,.97' : '.98,1.03'})` })), { duration: 850 });
      await p.img;
      play('pop');
      await run($('gift'), [{ opacity: 1, transform: 'translateY(40%) scale(.4)' }, { opacity: 1, transform: 'translateY(-150%) scale(1.2) rotate(-14deg)', offset: .55, easing: 'ease-in' }, { opacity: 1, transform: 'translateY(-60%) scale(2.6) rotate(8deg)' }], { duration: 620, easing: 'ease-out' });
      show(p); duck.cancel(); $('hands').style.opacity = '';
      confetti();
      $('result').firstElementChild.animate([{ opacity: 0, transform: 'scale(.7) rotate(-3deg)' }, { opacity: 1, transform: 'scale(1.03) rotate(.6deg)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'ease-out' });
    } else { await p.img; play('pop'); show(p); }
  } catch {
    $('goba').getAnimations().forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); }); $('hands').style.opacity = '';
    $('lead').textContent = 'Подарок застрял в мешке. Проверь интернет и потяни ещё раз.'; p.img = load(p.i); p.img.catch(() => {});
  }
  busy = false; $('pull').disabled = false;
}
function show(p) {
  cur = p; $('pic').src = src(p.i); $('pic').alt = S[p.i][0]; $('text').textContent = S[p.i][1][p.n]; $('note').textContent = '';
  const n = deck.length; $('left').textContent = n ? `Осталось картинок в мешке: ${n}` : 'Мешок опустел. Дальше Гоба набьёт его заново.';
  $('start').hidden = true; $('result').hidden = false; scrollTo(0, 0); $('text').focus({ preventScroll: true }); prepare();
}
$('pull').onclick = pull; document.querySelector('.stage').onclick = pull;
$('again').onclick = () => {
  $('result').hidden = true; $('start').hidden = false; $('title').textContent = 'Гоба стащила мешок Санты';
  $('lead').textContent = 'Внутри предсказания на 2027 год. Тяни своё, пока не хватились.'; $('pull').textContent = 'Тянуть предсказание';
  scrollTo(0, 0); $('pull').focus({ preventScroll: true }); pull();
};
$('sound').onclick = () => { sound = !sound; $('sound').textContent = sound ? 'Звук включён' : 'Звук выключен'; $('sound').setAttribute('aria-pressed', sound); };

async function card(p) {
  const im = await load(p.i); await Promise.all([document.fonts.load('60px Underdog', 'Гоба'), document.fonts.load('30px Onest', 'Гоба')]);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  x.fillStyle = '#f6ead2'; x.fillRect(0, 0, 1080, 1350); x.drawImage(im, 0, 0, 1080, 810); x.fillStyle = '#1b1210'; x.fillRect(0, 810, 1080, 6);
  let size = 62, lines;
  do { x.font = `${size}px Underdog`; lines = ['']; for (const w of S[p.i][1][p.n].split(' ')) { const t = (lines.at(-1) + ' ' + w).trim(); if (x.measureText(t).width > 940) lines.push(w); else lines[lines.length - 1] = t; } size -= 4; } while (lines.length > 5);
  const lh = (size + 4) * 1.24, top = 816 + (424 - lines.length * lh) / 2 + lh * .76; lines.forEach((l, k) => x.fillText(l, 70, top + k * lh));
  x.font = '600 30px Onest'; x.fillStyle = '#a4262b'; x.fillText('Озорная Гоба предсказала на 2027 год', 70, 1290);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', .92));
}
function dialog(title, text, img, area) { $('dt').textContent = title; $('dp').textContent = text; $('di').hidden = !img; if (img) $('di').src = img; $('da').hidden = !area; $('da').value = area || ''; $('dlg').showModal(); if (area) $('da').select(); }
$('dx').onclick = () => $('dlg').close();
$('save').onclick = async () => {
  $('save').disabled = true;
  try {
    const b = await card(cur), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = `goba-2027-${cur.i + 1}.jpg`; document.body.append(a); a.click(); a.remove();
    dialog('Карточка готова', 'Если файл не скачался сам, зажми картинку или нажми правой кнопкой и выбери «Сохранить».', u);
  } catch { $('note').textContent = 'Карточка не собралась. Сделай снимок экрана.'; }
  $('save').disabled = false;
};
$('send').onclick = async () => {
  const p = cur, link = framed ? '' : `${location.href.split('#')[0]}#p=${p.i + 1}.${p.n + 1}`;
  const text = `Озорная Гоба предсказала на 2027 год: «${S[p.i][1][p.n]}»`, full = link ? `${text}\nТвоё предсказание здесь: ${link}` : text;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(link ? { text, url: link } : { text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(full); $('note').textContent = link ? 'Текст и ссылка скопированы. Вставь в чат.' : 'Текст скопирован. Вставь в чат.'; }
  catch { dialog('Отправить другу', 'Скопируй текст и вставь в чат.', '', full); }
};

addEventListener('pointermove', e => { const r = $('sack').getBoundingClientRect(); if (!r.width) return; const dx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 300)) * 7, dy = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * .4) / 300)) * 3; document.querySelectorAll('.iris').forEach(i => i.setAttribute('transform', `translate(${dx} ${dy})`)); });

const cv = $('snow'), g = cv.getContext('2d'); let W, H, flakes = [], bits = [];
function size() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); flakes = Array.from({ length: Math.min(110, W / 9) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.6, v: .3 + Math.random() * .8, p: Math.random() * 6 })); if (calm) draw(); }
function confetti() { const c = ['#e9a92f', '#a4262b', '#f6ead2', '#8ca079']; bits = Array.from({ length: 80 }, () => ({ x: W / 2, y: H / 2, vx: (Math.random() - .5) * 24, vy: -Math.random() * 15 - 2, a: Math.random() * 6, c: c[Math.random() * 4 | 0] })); }
function draw() {
  g.clearRect(0, 0, W, H); g.fillStyle = '#f3f7f5cc';
  for (const f of flakes) { g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); f.y += f.v; f.x += Math.sin(f.p += .01) * .3; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } }
  for (const b of bits) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-5, -3, 10, 6); g.restore(); b.x += b.vx; b.y += b.vy; b.vy += .4; b.vx *= .98; b.a += .15; }
  bits = bits.filter(b => b.y < H + 20);
}
addEventListener('resize', size); size(); if (!calm) (function loop() { draw(); requestAnimationFrame(loop); })();
})();
