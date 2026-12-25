// 官網的六個動作：封面自己換、照片照規則重排、挑照片排成一頁、牆上的畫面翻到目錄、目錄翻頁、把東西推下桌。沒有這支，內容也都看得到
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  document.documentElement.classList.add('js');

  // 1 封面：一天換一期，這裡四秒換一期
  const tabs = $$('.tabs button'), shots = $$('.shelf img'), hero = $('.hero');
  let at = 0, timer, seen = true;
  const wake = i => { if (i.dataset.src) { i.src = i.dataset.src; delete i.dataset.src; } return i.decode ? i.decode().catch(() => {}) : Promise.resolve(); };
  const turn = async n => {
    if (n === at) return;
    const next = shots[n], old = shots[at];
    at = n;
    await wake(next);
    if (at !== n) return;
    shots.forEach(i => i.classList.remove('on', 'was', 'turn'));
    old.classList.add('was'); old.alt = '';
    next.classList.add('on', 'turn'); next.alt = tabs[n].dataset.alt;
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
    document.body.style.setProperty('--c', tabs[n].dataset.c);
    document.body.style.setProperty('--t', tabs[n].dataset.t);
  };
  const play = () => { clearInterval(timer); if (seen && !calm.matches) timer = setInterval(() => turn((at + 1) % tabs.length), 4000); };
  tabs.forEach((b, i) => b.addEventListener('click', () => { clearInterval(timer); seen = false; turn(i); }));
  if (tabs.length) {
    addEventListener('load', () => { shots.forEach(wake); play(); });
    hero.addEventListener('focusin', () => clearInterval(timer));
    new IntersectionObserver(([x]) => { if (x.isIntersecting) play(); else clearInterval(timer); }).observe(hero);
    calm.addEventListener('change', play);
  }

  // 2 換一條規則：同樣的照片，換順序、換數字
  const box = $('.try'), pile = $('.pile');
  if (pile) {
    const items = [...pile.children].map(el => ({ el, v: JSON.parse(el.dataset.v), b: $('b', el), pic: $('.pic', el) }));
    const chips = $$('.chips button');
    chips.forEach(chip => chip.addEventListener('click', () => {
      const r = chip.dataset.r, o = +chip.dataset.o, before = new Map(items.map(i => [i.el, i.el.getBoundingClientRect()]));
      chips.forEach(c => c.setAttribute('aria-pressed', c === chip));
      box.dataset.r = r;
      box.style.setProperty('--c', chip.dataset.c);
      box.style.setProperty('--t', chip.dataset.t);
      $('.how').textContent = chip.dataset.how;
      items.sort((a, b) => (a.v[r] ? 0 : 1) - (b.v[r] ? 0 : 1) || (a.v[r] ? (a.v[r][0] - b.v[r][0]) * o : 0));
      items.forEach(({ el, v, b }) => {
        el.classList.toggle('none', !v[r]);
        if (v[r]) { b.innerHTML = '<span></span><small></small>'; b.firstChild.textContent = v[r][1]; b.lastChild.textContent = v[r][2]; } else b.textContent = chip.dataset.none;
        pile.append(el);
      });
      if (calm.matches) return;
      items.forEach(({ el }, n) => {
        const p = before.get(el), q = el.getBoundingClientRect();
        el.animate([{ transform: `translate(${p.left - q.left}px,${p.top - q.top}px)` }, { transform: 'none' }], { duration: 620, delay: n * 16, easing: 'cubic-bezier(.2,.85,.2,1)', fill: 'backwards' });
      });
    }));
  }

  // 挑照片分享：照點的順序編號，最多 9 張，右邊跟著排。排法跟 App 一樣：一排幾張照 PLANS，兩張一排時一寬一窄、每排換邊
  const desk = $('.pick');
  if (desk) {
    const PLANS = [[1], [1, 1], [1, 2], [2, 2], [2, 3], [2, 2, 2], [2, 2, 3], [2, 3, 3], [3, 3, 3]], MOST = 9;
    const tiles = $$('.tiles button', desk), rowsBox = $('.rows', desk), sheet = $('.sheet', desk), count = $('.count', desk), full = $('.full', desk), note = $('p.plain', desk);
    let picked = tiles.filter(b => b.getAttribute('aria-pressed') === 'true');
    const draw = () => {
      tiles.forEach(b => { const n = picked.indexOf(b); b.setAttribute('aria-pressed', n >= 0); $('b', b).textContent = n >= 0 ? n + 1 : ''; });
      count.textContent = picked.length + '／' + MOST;
      rowsBox.textContent = '';
      let at = 0;
      (PLANS[picked.length - 1] || []).forEach((n, r) => {
        const row = document.createElement('div');
        if (n === 1) row.className = 'solo';
        for (let i = 0; i < n; i++) {
          const b = picked[at++], f = document.createElement('figure'), im = new Image();
          im.src = b.dataset.src; im.alt = b.getAttribute('aria-label');
          f.append(im);
          if (n === 2) f.className = (i === r % 2) ? 'wide' : 'thin';
          if (n < 3) { const c = document.createElement('figcaption'); c.textContent = b.dataset.say; f.append(c); }
          row.append(f);
        }
        rowsBox.append(row);
      });
    };
    tiles.forEach(b => b.addEventListener('click', () => {
      full.textContent = '';
      if (picked.includes(b)) picked = picked.filter(x => x !== b);
      else if (picked.length >= MOST) { full.textContent = full.dataset.full; return; }
      else picked.push(b);
      draw();
    }));
    $('.again', desk).addEventListener('click', () => { picked = []; full.textContent = ''; draw(); });
    $$('.out .chips button', desk).forEach(c => c.addEventListener('click', () => {
      $$('.out .chips button', desk).forEach(x => x.setAttribute('aria-pressed', x === c));
      const plain = c.dataset.m === 'plain';
      sheet.classList.toggle('plain', plain); note.hidden = !plain;
    }));
    draw();
  }

  // 3 目錄：一次翻開一期
  const rows = $$('.toc h3 button'), wide = matchMedia('(min-width: 62.01rem)');
  const open = b => rows.forEach(r => { const on = r === b; r.setAttribute('aria-expanded', on); document.getElementById(r.getAttribute('aria-controls')).hidden = !on; });
  rows.forEach((b, i) => {
    b.addEventListener('click', () => {
      const was = b.getAttribute('aria-expanded') === 'true';
      if (was && !wide.matches) { b.setAttribute('aria-expanded', false); document.getElementById(b.getAttribute('aria-controls')).hidden = true; return; }
      const y = b.getBoundingClientRect().top;
      open(b);
      if (!wide.matches) scrollBy({ top: b.getBoundingClientRect().top - y, behavior: 'instant' });   // 上面那一期收起來，這一列要留在手指下面
    });
    b.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && rows[i + d]) { e.preventDefault(); rows[i + d].focus(); } });
  });

  // 牆上點一格，就翻到目錄的那一期
  $$('.wall a').forEach(a => a.addEventListener('click', () => open(rows[a.dataset.n - 1])));

  // 4 貓不在，你來推
  const table = $('.table');
  if (table) {
    const things = $$('button:not(.reset)', table), reset = $('.reset', table), title = $('.cat h2'), first = title.innerHTML;
    const left = () => things.filter(t => !t.classList.contains('down') && t.offsetParent);
    things.forEach((t, n) => t.addEventListener('click', () => {
      if (t.classList.contains('down')) return;
      t.classList.add('down'); t.tabIndex = -1;
      const way = n % 2 ? -1 : 1, fall = innerHeight;
      const a = calm.matches ? t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, fill: 'forwards' })
        : t.animate([{ transform: 'none', easing: 'ease-out' }, { transform: `translate(${10 * way}px,-6px) rotate(${9 * way}deg)`, offset: .16, easing: 'ease-in' }, { transform: `translate(${26 * way}px,18px) rotate(${38 * way}deg)`, offset: .36, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${70 * way}px,${fall}px) rotate(${210 * way}deg)` }], { duration: 1050, fill: 'forwards' });
      t.fallen = a;
      if (!left().length) a.finished.then(() => { title.innerHTML = title.dataset.done; reset.hidden = false; });
    }));
    reset.addEventListener('click', () => { things.forEach(t => { t.classList.remove('down'); t.tabIndex = 0; t.fallen?.cancel(); }); title.innerHTML = first; reset.hidden = true; things[0].focus({ preventScroll: true }); });
  }

  // 5 一段一段出現
  const parts = $$('.head, .cols article, .facts dl div, .cat .wrap > :not(.table)');
  if (!calm.matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(all => all.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
    parts.forEach(p => { p.classList.add('rise'); io.observe(p); });
  }
})();
