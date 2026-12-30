/*
 * firebase-config.js — Wishlist Berdua real-time sync (Firestore)
 * ----------------------------------------------------------------
 * 1) Create a Firebase project -> Add app (Web) -> copy the web config below.
 * 2) Set WB_FIREBASE.enabled = true and fill `config`.
 * 3) Publish firestore.rules from the repo root (see README "Firebase setup").
 *
 * Until then the app runs in LOCAL mode (localStorage on this device) with
 * exactly the same data shape, so every screen/flow works offline and in
 * the debug APK. When enabled, the pairing room code (e.g. "849215") maps to
 *   rooms/{code}                      -> room meta (members, createdAt)
 *   rooms/{code}/items/{itemId}       -> one wishlist item (incl. contributions
 *                                        & comments, so Patungan stays in sync)
 * Both phones subscribe to the same collection with onSnapshot, so adds,
 * edits, Surprise Mode toggles, "Sudah Dibeli" and tabungan appear live.
 */
(function (global) {
  'use strict';

  global.WB_FIREBASE = {
    enabled: false, // <-- set true after filling config below
    config: {
      apiKey: 'YOUR_API_KEY',
      authDomain: 'YOUR_PROJECT.firebaseapp.com',
      projectId: 'YOUR_PROJECT_ID',
      storageBucket: 'YOUR_PROJECT.appspot.com',
      messagingSenderId: '000000000000',
      appId: '1:000000000000:web:YOUR_APP_ID'
    },
    // Pinned ESM builds (loaded lazily, only when enabled).
    sdk: {
      app: 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js',
      auth: 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js',
      firestore: 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js'
    }
  };

  var state = { ready: false, mode: 'local', db: null, auth: null, unsubscribe: null, roomCode: null };

  function isConfigured() {
    var c = global.WB_FIREBASE && global.WB_FIREBASE.config;
    return !!(global.WB_FIREBASE.enabled && c && c.apiKey && c.apiKey !== 'YOUR_API_KEY' && c.projectId);
  }

  async function init() {
    if (state.ready) return state;
    if (!isConfigured()) { state.mode = 'local'; state.ready = true; return state; }
    try {
      var appMod = await import(global.WB_FIREBASE.sdk.app);
      var authMod = await import(global.WB_FIREBASE.sdk.auth);
      var fsMod = await import(global.WB_FIREBASE.sdk.firestore);
      var app = appMod.initializeApp(global.WB_FIREBASE.config);
      state.auth = authMod.getAuth(app);
      // Anonymous auth so the shipped rules can require `request.auth != null`
      // while pairing stays password-free (magic link / 6-digit code).
      try { await authMod.signInAnonymously(state.auth); } catch (e) { /* rules may still allow open dev access */ }
      state.db = fsMod.getFirestore(app);
      state._fs = fsMod;
      state.mode = 'firestore';
      state.ready = true;
    } catch (err) {
      // Never break the app because cloud init failed (offline APK etc.).
      console.warn('[Wishlist Berdua] Firebase init failed, falling back to local mode:', err);
      state.mode = 'local'; state.ready = true; state.db = null;
    }
    return state;
  }

  function itemsCollection(code) {
    var fs = state._fs;
    return fs.collection(state.db, 'rooms', String(code), 'items');
  }
  function roomDoc(code) {
    var fs = state._fs;
    return fs.doc(state.db, 'rooms', String(code));
  }

  /* Subscribe to a room. onItems(itemsArray) fires on every remote change. */
  async function subscribeRoom(code, onItems, onError) {
    await init();
    if (state.unsubscribe) { try { state.unsubscribe(); } catch (e) {} state.unsubscribe = null; }
    state.roomCode = String(code);
    if (state.mode !== 'firestore' || !state.db) return function () {};
    var fs = state._fs;
    var q = fs.query(itemsCollection(code), fs.orderBy('createdAt', 'asc'));
    state.unsubscribe = fs.onSnapshot(q, function (snap) {
      var items = [];
      snap.forEach(function (d) { items.push(Object.assign({ id: d.id }, d.data())); });
      onItems(items);
    }, function (err) { if (onError) onError(err); });
    return state.unsubscribe;
  }

  async function upsertItem(code, item) {
    await init();
    if (state.mode !== 'firestore' || !state.db) return false;
    var fs = state._fs;
    var doc = Object.assign({}, item);
    delete doc.id;
    await fs.setDoc(fs.doc(state.db, 'rooms', String(code), 'items', String(item.id)), doc, { merge: true });
    return true;
  }

  async function deleteItem(code, itemId) {
    await init();
    if (state.mode !== 'firestore' || !state.db) return false;
    await state._fs.deleteDoc(state._fs.doc(state.db, 'rooms', String(code), 'items', String(itemId)));
    return true;
  }

  async function setRoomMeta(code, meta) {
    await init();
    if (state.mode !== 'firestore' || !state.db) return false;
    await state._fs.setDoc(roomDoc(code), Object.assign({ code: String(code), updatedAt: Date.now() }, meta), { merge: true });
    return true;
  }

  async function getRoomMeta(code) {
    await init();
    if (state.mode !== 'firestore' || !state.db) return null;
    var snap = await state._fs.getDoc(roomDoc(code));
    return snap.exists() ? snap.data() : null;
  }

  global.WBCloud = {
    isEnabled: isConfigured,
    init: init,
    getMode: function () { return state.mode; },
    isReady: function () { return state.ready; },
    subscribeRoom: subscribeRoom,
    upsertItem: upsertItem,
    deleteItem: deleteItem,
    setRoomMeta: setRoomMeta,
    getRoomMeta: getRoomMeta
  };
})(window);
