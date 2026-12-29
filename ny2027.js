/* GFB New Year 2027 look: fireworks + gold "Welcome 2027" behind the page, greeting bar, gold header line.
   Runs 29/12/2026 - 05/01/2027 (Malaysia time) and switches itself off. Same file in every GFB app.
   Options on the <script> tag:
     data-raise="#app"      elements to lift above the fireworks (the app's main containers)
     data-head=".top"       header/side bars that get the navy-violet gradient and gold line
     data-dark="1"          give the page the night-blue background (apps without their own festive theme)
     data-bar="0"           do not add a greeting bar (the app has its own)
     data-only="word"       only the gold words (the app already draws its own fireworks)
   Off for prefers-reduced-motion (animation only) and never printed. */
(function () {
  var FROM = '2026-12-29', TO = '2027-01-05';
  var me = document.currentScript || {}, opt = function (k, d) { var v = me.getAttribute && me.getAttribute('data-' + k); return v == null ? d : v; };
  var RAISE = opt('raise', ''), HEAD = opt('head', ''), DARK = opt('dark', '0') === '1', BAR = opt('bar', '1') !== '0', ONLY = opt('only', '');
  var today = function () { try { return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }); } catch (e) { return new Date().toISOString().slice(0, 10); } };
  var on = function () { var d = today(); return d >= FROM && d <= TO; };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = [
    '#ny27-fw{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:0}',
    '#ny27-word{position:fixed;left:0;right:0;top:50%;transform:translateY(-42%);z-index:0;pointer-events:none;text-align:center;line-height:.95;user-select:none;font-family:"Segoe UI",Roboto,Arial,sans-serif}',
    '#ny27-word span,#ny27-word b{display:block;background:linear-gradient(100deg,#b8860b 0%,#f6e27a 22%,#fff6c9 32%,#e9c35a 45%,#b8860b 60%,#f6e27a 78%,#d4a528 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 18px rgba(233,195,90,.45)) drop-shadow(0 2px 0 rgba(90,60,0,.35))}',
    '#ny27-word span{font-weight:800;font-size:clamp(30px,6.5vw,92px);letter-spacing:.16em;text-transform:uppercase;padding-left:.16em}',
    '#ny27-word b{font-weight:900;font-size:clamp(84px,22vw,330px);letter-spacing:.04em;}',
    '@media (max-width:700px){#ny27-word{top:auto;bottom:calc(64px + env(safe-area-inset-bottom));transform:none}#ny27-word b{font-size:30vw}#ny27-word span{font-size:9vw}}',
    '.ny27-bar{position:relative;z-index:3;display:flex;align-items:center;justify-content:center;text-align:center;padding:7px 40px 7px 12px;font-weight:700;font-size:14px;color:#4a1f6e;border-bottom:2px solid #e9c35a;background:linear-gradient(90deg,#fff3cc,#ffe6f3,#e9e6ff,#fff3cc);background-size:300% 100%;animation:ny27bar 8s linear infinite}',
    '.ny27-bar .x{position:absolute;right:8px;top:50%;transform:translateY(-50%);border:0;background:none;color:#4a1f6e;font-size:18px;cursor:pointer;padding:2px 8px}',
    'body.ny27 .fest-bar{background:linear-gradient(90deg,#fff3cc,#ffe6f3,#e9e6ff,#fff3cc)!important;background-size:300% 100%!important;animation:ny27bar 8s linear infinite;color:#4a1f6e!important;border-bottom-color:#e9c35a!important}',
    'body.ny27 .fest-bar .x{color:#4a1f6e!important}',
    '@keyframes ny27bar{to{background-position:300% 0}}',
    'body.ny27 #fest-snow{display:none!important}',
    '@media (prefers-reduced-motion:reduce){#ny27-fw{display:none}#ny27-word span,#ny27-word b,.ny27-bar,body.ny27 .fest-bar{animation:none!important}}',
    '@media print{#ny27-fw,#ny27-word,.ny27-bar{display:none!important}}'
  ];
  if (RAISE) css.push('body.ny27 :is(' + RAISE + '){position:relative;z-index:1}');
  if (HEAD) css.push('@media screen{body.ny27 :is(' + HEAD + '){background:linear-gradient(90deg,#0e2142,#3a226e 50%,#0e2142)!important;color:#fff;box-shadow:inset 0 -3px 0 #e9c35a!important}}');
  if (DARK) css.push('@media screen{html.ny27,html.ny27 body{background-color:#0c1a33!important;background-image:radial-gradient(ellipse 70% 50% at 50% -10%,rgba(120,110,230,.38),transparent 70%),radial-gradient(ellipse 50% 38% at 0% 100%,rgba(170,70,200,.22),transparent 70%),radial-gradient(ellipse 50% 38% at 100% 100%,rgba(230,180,60,.22),transparent 70%)!important;background-attachment:fixed!important}}');

  var fw = null, style = null;
  function fireworks() {
    if (fw || reduce || ONLY === 'word') return;
    var cv = document.createElement('canvas'); cv.id = 'ny27-fw'; cv.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(cv, document.body.firstChild);
    var g = cv.getContext('2d'), W = 0, H = 0;
    var size = function () { var R = Math.min(window.devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * R; cv.height = H * R; g.setTransform(R, 0, 0, R, 0, 0); };
    size(); addEventListener('resize', size);
    var small = function () { return W < 700; };
    var COLS = ['#ffd166', '#ff6b9d', '#7cd6ff', '#b39dff', '#7dffb0', '#ff9f43', '#ffffff', '#f6e3a1'];
    var rockets = [], sparks = [], last = 0, next = 300, raf = 0;
    var launch = function (x, big) { rockets.push({ x: x != null ? x : W * (.12 + Math.random() * .76), y: H + 10, vx: (Math.random() - .5) * 1.2, vy: -(H * .0105 + Math.random() * H * .004) - 6, ty: H * (.12 + Math.random() * .33), c: COLS[Math.random() * COLS.length | 0], big: big }); };
    var burst = function (r) {
      var n = (small() ? 36 : 70) * (r.big ? 1.5 : 1), c2 = Math.random() < .35 ? COLS[Math.random() * COLS.length | 0] : r.c, ring = Math.random() < .3, sp = (small() ? 2.6 : 3.6) * (r.big ? 1.25 : 1);
      for (var i = 0; i < n; i++) { var a = Math.PI * 2 * i / n + (Math.random() - .5) * .2, v = ring ? sp : sp * (.35 + Math.random() * .75);
        sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, dec: .009 + Math.random() * .012, c: i % 3 ? r.c : c2, tw: Math.random() < .25 }); }
    };
    function frame(t) {
      raf = requestAnimationFrame(frame); if (!last) last = t; var dt = Math.min(50, t - last); last = t;
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
      next -= dt; if (next <= 0) { launch(); if (Math.random() < .3) setTimeout(function () { launch(); }, 160); next = small() ? 1400 + Math.random() * 1300 : 850 + Math.random() * 1100; }
      for (var i = rockets.length - 1; i >= 0; i--) { var r = rockets[i]; r.x += r.vx; r.y += r.vy; r.vy += .09; g.fillStyle = r.c; g.globalAlpha = .9; g.fillRect(r.x - 1, r.y - 1, 2.2, 7);
        if (r.y <= r.ty || r.vy >= -1) { burst(r); rockets.splice(i, 1); } }
      for (var j = sparks.length - 1; j >= 0; j--) { var p = sparks[j]; p.x += p.vx; p.y += p.vy; p.vx *= .985; p.vy = p.vy * .985 + .035; p.life -= p.dec;
        if (p.life <= 0) { sparks.splice(j, 1); continue; }
        g.globalAlpha = Math.max(0, p.life) * (p.tw && Math.random() < .4 ? .3 : .95); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 1.7, 0, 6.283); g.fill(); }
      g.globalAlpha = 1;
    }
    var go = function () { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }, stop = function () { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : go(); });
    fw = { cv: cv, stop: stop }; go();
    [0, 250, 500].forEach(function (ms, i) { setTimeout(function () { launch(W * (.25 + .25 * i), true); }, ms); });
  }
  function word() {
    if (document.getElementById('ny27-word')) return;
    var w = document.createElement('div'); w.id = 'ny27-word'; w.setAttribute('aria-hidden', 'true');
    w.innerHTML = '<span>Welcome</span><b>2027</b>';
    document.body.insertBefore(w, document.body.firstChild);
  }
  function bar() {
    if (!BAR || ONLY === 'word' || document.getElementById('ny27Bar')) return;
    try { if (sessionStorage.getItem('gfb_ny27_x')) return; } catch (e) {}
    var b = document.createElement('div'); b.id = 'ny27Bar'; b.className = 'ny27-bar noprint';
    b.innerHTML = '<span>\uD83C\uDF86 Welcome 2027! Happy New Year \u00B7 Selamat Tahun Baru 2027! \uD83C\uDF89</span><button class="x" type="button" aria-label="Close">\u00D7</button>';
    b.querySelector('.x').onclick = function () { b.remove(); try { sessionStorage.setItem('gfb_ny27_x', '1'); } catch (e) {} };
    top(b);
    new MutationObserver(function () { if (b.isConnected) top(b); }).observe(document.body, { childList: true });
  }
  function top(b) {
    var n = document.body.firstElementChild;
    while (n && (n.id === 'ny27-fw' || n.id === 'ny27-word')) n = n.nextElementSibling;
    if (n !== b) document.body.insertBefore(b, n);
  }
  function setup() {
    var o = on();
    document.documentElement.classList.toggle('ny27', o); document.body.classList.toggle('ny27', o);
    if (o) {
      if (!style) { style = document.createElement('style'); style.id = 'ny27-css'; style.textContent = css.join('\n'); document.head.appendChild(style); }
      fireworks(); word(); bar();
    } else {
      ['ny27-word', 'ny27Bar', 'ny27-css'].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
      style = null; if (fw) { fw.stop(); fw.cv.remove(); fw = null; }
    }
  }
  var start = function () { setup(); setInterval(setup, 10 * 60 * 1000); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.ny27On = on;
})();
