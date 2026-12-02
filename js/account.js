(function () {
  'use strict';

  var USERS_KEY = 'ror_users_v1';
  var SESSION_KEY = 'ror_session_v1';

  var ITEMS = [
    { id: 'unlock_boss',   icon: '👑', name: 'UNLOCK FINAL BOSS', desc: 'Skip the level requirement and face the Fog King now.',  price: 1500, once: true },
    { id: 'exp_small',     icon: '⭐', name: 'EXP BOOST S',       desc: 'Instantly gain 500 XP.',                                 price: 200,  xp: 500 },
    { id: 'exp_medium',    icon: '🌟', name: 'EXP BOOST M',       desc: 'Instantly gain 2,000 XP.',                               price: 700,  xp: 2000 },
    { id: 'exp_large',     icon: '💫', name: 'EXP BOOST L',       desc: 'Instantly gain 5,000 XP.',                               price: 1500, xp: 5000 }
  ];

  var MONEY_ITEMS = [
    { id: 'mode_meteor',   group: 'modes', icon: '☄️', name: 'METEOR MAYHEM',  desc: 'Unlock the dodge-and-answer arcade mode.',          php: 100,  grants: ['mode_meteor'] },
    { id: 'mode_tower',    group: 'modes', icon: '🗼', name: 'TOWER DEFENSE',  desc: 'Unlock the build-towers-and-defend strategy mode.', php: 100,  grants: ['mode_tower'] },
    { id: 'noads_monthly', group: 'ads',   icon: '🚫', name: 'NO ADS · MONTHLY', desc: 'Remove all ads. Billed every 30 days. Renew any time; days stack.', php: 50, days: 30, sub: true },
    { id: 'uploads_5',     group: 'uploads', icon: '📂', name: 'UPLOAD PACK',  desc: '5 reviewer file uploads. They never expire.',       php: 49, uploads: 5 }
  ];

  var MODE_LOCKS = { 'mode-meteor': { own: 'mode_meteor', name: 'METEOR MAYHEM', php: 100 }, 'mode-tower': { own: 'mode_tower', name: 'TOWER DEFENSE', php: 100 } };

  var PACKS = [
    { id: 'pack_20',   php: 20,   coins: 100,  bonus: '' },
    { id: 'pack_50',   php: 50,   coins: 275,  bonus: '+10% BONUS' },
    { id: 'pack_100',  php: 100,  coins: 600,  bonus: '+20% BONUS' },
    { id: 'pack_200',  php: 200,  coins: 1300, bonus: '+30% BONUS', best: false },
    { id: 'pack_500',  php: 500,  coins: 3500, bonus: '+40% BONUS', best: true },
    { id: 'pack_1000', php: 1000, coins: 7500, bonus: '+50% BONUS' }
  ];

  var FREE_UPLOADS = 1;   // every account gets this many free reviewer uploads
  var PAYMENT_MODE = 'test';

  function load(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { return false; }
  }
  function users() { return load(USERS_KEY, {}); }
  function session() { try { return localStorage.getItem(SESSION_KEY); } catch (e) { return null; } }
  function currentUser() { var k = session(); var u = k && users()[k]; return u ? u : null; }

  function toHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function randomSalt() {
    var a = new Uint8Array(16);
    (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.floor(Math.random() * 256); });
    return toHex(a);
  }
  function hashPassword(password, salt) {
    if (window.crypto && crypto.subtle) {
      var enc = new TextEncoder();
      return crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
        .then(function (key) {
          return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256);
        })
        .then(toHex);
    }

    var h = 5381, s = salt + password;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return Promise.resolve('weak' + (h >>> 0).toString(16));
  }

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(msg) {
    var t = $('toast');
    if (!t) { alert(msg); return; }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function fmt(n) { return Number(n).toLocaleString(); }
  function bridge() { return window.RealmBridge || null; }

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(function (s) { s.classList.add('hidden'); });
    var el = $(id); if (el) el.classList.remove('hidden');
    window.scrollTo(0, 0);
  }

  var listeners = [];

  function ownsFor(u, id) {
    if (!u) return false;
    var o = u.owned || {};
    if (id === 'no_ads') return !!(o.noads_forever || o.no_ads) || (u.noAdsUntil || 0) > Date.now();
    return !!o[id];
  }
  function uploadsLeftFor(u) {
    if (!u) return 0;
    return Math.max(0, FREE_UPLOADS - (u.freeUsed || 0)) + Math.max(0, u.uploadCredits || 0);
  }
  var API = {
    current: function () { var u = currentUser(); return u ? { name: u.name } : null; },
    owns: function (id) { return ownsFor(currentUser(), id); },
    onChange: function (fn) { listeners.push(fn); },
    openStore: function (section) { openStore(section); },
    openAccount: function () { openAccount(); },
    uploadsLeft: function () { return uploadsLeftFor(currentUser()); },
    useUpload: function () {
      var all = users(), key = session(), u = key && all[key];
      if (!u || uploadsLeftFor(u) <= 0) return false;
      if ((u.freeUsed || 0) < FREE_UPLOADS) u.freeUsed = (u.freeUsed || 0) + 1;
      else u.uploadCredits = (u.uploadCredits || 0) - 1;
      all[key] = u; save(USERS_KEY, all);
      return true;
    }
  };
  window.RealmAccount = API;
  function changed() {
    document.body.classList.toggle('no-ads', API.owns('no_ads'));
    refreshHeader();
    refreshModeLocks();
    listeners.forEach(function (fn) { try { fn(API.current()); } catch (e) {} });
    document.dispatchEvent(new CustomEvent('realm:account'));
  }

  function build() {
    var shell = document.querySelector('.app-shell');
    var footer = shell.querySelector('footer');

    var auth = document.createElement('section');
    auth.id = 'auth-screen'; auth.className = 'screen hidden';
    footer.parentNode.insertBefore(auth, footer);

    var store = document.createElement('section');
    store.id = 'store-screen'; store.className = 'screen hidden';
    footer.parentNode.insertBefore(store, footer);

    var stats = document.querySelector('.top-stats');
    var acc = document.createElement('button');
    acc.id = 'account-button'; acc.type = 'button'; acc.className = 'stat account-chip';
    acc.addEventListener('click', openAccount);
    stats.insertBefore(acc, $('sound-button'));

    var row = document.querySelector('#home-screen .button-row');
    if (row) {
      var sb = document.createElement('button');
      sb.id = 'store-button'; sb.className = 'btn btn-secondary'; sb.textContent = '🛒 STORE';
      sb.addEventListener('click', openStore);
      row.appendChild(sb);
    }
    refreshHeader();

    var grid = document.querySelector('.mode-grid');
    if (grid) grid.addEventListener('click', function (e) {
      var card = e.target.closest ? e.target.closest('.mode-card') : null;
      var lock = card && MODE_LOCKS[card.id];
      if (!lock || API.owns(lock.own)) return;
      e.stopPropagation(); e.preventDefault();
      toast('🔒 ' + lock.name + ' is locked. Unlock it in the store for ₱' + lock.php + '.');
      openStore('modes');
    }, true);
    setInterval(function () { document.body.classList.toggle('no-ads', API.owns('no_ads')); }, 30000);
  }

  function refreshModeLocks() {
    Object.keys(MODE_LOCKS).forEach(function (id) {
      var card = $(id); if (!card) return;
      var lock = MODE_LOCKS[id], locked = !API.owns(lock.own);
      card.classList.toggle('locked', locked);
      var badge = card.querySelector('.lock-badge');
      if (locked && !badge) { badge = document.createElement('span'); badge.className = 'lock-badge'; card.appendChild(badge); }
      if (badge) { if (locked) badge.textContent = '🔒 ₱' + lock.php; else badge.remove(); }
    });
  }

  function refreshHeader() {
    var b = $('account-button'); if (!b) return;
    var u = currentUser();
    b.textContent = u ? '👤 ' + u.name : '👤 LOG IN';
    b.title = u ? 'Your account' : 'Log in or create an account';
  }

  var mode = 'login';

  function openAccount() {
    var u = currentUser();
    if (u) renderProfile(u); else renderAuth();
    showScreen('auth-screen');
  }

  function renderAuth() {
    var el = $('auth-screen');
    el.innerHTML =
      '<div class="section-heading"><p class="eyebrow">WELCOME, ADVENTURER</p>' +
      '<h2>' + (mode === 'login' ? 'LOG IN' : 'CREATE ACCOUNT') + '</h2>' +
      '<p>' + (mode === 'login' ? 'Welcome back! Log in to use your store purchases.' : 'Make an account to buy upgrades in the store.') + '</p></div>' +
      '<div class="panel auth-box">' +
        '<div class="auth-tabs" role="tablist">' +
          '<button type="button" role="tab" class="auth-tab' + (mode === 'login' ? ' active' : '') + '" data-mode="login">LOG IN</button>' +
          '<button type="button" role="tab" class="auth-tab' + (mode === 'signup' ? ' active' : '') + '" data-mode="signup">CREATE ACCOUNT</button>' +
        '</div>' +
        '<form id="auth-form" autocomplete="on" novalidate>' +
          '<label class="auth-label" for="auth-user">USERNAME</label>' +
          '<input id="auth-user" class="answer-input" type="text" autocomplete="username" maxlength="16" autocapitalize="off" spellcheck="false">' +
          '<label class="auth-label" for="auth-pass">PASSWORD</label>' +
          '<input id="auth-pass" class="answer-input" type="password" autocomplete="' + (mode === 'login' ? 'current-password' : 'new-password') + '">' +
          (mode === 'signup'
            ? '<label class="auth-label" for="auth-pass2">CONFIRM PASSWORD</label><input id="auth-pass2" class="answer-input" type="password" autocomplete="new-password">'
            : '') +
          '<div id="auth-error" class="form-errors hidden" role="alert"></div>' +
          '<button id="auth-submit" class="btn btn-primary" type="submit">' + (mode === 'login' ? '▶ LOG IN' : '✦ CREATE ACCOUNT') + '</button>' +
        '</form>' +
        '<p class="microcopy auth-note">Your account is saved on this device only.</p>' +
      '</div>' +
      '<div class="button-row"><button id="auth-guest" class="btn btn-secondary">← CONTINUE AS GUEST</button></div>';

    el.querySelectorAll('.auth-tab').forEach(function (t) {
      t.addEventListener('click', function () { mode = t.getAttribute('data-mode'); renderAuth(); $('auth-user').focus(); });
    });
    $('auth-guest').addEventListener('click', function () { showScreen('home-screen'); });
    $('auth-form').addEventListener('submit', function (e) { e.preventDefault(); submitAuth(); });
  }

  function authError(msg) {
    var e = $('auth-error'); if (!e) return;
    e.textContent = msg; e.classList.toggle('hidden', !msg);
  }

  function submitAuth() {
    var name = $('auth-user').value.trim();
    var pass = $('auth-pass').value;
    var key = name.toLowerCase();
    var btn = $('auth-submit');
    authError('');

    if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) return authError('Username must be 3-16 letters, numbers or underscores.');
    if (pass.length < 6) return authError('Password must be at least 6 characters.');

    var all = users();
    btn.disabled = true;

    if (mode === 'signup') {
      if (pass !== $('auth-pass2').value) { btn.disabled = false; return authError('The passwords do not match.'); }
      if (all[key]) { btn.disabled = false; return authError('That username is taken. Try another one.'); }
      var salt = randomSalt();
      hashPassword(pass, salt).then(function (hash) {
        all[key] = { name: name, salt: salt, hash: hash, created: Date.now(), owned: {} };
        if (!save(USERS_KEY, all)) { btn.disabled = false; return authError('Could not save. Is browser storage blocked?'); }
        try { localStorage.setItem(SESSION_KEY, key); } catch (e) {}
        toast('Account created. Welcome, ' + name + '!');
        changed(); showScreen('home-screen');
      });
    } else {
      var u = all[key];
      if (!u) { btn.disabled = false; return authError('Wrong username or password.'); }
      hashPassword(pass, u.salt).then(function (hash) {
        if (hash !== u.hash) { btn.disabled = false; return authError('Wrong username or password.'); }
        try { localStorage.setItem(SESSION_KEY, key); } catch (e) {}
        toast('Welcome back, ' + u.name + '!');
        changed(); showScreen('home-screen');
      });
    }
  }

  function renderProfile(u) {
    var owned = ITEMS.filter(function (i) { return i.once && u.owned && u.owned[i.id]; }).map(function (i) { return i.icon + ' ' + i.name; });
    if (ownsFor(u, 'mode_meteor')) owned.push('☄️ METEOR MAYHEM');
    if (ownsFor(u, 'mode_tower')) owned.push('🗼 TOWER DEFENSE');
    if (ownsFor(u, 'no_ads')) owned.push('🚫 NO ADS · ' + adsLeft(u));
    owned.push('📂 REVIEWER UPLOADS LEFT: ' + uploadsLeftFor(u));
    var el = $('auth-screen');
    el.innerHTML =
      '<div class="section-heading"><p class="eyebrow">YOUR ACCOUNT</p><h2>' + esc(u.name.toUpperCase()) + '</h2>' +
      '<p>Member since ' + new Date(u.created).toLocaleDateString() + '</p></div>' +
      '<div class="panel auth-box"><h3>Your upgrades</h3>' +
        (owned.length
          ? '<ul class="owned-list">' + owned.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'
          : '<p>No upgrades yet. Visit the store to get some.</p>') +
      '</div>' +
      '<div class="button-row">' +
        '<button id="prof-store" class="btn btn-primary">🛒 STORE</button>' +
        '<button id="prof-back" class="btn btn-secondary">← MAIN MENU</button>' +
        '<button id="prof-out" class="btn btn-small btn-danger">LOG OUT</button>' +
      '</div>';
    $('prof-store').addEventListener('click', openStore);
    $('prof-back').addEventListener('click', function () { showScreen('home-screen'); });
    $('prof-out').addEventListener('click', function () {
      try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
      mode = 'login'; changed(); toast('Logged out.'); showScreen('home-screen');
    });
  }

  function openStore(section) {
    renderStore(); showScreen('store-screen');
    if (typeof section === 'string') {
      var target = $('store-' + section);
      if (target) setTimeout(function () { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
    }
  }
  function adsLeft(u) {
    if (u.owned && (u.owned.noads_forever || u.owned.no_ads)) return 'FOREVER';
    var ms = (u.noAdsUntil || 0) - Date.now();
    if (ms <= 0) return 'EXPIRED';
    var h = Math.ceil(ms / 3600000);
    return h >= 48 ? Math.ceil(h / 24) + ' DAYS LEFT' : h + 'H LEFT';
  }
  function moneyOwned(u, item) {
    if (!u) return false;
    if (item.grants) return item.grants.every(function (g) { return ownsFor(u, g); });
    if (item.forever) return !!(u.owned && u.owned[item.id]);
    if (item.sub) return !!(u.owned && (u.owned.noads_forever || u.owned.no_ads));   // old lifetime owners stay covered
    return false;
  }
  function moneyCard(u, item) {
    var done = moneyOwned(u, item);
    var active = !done && item.days && ownsFor(u, 'no_ads');
    var label = done ? '✓ UNLOCKED' : '₱' + fmt(item.php);
    if (item.forever && done) label = '✓ OWNED';
    if (item.sub) label = done ? '✓ LIFETIME' : (active ? 'RENEW · ₱' + fmt(item.php) + '/MO' : 'SUBSCRIBE · ₱' + fmt(item.php) + '/MO');
    var extra = active ? '<br><b class="ads-left">ACTIVE · ' + adsLeft(u) + '</b>' : '';
    if (item.uploads) extra = '<br><b class="ads-left">' + (u ? 'YOU HAVE ' + uploadsLeftFor(u) + ' LEFT' : 'LOG IN TO BUY') + '</b>';
    return '<article class="store-card' + (done ? ' owned' : '') + (item.best ? ' best' : '') + '">' +
      (item.best ? '<span class="pack-flag">BEST VALUE</span>' : '') +
      '<span class="store-icon">' + item.icon + '</span><h3>' + item.name + '</h3><p>' + item.desc +
      extra + '</p>' +
      '<button class="btn ' + (done ? 'btn-secondary' : 'btn-primary') + ' btn-small buy-money" data-id="' + item.id + '"' + (done ? ' disabled' : '') + '>' + label + '</button></article>';
  }

  function renderStore() {
    var u = currentUser();
    var b = bridge();
    var coins = b && b.getCoins ? b.getCoins() : 0;
    var el = $('store-screen');

    el.innerHTML =
      '<div class="section-heading"><p class="eyebrow">THE TRAVELING MERCHANT</p><h2>STORE</h2>' +
      '<p>Buy modes, upload packs and ad removal with pesos. Spend coins on upgrades.</p></div>' +
      '<div class="panel store-bar"><span>🪙 <b id="store-coins">' + fmt(coins) + '</b> coins</span>' +
        (u ? '<span>👤 ' + esc(u.name) + '</span>'
           : '<button id="store-login" class="btn btn-small btn-primary">LOG IN TO BUY</button>') +
      '</div>' +
      '<h3 class="store-heading" id="store-modes">🎮 GAME MODES' + (PAYMENT_MODE === 'test' ? ' <span class="test-badge">TEST MODE · FREE</span>' : '') + '</h3>' +
      '<p class="store-note">Realm of Recall is always free. Unlock more ways to play:</p>' +
      '<div class="store-grid">' + MONEY_ITEMS.filter(function (i) { return i.group === 'modes'; }).map(function (i) { return moneyCard(u, i); }).join('') + '</div>' +
      '<h3 class="store-heading" id="store-ads">🚫 REMOVE ADS · MONTHLY' + (PAYMENT_MODE === 'test' ? ' <span class="test-badge">TEST MODE · FREE</span>' : '') + '</h3>' +
      '<div class="store-grid">' + MONEY_ITEMS.filter(function (i) { return i.group === 'ads'; }).map(function (i) { return moneyCard(u, i); }).join('') + '</div>' +
      '<h3 class="store-heading" id="store-uploads">📂 REVIEWER UPLOADS' + (PAYMENT_MODE === 'test' ? ' <span class="test-badge">TEST MODE · FREE</span>' : '') + '</h3>' +
      '<p class="store-note">Uploading a reviewer file in EDIT THE REALM uses 1 upload. Every account gets ' + FREE_UPLOADS + ' free upload.</p>' +
      '<div class="store-grid">' + MONEY_ITEMS.filter(function (i) { return i.group === 'uploads'; }).map(function (i) { return moneyCard(u, i); }).join('') + '</div>' +
      '<h3 class="store-heading" id="store-coins-section">🪙 BUY COINS' + (PAYMENT_MODE === 'test' ? ' <span class="test-badge">TEST MODE · FREE</span>' : '') + '</h3>' +
      '<div class="store-grid pack-grid">' +
      PACKS.map(function (k) {
        return '<article class="store-card pack' + (k.best ? ' best' : '') + '">' +
          (k.best ? '<span class="pack-flag">BEST VALUE</span>' : '') +
          '<span class="store-icon">🪙</span><h3>' + fmt(k.coins) + ' COINS</h3>' +
          '<p>' + (k.bonus || '&nbsp;') + '</p>' +
          '<button class="btn btn-primary btn-small buy-coins" data-id="' + k.id + '">₱' + fmt(k.php) + '</button></article>';
      }).join('') +
      '</div>' +
      '<h3 class="store-heading">🛒 UPGRADES</h3>' +
      '<div class="store-grid">' +
      ITEMS.map(function (i) {
        var owned = i.once && u && u.owned && u.owned[i.id];
        return '<article class="store-card' + (owned ? ' owned' : '') + '">' +
          '<span class="store-icon">' + i.icon + '</span><h3>' + i.name + '</h3><p>' + i.desc + '</p>' +
          '<button class="btn ' + (owned ? 'btn-secondary' : 'btn-primary') + ' btn-small buy" data-id="' + i.id + '"' + (owned ? ' disabled' : '') + '>' +
          (owned ? '✓ OWNED' : '🪙 ' + fmt(i.price)) + '</button></article>';
      }).join('') +
      '</div>' +
      '<div class="button-row"><button id="store-back" class="btn btn-secondary">← MAIN MENU</button></div>';

    $('store-back').addEventListener('click', function () { showScreen('home-screen'); });
    if ($('store-login')) $('store-login').addEventListener('click', function () { mode = 'login'; openAccount(); });
    el.querySelectorAll('.buy').forEach(function (btn) {
      btn.addEventListener('click', function () { buy(btn.getAttribute('data-id')); });
    });
    el.querySelectorAll('.buy-coins').forEach(function (btn) {
      btn.addEventListener('click', function () { buyCoins(btn.getAttribute('data-id')); });
    });
    el.querySelectorAll('.buy-money').forEach(function (btn) {
      btn.addEventListener('click', function () { buyMoney(btn.getAttribute('data-id')); });
    });
  }

  function buyMoney(id) {
    var item = MONEY_ITEMS.filter(function (i) { return i.id === id; })[0];
    var all = users(), key = session(), u = key && all[key];
    if (!u) { toast('Log in or create an account first.'); mode = 'login'; return openAccount(); }
    if (PAYMENT_MODE === 'off') return toast('Purchases are coming soon.');
    if (moneyOwned(u, item)) return toast('You already own this.');

    startCheckout({ label: item.name, php: item.php, per: item.sub ? ' per month' : '' }, u).then(function (paid) {
      if (!paid) return;
      u.owned = u.owned || {};
      var now = Date.now();
      if (item.uploads) u.uploadCredits = (u.uploadCredits || 0) + item.uploads;
      if (item.grants) item.grants.forEach(function (g) { u.owned[g] = now; });
      if (item.forever) u.owned[item.id] = now;
      if (item.days) u.noAdsUntil = Math.max(now, u.noAdsUntil || 0) + item.days * 86400000;
      u.purchases = u.purchases || [];
      u.purchases.push({ item: item.id, php: item.php, at: now, mode: PAYMENT_MODE });
      all[key] = u; save(USERS_KEY, all);
      toast(item.uploads ? '+' + item.uploads + ' uploads added!' : (item.sub ? 'Subscribed! ' + adsLeft(u) : item.name + ' unlocked!'));
      changed(); renderStore();
    });
  }

  function buyCoins(id) {
    var pack = PACKS.filter(function (k) { return k.id === id; })[0];
    var all = users(), key = session(), u = key && all[key];
    var b = bridge();

    if (!u) { toast('Log in or create an account first.'); mode = 'login'; return openAccount(); }
    if (!b || !b.addCoins) return toast('The store is not connected to the game yet.');
    if (PAYMENT_MODE === 'off') return toast('Coin packs are coming soon.');

    startCheckout({ label: fmt(pack.coins) + ' coins', php: pack.php }, u).then(function (paid) {
      if (!paid) return;
      b.addCoins(pack.coins);
      u.purchases = u.purchases || [];
      u.purchases.push({ pack: pack.id, php: pack.php, coins: pack.coins, at: Date.now(), mode: PAYMENT_MODE });
      all[key] = u; save(USERS_KEY, all);
      toast('+' + fmt(pack.coins) + ' coins added!');
      renderStore();
    });
  }

  function startCheckout(thing, user) {
    if (PAYMENT_MODE === 'test') {
      return Promise.resolve(window.confirm('TEST MODE: no real payment.\nGet ' + thing.label + ' (₱' + fmt(thing.php) + (thing.per || '') + ') for free?'));
    }
    return Promise.resolve(false);
  }

  function buy(id) {
    var item = ITEMS.filter(function (i) { return i.id === id; })[0];
    var all = users(), key = session(), u = key && all[key];
    var b = bridge();

    if (!u) { toast('Log in or create an account first.'); mode = 'login'; return openAccount(); }
    if (!b || !b.getCoins || !b.addCoins) return toast('The store is not connected to the game yet.');
    if (item.once && u.owned && u.owned[id]) return toast('You already own this.');
    if (b.getCoins() < item.price) return toast('Not enough coins. You need ' + fmt(item.price - b.getCoins()) + ' more.');
    if (item.xp && !b.addXP) return toast('EXP is not connected to the game yet.');
    if (!window.confirm('Buy ' + item.name + ' for ' + fmt(item.price) + ' coins?')) return;

    b.addCoins(-item.price);
    if (item.xp) b.addXP(item.xp);
    if (item.once) { u.owned = u.owned || {}; u.owned[id] = Date.now(); all[key] = u; save(USERS_KEY, all); }

    toast(item.xp ? '+' + fmt(item.xp) + ' XP!' : item.name + ' unlocked!');
    changed(); renderStore();
  }

  function init() { build(); changed(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();