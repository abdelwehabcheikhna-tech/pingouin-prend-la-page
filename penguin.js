/*!
 * Le pingouin prend la page ! — Kernel Panic Systems
 * Mini-jeu « drop-in » : un pingouin vit son histoire dans VOTRE page.
 * Les vrais éléments deviennent le décor :
 *   titres, images, tableaux, <pre>, <hr>   -> plateformes
 *   <p>                                      -> glace fine (elle casse sous les pattes)
 *   <ul>/<ol>                                -> échelles
 *   <button>                                 -> murs
 *   champs de <form>                         -> trampolines
 *   <span>                                   -> boules de neige (munitions)
 *   <div> encadrés ou colorés                -> nids de bugs
 * Surcharge : data-penguin="platform|ice|ladder|wall|spring|ammo|den|goal|ignore".
 *
 * Installation : <script src="penguin.js"></script>  (avant </body>)
 * Options sur la balise script : data-patches="3"  data-autostart  data-no-launcher
 * API : PenguinTakeover.start()  /  PenguinTakeover.stop()
 */
(function () {
  'use strict';
  if (window.PenguinTakeover) return;

  var script = document.currentScript || {};
  var ds = script.dataset || {};
  var CFG = {
    gravity: 0.55, jump: 11.4, speed: 3.4, accel: 0.45, climb: 2.8, maxFall: 14,
    w: 26, h: 30, coyote: 6, buffer: 7,
    patches: Math.max(1, Math.min(8, parseInt(ds.patches, 10) || 3))
  };
  var NS = 'pgt';
  var S = null;

  /* ------------------------------------------------------------------ styles */
  var CSS = [
    '.pgt-layer{position:absolute;left:0;top:0;width:0;height:0;z-index:2147483000;pointer-events:none}',
    '.pgt-ov{position:absolute;box-sizing:border-box;border-radius:4px}',
    '.pgt-ov.platform,.pgt-ov.ladderTop{height:4px;border-radius:3px;background:linear-gradient(90deg,#bde0fe,#e0fbfc,#bde0fe);box-shadow:0 0 8px rgba(76,201,240,.8)}',
    '.pgt-ov.ice{height:4px;background:repeating-linear-gradient(90deg,#fff 0 9px,#8ecae6 9px 12px);box-shadow:0 0 5px rgba(142,202,230,.9)}',
    '.pgt-ov.ice.cracking{animation:pgt-shake .12s infinite}',
    '.pgt-ov.ice.broken{opacity:.12}',
    '.pgt-ov.spring{height:6px;border-radius:6px;background:repeating-linear-gradient(90deg,#2ec27e 0 6px,#b7f0d2 6px 10px)}',
    '.pgt-ov.den{height:4px;background:#8338ec;opacity:.75}',
    '.pgt-ov.ammo{width:14px;height:14px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#a9d6ee);border:1px solid #5fa8c9}',
    '.pgt-ov.hatch{outline-color:#ffa62b;background:none;border-top:4px dashed #ffa62b}',
    '.pgt-bug{position:absolute;left:0;top:0;width:24px;height:16px}',
    '.pgt-ball{position:absolute;left:0;top:0;width:10px;height:10px;border-radius:50%;background:#fff;border:1px solid #5fa8c9;box-shadow:0 0 5px #4cc9f0}',
    '.pgt-switch{position:absolute;height:10px;border-radius:5px;background:#ff4d6d;box-shadow:0 0 8px rgba(255,77,109,.8)}',
    '.pgt-switch.on{background:#2ec27e;box-shadow:none}',
    '.pgt-fish.frozen{animation:none;outline:7px solid rgba(142,202,230,.75);background:rgba(142,202,230,.75);border-radius:2px}',
    '.pgt-fish.locked{filter:grayscale(1);opacity:.6}',
    '.pgt-peng.hurt{opacity:.45}',
    '.pgt-ov.ladder{border-left:3px solid rgba(255,166,43,.75);border-right:3px solid rgba(255,166,43,.75);background:repeating-linear-gradient(to bottom,transparent 0 15px,rgba(255,166,43,.45) 15px 18px)}',
    '.pgt-ov.wall{outline:2px dashed rgba(255,77,109,.8);background:repeating-linear-gradient(45deg,rgba(255,77,109,.10) 0 6px,transparent 6px 12px)}',
    '.pgt-ov.goal{outline:3px solid #ff4d6d;box-shadow:0 0 0 4px rgba(255,77,109,.25);animation:pgt-pulse 1.2s infinite}',
    '.pgt-ov.goal.open{outline-color:#2ec27e;box-shadow:0 0 18px 6px rgba(46,194,126,.6)}',
    '@keyframes pgt-pulse{50%{box-shadow:0 0 0 9px rgba(255,77,109,0)}}',
    '.pgt-peng{position:absolute;width:26px;height:30px;will-change:transform}',
    '.pgt-peng svg{display:block;overflow:visible;transition:transform .08s}',
    '.pgt-peng.walk .pgt-body{animation:pgt-wad .28s infinite alternate;transform-origin:13px 28px}',
    '.pgt-peng.walk .pgt-f1{animation:pgt-step .28s infinite alternate}',
    '.pgt-peng.walk .pgt-f2{animation:pgt-step .28s infinite alternate-reverse}',
    '.pgt-peng.climb .pgt-body{animation:pgt-clb .3s infinite alternate}',
    '.pgt-peng.air .pgt-wing{transform:rotate(-35deg);transform-origin:5px 14px}',
    '@keyframes pgt-wad{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}',
    '@keyframes pgt-step{from{transform:translateY(0)}to{transform:translateY(-2px)}}',
    '@keyframes pgt-clb{from{transform:translateY(-1px)}to{transform:translateY(1px)}}',
    '.pgt-fish{position:absolute;width:22px;height:14px;animation:pgt-bob 1s ease-in-out infinite alternate;filter:drop-shadow(0 0 5px rgba(76,201,240,.9))}',
    '@keyframes pgt-bob{to{transform:translateY(-5px)}}',
    '.pgt-pop{position:absolute;font:700 13px/1 system-ui,sans-serif;color:#2ec27e;animation:pgt-up .9s forwards}',
    '@keyframes pgt-up{to{transform:translateY(-34px);opacity:0}}',
    '.pgt-bubble{position:absolute;width:max-content;max-width:240px;padding:8px 11px;border-radius:12px;background:#0b132b;color:#fff;font:500 13px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.25);transform:translate(-50%,-100%);opacity:0;transition:opacity .2s;white-space:normal;text-align:left}',
    '.pgt-bubble.on{opacity:1}',
    '.pgt-bubble:after{content:"";position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:#0b132b}',
    '.pgt-dip{animation:pgt-dip .25s}',
    '@keyframes pgt-dip{50%{transform:translateY(3px)}}',
    '.pgt-shake{animation:pgt-shake .3s}',
    '@keyframes pgt-shake{25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}',
    '.pgt-ui,.pgt-layer{direction:ltr;text-align:left}',
    '.pgt-ui{font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;box-sizing:border-box}',
    '.pgt-ui *{box-sizing:border-box}',
    '.pgt-hud{position:fixed;top:12px;right:12px;z-index:2147483600;width:250px;max-width:calc(100vw - 24px);background:rgba(11,19,43,.92);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:12px 14px;backdrop-filter:blur(6px)}',
    '.pgt-hud h4{margin:0 0 2px;font-size:14px;color:#fff}',
    '.pgt-hud .sub{margin:0 0 8px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#4cc9f0}',
    '.pgt-hud .obj{margin:0 0 8px;font-size:13px;color:#dfe7ff}',
    '.pgt-hud .fish{font-size:13px;font-weight:700;color:#4cc9f0;margin-bottom:8px}',
    '.pgt-hud .keys{font-size:11px;color:#9aa7c7;margin:0}',
    '.pgt-hud kbd{display:inline-block;padding:0 5px;border-radius:4px;background:rgba(255,255,255,.12);font:11px/1.6 ui-monospace,monospace;color:#fff}',
    '.pgt-x{position:absolute;top:8px;right:8px;width:26px;height:26px;border:0;border-radius:8px;background:rgba(255,255,255,.1);color:#fff;font-size:15px;cursor:pointer}',
    '.pgt-x:hover{background:#ff4d6d}',
    '.pgt-launch{position:fixed;right:16px;bottom:16px;z-index:2147483600;border:0;border-radius:999px;padding:12px 18px;background:#0b132b;color:#fff;font:600 14px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 24px rgba(11,19,43,.35)}',
    '.pgt-launch:hover{background:#ff4d6d}',
    '.pgt-card{position:fixed;inset:0;z-index:2147483700;display:flex;align-items:center;justify-content:center;background:rgba(11,19,43,.55);padding:16px}',
    '.pgt-card>div{background:#0b132b;border-radius:18px;padding:26px 28px;max-width:420px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.4)}',
    '.pgt-card .k{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#4cc9f0;margin:0 0 6px}',
    '.pgt-card h3{margin:0 0 10px;font-size:24px;color:#fff}',
    '.pgt-card p{margin:0 0 18px;color:#c9d3ee}',
    '.pgt-card button{border:0;border-radius:10px;padding:10px 16px;margin:0 4px;font:600 14px system-ui,sans-serif;cursor:pointer;background:#ff4d6d;color:#fff}',
    '.pgt-card button.alt{background:rgba(255,255,255,.12)}',
    '.pgt-pad{position:fixed;left:0;right:0;bottom:12px;z-index:2147483600;display:flex;justify-content:space-between;padding:0 12px;pointer-events:none}',
    '.pgt-pad div{display:flex;gap:8px}',
    '.pgt-pad button{pointer-events:auto;width:58px;height:58px;border:0;border-radius:16px;background:rgba(11,19,43,.8);color:#fff;font-size:22px;touch-action:none;user-select:none;-webkit-user-select:none}',
    '.pgt-pad button.on{background:#ff4d6d}',
    '.pgt-snow{position:fixed;top:-12px;z-index:2147483650;color:#fff;pointer-events:none;text-shadow:0 0 4px #4cc9f0;animation:pgt-fall linear forwards}',
    '@keyframes pgt-fall{to{transform:translateY(105vh) rotate(360deg)}}',
    '@media (pointer:coarse){.pgt-hud{width:190px;padding:8px 10px}.pgt-hud .keys,.pgt-hud .obj{display:none}.pgt-pad button{width:50px;height:50px}}',
    '@media (prefers-reduced-motion:reduce){.pgt-peng *,.pgt-fish,.pgt-ov.goal{animation:none!important}}'
  ].join('\n');

  var PENGUIN_SVG =
    '<svg viewBox="0 0 26 30" width="26" height="30" aria-hidden="true">' +
    '<g class="pgt-body">' +
    '<ellipse cx="13" cy="16" rx="11" ry="13" fill="#1d2433"/>' +
    '<ellipse cx="14.5" cy="18.5" rx="7.2" ry="9.5" fill="#f4f7fb"/>' +
    '<path class="pgt-wing" d="M5 14 q-4 5 -1 10" stroke="#11172a" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
    '<circle cx="16.3" cy="8.6" r="2.3" fill="#fff"/><circle cx="17.1" cy="8.7" r="1.15" fill="#0b0f1a"/>' +
    '<path d="M20.5 10.6 L25.5 12.2 L20.5 13.8 Z" fill="#ffa62b"/>' +
    '<rect x="4.5" y="12.6" width="16" height="3.2" rx="1.6" fill="#ff4d6d"/>' +
    '<path d="M7 14.4 L2.5 20 L6.2 20.2 Z" fill="#e63958"/>' +
    '</g>' +
    '<ellipse class="pgt-f1" cx="9" cy="29" rx="3.3" ry="1.4" fill="#ffa62b"/>' +
    '<ellipse class="pgt-f2" cx="17.5" cy="29" rx="3.3" ry="1.4" fill="#ffa62b"/>' +
    '</svg>';

  var FISH_SVG =
    '<svg viewBox="0 0 22 14" width="22" height="14" aria-hidden="true">' +
    '<path d="M1.5 7 Q8 -0.5 15 7 Q8 14.5 1.5 7 Z" fill="#4cc9f0"/>' +
    '<path d="M14.5 7 L21 1.8 L21 12.2 Z" fill="#3aa6d0"/>' +
    '<circle cx="5.6" cy="6.2" r="1.1" fill="#0b132b"/></svg>';

  var BUG_SVG =
    '<svg viewBox="0 0 24 16" width="24" height="16" aria-hidden="true">' +
    '<path d="M4 15 L2 12 M10 15 V12 M15 15 V12 M21 15 L22 12" stroke="#3c096c" stroke-width="2"/>' +
    '<ellipse cx="12" cy="8" rx="10" ry="6.5" fill="#8338ec"/><path d="M12 2 V14" stroke="#3c096c"/>' +
    '<circle cx="8" cy="7" r="1.8" fill="#fff"/><circle cx="16" cy="7" r="1.8" fill="#fff"/></svg>';

  /* ------------------------------------------------------------------- story */
  var STORY = {
    intro: ['KERNEL PANIC… Le serveur a planté et m\'a éjecté dans une page web ?!',
            'Il me faut ' + CFG.patches + ' poissons-correctifs pour relancer le noyau. Ils sont cachés dans la page.'],
    platform: 'Ce titre est solide. Ici, les titres sont mes plateformes !',
    ladder: 'Une liste ! Chaque puce est un barreau. ↑ pour grimper.',
    wall: 'Un bouton… impossible de passer. Les boutons sont des murs. Saute par-dessus !',
    drop: 'Astuce : ↓ sur une plateforme pour passer au travers.',
    locked: 'Verrouillé… il me manque des correctifs. R pour remonter en haut de la page.',
    ice: 'Ce paragraphe est de la glace fine. Je ne dois pas traîner dessus !',
    spring: 'Un champ de formulaire… ça rebondit ! Garde ↓ pour passer au travers.',
    ammo: 'Des boules de neige dans les <span> ! X pour tirer.',
    den: 'Un bug ! Les <div> en sont infestés. Une boule de neige (X), ou saute-lui dessus.',
    hatch: 'Ce bouton barre toute la page. Heureusement, c\'est une trappe : ↓ pour passer.',
    frozen: 'Ce correctif est pris dans la glace. Tire dessus avec X !',
    caged: 'Correctif verrouillé. L\'interrupteur est tout en bas de cette échelle.',
    unlocked: 'Clic ! Maintenant, je remonte l\'échelle chercher le correctif.',
    empty: 'Plus de neige… J\'en refais une.',
    ko: 'Les bugs m\'ont eu. Je repars du haut, mais je garde mes correctifs.',
    collect: function (n, t) {
      if (n === t) return 'Correctif ' + n + '/' + t + ' ! Vite, au bouton de redémarrage !';
      return ['Correctif ' + n + '/' + t + ' appliqué. Le ventilateur se calme.',
              'Correctif ' + n + '/' + t + '. Je sens le noyau qui se réveille…',
              'Correctif ' + n + '/' + t + '. Encore un effort !'][(n - 1) % 3];
    },
    idle: 'Flèches pour bouger, Espace pour sauter (maintenu : je plane), X pour tirer.',
    win: 'Système redémarré. Merci de m\'avoir prêté votre page !'
  };

  /* --------------------------------------------------------------- helpers */
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function docRect(node, textOnly) {
    var b = null;
    if (textOnly) {
      var r = document.createRange();
      r.selectNodeContents(node);
      b = r.getBoundingClientRect();
      if (!b.width || !b.height) b = null;
    }
    if (!b) b = node.getBoundingClientRect();
    return { x: b.left + window.scrollX, y: b.top + window.scrollY, w: b.width, h: b.height };
  }
  function usable(node) {
    if (node.closest('.pgt-ui,.pgt-layer,[data-penguin="ignore"]')) return false;
    for (var p = node; p && p !== document.body; p = p.parentElement) {
      var cs = getComputedStyle(p);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
      if (cs.position === 'fixed' || cs.position === 'sticky') return false;
    }
    var b = node.getBoundingClientRect();
    return b.width > 4 && b.height >= 1;
  }
  function hit(a, r) { return a.x < r.x + r.w && a.x + a.w > r.x && a.y < r.y + r.h && a.y + a.h > r.y; }
  function overlapX(a, r) { return a.x + a.w > r.x + 2 && a.x < r.x + r.w - 2; }

  var AUTO = [
    ['platform', 'h1,h2,h3,h4,h5,h6,img,svg,hr,table,pre,blockquote,video,canvas'],
    ['ladder', 'ul,ol'],
    ['wall', 'button,input[type=button],input[type=submit],a.btn,a.button,[role=button]'],
    ['spring', 'input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea'],
    ['ice', 'p'],
    ['ammo', 'span'],
    ['den', 'div']
  ];
  var TYPES = AUTO.map(function (a) { return a[0]; }).concat('goal');
  var LIMIT = { ammo: 10, den: 5 };

  function spread(list, n) {
    if (list.length <= n) return list;
    var out = [];
    for (var i = 0; i < n; i++) out.push(list[Math.floor((i + 0.5) * list.length / n)]);
    return out;
  }
  function suits(type, n) {
    var b = n.getBoundingClientRect();
    if (type === 'ice') return b.width >= 60 && n.textContent.trim().length > 0;
    if (type === 'ammo') return n.textContent.trim().length > 0 && !n.closest('button,a,[role=button]');
    if (type === 'den') {
      if (b.width < 120 || b.height < 40 || b.height > 700) return false;
      var cs = getComputedStyle(n);
      return parseFloat(cs.borderTopWidth) > 0 || !/^(transparent|rgba\(.*, 0\))$/.test(cs.backgroundColor);
    }
    return true;
  }

  function scan(goalEl) {
    var items = [], seen = new Set();
    document.querySelectorAll('[data-penguin]').forEach(function (n) {
      seen.add(n);
      var t = n.getAttribute('data-penguin');
      if (TYPES.indexOf(t) >= 0 && usable(n)) items.push({ el: n, type: t });
    });
    AUTO.forEach(function (pair) {
      var type = pair[0], found = [];
      document.querySelectorAll(pair[1]).forEach(function (n) {
        if (seen.has(n)) return;
        if (n.parentElement && n.parentElement.closest('svg')) return;
        if (type === 'ladder' && n.parentElement && n.parentElement.closest('ul,ol')) return;
        if (!suits(type, n) || !usable(n)) return;
        seen.add(n);
        found.push({ el: n, type: type });
      });
      items = items.concat(LIMIT[type] ? spread(found, LIMIT[type]) : found);
    });
    items.forEach(function (i) { i.r = docRect(i.el, /^(H[1-6]|P)$/.test(i.el.tagName)); });
    // Pas d'objectif désigné : le bouton le plus bas de la page.
    if (!items.some(function (i) { return i.type === 'goal'; })) {
      var walls = items.filter(function (i) { return i.type === 'wall'; })
        .sort(function (a, b) { return b.r.y - a.r.y; });
      var g = walls.filter(function (i) { return i.el === goalEl; })[0] || walls[0];
      if (g) g.type = 'goal';
    }
    return items;
  }

  /* ------------------------------------------------------------------ build */
  // Des murs qui barrent toute la largeur enfermeraient le pingouin : ils deviennent des trappes.
  function markHatches(walls) {
    var sorted = walls.slice().sort(function (a, b) { return a.r.y - b.r.y; });
    var need = CFG.w + 8, i = 0;
    while (i < sorted.length) {
      var group = [sorted[i]], bottom = sorted[i].r.y + sorted[i].r.h;
      while (++i < sorted.length && sorted[i].r.y < bottom + CFG.h + 4) {
        group.push(sorted[i]);
        bottom = Math.max(bottom, sorted[i].r.y + sorted[i].r.h);
      }
      var edge = 0, gap = 0;
      group.slice().sort(function (a, b) { return a.r.x - b.r.x; }).forEach(function (w) {
        gap = Math.max(gap, w.r.x - edge);
        edge = Math.max(edge, w.r.x + w.r.w);
      });
      gap = Math.max(gap, S.docW - edge);
      group.forEach(function (w) { w.hatch = gap < need || w.r.h > 100; });
    }
  }

  function buildWorld() {
    var de = document.documentElement;
    S.docW = de.clientWidth;
    S.docH = Math.max(document.body.scrollHeight, document.body.getBoundingClientRect().bottom + window.scrollY, window.innerHeight);
    function only(t) { return S.items.filter(function (i) { return i.type === t; }); }
    S.goal = only('goal')[0] || null;
    var walls = only('wall').concat(only('goal'));
    markHatches(walls);
    S.items.forEach(function (i) {
      if (!i.ov) { i.ov = el('div', 'pgt-ov ' + i.type); S.layer.insertBefore(i.ov, S.layer.firstChild); }
      i.ov.classList.toggle('hatch', !!i.hatch);
      if (i.type === 'goal') i.ov.classList.toggle('open', S.open);
      var r = i.r, o = i.ov.style;
      if (i.type === 'ammo') {
        i.pick = { x: r.x + r.w / 2 - 7, y: r.y - 10, w: 14, h: 14 };
        o.left = i.pick.x + 'px'; o.top = i.pick.y + 'px';
        return;
      }
      o.left = r.x + 'px'; o.top = r.y + 'px'; o.width = r.w + 'px';
      if (i.type === 'ladder' || i.type === 'wall' || i.type === 'goal') o.height = r.h + 'px';
      if (i.type === 'den' && !i.bug) {
        i.bug = { x: r.x + r.w * 0.6, y: 0, w: 24, h: 16, dir: 1, node: el('div', 'pgt-bug', BUG_SVG) };
        S.layer.appendChild(i.bug.node);
      }
    });
    S.solids = walls.filter(function (i) { return !i.hatch && !(i.type === 'goal' && S.open); });
    S.ladders = only('ladder');
    S.dens = only('den');
    S.ammos = only('ammo');
    S.platforms = only('platform').concat(only('ice'), only('spring'), S.dens);
    S.ladders.forEach(function (l) { S.platforms.push({ el: l.el, type: 'ladderTop', item: l, r: l.r }); });
    walls.forEach(function (w) {
      if (w.hatch && !(w.type === 'goal' && S.open)) S.platforms.push({ el: w.el, type: 'hatch', item: w, r: w.r });
    });
    S.fish.forEach(placeFish);
  }

  function pickStart() {
    var tops = S.items.filter(function (i) { return i.type === 'platform'; });
    if (!tops.length) tops = S.items.filter(function (i) { return i.type === 'ice' || i.type === 'den'; });
    return tops.sort(function (a, b) { return a.r.y - b.r.y; })[0] || null;
  }

  // Relit la page : elle peut changer pendant la partie (onglets, textes chargés…).
  function refresh() {
    if (!S || !S.p) return;
    var g = S.p.ground, base = g && (g.item || g), y0 = base && base.r ? base.r.y : 0;
    var old = new Map();
    S.items.forEach(function (i) { old.set(i.el, i); });
    S.items = scan(S.goal && S.goal.el).map(function (n) {
      var o = old.get(n.el);
      if (!o || o.type !== n.type) return n;
      old.delete(n.el);
      o.r = n.r;
      return o;
    });
    old.forEach(function (o) {
      o.gone = true;
      o.ov.remove();
      if (o.bug) o.bug.node.remove();
    });
    if (!S.startItem || S.startItem.gone) S.startItem = pickStart();
    S.fish.forEach(function (f) {
      if (f.got || !f.item.gone) return;
      var again = S.items.filter(function (i) { return i.el === f.item.el; })[0];
      var alt = S.items.filter(function (i) { return i.type === 'platform'; });
      if (again) { f.item = again; return; }
      if (!alt.length) return;
      f.item = alt[Math.floor(Math.random() * alt.length)];
      setKind(f, 'jump');
    });
    buildWorld();
    // Le sol a bougé sous ses pattes : le pingouin le suit.
    if (base && base.r && !base.gone) S.p.y += base.r.y - y0;
  }

  function setKind(f, kind) {
    f.kind = kind;
    f.frozen = kind === 'frozen';
    f.locked = kind === 'ladder';
    f.node.className = 'pgt-fish' + (f.frozen ? ' frozen' : f.locked ? ' locked' : '');
    if (f.sw) { f.sw.remove(); f.sw = null; }
    if (f.locked) { f.sw = el('div', 'pgt-switch'); S.layer.appendChild(f.sw); }
  }

  // Trois sortes de correctifs : à débloquer par une échelle, à dégeler, à attraper en sautant.
  function spawnFish() {
    var tall = S.ladders.filter(function (l) { return l.r.h >= 70; });
    var flats = S.items.filter(function (i) { return i.type === 'platform' && i !== S.startItem && i.r.w >= 40; })
      .sort(function (a, b) { return a.r.y - b.r.y; });
    var viaLadder = spread(tall, Math.min(tall.length, Math.ceil(CFG.patches / 3)));
    var others = spread(flats, CFG.patches - viaLadder.length);
    viaLadder.map(function (l) { return [l, 'ladder']; })
      .concat(others.map(function (i, n) { return [i, n % 2 ? 'jump' : 'frozen']; }))
      .forEach(function (c) {
        var f = { item: c[0], fx: 0.2 + Math.random() * 0.6, node: el('div', '', FISH_SVG), got: false };
        S.layer.appendChild(f.node);
        setKind(f, c[1]);
        S.fish.push(f);
        placeFish(f);
      });
    S.total = S.fish.length;
  }
  function placeFish(f) {
    if (f.got) return;
    var r = f.item.r;
    f.w = 22; f.h = 14;
    f.y = Math.max(6, r.y - (f.kind === 'jump' ? 100 : 32));
    [f.fx, 0.5, 0.1, 0.9, 0.3, 0.7].some(function (fx) {
      f.x = Math.max(4, Math.min(S.docW - 26, r.x + r.w * fx - 11));
      return !S.solids.some(function (w) { return hit({ x: f.x - 6, y: f.y - 6, w: 34, h: 26 }, w.r); });
    });
    f.node.style.left = f.x + 'px'; f.node.style.top = f.y + 'px';
    if (f.sw) {
      f.swr = { x: r.x, y: r.y + r.h - 12, w: r.w, h: 10 };
      f.sw.style.left = f.swr.x + 'px'; f.sw.style.top = f.swr.y + 'px'; f.sw.style.width = f.swr.w + 'px';
    }
  }

  function buildUI() {
    S.hud = el('div', 'pgt-ui pgt-hud',
      '<button class="pgt-x" title="Quitter (Échap)" aria-label="Quitter">✕</button>' +
      '<p class="sub">Kernel Panic Systems</p>' +
      '<h4>Le pingouin prend la page !</h4>' +
      '<p class="obj"></p>' +
      '<div class="fish"></div>' +
      '<p class="keys"><kbd>←</kbd><kbd>→</kbd> bouger · <kbd>Espace</kbd> sauter / planer · <kbd>X</kbd> tirer · <kbd>↑</kbd><kbd>↓</kbd> échelle · <kbd>R</kbd> réapparaître · <kbd>Échap</kbd> quitter</p>');
    S.hud.querySelector('.pgt-x').addEventListener('click', stop);
    document.body.appendChild(S.hud);
    S.bubble = el('div', 'pgt-bubble');
    S.layer.appendChild(S.bubble);
    if (window.matchMedia && matchMedia('(pointer:coarse)').matches) buildPad();
    updateHud();
  }
  function buildPad() {
    S.pad = el('div', 'pgt-ui pgt-pad',
      '<div><button data-k="left">◀</button><button data-k="right">▶</button></div>' +
      '<div><button data-k="down">▼</button><button data-k="up">▲</button><button data-k="fire">❄</button><button data-k="jump">⤒</button></div>');
    S.pad.querySelectorAll('button').forEach(function (b) {
      var k = b.getAttribute('data-k');
      function on(e) { e.preventDefault(); b.classList.add('on'); press(k, true); }
      function off(e) { e.preventDefault(); b.classList.remove('on'); press(k, false); }
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointercancel', off);
      b.addEventListener('pointerleave', off);
    });
    document.body.appendChild(S.pad);
  }
  function updateHud() {
    var got = S.fish.filter(function (f) { return f.got; }).length;
    var obj = S.won ? 'Mission accomplie. Le noyau tourne de nouveau.'
      : (got < S.total ? 'Récupère les poissons-correctifs cachés sur les éléments de la page.'
        : (S.goal ? 'Touche le bouton vert pour redémarrer le système !' : 'Tous les correctifs sont appliqués !'));
    S.hud.querySelector('.obj').textContent = obj;
    var fishes = '';
    for (var i = 0; i < S.total; i++) fishes += i < got ? '◆ ' : '◇ ';
    S.hud.querySelector('.fish').textContent = 'Correctifs : ' + fishes + ' ' + got + '/' + S.total +
      ' · Vies ' + S.hp + ' · Neige ' + S.ammo;
  }

  /* ------------------------------------------------------------------ story */
  function say(text, ms, now) {
    if (now) { S.queue = []; clearTimeout(S.talkT); S.talking = false; }
    S.queue.push({ text: text, ms: ms || Math.max(2400, text.length * 55) });
    if (!S.talking) nextLine();
  }
  function nextLine() {
    var line = S.queue.shift();
    if (!line) { S.talking = false; S.bubble.classList.remove('on'); return; }
    S.talking = true;
    S.bubble.textContent = line.text;
    S.bubble.classList.add('on');
    clearTimeout(S.talkT);
    S.talkT = setTimeout(nextLine, line.ms);
  }
  function once(flag, text) {
    if (S.flags[flag]) return;
    S.flags[flag] = true;
    say(text);
  }
  function poke(node, cls) {
    if (!node || !node.classList) return;
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
    setTimeout(function () { node.classList.remove(cls); }, 320);
  }

  /* ---------------------------------------------------------------- physics */
  function respawn() {
    var p = S.p, r = S.startItem ? S.startItem.r : { x: 40, y: 200, w: 100 };
    p.x = Math.max(4, Math.min(S.docW - p.w - 4, r.x + Math.min(30, r.w / 2))); p.y = r.y - 110;
    p.vx = 0; p.vy = 0; p.climb = null; p.ground = null; p.drop = 0; p.inv = 60; p.bounce = false;
  }

  function hurt(dir) {
    var p = S.p;
    if (p.inv > 0 || S.won) return;
    S.hp--;
    p.inv = 90; p.vx = dir * 8; p.vy = -6; p.climb = null; p.ground = null;
    if (S.hp <= 0) { S.hp = 3; say(STORY.ko, 0, true); respawn(); }
    updateHud();
  }

  function fire() {
    var p = S.p;
    if (S.won) return;
    if (S.ammo <= 0) { if (!S.talking) say(STORY.empty); return; }
    S.ammo--;
    var b = { x: p.x + p.w / 2 - 5, y: p.y + 8, w: 10, h: 10, vx: p.face * 7.5, vy: -1, life: 80, node: el('div', 'pgt-ball') };
    S.layer.appendChild(b.node);
    S.balls.push(b);
    updateHud();
  }

  function popup(x, y, text) {
    var pop = el('div', 'pgt-pop', text);
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
    S.layer.appendChild(pop);
    setTimeout(function () { pop.remove(); }, 950);
  }

  function update(dt) {
    var p = S.p, k = S.keys;
    var dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    if (dir) p.face = dir;
    if (dir || k.up || k.down || k.jump) S.idle = 0; else S.idle += dt;
    if (S.idle > 480 && !S.won) { S.idle = -1e9; say(STORY.idle); }
    if (p.inv > 0) p.inv -= dt;

    // --- échelles
    var cx = p.x + p.w / 2, lad = null;
    for (var i = 0; i < S.ladders.length; i++) {
      var L = S.ladders[i].r;
      if (cx > L.x && cx < L.x + L.w && p.y + p.h > L.y - 3 && p.y < L.y + L.h) { lad = S.ladders[i]; break; }
    }
    var soft = p.ground && !/^(wall|goal|floor)$/.test(p.ground.type);
    if (lad && !p.climb && ((k.up && p.y + p.h > lad.r.y + 6) || (k.down && soft))) {
      p.climb = lad; p.vx = 0; p.ground = null; soft = false;
      once('ladder', STORY.ladder);
    }
    if (lad !== p.climb) p.climb = null;

    // --- saut : tampon + temps « coyote »
    if (k.jumpEdge) { p.buffer = CFG.buffer; k.jumpEdge = false; }
    if (k.upEdge) { if (!lad) p.buffer = CFG.buffer; k.upEdge = false; }
    if (p.ground || p.climb) p.coyote = CFG.coyote; else p.coyote -= dt;
    p.buffer -= dt;

    if (p.climb) {
      p.vx = dir * CFG.speed * 0.7;
      p.vy = ((k.down ? 1 : 0) - (k.up ? 1 : 0)) * CFG.climb;
    } else {
      p.vx += (dir * CFG.speed - p.vx) * Math.min(1, CFG.accel * dt * (p.ground ? 1 : 0.35));
      // Espace maintenu pendant la chute : il plane
      p.vy = Math.min(p.vy + CFG.gravity * dt, k.jump && !k.down ? 2.4 : CFG.maxFall);
    }
    if (p.buffer > 0 && p.coyote > 0) {
      p.vy = -CFG.jump; p.climb = null; p.ground = null; p.buffer = 0; p.coyote = 0; soft = false;
    }
    if (p.vy >= 0) p.bounce = false;
    if (!k.jump && !k.up && p.vy < -4 && !p.climb && !p.bounce) p.vy += CFG.gravity * dt; // saut court

    if (k.down && soft) { p.drop = 12; p.dropY = p.ground.r.y; p.ground = null; } // un seul niveau à la fois
    if (p.drop > 0) p.drop -= dt;

    // --- axe X
    p.x += p.vx * dt;
    S.solids.forEach(function (w) {
      if (!hit(p, w.r)) return;
      if (p.vx > 0) p.x = w.r.x - p.w; else if (p.vx < 0) p.x = w.r.x + w.r.w;
      p.vx = 0;
      bumpWall(w);
    });
    if (p.x < 0) { p.x = 0; p.vx = 0; }
    if (p.x + p.w > S.docW) { p.x = S.docW - p.w; p.vx = 0; }

    // --- axe Y
    var prevBottom = p.y + p.h, wasEl = p.ground && p.ground.el, best = null;
    p.y += p.vy * dt;
    p.ground = null;
    S.solids.forEach(function (w) {
      if (!hit(p, w.r)) return;
      if (p.vy > 0) {
        p.y = w.r.y - p.h; p.vy = 0; p.ground = w;
        if (w.type === 'goal' && wasEl !== w.el) bumpWall(w);
      } else if (p.vy < 0) { p.y = w.r.y + w.r.h; p.vy = 0; bumpWall(w); }
    });
    if (!p.climb && !p.ground && p.vy >= 0) {
      S.platforms.forEach(function (q) {
        if (p.drop > 0 && q.r.y < p.dropY + 4) return;
        if (q.broken > 0 || (q.type === 'spring' && k.down) || !overlapX(p, q.r)) return;
        if (prevBottom <= q.r.y + 1 && p.y + p.h >= q.r.y && (!best || q.r.y < best.r.y)) best = q;
      });
    }
    if (best) {
      p.y = best.r.y - p.h;
      if (best.type === 'spring') {
        p.vy = -15.5; p.bounce = true; p.coyote = 0;
        poke(best.el, 'pgt-dip');
        once('spring', STORY.spring);
      } else { p.vy = 0; p.ground = best; }
    }
    if (p.y + p.h >= S.docH) { p.y = S.docH - p.h; p.vy = 0; p.ground = p.ground || { type: 'floor' }; }

    var g = p.ground;
    if (g && g.el && g.el !== wasEl) {
      if (g.type === 'platform') { poke(g.el, 'pgt-dip'); once('platform', STORY.platform); if (++S.landings > 3) once('drop', STORY.drop); }
      if (g.type === 'ice') once('ice', STORY.ice);
      if (g.type === 'hatch') { if (g.item.type === 'goal') bumpWall(g.item); else once('hatch', STORY.hatch); }
    }
    updateThings(dt);

    // --- objectif
    if (S.open && !S.won) {
      var o = S.goal && S.goal.r;
      if (!o || hit(p, { x: o.x - 4, y: o.y - 4, w: o.w + 8, h: o.h + 8 })) win();
    }
  }

  // Glace, munitions, bugs, boules de neige, correctifs
  function updateThings(dt) {
    var p = S.p;
    S.platforms.forEach(function (i) {
      if (i.type !== 'ice') return;
      if (i.broken > 0) {
        i.broken -= dt;
        if (i.broken <= 0) { i.ov.classList.remove('broken'); i.stand = 0; }
        return;
      }
      i.stand = p.ground === i ? (i.stand || 0) + dt : 0;
      i.ov.classList.toggle('cracking', i.stand > 25);
      if (i.stand > 60) { i.broken = 170; i.ov.classList.add('broken'); p.ground = null; p.coyote = 0; }
    });

    S.ammos.forEach(function (a) {
      if (a.used || !hit(p, a.pick)) return;
      a.used = true; a.ov.style.display = 'none';
      S.ammo = Math.min(9, S.ammo + 2);
      once('ammo', STORY.ammo);
      popup(a.pick.x, a.pick.y, '+2 neige');
      updateHud();
    });
    // Jamais à sec : le pingouin refait une boule au bout de 2 secondes.
    S.regen = S.ammo > 0 ? 0 : S.regen + dt;
    if (S.regen > 120) { S.ammo = 1; updateHud(); }

    S.dens.forEach(function (d) {
      var b = d.bug;
      if (b.dead) return;
      b.x += b.dir * 0.8 * dt;
      if (b.x < d.r.x) { b.x = d.r.x; b.dir = 1; }
      if (b.x + b.w > d.r.x + d.r.w) { b.x = d.r.x + d.r.w - b.w; b.dir = -1; }
      b.y = d.r.y - b.h;
      b.node.style.transform = 'translate(' + b.x + 'px,' + b.y + 'px)';
      if (Math.abs(b.x - p.x) < 180 && Math.abs(b.y - p.y) < 120) once('den', STORY.den);
      if (!hit(p, b) || p.y + p.h > d.r.y + 6) return; // sous la carte, on est à l'abri
      if (p.vy > 2 && p.y + p.h < b.y + 15) { squash(b); p.vy = -8; p.bounce = true; p.ground = null; }
      else hurt(p.x < b.x ? -1 : 1);
    });

    S.balls = S.balls.filter(function (b) {
      b.vy += 0.12 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      var stop = b.life <= 0;
      S.dens.forEach(function (d) { if (!stop && !d.bug.dead && hit(b, d.bug)) { squash(d.bug); stop = true; } });
      S.fish.forEach(function (f) {
        if (stop || f.got || !f.frozen || !hit(b, { x: f.x - 7, y: f.y - 7, w: f.w + 14, h: f.h + 14 })) return;
        f.frozen = false; f.node.classList.remove('frozen'); stop = true;
        popup(f.x, f.y, 'Crac !');
      });
      S.solids.forEach(function (w) { if (!stop && hit(b, w.r)) { poke(w.el, 'pgt-shake'); stop = true; } });
      if (stop) b.node.remove();
      else b.node.style.transform = 'translate(' + b.x + 'px,' + b.y + 'px)';
      return !stop;
    });

    S.fish.forEach(function (f) {
      if (f.got) return;
      if (f.locked && f.swr && hit(p, f.swr)) {
        f.locked = false; f.node.classList.remove('locked'); f.sw.classList.add('on');
        say(STORY.unlocked, 0, true);
      }
      if (!hit(p, f)) return;
      if (f.frozen) { once('frozen', STORY.frozen); return; }
      if (f.locked) { once('caged', STORY.caged); return; }
      f.got = true;
      f.node.remove();
      if (f.sw) f.sw.remove();
      popup(f.x, f.y, '+1 correctif');
      var got = S.fish.filter(function (x) { return x.got; }).length;
      say(STORY.collect(got, S.total), 0, true);
      if (got === S.total) openGoal();
      updateHud();
    });
  }

  function squash(b) {
    b.dead = true;
    b.node.remove();
    popup(b.x, b.y, 'Bug corrigé');
  }

  function bumpWall(w) {
    var now = performance.now();
    if (now - (w.t || 0) < 400) return;
    w.t = now;
    poke(w.el, 'pgt-shake');
    if (w.type !== 'goal') once('wall', STORY.wall);
    else if (!S.talking) say(STORY.locked);
  }

  function openGoal() {
    S.open = true;
    buildWorld();
  }

  function win() {
    S.won = true;
    updateHud();
    say(STORY.win, 4000);
    for (var i = 0; i < 70; i++) {
      var f = el('div', 'pgt-snow', i % 3 ? '❄' : '◆');
      f.style.left = Math.random() * 100 + 'vw';
      f.style.fontSize = (10 + Math.random() * 16) + 'px';
      f.style.animationDuration = (2 + Math.random() * 3) + 's';
      f.style.animationDelay = (Math.random() * 1.2) + 's';
      document.body.appendChild(f);
      S.temp.push(f);
    }
    setTimeout(function () {
      if (!S) return;
      card('Fin de l\'épisode', 'Système rétabli !',
        'Le pingouin a remis le noyau d\'aplomb en ' + Math.round((performance.now() - S.t0) / 1000) +
        ' s, en sautant de titre en titre. Votre page est intacte.',
        [['Rejouer', function () { stop(); start(); }], ['Quitter', stop, 'alt']]);
    }, 2200);
  }

  function card(kicker, title, text, buttons) {
    var c = el('div', 'pgt-ui pgt-card');
    var box = el('div');
    box.appendChild(el('p', 'k', kicker));
    var h = el('h3'); h.textContent = title; box.appendChild(h);
    var p = el('p'); p.textContent = text; box.appendChild(p);
    buttons.forEach(function (b) {
      var btn = el('button', b[2] || ''); btn.textContent = b[0];
      btn.addEventListener('click', function () { c.remove(); b[1](); });
      box.appendChild(btn);
    });
    c.appendChild(box);
    document.body.appendChild(c);
    S.temp.push(c);
    var first = box.querySelector('button');
    if (first) first.focus();
    return c;
  }

  /* ----------------------------------------------------------------- render */
  function render() {
    var p = S.p, n = S.node;
    n.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
    n.firstChild.style.transform = p.face < 0 ? 'scaleX(-1)' : '';
    var walking = p.ground && Math.abs(p.vx) > 0.4;
    n.className = 'pgt-peng' + (p.climb ? ' climb' : walking ? ' walk' : !p.ground ? ' air' : '');
    if (p.climb && Math.abs(p.vy) < 0.1 && !p.vx) n.className = 'pgt-peng';
    var half = Math.min(125, S.bubble.offsetWidth / 2 + 6);
    S.bubble.style.left = Math.max(window.scrollX + half, Math.min(window.scrollX + window.innerWidth - half, p.x + p.w / 2)) + 'px';
    if (p.inv > 0 && Math.floor(p.inv / 6) % 2) n.className += ' hurt';
    S.bubble.style.top = (p.y - 10) + 'px';

    // Caméra : suit le pingouin verticalement (et horizontalement si la page déborde)
    var H = window.innerHeight, sy = window.scrollY, ty = sy;
    var vy = p.y - sy;
    if (vy < H * 0.28) ty = p.y - H * 0.28;
    else if (vy + p.h > H * 0.68) ty = p.y + p.h - H * 0.68;
    var Wv = window.innerWidth, sx = window.scrollX, tx = sx;
    if (p.x - sx < 60) tx = p.x - 60; else if (p.x + p.w - sx > Wv - 60) tx = p.x + p.w - Wv + 60;
    if (Math.abs(ty - sy) > 0.5 || Math.abs(tx - sx) > 0.5) {
      window.scrollTo(sx + (tx - sx) * 0.18, sy + (ty - sy) * 0.18);
    }
  }

  function loop(t) {
    if (!S) return;
    var dt = Math.min((t - S.last) / 16.667, 2.5);
    S.last = t;
    if (!S.paused) {
      // sous-pas pour éviter de traverser les éléments fins
      var steps = Math.ceil(dt), sub = dt / steps;
      for (var i = 0; i < steps; i++) update(sub);
      render();
    }
    S.raf = requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------------ input */
  var KEYMAP = {
    ArrowLeft: 'left', a: 'left', q: 'left', A: 'left', Q: 'left',
    ArrowRight: 'right', d: 'right', D: 'right',
    ArrowUp: 'up', w: 'up', z: 'up', W: 'up', Z: 'up',
    ArrowDown: 'down', s: 'down', S: 'down',
    ' ': 'jump', x: 'fire', X: 'fire'
  };
  function press(k, down) {
    if (!S) return;
    if (k === 'jump' && down && !S.keys.jump) S.keys.jumpEdge = true;
    if (k === 'up' && down && !S.keys.up) S.keys.upEdge = true;
    if (k === 'fire' && down && !S.keys.fire) fire();
    S.keys[k] = down;
  }
  function onKey(e) {
    if (!S || e.ctrlKey || e.metaKey || e.altKey) return; // laisse Ctrl+R, Ctrl+C…
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.type === 'keydown' && e.key === 'Escape') { stop(); return; }
    if (e.type === 'keydown' && (e.key === 'r' || e.key === 'R')) { respawn(); return; }
    var k = KEYMAP[e.key];
    if (!k) return;
    if (document.querySelector('.pgt-card')) return;
    e.preventDefault();
    press(k, e.type === 'keydown');
  }
  function onBlur() { if (S) S.keys = {}; }
  var resizeT;
  function onResize() { clearTimeout(resizeT); resizeT = setTimeout(refresh, 150); }

  /* ------------------------------------------------------------- lifecycle */
  function ensureStyle() {
    if (document.getElementById('pgt-style')) return;
    var st = el('style'); st.id = 'pgt-style'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function start() {
    if (S) return;
    ensureStyle();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (launcher) launcher.style.display = 'none';
    S = {
      keys: {}, flags: {}, queue: [], fish: [], temp: [], landings: 0, idle: 0,
      hp: 3, ammo: 3, regen: 0, balls: [],
      open: false, won: false, t0: performance.now(), last: performance.now(),
      scrollBehavior: document.documentElement.style.scrollBehavior
    };
    document.documentElement.style.scrollBehavior = 'auto';
    S.layer = el('div', 'pgt-layer');
    document.documentElement.appendChild(S.layer);
    S.items = scan();
    S.startItem = pickStart();
    buildWorld();
    spawnFish();
    if (S.total === 0) S.open = true;
    S.node = el('div', 'pgt-peng', PENGUIN_SVG);
    S.layer.appendChild(S.node);
    S.p = { x: 0, y: 0, w: CFG.w, h: CFG.h, vx: 0, vy: 0, face: 1, coyote: 0, buffer: 0, drop: 0, inv: 0 };
    respawn();
    buildUI();
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('keyup', onKey, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    S.refreshT = setInterval(refresh, 1500);
    S.paused = true;
    card('Chapitre 1', 'Kernel Panic',
      'Un serveur vient de planter. Son pingouin de garde atterrit dans cette page : titres-plateformes, listes-échelles, boutons-murs, formulaires-trampolines… et des bugs dans les div. Aidez-le à récupérer ' +
      S.total + ' poissons-correctifs et à relancer le système.',
      [['Jouer', function () {
        if (!S) return;
        S.paused = false; S.last = performance.now(); S.t0 = performance.now();
        STORY.intro.forEach(function (l) { say(l); });
      }], ['Plus tard', stop, 'alt']]);
    S.raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (!S) return;
    cancelAnimationFrame(S.raf);
    clearInterval(S.refreshT);
    clearTimeout(S.talkT);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('keyup', onKey, true);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('resize', onResize);
    S.layer.remove();
    if (S.hud) S.hud.remove();
    if (S.pad) S.pad.remove();
    S.temp.forEach(function (n) { n.remove(); });
    document.querySelectorAll('.pgt-dip,.pgt-shake').forEach(function (n) { n.classList.remove('pgt-dip', 'pgt-shake'); });
    document.documentElement.style.scrollBehavior = S.scrollBehavior;
    S = null;
    if (launcher) launcher.style.display = '';
  }

  /* --------------------------------------------------------------- launcher */
  var launcher = null;
  function init() {
    ensureStyle();
    if (!('noLauncher' in ds)) {
      launcher = el('button', 'pgt-ui pgt-launch', '🐧 Lancer le pingouin');
      launcher.type = 'button';
      launcher.addEventListener('click', start);
      document.body.appendChild(launcher);
    }
    if ('autostart' in ds) start();
  }

  window.PenguinTakeover = {
    start: start, stop: stop, isRunning: function () { return !!S; },
    // Outils de test : avance la simulation de n images sans attendre l'affichage.
    _state: function () { return S; },
    _tick: function (n) { for (var i = 0; S && i < (n || 1); i++) update(1); if (S) render(); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
