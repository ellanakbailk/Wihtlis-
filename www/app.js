/*
 * Wishlist Berdua (Duaan) — app engine.
 *
 * Screens consolidated from the Google Stitch export (stitch-export/):
 *   home_dashboard_shared_feed · add_item_via_shared_link · item_detail_video_maps
 *   split_goal_patungan_tracker · couple_space_special_moments · invite_qr_pair_modal
 *   (+ dark-mode variants, applied here via [data-theme="dark"] tokens)
 *
 * Data flows:
 *   UI state ──► localStorage (local mode, always works/offline)
 *            └─► Firestore rooms/{roomCode}/items (when WB_FIREBASE.enabled,
 *                see firebase-config.js) — onSnapshot re-renders both phones.
 * Sharing in: WBParser (parser.js) + Android ACTION_SEND via the
 * ShareIntent Capacitor plugin (native, see android/.../ShareIntentPlugin.java).
 */
(function () {
  'use strict';

  /* ============================== helpers ============================== */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var uid = function (p) { return (p || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); };
  var WB = window.WBParser;
  var formatIDR = WB.formatIDR, parseIDR = WB.parseIDR;
  var IMG = window.WB_IMAGES || {};
  var AVATAR = {
    tania: IMG.Tania || '', dinda: IMG.Dinda || ''
  };
  var MEMBER_NAMES = { tania: 'Tania', dinda: 'Dinda' };
  var CATEGORIES = {
    kuliner: 'Kuliner & Cafe', liburan: 'Liburan',
    barang: 'Barang Impian', kado: 'Kado'
  };
  var PLATFORM_ICON = {
    tiktok: 'smart_display', instagram: 'movie', maps: 'location_on',
    shopee: 'shopping_bag', youtube: 'smart_display', web: 'link'
  };

  function icon(name, cls) {
    return '<span class="material-symbols-outlined ' + (cls || '') + '" aria-hidden="true">' + esc(name) + '</span>';
  }
  function avatarImg(userId, alt) {
    var src = AVATAR[userId] || '';
    return '<span class="avatar"><img src="' + esc(src) + '" alt="' + esc(alt || MEMBER_NAMES[userId] || '') + '" loading="lazy" onerror="this.remove()"></span>';
  }
  function fmtWhen(ts) {
    if (!ts) return '';
    var d = new Date(ts), now = new Date();
    var dayStart = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
    var diff = Math.round((dayStart(now) - dayStart(d)) / 86400000);
    var time = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
    if (diff === 0) return 'Hari ini, ' + time;
    if (diff === 1) return 'Kemarin, ' + time;
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + time;
  }
  function daysUntil(month, day) {
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var next = new Date(now.getFullYear(), month - 1, day);
    if (next < now) next.setFullYear(next.getFullYear() + 1);
    return Math.round((next - now) / 86400000);
  }

  /* ============================== seed data ============================== */
  function seedState() {
    var now = Date.now();
    var members = {
      tania: { id: 'tania', name: 'Tania' },
      dinda: { id: 'dinda', name: 'Dinda' }
    };
    function c(user, amount, daysAgo, note) {
      return { id: uid('c'), by: user, amount: amount, at: now - daysAgo * 86400000, note: note || '' };
    }
    var items = [
      {
        id: 'wish-cafe-lembang', title: 'Hidden Gem Cafe Lembang', price: 185000,
        category: 'kuliner', platform: 'tiktok', platformLabel: 'TikTok',
        url: 'https://vt.tiktok.com/ZS2k9xLm/', type: 'video-page', directVideoUrl: '', embedUrl: '',
        image: IMG['Hidden Gem Cafe Lembang'] || '', location: 'Lembang, Bandung',
        locationName: 'Kopi Konon Lembang', address: 'Jl. Maribaya No. 42, Lembang, Kab. Bandung Barat',
        mapsQuery: 'Kopi Konon Lembang, Jl. Maribaya No. 42, Lembang, Kab. Bandung Barat',
        surprise: false, purchased: false, purchasedBy: '', purchasedAt: 0,
        priority: 'high', favorite: true, createdBy: 'dinda', createdAt: now - 2 * 86400000,
        patungan: false, targetPrice: 185000, targetDateLabel: '',
        contributions: [],
        comments: [
          { id: uid('cm'), by: 'dinda', text: 'Sabtu pagi jam 9 yuk ke sini, sekalian cobain croissant almond-nya!', at: now - 86400000 - 3600000 },
          { id: uid('cm'), by: 'tania', text: 'Gas! Aku pakai jaket cream biar senada sama tempatnya.', at: now - 3600000 }
        ],
        note: 'Sabtu pagi jam 9 yuk ke sini, sekalian cobain croissant almond-nya!'
      },
      {
        id: 'wish-sony-zve10', title: 'Sony ZV-E10 Vlogging Kit', price: 9500000,
        category: 'barang', platform: 'shopee', platformLabel: 'Shopee',
        url: 'https://shopee.co.id/search?keyword=sony+zv-e10+vlogging+kit',
        type: 'shop', directVideoUrl: '', embedUrl: '',
        image: IMG['Sony ZV-E10 Vlogging Kit'] || '', location: '', locationName: '', address: '', mapsQuery: '',
        surprise: false, purchased: false, purchasedBy: '', purchasedAt: 0,
        priority: '', favorite: false, createdBy: 'tania', createdAt: now - 5 * 86400000,
        patungan: true, targetPrice: 9500000, targetDateLabel: 'Target Juni 2027',
        contributions: [c('tania', 2475000, 20, 'Tabungan awal'), c('dinda', 1800000, 12, 'Cicilan pertama')], comments: [], note: ''
      },
      {
        id: 'wish-kopi-tuku', title: 'Kopi Tuku Weekend Box', price: 145000,
        category: 'kuliner', platform: 'maps', platformLabel: 'Maps',
        url: 'https://www.google.com/maps/search/?api=1&query=Kopi+Tuku',
        type: 'maps', directVideoUrl: '', embedUrl: '',
        image: IMG['Kopi Tuku Weekend Box'] || '', location: 'Jakarta', locationName: 'Kopi Tuku',
        address: '', mapsQuery: 'Kopi Tuku',
        surprise: false, purchased: false, purchasedBy: '', purchasedAt: 0,
        priority: '', favorite: false, createdBy: 'dinda', createdAt: now - 3 * 86400000,
        patungan: false, targetPrice: 145000, targetDateLabel: '',
        contributions: [], comments: [], note: ''
      },
      {
        id: 'wish-glamping-kintamani', title: 'Kintamani Glamping Escape', price: 3600000,
        category: 'liburan', platform: 'instagram', platformLabel: 'Reels',
        url: 'https://www.instagram.com/reel/C8KintamaniGlamping/',
        type: 'video-page', directVideoUrl: '', embedUrl: 'https://www.instagram.com/reel/C8KintamaniGlamping/embed',
        image: IMG['Kintamani Glamping Escape'] || '', location: 'Kintamani, Bali',
        locationName: 'Kintamani Glamping', address: 'Kintamani, Bangli, Bali',
        mapsQuery: 'Kintamani Glamping, Bali',
        surprise: false, purchased: false, purchasedBy: '', purchasedAt: 0,
        priority: '', favorite: true, createdBy: 'tania', createdAt: now - 9 * 86400000,
        patungan: true, targetPrice: 3600000, targetDateLabel: 'Target Maret 2027',
        contributions: [c('tania', 1200000, 30, 'Gaji pertama'), c('dinda', 960000, 18, 'Bonus proyek')], comments: [], note: ''
      },
      {
        id: 'wish-jellycat-bunny', title: 'Jellycat Bashful Bunny', price: 520000,
        category: 'kado', platform: 'shopee', platformLabel: 'Shopee',
        url: 'https://shopee.co.id/search?keyword=jellycat+bashful+bunny',
        type: 'shop', directVideoUrl: '', embedUrl: '',
        image: IMG['Jellycat Bashful Bunny'] || '', location: '', locationName: '', address: '', mapsQuery: '',
        surprise: true, purchased: true, purchasedBy: 'dinda', purchasedAt: now - 86400000,
        priority: '', favorite: false, createdBy: 'tania', createdAt: now - 14 * 86400000,
        patungan: false, targetPrice: 520000, targetDateLabel: '',
        contributions: [], comments: [], note: 'Jangan bilang-bilang ya 🤫'
      },
      {
        id: 'wish-pottery-kemang', title: 'Pottery Studio Kemang', price: 350000,
        category: 'liburan', platform: 'tiktok', platformLabel: 'TikTok',
        url: 'https://vt.tiktok.com/ZS8PotteryKemang/',
        type: 'video-page', directVideoUrl: '', embedUrl: '',
        image: IMG['Pottery Studio Kemang'] || '', location: 'Kemang, Jakarta Selatan',
        locationName: 'Pottery Studio Kemang', address: 'Kemang, Jakarta Selatan',
        mapsQuery: 'Pottery Studio Kemang, Jakarta Selatan',
        surprise: false, purchased: false, purchasedBy: '', purchasedAt: 0,
        priority: '', favorite: false, createdBy: 'dinda', createdAt: now - 4 * 86400000,
        patungan: false, targetPrice: 350000, targetDateLabel: '',
        contributions: [], comments: [], note: ''
      }
    ];
    return {
      version: 1,
      roomCode: '849215',
      roomName: 'Bucket List Berdua',
      currentUserId: 'tania',
      members: members,
      pairedAt: now - 715 * 86400000,
      settings: { dark: false, notifications: true, widget: true },
      items: items
    };
  }

  /* ============================== state ============================== */
  var LS_KEY = 'wb_state_v1';
  var state;
  try {
    var raw = localStorage.getItem(LS_KEY);
    state = raw ? JSON.parse(raw) : seedState();
    if (!state || !state.items) state = seedState();
  } catch (e) { state = seedState(); }

  var ui = {
    screen: 'home', category: 'all', detailId: null,
    editingId: null, formCategory: 'kuliner', formSurprise: false, formPatungan: false,
    parsed: null, contribItemId: '', contribWho: 'tania'
  };

  function saveLocal() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function me() { return state.currentUserId; }
  function otherUser() { return me() === 'tania' ? 'dinda' : 'tania'; }
  function memberName(id) {
    return (state.members[id] && state.members[id].name) || MEMBER_NAMES[id] || id || '';
  }
  function findItem(id) { return state.items.filter(function (i) { return i.id === id; })[0]; }

  /* Surprise Mode: purchase status is hidden from the item's creator. */
  function hiddenFromMe(item) {
    return !!(item && item.surprise && item.createdBy === me());
  }
  function contribTotal(item) {
    return (item.contributions || []).reduce(function (s, c) { return s + (Number(c.amount) || 0); }, 0);
  }
  function contribBy(item, user) {
    return (item.contributions || []).filter(function (c) { return c.by === user; })
      .reduce(function (s, c) { return s + (Number(c.amount) || 0); }, 0);
  }
  function goalTarget(item) { return Number(item.targetPrice || item.price) || 0; }
  function goalPct(item) {
    var t = goalTarget(item);
    return t > 0 ? Math.min(100, Math.round(contribTotal(item) / t * 100)) : 0;
  }
  function isGoal(item) { return !!(item.patungan || (item.contributions && item.contributions.length)); }

  /* ============================== cloud sync ============================== */
  var cloudMode = 'local';
  function persistItem(item) {
    saveLocal();
    if (window.WBCloud && cloudMode === 'firestore') {
      window.WBCloud.upsertItem(state.roomCode, item).catch(function () {});
    }
  }
  function connectCloud() {
    if (!window.WBCloud) return Promise.resolve();
    return window.WBCloud.init().then(function (st) {
      cloudMode = (st && st.mode) || 'local';
      updateSyncLabel();
      if (cloudMode === 'firestore') {
        return window.WBCloud.subscribeRoom(state.roomCode, function (items) {
          if (items && items.length) {
            state.items = items.map(normalizeItem);
            saveLocal();
            renderAll(false);
            toast('Sinkron dari partner — wishlist diperbarui', 'sync');
          } else if (items) {
            // Fresh cloud room: upload current local items once.
            state.items.forEach(function (it) { window.WBCloud.upsertItem(state.roomCode, it).catch(function () {}); });
          }
        }, function (err) { console.warn('[WB] subscribe error', err); });
      }
    }).catch(function () { cloudMode = 'local'; updateSyncLabel(); });
  }
  function normalizeItem(it) {
    it.contributions = it.contributions || [];
    it.comments = it.comments || [];
    it.targetPrice = it.targetPrice || it.price || 0;
    return it;
  }
  function updateSyncLabel() {
    var el = $('#syncModeLabel');
    if (el) el.textContent = cloudMode === 'firestore'
      ? 'Firestore — ruang ' + state.roomCode + ' (live)'
      : 'Lokal (perangkat ini) — aktifkan Firebase untuk sync 2 HP';
  }

  /* ============================== toast & modal ============================== */
  function toast(msg, ic) {
    var wrap = $('#toast-wrap');
    var t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = icon(ic || 'check_circle', 'fill') + '<span>' + esc(msg) + '</span>';
    wrap.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, 2600);
    setTimeout(function () { t.remove(); }, 3000);
  }
  var confirmResolve = null;
  function confirmDialog(text, yesLabel) {
    return new Promise(function (resolve) {
      confirmResolve = resolve;
      $('#confirmText').textContent = text;
      $('#btnConfirmYes').textContent = yesLabel || 'Ya, hapus';
      $('#confirmModal').classList.add('open');
    });
  }
  function closeConfirm(v) {
    $('#confirmModal').classList.remove('open');
    if (confirmResolve) confirmResolve(v);
    confirmResolve = null;
  }
  function copyText(text, okMsg) {
    function done() { toast(okMsg || 'Tersalin ke clipboard', 'content_copy'); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Tidak bisa menyalin otomatis — salin manual ya', 'error'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
  }

  /* ============================== navigation ============================== */
  var SCREEN_TITLES = { home: 'Wishlist', patungan: 'Patungan', kita: 'Kita', add: 'Tambah', detail: 'Detail' };
  function showScreen(name, pushHash) {
    ui.screen = name;
    $$('.screen').forEach(function (s) { s.classList.toggle('active', s.id === 'screen-' + name); });
    $$('.nav-item').forEach(function (b) { b.classList.toggle('active', b.dataset.nav === name); });
    document.body.dataset.screen = name;
    $('#app').classList.toggle('no-nav', !(name === 'add' || name === 'detail'));
    if (pushHash !== false) {
      try { history.replaceState(null, '', '#/' + name + (ui.detailId && name === 'detail' ? '/' + ui.detailId : '')); } catch (e) {}
    }
    window.scrollTo(0, 0);
    if (name === 'patungan') renderPatungan();
    if (name === 'kita') renderKita();
    if (name === 'home') renderHome();
  }
  function openDetail(id) {
    ui.detailId = id;
    renderDetail(id);
    showScreen('detail');
  }

  /* ============================== HOME ============================== */
  function statusForCard(item) {
    if (hiddenFromMe(item)) {
      return { cls: 'lock', icon: 'lock', label: 'Surprise Mode' };
    }
    if (item.purchased) return { cls: 'sage', icon: 'check_circle', label: 'Sudah Dibeli' };
    if (item.surprise) return { cls: 'lock', icon: 'lock', label: 'Surprise Mode' };
    if (isGoal(item)) return { cls: 'sage', icon: 'savings', label: 'Patungan ' + goalPct(item) + '%' };
    return { cls: '', icon: '', label: 'Belum Dibeli' };
  }
  function renderHome() {
    // header counts + avatars (rebuilt so names/avatar follow state)
    var fulfilled = state.items.filter(function (i) { return i.purchased && !hiddenFromMe(i); }).length;
    $('#homeCounts').textContent = state.items.length + ' Wishlist • ' + fulfilled + ' Terwujud';
    $('#homeAvatars').innerHTML =
      avatarImg('tania', 'Tania') +
      '<span class="heart-badge">' + icon('favorite', 'fill') + '</span>' +
      avatarImg('dinda', 'Dinda');
    $$('.js-couple-names').forEach(function (el) {
      el.textContent = memberName('tania') + ' & ' + memberName('dinda');
    });

    $$('#catChips .chip').forEach(function (c) {
      c.setAttribute('aria-pressed', c.dataset.cat === ui.category ? 'true' : 'false');
    });

    var list = state.items.filter(function (i) {
      return ui.category === 'all' || i.category === ui.category;
    });
    var grid = $('#homeGrid');
    $('#homeEmpty').classList.toggle('hidden', list.length > 0);
    grid.innerHTML = list.map(function (item, idx) {
      var st = statusForCard(item);
      var tall = idx % 3 === 0 ? ' tall' : (idx % 3 === 2 ? ' short' : '');
      return '<article class="wish-card' + tall + '" data-action="open-item" data-id="' + esc(item.id) + '" tabindex="0" role="button" aria-label="' + esc(item.title) + '">' +
        '<div class="thumb">' +
          (item.image ? '<img src="' + esc(item.image) + '" alt="' + esc(item.title) + '" loading="lazy" onerror="this.remove()">' : '') +
          '<span class="platform-badge">' + icon(PLATFORM_ICON[item.platform] || 'link') + esc(item.platformLabel || 'Link') + '</span>' +
          '<button class="fav-btn' + (item.favorite ? ' faved' : '') + '" data-action="toggle-fav" data-id="' + esc(item.id) + '" type="button" aria-label="Favorit">' +
            icon('favorite', item.favorite ? 'fill' : '') + '</button>' +
        '</div>' +
        '<div class="card-body">' +
          '<h3 class="card-title">' + esc(item.title) + '</h3>' +
          '<p class="card-price num" style="margin:0">' + esc(formatIDR(item.price)) + '</p>' +
          '<span class="status ' + st.cls + '">' + (st.icon ? icon(st.icon) : '') + esc(st.label) + '</span>' +
        '</div></article>';
    }).join('');
  }

  /* ============================== DETAIL ============================== */
  function renderDetail(id) {
    var item = findItem(id);
    var wrap = $('#detailContent');
    if (!item) {
      wrap.innerHTML = '<div class="pad mt"><p>Item tidak ditemukan.</p><button class="btn btn-secondary" data-action="back-home">Kembali ke Wishlist</button></div>';
      return;
    }
    var hidden = hiddenFromMe(item);
    var pct = goalPct(item);
    var hasMaps = !!(item.mapsQuery || item.location || item.locationName);
    var media = '';
    if (item.directVideoUrl) {
      media = '<video class="player" controls playsinline preload="metadata" poster="' + esc(item.image || '') + '">' +
        '<source src="' + esc(item.directVideoUrl) + '"></video>' +
        '<p class="small muted" style="margin:8px 2px 0">Video .mp4 langsung — diputar dengan HTML5 player bawaan.</p>';
    } else {
      media = '<div class="media-frame" id="detailMedia">' +
        (item.image ? '<img src="' + esc(item.image) + '" alt="Video Reel ' + esc(item.title) + '" onerror="this.remove()">' : '') +
        '<span class="platform-badge">' + icon(PLATFORM_ICON[item.platform] || 'smart_display') + esc(item.platformLabel || '') + (item.platform === 'instagram' ? ' Reel' : ' Reel') + '</span>' +
        '<div class="play-overlay">' +
          (item.embedUrl ? '<button class="play-btn" data-action="play-embed" data-id="' + esc(item.id) + '" type="button">' + icon('play_arrow', 'fill') + ' Putar Pratinjau</button>' : '') +
          (item.url ? '<a class="play-btn" style="text-decoration:none" href="' + esc(item.url) + '" target="_blank" rel="noopener">' + icon('open_in_new') + ' Buka di ' + esc(item.platformLabel || 'sumber') + '</a>' : '') +
        '</div></div>';
    }

    var buyArea;
    if (hidden) {
      buyArea = '<div class="note-warn">' + icon('lock') + '<span><b>Surprise Mode aktif.</b> Status pembelian disembunyikan darimu — partner sedang menyiapkan kejutan. Kamu tetap bisa melihat catatan &amp; patungan.</span></div>';
    } else if (item.purchased) {
      buyArea = '<div class="note-ok">' + icon('check_circle', 'fill') + '<span><b>Sudah Dibeli</b> oleh ' + esc(memberName(item.purchasedBy || otherUser())) +
        (item.purchasedAt ? ' • ' + esc(fmtWhen(item.purchasedAt)) : '') + '</span></div>' +
        '<button class="btn btn-ghost mt" data-action="unmark-bought" data-id="' + esc(item.id) + '" type="button" style="width:100%;justify-content:center;padding:12px">Batalkan status dibeli</button>';
    } else {
      buyArea = '<button class="btn" data-action="mark-bought" data-id="' + esc(item.id) + '" type="button" style="width:100%;justify-content:center;padding:15px;background:var(--tertiary-container);color:var(--on-tertiary-container);font-size:14px">' +
        icon('check_circle', 'fill') + ' Mark as Bought</button>';
    }

    var comments = (item.comments || []).map(function (cm) {
      return '<div class="comment">' + avatarImg(cm.by, memberName(cm.by)) +
        '<div class="bubble"><div class="who-line">' + esc(memberName(cm.by)) + ' <span class="small muted" style="font-weight:400">• ' + esc(fmtWhen(cm.at)) + '</span></div>' +
        '<div style="font-size:14px;line-height:20px;margin-top:2px">' + esc(cm.text) + '</div></div></div>';
    }).join('');

    wrap.innerHTML =
      '<header class="topbar">' +
        '<button class="icon-btn" data-action="back-home" type="button" aria-label="Kembali">' + icon('arrow_back') + '</button>' +
        '<span class="chip" aria-pressed="false" style="cursor:default">' + esc(CATEGORIES[item.category] || item.category) + '</span>' +
        '<span class="row">' +
          '<button class="icon-btn" data-action="edit-item" data-id="' + esc(item.id) + '" type="button" aria-label="Ubah item">' + icon('edit') + '</button>' +
          '<button class="icon-btn" data-action="delete-item" data-id="' + esc(item.id) + '" type="button" aria-label="Hapus item">' + icon('more_horiz') + '</button>' +
        '</span>' +
      '</header>' +
      '<div class="pad">' +
        media +
        '<div class="row wrap" style="margin-top:14px;gap:10px">' +
          '<span class="small muted row">' + icon(item.platform === 'maps' ? 'location_on' : 'smart_display') + ' @' + esc(item.platform === 'tiktok' ? 'bandungfoodies' : (item.platformLabel || 'sumber')) + ' • ' + esc(item.platformLabel || 'Link') + '</span>' +
          (item.priority === 'high' ? '<span class="prio">' + icon('local_fire_department', 'fill') + ' High Priority</span>' : '') +
          (item.surprise ? '<span class="status lock" style="margin:0">' + icon('lock') + ' Surprise</span>' : '') +
        '</div>' +
        '<h1 class="display" style="margin-top:8px">' + esc(item.title) + '</h1>' +
        '<p class="num" style="font-size:18px;font-weight:700;margin:6px 0 14px">' + esc(formatIDR(item.price)) + ' <span class="small muted" style="font-weight:400">/ berdua</span></p>' +

        (hasMaps ?
          '<div class="paper"><div class="row spread"><div class="who">' + icon('storefront') + '<span>' + esc(item.locationName || item.location || 'Lokasi') + '</span></div></div>' +
          (item.address ? '<p class="muted" style="margin:8px 0 12px;font-size:14px;line-height:20px">' + esc(item.address) + '</p>' : '') +
          '<button class="btn btn-secondary" data-action="open-maps" data-id="' + esc(item.id) + '" type="button" style="width:100%;justify-content:center;padding:13px">' + icon('location_on') + ' Buka di Google Maps</button></div>'
          : '') +

        (item.url ?
          '<div class="paper dashed"><div class="row spread"><span class="row small" style="font-weight:700">' + icon('link') + ' Link sumber</span>' +
          '<a href="' + esc(item.url) + '" target="_blank" rel="noopener" class="small" style="font-weight:700">Buka ↗</a></div>' +
          '<p class="small muted" style="word-break:break-all;margin:8px 0 0">' + esc(item.url) + '</p></div>'
          : '') +

        (isGoal(item) ?
          '<div class="paper"><div class="row spread"><span class="row" style="font-weight:700">' + icon('savings') + ' Patungan ' + pct + '%</span><span class="num small muted">' + esc(formatIDR(contribTotal(item))) + ' / ' + esc(formatIDR(goalTarget(item))) + '</span></div>' +
          '<div class="progress-track mt"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
          '<button class="btn btn-ghost mt" data-action="open-contrib" data-id="' + esc(item.id) + '" type="button" style="width:100%;justify-content:center;padding:12px">+ Catat Tabungan</button></div>'
          : '') +

        '<div class="toggle-row"><div><div class="t-title">' + icon('lock') + ' Surprise Reserve</div>' +
          '<div class="t-desc">' + (hidden ? 'Aktif — status beli disembunyikan darimu sebagai pembuat item.' : 'Sembunyikan status pembelian dari pembuat item. Sempurna untuk kado kejutan.') + '</div></div>' +
          '<button class="switch" role="switch" aria-checked="' + (item.surprise ? 'true' : 'false') + '" data-action="toggle-surprise" data-id="' + esc(item.id) + '" type="button" ' + (hidden ? 'disabled' : '') + ' aria-label="Surprise Mode"></button></div>' +

        buyArea +

        '<h2 class="display" style="font-size:20px;margin:22px 0 12px">Catatan Berdua</h2>' +
        '<div id="commentsList">' + (comments || '<p class="small muted">Belum ada catatan. Mulai obrolannya di bawah 👇</p>') + '</div>' +
        '<form id="commentForm" class="row mt mb" data-id="' + esc(item.id) + '">' +
          '<input class="input" id="commentInput" type="text" placeholder="Tulis catatan berdua…" autocomplete="off" style="border-radius:9999px">' +
          '<button class="icon-btn" type="submit" aria-label="Kirim" style="background:var(--primary);color:var(--on-primary);border-color:var(--primary)">' + icon('send') + '</button>' +
        '</form>' +
      '</div>';
  }

  /* ============================== PATUNGAN ============================== */
  function renderPatungan() {
    var wrap = $('#patunganContent');
    var goals = state.items.filter(isGoal);
    var featured = goals.slice().sort(function (a, b) { return contribTotal(b) - contribTotal(a); })[0];

    var head = '<header class="topbar"><button class="icon-btn" data-action="goto" data-to="home" type="button" aria-label="Kembali">' + icon('arrow_back') + '</button>' +
      '<span style="flex:1"></span></header>' +
      '<div class="pad" style="padding-bottom:14px"><h1 class="display">Patungan Berdua</h1>' +
      '<p class="muted" style="margin:4px 0 0;font-size:14px">Nabung bareng buat wishlist impian</p></div>';

    if (!featured) {
      wrap.innerHTML = head + '<div class="empty"><p style="font-weight:700">Belum ada target patungan</p><p class="small muted">Tambah item lalu aktifkan “Patungan / Split Goal”.</p></div>';
      return;
    }
    var pct = goalPct(featured);
    var memberRows = ['tania', 'dinda'].map(function (u) {
      return '<div class="member-row"><span class="who">' + avatarImg(u, memberName(u)) + esc(memberName(u)) + (u === me() ? ' <span class="small muted">(kamu)</span>' : '') + '</span><b class="num">' + esc(formatIDR(contribBy(featured, u))) + '</b></div>';
    }).join('');
    var history = (featured.contributions || []).slice().sort(function (a, b) { return b.at - a.at; }).map(function (c) {
      return '<div class="member-row"><span class="who">' + avatarImg(c.by, memberName(c.by)) + '<span>' + esc(memberName(c.by)) + (c.note ? '<br><span class="small muted" style="font-weight:400">' + esc(c.note) + '</span>' : '') + '</span></span><span class="num" style="font-weight:700">+' + esc(formatIDR(c.amount)) + '</span></div>';
    }).join('');

    var others = goals.filter(function (g) { return g.id !== featured.id; }).map(function (g) {
      var p = goalPct(g);
      return '<div class="paper goal-card" data-action="open-item" data-id="' + esc(g.id) + '" role="button" tabindex="0">' +
        (g.image ? '<img src="' + esc(g.image) + '" alt="" onerror="this.remove()">' : '') +
        '<div style="flex:1;min-width:0"><div style="font-weight:700" class="num">' + esc(g.title) + '</div>' +
        '<div class="small muted num">' + esc(formatIDR(contribTotal(g))) + ' / ' + esc(formatIDR(goalTarget(g))) + '</div>' +
        '<div class="progress-track" style="margin-top:8px;height:10px"><div class="progress-fill" style="width:' + p + '%"></div></div></div>' +
        '<div class="ring" style="--p:' + p + ';position:relative"><span>' + p + '%</span></div></div>';
    }).join('');

    wrap.innerHTML = head + '<div class="pad">' +
      '<div class="paper dashed">' +
        '<div class="row spread"><span class="chip" aria-pressed="false" style="cursor:default">' + icon('flag') + esc(featured.targetDateLabel || 'Split Goal') + '</span>' +
        '<button class="btn btn-secondary" data-action="open-item" data-id="' + esc(featured.id) + '" type="button">Detail</button></div>' +
        '<div class="row" style="gap:14px;margin-top:14px;align-items:center">' +
          (featured.image ? '<img src="' + esc(featured.image) + '" alt="' + esc(featured.title) + '" style="width:86px;height:86px;border-radius:16px;object-fit:cover" onerror="this.remove()">' : '') +
          '<div><div class="row" style="align-items:baseline;gap:8px"><span class="big-pct num">' + pct + '%</span></div>' +
          '<div style="font-weight:700;font-size:16px;line-height:21px">' + esc(featured.title) + '</div></div></div>' +
        '<div class="progress-track mt" style="height:16px"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
        '<p class="num" style="margin:10px 0 4px;font-weight:700">Terkumpul ' + esc(formatIDR(contribTotal(featured))) + ' <span class="muted" style="font-weight:400">dari target ' + esc(formatIDR(goalTarget(featured))) + '</span></p>' +
        '<p class="small muted" style="margin:0 0 8px">Sisa ' + esc(formatIDR(Math.max(0, goalTarget(featured) - contribTotal(featured)))) + ' lagi menuju target 🎉</p>' +
        '<div style="font-weight:700;margin-top:10px">Kontribusi Masing-masing</div>' + memberRows + history +
        '<button class="btn btn-primary mt" data-action="open-contrib" data-id="' + esc(featured.id) + '" type="button">' + icon('add_circle', 'fill') + ' + Catat Tabungan</button>' +
      '</div>' +
      (others ? '<h2 class="display" style="font-size:20px;margin:18px 0 12px">Target Lainnya</h2>' + others : '') +
      '</div>';
  }

  /* ============================== KITA / COUPLE SPACE ============================== */
  function renderKita() {
    var wrap = $('#kitaContent');
    var days = Math.max(0, Math.floor((Date.now() - (state.pairedAt || Date.now())) / 86400000));
    var fulfilled = state.items.filter(function (i) { return i.purchased && !hiddenFromMe(i); }).length;
    var anniv = daysUntil(1, 12), bday = daysUntil(2, 22);
    var topWish = state.items.filter(function (i) { return !i.purchased; }).sort(function (a, b) { return b.price - a.price; })[0];
    var s = state.settings;
    var nextItem = state.items.filter(function (i) { return !i.purchased; })[0] || state.items[0];
    var glamping = findItem('wish-glamping-kintamani') || state.items.filter(isGoal)[0];

    function toggleRow(ic, title, desc, key) {
      return '<div class="toggle-row"><div><div class="t-title">' + icon(ic) + ' ' + title + '</div>' +
        (desc ? '<div class="t-desc">' + esc(desc) + '</div>' : '') + '</div>' +
        '<button class="switch" role="switch" aria-checked="' + (s[key] ? 'true' : 'false') + '" data-action="toggle-setting" data-key="' + key + '" type="button" aria-label="' + esc(title) + '"></button></div>';
    }

    wrap.innerHTML =
      '<header class="topbar"><button class="icon-btn" data-action="goto" data-to="home" type="button" aria-label="Kembali">' + icon('arrow_back') + '</button>' +
      '<h2 class="display" style="flex:1;font-size:20px">Ruang Berdua</h2><span style="width:42px"></span></header>' +
      '<div class="pad"><p class="muted" style="margin:0 0 16px;font-size:14px">Momen spesial, pengingat &amp; pengaturan</p>' +

      '<div class="paper" style="text-align:center">' +
        '<div class="avatars" style="justify-content:center;margin-bottom:10px">' + avatarImg('tania', 'Tania') +
        '<span class="heart-badge" style="width:30px;height:30px;margin:0 -10px">' + icon('favorite', 'fill') + '</span>' + avatarImg('dinda', 'Dinda') + '</div>' +
        '<div style="font-weight:700;font-size:18px">' + esc(memberName('tania')) + ' &amp; ' + esc(memberName('dinda')) + '</div>' +
        '<div class="small" style="color:var(--tertiary);font-weight:700;margin-top:4px">' + icon('link') + ' Connected • ' + days + ' hari</div>' +
        '<p class="small muted" style="margin:12px 0 0">Kamu sedang melihat sebagai <b>' + esc(memberName(me())) + '</b> — ganti di bawah untuk mencoba sudut pandang partner (berguna untuk Surprise Mode).</p>' +
      '</div>' +

      '<div class="seg mb" role="group" aria-label="Lihat sebagai">' +
        '<button type="button" data-action="switch-user" data-user="tania" aria-pressed="' + (me() === 'tania') + '">👩 ' + esc(memberName('tania')) + '</button>' +
        '<button type="button" data-action="switch-user" data-user="dinda" aria-pressed="' + (me() === 'dinda') + '">👩‍🦰 ' + esc(memberName('dinda')) + '</button>' +
      '</div>' +

      '<div class="stat-grid">' +
        '<div class="stat"><div class="n num">' + state.items.length + '</div><div class="small muted">Total Wishes</div></div>' +
        '<div class="stat"><div class="n num">' + fulfilled + '</div><div class="small muted">Fulfilled Dreams</div></div>' +
      '</div>' +

      '<h2 class="display" style="font-size:20px;margin:6px 0 12px">Tanggal Spesial</h2>' +
      '<div class="paper special"><div class="date-badge"><div class="mo">JAN</div><div class="dy">12</div></div><div><div style="font-weight:700">Anniversary</div><div class="small muted">in ' + anniv + ' days' + (topWish ? ' • Top wish: ' + esc(topWish.title) : '') + '</div></div></div>' +
      '<div class="paper special"><div class="date-badge" style="background:var(--secondary-container);color:var(--on-secondary-container)"><div class="mo">FEB</div><div class="dy">22</div></div><div><div style="font-weight:700">Partner\'s Birthday</div><div class="small muted">in ' + bday + ' days • Top wish: Jellycat Bashful Bunny</div></div></div>' +

      '<h2 class="display" style="font-size:20px;margin:18px 0 12px">Pengaturan &amp; Widget</h2>' +
      toggleRow('dark_mode', 'Dark Mode', 'Tema gelap hangat dari desain Stitch.', 'dark') +
      toggleRow('notifications', 'Notifications', 'Ingatkan target patungan & tanggal spesial.', 'notifications') +
      toggleRow('widgets', 'Home Screen Widget', 'Aktif', 'widget') +

      (s.widget ?
        '<div class="widget-card"><div class="small" style="font-weight:700;letter-spacing:.6px">HOME SCREEN WIDGET</div>' +
        '<div style="font-weight:700;font-size:16px;margin-top:6px">Next Weekend</div>' +
        '<div class="small">' + esc(nextItem ? nextItem.title : '—') + '</div>' +
        (glamping ? '<div class="small" style="margin-top:6px">Patungan Glamping: <b>' + goalPct(glamping) + '%</b></div>' : '') +
        '</div>' : '') +

      '<div class="paper dashed"><div class="row spread"><div><div style="font-weight:700">Ruang Wishlist</div><div class="small muted">Kode 6 digit: <b class="num">' + esc(state.roomCode) + '</b> • ' + esc(cloudMode === 'firestore' ? 'Firestore live sync' : 'Mode lokal') + '</div></div>' +
      '<button class="btn btn-secondary" data-action="open-invite" type="button">' + icon('qr_code_2') + ' Invite</button></div></div>' +

      '<button class="btn btn-ghost" data-action="reset-demo" type="button" style="width:100%;justify-content:center;padding:13px;color:var(--error)">' + icon('restart_alt') + ' Reset data contoh</button>' +
      '<p class="small muted" style="text-align:center;margin:12px 0 4px">Wishlist Berdua • com.wishlist.berdua</p>' +
      '</div>';
  }

  function renderAll(announce) {
    renderHome();
    if (ui.screen === 'detail' && ui.detailId) renderDetail(ui.detailId);
    if (ui.screen === 'patungan') renderPatungan();
    if (ui.screen === 'kita') renderKita();
    if (announce !== false) { /* silent by default */ }
  }

  /* ============================== ADD / EDIT ============================== */
  function setFormCategory(cat) {
    ui.formCategory = CATEGORIES[cat] ? cat : 'kuliner';
    $$('#fCats .chip').forEach(function (c) {
      c.setAttribute('aria-pressed', c.dataset.catVal === ui.formCategory ? 'true' : 'false');
    });
  }
  function setSwitch(el, on) { el.setAttribute('aria-checked', on ? 'true' : 'false'); el.dataset.on = on ? '1' : ''; }
  function switchOn(el) { return el.getAttribute('aria-checked') === 'true'; }

  function resetAddForm() {
    ui.editingId = null; ui.parsed = null;
    $('#addTitle').textContent = 'Tambah dari Link';
    $('#btnSaveItem').innerHTML = icon('bookmark_add') + ' Simpan ke Wishlist Berdua';
    $('#sharedLinkInput').value = '';
    $('#fTitle').value = ''; $('#fPrice').value = ''; $('#fLocation').value = '';
    $('#fUrl').value = ''; $('#fNote').value = ''; $('#fTarget').value = '';
    setFormCategory('kuliner');
    setSwitch($('#tglSurprise'), false); ui.formSurprise = false;
    setSwitch($('#tglPatungan'), false); ui.formPatungan = false;
    $('#patunganTargetWrap').classList.add('hidden');
    $('#parsedCard').classList.add('hidden'); $('#parsedTags').innerHTML = ''; $('#parsedHint').textContent = '';
  }
  function openAdd(prefillText, editItem) {
    resetAddForm();
    if (editItem) {
      ui.editingId = editItem.id;
      $('#addTitle').textContent = 'Ubah Item';
      $('#btnSaveItem').innerHTML = icon('check_circle') + ' Simpan Perubahan';
      $('#sharedLinkInput').value = editItem.url || '';
      $('#fTitle').value = editItem.title || '';
      $('#fPrice').value = editItem.price ? formatIDR(editItem.price) : '';
      $('#fLocation').value = editItem.locationName ? (editItem.locationName + (editItem.address ? ', ' + editItem.address : '')) : (editItem.location || '');
      $('#fUrl').value = editItem.url || '';
      $('#fNote').value = editItem.note || '';
      $('#fTarget').value = editItem.targetPrice ? formatIDR(editItem.targetPrice) : '';
      setFormCategory(editItem.category);
      setSwitch($('#tglSurprise'), !!editItem.surprise); ui.formSurprise = !!editItem.surprise;
      setSwitch($('#tglPatungan'), !!editItem.patungan); ui.formPatungan = !!editItem.patungan;
      $('#patunganTargetWrap').classList.toggle('hidden', !editItem.patungan);
      if (editItem.url) applyParse(false);
    } else if (prefillText) {
      $('#sharedLinkInput').value = prefillText;
      applyParse(true);
    }
    showScreen('add');
    setTimeout(function () { $('#sharedLinkInput').focus({ preventScroll: true }); }, 60);
  }

  var lastAutoTitle = '';
  function applyParse(autofill) {
    var raw = $('#sharedLinkInput').value.trim();
    var parsed = WB.parseSharedLink(raw);
    ui.parsed = parsed;
    var card = $('#parsedCard');
    if (!parsed.url) { card.classList.add('hidden'); return; }
    card.classList.remove('hidden');
    $('#parsedPlatform').textContent = parsed.platformLabel;
    var tags = '';
    tags += '<span class="tag">' + icon('smart_display') + esc(parsed.platformLabel) + (parsed.raw.indexOf('@') > -1 ? ' • ' + esc((parsed.raw.match(/@[\w.]+/) || [''])[0]) : '') + '</span>';
    if (parsed.title) tags += '<span class="tag">' + icon('title') + esc(parsed.title) + '</span>';
    tags += '<span class="tag">' + icon('category') + esc(CATEGORIES[parsed.category] || parsed.category) + '</span>';
    if (parsed.location) tags += '<span class="tag">' + icon('location_on') + esc(parsed.location) + '</span>';
    if (parsed.priceHint) tags += '<span class="tag">' + icon('payments') + esc(formatIDR(parsed.priceHint)) + '</span>';
    if (parsed.type === 'video') tags += '<span class="tag warn">' + icon('movie') + '.mp4 langsung → HTML5 player</span>';
    $('#parsedTags').innerHTML = tags;
    $('#parsedHint').textContent =
      parsed.type === 'video' ? 'Stream .mp4 terdeteksi — akan diputar langsung di pemutar video aplikasi.'
      : parsed.type === 'maps' ? 'Lokasi Maps terdeteksi — tombol “Buka di Google Maps” membuka geo: intent (fallback web).'
      : parsed.type === 'video-page' ? 'Halaman video TikTok/Reels — pratinjau embed bila tersedia, plus tombol buka di aplikasi sumber.'
      : 'Tautan terdeteksi — judul, kategori & lokasi diisi otomatis, tinggal kamu rapikan.';

    if (autofill) {
      var titleEl = $('#fTitle');
      if (parsed.title && (!titleEl.value.trim() || titleEl.value === lastAutoTitle)) {
        titleEl.value = parsed.title; lastAutoTitle = parsed.title;
      }
      if (parsed.category) setFormCategory(parsed.category);
      if (parsed.location && !$('#fLocation').value.trim()) $('#fLocation').value = parsed.location;
      if (parsed.priceHint && !$('#fPrice').value.trim()) $('#fPrice').value = formatIDR(parsed.priceHint);
      if (parsed.url && !$('#fUrl').value.trim()) $('#fUrl').value = parsed.url;
      else if (parsed.url) $('#fUrl').value = parsed.url;
    }
  }

  function saveItemForm(ev) {
    ev.preventDefault();
    var title = $('#fTitle').value.trim();
    if (!title) { toast('Judul wishlist belum diisi', 'error'); $('#fTitle').focus(); return; }
    var price = parseIDR($('#fPrice').value);
    var url = ($('#fUrl').value.trim() || WB.extractUrl($('#sharedLinkInput').value) || '');
    var parsed = url ? WB.parseSharedLink(url + ' ' + $('#sharedLinkInput').value) : null;
    var locText = $('#fLocation').value.trim();
    var patungan = switchOn($('#tglPatungan'));
    var targetPrice = patungan ? (parseIDR($('#fTarget').value) || price) : price;
    var existing = ui.editingId ? findItem(ui.editingId) : null;

    var item = existing || {
      id: uid('wish'), createdAt: Date.now(), createdBy: me(),
      contributions: [], comments: [], favorite: false, priority: '',
      purchased: false, purchasedBy: '', purchasedAt: 0
    };
    item.title = title;
    item.price = price;
    item.category = ui.formCategory;
    item.url = url;
    item.note = $('#fNote').value.trim();
    item.surprise = switchOn($('#tglSurprise'));
    item.patungan = patungan;
    item.targetPrice = targetPrice || price;
    item.location = locText;
    // Platform/type from the parsed link (or keep existing when editing w/o link)
    if (parsed && parsed.url) {
      item.platform = parsed.platform; item.platformLabel = parsed.platformLabel;
      item.type = parsed.type; item.directVideoUrl = parsed.directVideoUrl; item.embedUrl = parsed.embedUrl;
      if (parsed.maps && parsed.maps.query) item.mapsQuery = parsed.maps.query;
    } else if (!existing) {
      item.platform = 'web'; item.platformLabel = 'Link'; item.type = 'link'; item.directVideoUrl = ''; item.embedUrl = '';
    }
    item.mapsQuery = item.mapsQuery || locText;
    if (locText && !item.locationName) item.locationName = locText;
    if (!item.image) {
      item.image = IMG[title] || IMG['Pottery Studio Kemang'] || '';
    }
    if (item.note && !(item.comments && item.comments.length)) {
      item.comments = [{ id: uid('cm'), by: me(), text: item.note, at: Date.now() }];
    }

    if (existing) {
      var idx = state.items.findIndex(function (i) { return i.id === existing.id; });
      state.items[idx] = item;
      persistItem(item);
      toast('Perubahan disimpan', 'check_circle');
      openDetail(item.id);
    } else {
      state.items.unshift(item);
      persistItem(item);
      toast('Ditambahkan ke Wishlist Berdua', 'bookmark_add');
      showScreen('home');
    }
    saveLocal();
  }

  /* ============================== CONTRIBUTIONS ============================== */
  function openContrib(itemId) {
    var goals = state.items.filter(isGoal);
    var sel = $('#cItemSelect');
    sel.innerHTML = goals.map(function (g) {
      return '<option value="' + esc(g.id) + '">' + esc(g.title) + ' — ' + goalPct(g) + '% dari ' + esc(formatIDR(goalTarget(g))) + '</option>';
    }).join('');
    ui.contribItemId = itemId || (goals[0] && goals[0].id) || '';
    sel.value = ui.contribItemId;
    ui.contribWho = me();
    $$('#cWho button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.who === ui.contribWho ? 'true' : 'false'); });
    $('#cAmount').value = ''; $('#cNote').value = '';
    $('#contribModal').classList.add('open');
  }
  function saveContrib() {
    var id = $('#cItemSelect').value || ui.contribItemId;
    var item = findItem(id);
    var amount = parseIDR($('#cAmount').value);
    if (!item) { toast('Pilih wishlist patungan dulu', 'error'); return; }
    if (!amount || amount <= 0) { toast('Nominal tabungan belum benar', 'error'); $('#cAmount').focus(); return; }
    item.contributions = item.contributions || [];
    item.contributions.push({ id: uid('c'), by: ui.contribWho, amount: amount, at: Date.now(), note: $('#cNote').value.trim() });
    item.patungan = true;
    persistItem(item);
    $('#contribModal').classList.remove('open');
    var pct = goalPct(item);
    if (pct >= 100) toast('Target patungan tercapai! 🎉 ' + item.title, 'celebration');
    else toast('Tabungan tercatat — ' + item.title + ' kini ' + pct + '%', 'savings');
    renderAll();
    if (ui.screen === 'detail') renderDetail(item.id);
  }

  /* ============================== INVITE / PAIRING / QR ============================== */
  function magicLink() {
    var code = state.roomCode;
    var origin = (location.origin && location.origin.indexOf('http') === 0)
      ? location.origin + location.pathname.replace(/index\.html$/, '')
      : 'https://wishlist-berdua.web.app/';
    return origin + '?room=' + encodeURIComponent(code) + '&code=' + encodeURIComponent(code);
  }
  function generateQrInto(box, text) {
    box.innerHTML = '';
    try {
      if (typeof window.qrcode !== 'function') throw new Error('QR lib missing');
      var qr = window.qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      box.innerHTML = qr.createImgTag(4, 8);
      var img = box.querySelector('img');
      if (img) { img.alt = 'QR undangan Wishlist Berdua'; img.style.width = '200px'; }
      return;
    } catch (e) {
      // Offline fallback: an unmistakable placeholder + the code itself.
      box.innerHTML = '<div style="text-align:center;color:#A4483B"><span class="material-symbols-outlined" style="font-size:64px">qr_code_2</span><div style="font-weight:700;color:#393834">Kode ' + esc(state.roomCode) + '</div><div class="small muted">QR tidak tersedia offline — bagikan kode/link di bawah ya.</div></div>';
    }
  }
  function refreshInviteModal() {
    $('#pairCodeView').textContent = state.roomCode;
    var link = magicLink();
    $('#magicLinkInput').value = link;
    generateQrInto($('#qrBox'), link);
    updateSyncLabel();
  }
  function openInvite() {
    refreshInviteModal();
    $('#inviteModal').classList.add('open');
  }
  function extractRoomCode(text) {
    if (!text) return '';
    var m = String(text).match(/[?&](?:room|code|join)=(\d{6})/i);
    if (m) return m[1];
    m = String(text).match(/DUA-?(\d{6})/i);
    if (m) return m[1];
    m = String(text).match(/\b(\d{6})\b/);
    return m ? m[1] : '';
  }
  function joinRoom(code, source) {
    code = String(code || '').replace(/[^\d]/g, '').slice(0, 6);
    if (code.length !== 6) { toast('Kode pairing harus 6 digit', 'error'); return false; }
    var changed = code !== state.roomCode;
    state.roomCode = code;
    state.pairedAt = state.pairedAt || Date.now();
    saveLocal();
    if (window.WBCloud) window.WBCloud.setRoomMeta(code, { members: ['tania', 'dinda'] }).catch(function () {});
    connectCloud();
    refreshInviteModal();
    toast(changed ? 'Bergabung ke ruang ' + code + ' — wishlist partner akan tersinkron' : 'Kamu sudah di ruang ' + code, 'link');
    if (source !== 'silent') { $('#inviteModal').classList.remove('open'); showScreen('home'); }
    return true;
  }

  /* --- QR scanning: BarcodeDetector (WebView Chrome) + jsQR fallback --- */
  var scanStream = null, scanTimer = null;
  function stopScan() {
    if (scanTimer) { clearTimeout(scanTimer); scanTimer = null; }
    if (scanStream) { scanStream.getTracks().forEach(function (t) { t.stop(); }); scanStream = null; }
    var v = $('#scanVideo'); if (v) v.srcObject = null;
    $('#scanWrap').classList.add('hidden');
  }
  async function decodeFromSource(source, w, h) {
    try {
      if ('BarcodeDetector' in window) {
        var det = new window.BarcodeDetector(['qr_code']);
        var codes = await det.detect(source);
        if (codes && codes[0] && codes[0].rawValue) return codes[0].rawValue;
      }
    } catch (e) { /* fall through to jsQR */ }
    try {
      if (typeof window.jsQR !== 'function') return '';
      var canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      var ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(source, 0, 0, w, h);
      var img = ctx.getImageData(0, 0, w, h);
      var res = window.jsQR(img.data, img.width, img.height);
      return res && res.data ? res.data : '';
    } catch (e) { return ''; }
  }
  function onScanned(text) {
    stopScan();
    var code = extractRoomCode(text);
    if (code) { joinRoom(code, 'scan'); }
    else if (WB.extractUrl(text)) { $('#inviteModal').classList.remove('open'); handleSharedText(text, 'qr'); }
    else toast('QR terbaca tapi bukan undangan Wishlist Berdua', 'error');
  }
  async function startCameraScan() {
    stopScan();
    $('#scanWrap').classList.remove('hidden');
    $('#scanStatus').textContent = 'Meminta izin kamera…';
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no camera API');
      scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    } catch (e) {
      $('#scanStatus').textContent = 'Kamera tidak tersedia/izin ditolak. Pakai “Dari Galeri” saja ya.';
      return;
    }
    var video = $('#scanVideo');
    video.srcObject = scanStream;
    await video.play().catch(function () {});
    $('#scanStatus').textContent = 'Arahkan kamera ke QR partner…';
    (function loop() {
      if (!scanStream) return;
      if (video.readyState >= 2 && video.videoWidth) {
        decodeFromSource(video, video.videoWidth, video.videoHeight).then(function (text) {
          if (text) onScanned(text);
          else scanTimer = setTimeout(loop, 280);
        });
      } else scanTimer = setTimeout(loop, 280);
    })();
  }
  async function scanGalleryFile(file) {
    if (!file) return;
    var status = $('#galleryStatus');
    status.textContent = 'Membaca QR dari galeri…';
    try {
      var bitmap = null;
      if (window.createImageBitmap) {
        try { bitmap = await createImageBitmap(file); } catch (e) { bitmap = null; }
      }
      var text = '';
      if (bitmap) text = await decodeFromSource(bitmap, bitmap.width, bitmap.height);
      if (!text) {
        text = await new Promise(function (resolve) {
          var img = new Image();
          var url = URL.createObjectURL(file);
          img.onload = function () {
            decodeFromSource(img, img.naturalWidth, img.naturalHeight).then(function (t) { URL.revokeObjectURL(url); resolve(t); });
          };
          img.onerror = function () { URL.revokeObjectURL(url); resolve(''); };
          img.src = url;
        });
      }
      if (text) onScanned(text);
      else status.textContent = 'QR tidak terbaca dari gambar ini. Coba foto yang lebih jelas, atau ketik kode 6 digit partner.';
    } catch (e) {
      status.textContent = 'Gagal membaca gambar. Ketik kode 6 digit partner untuk gabung.';
    }
  }

  /* ============================== SHARE INTENT INTAKE ============================== */
  var lastShared = { text: '', at: 0 };
  function handleSharedText(text, source) {
    if (!text || !String(text).trim()) return;
    var t = String(text).trim();
    var nowTs = Date.now();
    if (t === lastShared.text && nowTs - lastShared.at < 4000) return; // plugin event + poll dedupe
    lastShared = { text: t, at: nowTs };
    openAdd(t, null);
    toast('Link diterima dari ' + (source === 'qr' ? 'QR' : 'aplikasi lain') + ' — cek & simpan wishlist-nya', 'link');
  }
  function pollNativeShare() {
    try {
      var cap = window.Capacitor;
      if (cap && cap.Plugins && cap.Plugins.ShareIntent && cap.Plugins.ShareIntent.getSharedText) {
        cap.Plugins.ShareIntent.getSharedText().then(function (res) {
          if (res && res.text) handleSharedText(res.text, 'android-share');
        }).catch(function () {});
        if (cap.Plugins.ShareIntent.addListener) {
          cap.Plugins.ShareIntent.addListener('shareIntentReceived', function (ev) {
            if (ev && ev.text) handleSharedText(ev.text, 'android-share');
          }).catch(function () {});
        }
      }
    } catch (e) { /* browser preview: no native plugin */ }
    if (window.__pendingSharedText) {
      var t = window.__pendingSharedText; window.__pendingSharedText = '';
      handleSharedText(t, 'android-share');
    }
  }

  /* ============================== actions (delegation) ============================== */
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-action]');
    // fav/share buttons inside cards must not trigger card open:
    if (!el) return;
    var action = el.dataset.action, id = el.dataset.id;

    if (action === 'toggle-fav') {
      ev.stopPropagation();
      var it = findItem(id); if (!it) return;
      it.favorite = !it.favorite; persistItem(it); renderHome();
      if (ui.screen === 'detail') renderDetail(id);
      return;
    }
    if (action === 'open-item') { openDetail(id); return; }
    if (action === 'goto') { showScreen(el.dataset.to); return; }
    if (action === 'back-home') { ui.detailId = null; showScreen('home'); return; }
    if (action === 'edit-item') {
      var eItem = findItem(id);
      if (eItem) openAdd(null, eItem);
      return;
    }
    if (action === 'delete-item') {
      var dItem = findItem(id); if (!dItem) return;
      confirmDialog('Hapus “' + dItem.title + '” dari wishlist berdua? Tindakan ini tidak bisa dibatalkan.', 'Ya, hapus').then(function (ok) {
        if (!ok) return;
        state.items = state.items.filter(function (i) { return i.id !== id; });
        saveLocal();
        if (window.WBCloud && cloudMode === 'firestore') {
          window.WBCloud.deleteItem(state.roomCode, id).catch(function () {});
        }
        toast('Item dihapus', 'delete');
        showScreen('home');
      });
      return;
    }
    if (action === 'mark-bought') {
      var mItem = findItem(id); if (!mItem) return;
      mItem.purchased = true; mItem.purchasedBy = me(); mItem.purchasedAt = Date.now();
      persistItem(mItem);
      toast(mItem.surprise ? 'Ditandai dibeli — rahasia aman, partner tidak bisa melihat status ini 🤫' : 'Sudah Dibeli 🎉', 'check_circle');
      renderDetail(id); renderHome();
      return;
    }
    if (action === 'unmark-bought') {
      var uItem = findItem(id); if (!uItem) return;
      uItem.purchased = false; uItem.purchasedBy = ''; uItem.purchasedAt = 0;
      persistItem(uItem); toast('Status dibeli dibatalkan', 'undo'); renderDetail(id); renderHome();
      return;
    }
    if (action === 'toggle-surprise') {
      var sItem = findItem(id); if (!sItem) return;
      if (hiddenFromMe(sItem)) { toast('Surprise Mode hanya bisa diubah partner', 'lock'); return; }
      sItem.surprise = !sItem.surprise;
      persistItem(sItem);
      toast(sItem.surprise ? 'Surprise Mode ON — status beli disembunyikan dari pembuat item' : 'Surprise Mode OFF', 'lock');
      renderDetail(id); renderHome();
      return;
    }
    if (action === 'open-maps') {
      var mapsItem = findItem(id); if (!mapsItem) return;
      WB.openMaps(mapsItem.mapsQuery || mapsItem.locationName || mapsItem.location || mapsItem.url);
      return;
    }
    if (action === 'play-embed') {
      var pItem = findItem(id); if (!pItem || !pItem.embedUrl) return;
      var frame = $('#detailMedia');
      if (frame) {
        frame.innerHTML = '<iframe src="' + esc(pItem.embedUrl) + '" title="Pratinjau video" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>' +
          '<div class="play-overlay"><a class="play-btn" style="text-decoration:none" href="' + esc(pItem.url) + '" target="_blank" rel="noopener">' + icon('open_in_new') + ' Buka di aplikasi sumber</a></div>';
      }
      return;
    }
    if (action === 'open-contrib') { openContrib(id); return; }
    if (action === 'open-invite') { openInvite(); return; }
    if (action === 'switch-user') {
      state.currentUserId = el.dataset.user; saveLocal();
      toast('Sekarang melihat sebagai ' + memberName(me()), 'switch_account');
      renderAll();
      return;
    }
    if (action === 'toggle-setting') {
      var key = el.dataset.key;
      state.settings[key] = !state.settings[key];
      saveLocal();
      if (key === 'dark') applyTheme();
      renderKita();
      return;
    }
    if (action === 'reset-demo') {
      confirmDialog('Reset semua data ke contoh awal dari desain Stitch? Wishlist buatanmu akan hilang dari perangkat ini.', 'Ya, reset').then(function (ok) {
        if (!ok) return;
        var dark = state.settings.dark;
        state = seedState(); state.settings.dark = dark;
        saveLocal(); applyTheme(); renderAll(); showScreen('home');
        toast('Data contoh dimuat ulang', 'restart_alt');
      });
      return;
    }
  });

  document.addEventListener('submit', function (ev) {
    if (ev.target.id === 'commentForm') {
      ev.preventDefault();
      var input = $('#commentInput');
      var text = input.value.trim();
      if (!text) return;
      var item = findItem(ev.target.dataset.id);
      if (!item) return;
      item.comments = item.comments || [];
      item.comments.push({ id: uid('cm'), by: me(), text: text, at: Date.now() });
      persistItem(item);
      renderDetail(item.id);
      var again = $('#commentInput'); if (again) again.focus({ preventScroll: true });
    }
  });

  /* keyboard: Enter on a card opens it */
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter' && ev.target && ev.target.dataset && ev.target.dataset.action === 'open-item') {
      openDetail(ev.target.dataset.id);
    }
    if (ev.key === 'Escape') {
      stopScan();
      ['inviteModal', 'contribModal'].forEach(function (mid) { document.getElementById(mid).classList.remove('open'); });
      if ($('#confirmModal').classList.contains('open')) closeConfirm(false);
    }
  });

  /* ============================== theme ============================== */
  function applyTheme() {
    document.documentElement.dataset.theme = state.settings.dark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.settings.dark ? '#0E0E0D' : '#FEFCFB');
  }

  /* ============================== wiring ============================== */
  function wire() {
    // initial theme: stored setting wins; first run follows OS preference
    if (!localStorage.getItem(LS_KEY) && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      state.settings.dark = true; saveLocal();
    }
    applyTheme();

    $$('.nav-item').forEach(function (b) {
      b.addEventListener('click', function () { showScreen(b.dataset.nav); });
    });
    $('#fabAdd').addEventListener('click', function () { openAdd(null, null); });
    $('#btnEmptyAdd').addEventListener('click', function () { openAdd(null, null); });
    $('#homeCoupleHead').addEventListener('click', function () { showScreen('kita'); });
    $('#btnInviteTop').addEventListener('click', openInvite);

    $$('#catChips .chip').forEach(function (c) {
      c.addEventListener('click', function () { ui.category = c.dataset.cat; renderHome(); });
    });

    /* add screen */
    $('#addBack').addEventListener('click', function () {
      if (ui.editingId) openDetail(ui.editingId); else showScreen('home');
    });
    var parseTimer = null;
    $('#sharedLinkInput').addEventListener('input', function () {
      clearTimeout(parseTimer);
      parseTimer = setTimeout(function () { applyParse(true); }, 180);
    });
    $('#btnPaste').addEventListener('click', async function () {
      try {
        var t = await navigator.clipboard.readText();
        if (t) { $('#sharedLinkInput').value = t; applyParse(true); }
        else toast('Clipboard kosong', 'content_paste');
      } catch (e) {
        toast('Izin clipboard ditolak — tempel manual dengan tekan lama ya', 'error');
        $('#sharedLinkInput').focus();
      }
    });
    $('#btnExampleTiktok').addEventListener('click', function () {
      $('#sharedLinkInput').value = 'Hidden Gem Cafe Lembang 😍 croissant almond-nya wajib coba! #bandungfoodies #cafelembang https://vt.tiktok.com/ZS2k9xLm/';
      applyParse(true);
    });
    $('#btnExampleMp4').addEventListener('click', function () {
      $('#sharedLinkInput').value = 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4';
      applyParse(true);
      toast('Link .mp4 langsung — simpan untuk melihat HTML5 player di detail', 'movie');
    });
    $('#btnExampleMaps').addEventListener('click', function () {
      $('#sharedLinkInput').value = 'https://www.google.com/maps/place/Kopi+Konon+Lembang,+Jl.+Maribaya+No.+42,+Lembang,+Kab.+Bandung+Barat/@-6.82,107.61,17z';
      applyParse(true);
    });
    $$('#fCats .chip').forEach(function (c) {
      c.addEventListener('click', function () { setFormCategory(c.dataset.catVal); });
    });
    $('#tglSurprise').addEventListener('click', function () {
      var on = !switchOn(this); setSwitch(this, on); ui.formSurprise = on;
    });
    $('#tglPatungan').addEventListener('click', function () {
      var on = !switchOn(this); setSwitch(this, on); ui.formPatungan = on;
      $('#patunganTargetWrap').classList.toggle('hidden', !on);
      if (on && !$('#fTarget').value.trim() && $('#fPrice').value.trim()) $('#fTarget').value = $('#fPrice').value;
    });
    ['fPrice', 'fTarget'].forEach(function (fid) {
      var elx = document.getElementById(fid);
      elx.addEventListener('blur', function () {
        var v = parseIDR(elx.value);
        if (v > 0) elx.value = formatIDR(v);
      });
    });
    $('#itemForm').addEventListener('submit', saveItemForm);

    /* contrib sheet */
    $('#btnCloseContrib').addEventListener('click', function () { $('#contribModal').classList.remove('open'); });
    $$('#cWho button').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.contribWho = b.dataset.who;
        $$('#cWho button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
    });
    $$('#contribModal [data-amt]').forEach(function (b) {
      b.addEventListener('click', function () {
        var cur = parseIDR($('#cAmount').value);
        $('#cAmount').value = formatIDR(cur + Number(b.dataset.amt));
      });
    });
    $('#cAmount').addEventListener('blur', function () {
      var v = parseIDR(this.value); if (v > 0) this.value = formatIDR(v);
    });
    $('#btnSaveContrib').addEventListener('click', saveContrib);

    /* invite modal */
    $('#btnCloseInvite').addEventListener('click', function () { stopScan(); $('#inviteModal').classList.remove('open'); });
    $('#inviteModal').addEventListener('click', function (ev) { if (ev.target === this) { stopScan(); this.classList.remove('open'); } });
    $('#btnCopyCode').addEventListener('click', function () { copyText(state.roomCode, 'Kode pairing ' + state.roomCode + ' tersalin'); });
    $('#btnCopyLink').addEventListener('click', function () { copyText(magicLink(), 'Magic Invite Link tersalin'); });
    $('#btnShareInvite').addEventListener('click', async function () {
      var link = magicLink();
      var text = 'Gabung wishlist berdua kita di Wishlist Berdua! Kode pairing 6 digit: ' + state.roomCode + '\n' + link;
      if (navigator.share) {
        try { await navigator.share({ title: 'Wishlist Berdua — undangan ruang', text: text, url: link }); return; } catch (e) { /* user cancelled / unsupported */ }
      }
      copyText(text, 'Undangan tersalin — kirim ke partner via chat');
    });
    $('#btnJoinCode').addEventListener('click', function () {
      joinRoom($('#joinCodeInput').value.replace(/[^\d]/g, ''), 'manual');
    });
    $('#btnScanCamera').addEventListener('click', startCameraScan);
    $('#btnStopScan').addEventListener('click', stopScan);
    $('#btnScanGallery').addEventListener('click', function () { $('#galleryInput').click(); });
    $('#galleryInput').addEventListener('change', function () {
      if (this.files && this.files[0]) scanGalleryFile(this.files[0]);
      this.value = '';
    });

    /* confirm modal */
    $('#btnConfirmYes').addEventListener('click', function () { closeConfirm(true); });
    $('#btnConfirmNo').addEventListener('click', function () { closeConfirm(false); });

    /* scrim taps close sheets */
    ['contribModal', 'confirmModal'].forEach(function (mid) {
      document.getElementById(mid).addEventListener('click', function (ev) {
        if (ev.target === this) {
          this.classList.remove('open');
          if (mid === 'confirmModal') closeConfirm(false);
        }
      });
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) pollNativeShare();
    });
  }

  /* ============================== boot ============================== */
  function boot() {
    wire();
    renderAll();
    showScreen('home', false); // sets body[data-screen] + bottom-nav padding

    // Deep links / params: ?room=849215 (magic invite), ?shared=<url> (share fallback)
    try {
      var params = new URLSearchParams(location.search);
      var room = params.get('room') || params.get('code') || params.get('join');
      var joined = false;
      if (room) joined = joinRoom(room.replace(/[^\d]/g, ''), 'silent');
      var shared = params.get('shared') || params.get('text') || params.get('url');
      if (shared) {
        handleSharedText(decodeURIComponent(shared), 'link');
      } else if (joined) {
        toast('Bergabung ke ruang ' + state.roomCode + ' via Magic Invite Link', 'link');
      }
      var hash = (location.hash || '').replace('#/', '');
      if (hash === 'patungan' || hash === 'kita' || hash === 'home') showScreen(hash, false);
      else if (hash.indexOf('detail/') === 0) openDetail(hash.slice(7));
    } catch (e) { /* ignore malformed params */ }

    connectCloud();
    pollNativeShare();
    // Native plugin may become ready slightly after page load (Capacitor bridge).
    setTimeout(pollNativeShare, 600);
    setTimeout(pollNativeShare, 1800);

    // Expose a tiny debug/introspection handle (also handy for the README demos).
    window.WBApp = {
      state: state, showScreen: showScreen, openAdd: openAdd, openDetail: openDetail,
      joinRoom: joinRoom, handleSharedText: handleSharedText
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
