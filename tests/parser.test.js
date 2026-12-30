const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('../www/parser.js');

test('extracts URL from TikTok share text', () => {
  const r = P.parseSharedLink('Hidden Gem Cafe Lembang 😍 #bandungfoodies https://vt.tiktok.com/ZS2k9xLm/');
  assert.equal(r.url, 'https://vt.tiktok.com/ZS2k9xLm/');
  assert.equal(r.platform, 'tiktok');
  assert.equal(r.type, 'video-page');
  assert.equal(r.category, 'kuliner');
  assert.match(r.title, /Hidden Gem Cafe Lembang/);
});

test('direct .mp4 is a playable video', () => {
  const r = P.parseSharedLink('https://example.com/video/menu-cafe.mp4');
  assert.equal(r.type, 'video');
  assert.equal(r.directVideoUrl, 'https://example.com/video/menu-cafe.mp4');
});

test('Instagram reel detection + embed', () => {
  const r = P.parseSharedLink('Kintamani Glamping Escape https://www.instagram.com/reel/C8AbCdEfGh/');
  assert.equal(r.platform, 'instagram');
  assert.equal(r.type, 'video-page');
  assert.match(r.embedUrl, /instagram\.com\/reel\/C8AbCdEfGh\/embed/);
  assert.equal(r.category, 'liburan');
});

test('Google Maps place link yields geo + web URLs', () => {
  const r = P.parseSharedLink('https://www.google.com/maps/place/Kopi+Konon+Lembang,+Jl.+Maribaya+No.+42,+Lembang/@-6.82,107.61,17z');
  assert.equal(r.platform, 'maps');
  assert.equal(r.type, 'maps');
  assert.equal(r.maps.lat, -6.82);
  assert.match(r.maps.query, /Kopi Konon Lembang/);
  const urls = P.mapsUrls(r);
  assert.equal(urls.geo, 'geo:0,0?q=' + encodeURIComponent(r.maps.query));
  assert.match(urls.web, /google\.com\/maps\/search\/\?api=1&query=/);
});

test('Maps query-param link', () => {
  const r = P.parseSharedLink('https://www.google.com/maps/search/?api=1&query=Pottery+Studio+Kemang');
  assert.equal(r.maps.query, 'Pottery Studio Kemang');
});

test('Rupiah formatting and parsing (185.000 style)', () => {
  assert.equal(P.formatIDR(185000), 'Rp 185.000');
  assert.equal(P.formatIDR(3600000), 'Rp 3.600.000');
  assert.equal(P.parseIDR('Rp 185.000'), 185000);
  assert.equal(P.parseIDR('185rb'), 185000);
  assert.equal(P.parseIDR('1,5jt'), 1500000);
  assert.equal(P.parseIDR('Rp 9.500.000'), 9500000);
  assert.equal(P.parseIDR(''), 0);
});

test('price hint from share text', () => {
  const r = P.parseSharedLink('Sony ZV-E10 cuma Rp 9.500.000 di toko ini https://shopee.co.id/item/123');
  assert.equal(r.platform, 'shopee');
  assert.equal(r.priceHint, 9500000);
});

test('plain text without URL still parses title/category', () => {
  const r = P.parseSharedLink('Glamping di Kintamani buat anniversary');
  assert.equal(r.url, '');
  assert.equal(r.category, 'liburan');
});
