/*
 * WBParser — smart parser for links shared into Wishlist Berdua.
 *
 * Handles the text users copy/share from TikTok, Instagram, Google Maps,
 * Shopee and plain web pages, e.g.:
 *   "Hidden Gem Cafe Lembang 😍 #bandungfoodies https://vt.tiktok.com/ZS2k9xLm/"
 *   "https://www.instagram.com/reel/C8xYzAb/"
 *   "https://maps.app.goo.gl/abc123"  /  "https://www.google.com/maps/place/Kopi+Konon+Lembang/..."
 *   "https://example.com/video/menu-cafe.mp4"
 *
 * Pure + dependency-free so it can be unit-tested in Node (tests/parser.test.js)
 * and used verbatim inside the Capacitor WebView.
 */
(function (global) {
  'use strict';

  var VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i;
  var HLS_EXT = /\.m3u8(\?.*)?$/i;

  function extractUrl(text) {
    if (!text) return '';
    var m = String(text).match(/https?:\/\/[^\s<>"']+/i);
    if (m) return m[0].replace(/[),.;!?]+$/, '');
    var w = String(text).match(/\b(?:www\.)[^\s<>"']+\.[a-z]{2,}[^\s<>"']*/i);
    if (w) return 'https://' + w[0].replace(/[),.;!?]+$/, '');
    return '';
  }

  function safeUrl(raw) {
    try { return new URL(raw); } catch (e) { return null; }
  }

  function detectPlatform(host, path) {
    host = (host || '').toLowerCase();
    path = (path || '').toLowerCase();
    if (/(^|\.)tiktok\.com$/.test(host) || host === 'vt.tiktok.com' || host === 'vm.tiktok.com') return 'tiktok';
    if (/(^|\.)instagram\.com$/.test(host)) return 'instagram';
    if (host === 'maps.app.goo.gl' || host === 'goo.gl' || /(^|\.)google\.[a-z.]+$/.test(host) && path.indexOf('/maps') === 0) return 'maps';
    if (/(^|\.)shopee\./.test(host) || host.indexOf('shopee') === 0) return 'shopee';
    if (/(^|\.)youtube\.com$/.test(host) || host === 'youtu.be') return 'youtube';
    return 'web';
  }

  var PLATFORM_LABEL = {
    tiktok: 'TikTok', instagram: 'Instagram', maps: 'Google Maps',
    shopee: 'Shopee', youtube: 'YouTube', web: 'Web'
  };

  function decodeSeg(s) {
    try { return decodeURIComponent(s.replace(/\+/g, ' ')).trim(); } catch (e) { return s; }
  }

  function parseMaps(urlObj) {
    var out = { query: '', lat: null, lng: null, placeName: '' };
    if (!urlObj) return out;
    var path = urlObj.pathname || '';
    var m;
    if ((m = path.match(/\/maps\/place\/([^/@]+)/))) out.placeName = decodeSeg(m[1]);
    else if ((m = path.match(/\/maps\/search\/([^/@]+)/))) out.placeName = decodeSeg(m[1]);
    else if ((m = path.match(/\/maps\/dir\/[^/]*\/([^/@]+)/))) out.placeName = decodeSeg(m[1]);

    var q = urlObj.searchParams.get('query') || urlObj.searchParams.get('q') ||
            urlObj.searchParams.get('destination') || urlObj.searchParams.get('ll') || '';
    if (!out.placeName && q) out.placeName = decodeSeg(q);
    out.query = out.placeName;

    var at = path.match(/@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/);
    if (at) { out.lat = parseFloat(at[1]); out.lng = parseFloat(at[2]); }
    if (!out.query && out.lat !== null) out.query = out.lat + ',' + out.lng;
    return out;
  }

  function tiktokVideoId(path) {
    var m = (path || '').match(/\/(?:video|photo)\/(\d+)/);
    return m ? m[1] : '';
  }

  function instagramCode(path) {
    var m = (path || '').match(/\/(?:reel|p|tv)\/([\w-]+)/);
    return m ? m[1] : '';
  }

  var CATEGORY_RULES = [
    ['kuliner', ['kopi', 'cafe', 'café', 'kuliner', 'makan', 'resto', 'restaurant', 'bakery', 'croissant', 'matcha', 'hidden gem', 'food', 'jajanan', 'warung', 'kedai']],
    ['liburan', ['glamping', 'kintamani', 'trip', 'liburan', 'travel', 'pantai', 'gunung', 'staycation', 'hotel', 'villa', 'road trip', 'camping', 'wisata']],
    ['kado', ['kado', 'gift', 'hadiah', 'boneka', 'bunny', 'jellycat', 'surprise', 'anniversary gift', 'plush']],
    ['barang', ['sony', 'kamera', 'camera', 'kit', 'vlogging', 'sepatu', 'tas', 'shopee', 'tokopedia', 'harga', 'sale', 'diskon', 'laptop', 'phone', 'hp ']]
  ];

  function inferCategory(text) {
    var t = ' ' + String(text || '').toLowerCase() + ' ';
    for (var i = 0; i < CATEGORY_RULES.length; i++) {
      var keys = CATEGORY_RULES[i][1];
      for (var j = 0; j < keys.length; j++) {
        if (t.indexOf(keys[j]) !== -1) return CATEGORY_RULES[i][0];
      }
    }
    return 'kuliner';
  }

  function cleanShareText(raw) {
    if (!raw) return '';
    var t = String(raw)
      .replace(/https?:\/\/[^\s]+/gi, ' ')
      .replace(/#[\p{L}\p{N}_]+/gu, ' ')
      .replace(/\s+/g, ' ').trim();
    // Drop typical TikTok share boilerplate endings.
    t = t.replace(/^(cek|lihat|tonton).*\bdi\b\s*tiktok\b[:.\s]*/i, '');
    return t;
  }

  function inferTitle(parsed, raw) {
    var cleaned = cleanShareText(raw);
    if (cleaned && cleaned.length >= 3) {
      var firstLine = cleaned.split(/(?:\.\s+|!{2,}|😍|✨)/)[0].trim();
      var title = firstLine.length >= 3 ? firstLine : cleaned;
      return title.charAt(0).toUpperCase() + title.slice(1, 121);
    }
    if (parsed.platform === 'maps' && parsed.maps.placeName) return parsed.maps.placeName;
    if (parsed.platform === 'tiktok') return 'Video TikTok';
    if (parsed.platform === 'instagram') return 'Reels Instagram';
    if (parsed.platform === 'youtube') return 'Video YouTube';
    if (parsed.directVideoUrl) {
      var file = parsed.directVideoUrl.split('/').pop().split('?')[0].replace(VIDEO_EXT, '').replace(/[-_]+/g, ' ');
      if (file) return file.charAt(0).toUpperCase() + file.slice(0, 120);
    }
    return '';
  }

  function inferPriceHint(text) {
    if (!text) return null;
    var m = String(text).match(/rp\.?\s*([\d.,]+)\s*(rb|ribu|jt|juta|k)?/i);
    if (!m) return null;
    var n = parseIDR(m[1] + (m[2] || ''));
    return n > 0 ? n : null;
  }

  function parseSharedLink(rawInput) {
    var raw = String(rawInput || '').trim();
    var url = extractUrl(raw);
    var urlObj = url ? safeUrl(url) : null;
    var path = urlObj ? urlObj.pathname : '';
    var platform = urlObj ? detectPlatform(urlObj.hostname, path) : 'web';
    var directVideoUrl = (url && (VIDEO_EXT.test(url) || HLS_EXT.test(url))) ? url : '';
    var maps = (platform === 'maps' && urlObj) ? parseMaps(urlObj) : { query: '', lat: null, lng: null, placeName: '' };

    var type = 'link';
    if (directVideoUrl) type = 'video';
    else if (platform === 'maps') type = 'maps';
    else if (platform === 'tiktok' || platform === 'instagram' || platform === 'youtube') type = 'video-page';
    else if (platform === 'shopee') type = 'shop';

    var embedUrl = '';
    if (platform === 'tiktok') {
      var vid = tiktokVideoId(path);
      if (vid) embedUrl = 'https://www.tiktok.com/embed/v2/' + vid;
    } else if (platform === 'instagram') {
      var code = instagramCode(path);
      if (code) embedUrl = 'https://www.instagram.com/' + (path.indexOf('/reel/') === 0 ? 'reel' : 'p') + '/' + code + '/embed';
    } else if (platform === 'youtube') {
      var yid = urlObj.searchParams.get('v') || (urlObj.hostname === 'youtu.be' ? path.replace('/', '') : '');
      if (yid) embedUrl = 'https://www.youtube-nocookie.com/embed/' + yid;
    }

    var parsed = {
      raw: raw, url: url, platform: platform,
      platformLabel: PLATFORM_LABEL[platform] || 'Link',
      type: type, directVideoUrl: directVideoUrl, embedUrl: embedUrl,
      openUrl: url, maps: maps,
      isShortLink: /vt\.tiktok\.com|vm\.tiktok\.com|goo\.gl|maps\.app\.goo\.gl|youtu\.be/i.test(url)
    };
    parsed.title = inferTitle(parsed, raw);
    parsed.category = inferCategory((parsed.title + ' ' + raw + ' ' + (maps.placeName || '')).toLowerCase());
    parsed.location = maps.query || '';
    parsed.priceHint = inferPriceHint(raw);
    return parsed;
  }

  /* -------- Google Maps deep link: geo: on Android, web fallback -------- */
  function mapsUrls(queryOrParsed) {
    var q = '';
    if (typeof queryOrParsed === 'string') {
      if (/^https?:\/\//i.test(queryOrParsed)) {
        var u = safeUrl(queryOrParsed);
        q = u ? (parseMaps(u).query || queryOrParsed) : queryOrParsed;
      } else q = queryOrParsed;
    } else if (queryOrParsed && queryOrParsed.maps) {
      q = queryOrParsed.maps.query || queryOrParsed.url || '';
    } else if (queryOrParsed && queryOrParsed.url) {
      var u2 = safeUrl(queryOrParsed.url);
      q = u2 ? (parseMaps(u2).query || queryOrParsed.url) : queryOrParsed.url;
    }
    var enc = encodeURIComponent(q);
    return {
      query: q,
      geo: 'geo:0,0?q=' + enc,
      web: 'https://www.google.com/maps/search/?api=1&query=' + enc
    };
  }

  function isAndroidApp() {
    try {
      if (typeof global !== 'undefined' && global.Capacitor && global.Capacitor.getPlatform) {
        return global.Capacitor.getPlatform() === 'android';
      }
    } catch (e) { /* noop */ }
    return /Android/i.test((typeof navigator !== 'undefined' && navigator.userAgent) || '');
  }

  /* Open Maps: prefer the geo: intent (opens the Maps app on Android),
     fall back to the universal web URL if nothing handles geo:. */
  function openMaps(queryOrParsed, win) {
    var urls = mapsUrls(queryOrParsed);
    var w = win || global;
    if (!urls.query) { if (urls.web) w.open && w.open(urls.web, '_blank'); return urls; }
    if (isAndroidApp()) {
      w.location.href = urls.geo;
      // If no Maps app handled it, the page stays put — offer web after a beat.
      setTimeout(function () { /* user can tap again; kept silent to avoid yanking focus */ }, 1200);
    } else {
      w.open(urls.web, '_blank', 'noopener');
    }
    return urls;
  }

  /* -------- Rupiah helpers (Rp 185.000 style, tabular) -------- */
  function formatIDR(n) {
    var num = Math.round(Number(n) || 0);
    return 'Rp ' + num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function parseIDR(input) {
    if (input === null || input === undefined || input === '') return 0;
    if (typeof input === 'number') return isFinite(input) ? input : 0;
    var s = String(input).toLowerCase().replace(/rp/g, '').trim();
    var mult = 1;
    var m = s.match(/(jt|juta)$/); if (m) { mult = 1000000; s = s.replace(/(jt|juta)$/i, ''); }
    else if ((m = s.match(/(rb|ribu|k)$/))) { mult = 1000; s = s.replace(/(rb|ribu|k)$/i, ''); }
    s = s.replace(/[^\d.,]/g, '').trim();
    if (!s) return 0;
    // Indonesian format: 185.000 / 1.500.000 or decimal comma 1,5 (jt)
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
      var parts = s.split(',');
      var int = parseFloat(parts[0].replace(/\./g, ''));
      var dec = parts[1] ? parseFloat('0.' + parts[1]) : 0;
      return Math.round((int + dec) * mult);
    }
    if (/^\d+,\d+$/.test(s)) return Math.round(parseFloat(s.replace(',', '.')) * mult);
    if (/^\d+\.\d{1,2}$/.test(s) && mult > 1) return Math.round(parseFloat(s) * mult);
    var digits = parseInt(s.replace(/[^\d]/g, ''), 10);
    return isNaN(digits) ? 0 : digits * mult;
  }

  var api = {
    extractUrl: extractUrl,
    detectPlatform: detectPlatform,
    parseMaps: parseMaps,
    parseSharedLink: parseSharedLink,
    mapsUrls: mapsUrls,
    openMaps: openMaps,
    isAndroidApp: isAndroidApp,
    formatIDR: formatIDR,
    parseIDR: parseIDR,
    inferCategory: inferCategory
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof global !== 'undefined') global.WBParser = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
