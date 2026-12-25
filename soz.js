(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const storageKey = 'dize.saved.v1';
  const records = new Map();
  let saved = [], results = [], selected = null, view = 'search', pending = null;
  try { saved = JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch (_) {}
  if (!Array.isArray(saved)) saved = [];
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch (_) {} };
  const metadata = r => ({id:r.id, trackName:r.trackName, artistName:r.artistName, albumName:r.albumName});
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const isSaved = id => saved.some(r => r.id === id);
  function nav(next) {
    view = next;
    $('navSearch').classList.toggle('active', next === 'search');
    $('navSaved').classList.toggle('active', next === 'saved');
    $('savedCount').textContent = saved.length;
  }
  function showList(list, title, message = '') {
    results = list;
    selected = null;
    $('workspace').hidden = false;
    $('reader').hidden = true;
    $('resultsTitle').textContent = title;
    $('resultCount').textContent = list.length + ' sonuç';
    $('message').textContent = message;
    const target = $('results');
    target.replaceChildren();
    list.forEach(r => {
      const b = el('button', null, 'result');
      b.type = 'button';
      const disc = el('span', '♫', 'disc');
      const text = el('span');
      text.append(el('b', r.trackName || 'İsimsiz şarkı'), el('small', [r.artistName, r.albumName].filter(Boolean).join(' · ')));
      b.append(disc, text);
      if (r.syncedLyrics) b.append(el('span', 'Zamanlı', 'tag'));
      b.addEventListener('click', () => openSong(r.id));
      b.dataset.id = r.id;
      target.append(b);
    });
  }
  async function request(url, signal) {
    const api = window.pywebview && window.pywebview.api;
    if (api && url.includes('/api/search?')) {
      const value = await api.lyrics_site_search(new URL(url).searchParams.get('q') || '');
      if (value && value.error) throw new Error('Söz arşivine şu anda ulaşılamıyor.');
      return value;
    }
    const match = url.match(/\/api\/get\/(\d+)/);
    if (api && match) {
      const value = await api.lyrics_site_get(Number(match[1]));
      if (value && value.error) throw new Error('Şarkı sözleri şu anda alınamıyor.');
      return value;
    }
    const response = await fetch(url, {signal});
    if (!response.ok) throw new Error(response.status === 429 ? 'Çok fazla istek gönderildi. Biraz sonra tekrar deneyin.' : 'Söz arşivine şu anda ulaşılamıyor.');
    return response.json();
  }
  async function search(q, route = true) {
    q = q.trim();
    if (!q) { $('query').focus(); return; }
    if (pending) pending.abort();
    const controller = new AbortController();
    pending = controller;
    nav('search');
    $('query').value = q;
    showList([], 'Arama sonuçları', 'Aranıyor…');
    if (route) history.pushState(null, '', '#ara=' + encodeURIComponent(q));
    try {
      const data = await request('https://lrclib.net/api/search?q=' + encodeURIComponent(q), controller.signal);
      if (controller.signal.aborted) return;
      const list = Array.isArray(data) ? data : [];
      list.forEach(r => records.set(r.id, r));
      showList(list, 'Arama sonuçları', list.length ? '' : 'Sonuç bulunamadı. Şarkı veya sanatçı adını değiştirin.');
    } catch (e) {
      if (e.name !== 'AbortError') $('message').textContent = 'Arama yapılamadı. İnternet bağlantınızı kontrol edip yeniden deneyin. ' + (e.message || '');
    }
  }
  function parseLines(r) {
    if (!r.syncedLyrics) return (r.plainLyrics || '').split(/\r?\n/).map(text => ({text, time:null}));
    const lines = [];
    for (const line of r.syncedLyrics.split(/\r?\n/)) {
      const stamps = [...line.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
      const text = line.replace(/\[[^\]]*\]/g, '').replace(/<\d{1,3}:\d{2}(?:[.:]\d{1,3})?>/g, '').trim();
      if (!text) continue;
      for (const m of stamps) lines.push({text, time:Number(m[1])*60 + Number(m[2]) + Number('0.' + (m[3] || '0'))});
    }
    return lines.sort((a,b) => a.time-b.time);
  }
  function timeText(t) {
    return String(Math.floor(t/60)).padStart(2,'0') + ':' + String(Math.floor(t%60)).padStart(2,'0');
  }
  async function openSong(id, route = true) {
    id = Number(id);
    if (!Number.isSafeInteger(id) || id < 1) return;
    try {
      let r = records.get(id);
      if (!r) { r = await request('https://lrclib.net/api/get/' + id); records.set(id, r); }
      selected = r;
      $('workspace').hidden = false;
      $('reader').hidden = false;
      $('songTitle').textContent = r.trackName || 'İsimsiz şarkı';
      $('songMeta').textContent = [r.artistName, r.albumName].filter(Boolean).join(' · ');
      $('syncLabel').textContent = r.syncedLyrics ? 'Zamanlı sözler' : 'Düz metin';
      const target = $('lyrics');
      target.replaceChildren();
      const lines = parseLines(r);
      if (!lines.length) target.append(el('p', r.instrumental ? 'Bu parça enstrümantal.' : 'Bu şarkı için söz bulunamadı.'));
      lines.forEach(line => {
        const row = el('div', null, 'lyric-line');
        if (line.time != null) row.append(el('span', timeText(line.time), 'time'));
        row.append(el('span', line.text || ' '));
        target.append(row);
      });
      document.querySelectorAll('.result').forEach(b => b.classList.toggle('selected', Number(b.dataset.id) === id));
      paintFavorite();
      if (route) history.pushState(null, '', '#sarki=' + id);
      if (innerWidth <= 760) $('reader').scrollIntoView({behavior:'smooth', block:'start'});
    } catch (e) {
      $('workspace').hidden = false;
      $('message').textContent = 'Şarkı açılamadı. İnternet bağlantınızı kontrol edin.';
    }
  }
  function paintFavorite() {
    const active = !!selected && isSaved(selected.id);
    $('favorite').textContent = active ? '★ Kaydedildi' : '☆ Kaydet';
    $('favorite').setAttribute('aria-pressed', String(active));
    $('savedCount').textContent = saved.length;
  }
  function showSaved(route = true) {
    if (pending) pending.abort();
    nav('saved');
    showList(saved, 'Kaydedilenler', saved.length ? '' : 'Henüz şarkı kaydetmediniz.');
    if (route) history.pushState(null, '', '#kaydedilenler');
  }
  $('searchForm').addEventListener('submit', e => { e.preventDefault(); search($('query').value); });
  document.querySelectorAll('[data-query]').forEach(b => b.addEventListener('click', () => search(b.dataset.query)));
  $('navSaved').addEventListener('click', () => showSaved());
  $('navSearch').addEventListener('click', () => { nav('search'); $('query').focus(); if (view === 'search' && !results.length) $('workspace').hidden = true; });
  $('backReader').addEventListener('click', () => { $('reader').hidden = true; selected = null; });
  $('favorite').addEventListener('click', () => {
    if (!selected) return;
    saved = isSaved(selected.id) ? saved.filter(r => r.id !== selected.id) : [metadata(selected), ...saved];
    save(); paintFavorite();
  });
  $('copyLink').addEventListener('click', async () => {
    if (!selected) return;
    const url = location.href.split('#')[0] + '#sarki=' + selected.id;
    try { await navigator.clipboard.writeText(url); $('copyLink').textContent = 'Kopyalandı'; }
    catch (_) { window.prompt('Bağlantıyı kopyalayın', url); }
  });
  function route() {
    const hash = location.hash.slice(1);
    if (hash.startsWith('ara=')) { try { search(decodeURIComponent(hash.slice(4)), false); } catch (_) {} }
    else if (hash.startsWith('sarki=')) { nav('search'); showList([], 'Şarkı'); openSong(hash.slice(6), false); }
    else if (hash === 'kaydedilenler') showSaved(false);
    else { nav('search'); $('workspace').hidden = true; }
  }
  for (let i=0;i<25;i++) {
    const bar = el('i');
    bar.style.setProperty('--i', i);
    bar.style.height = (12 + Math.round((1-Math.abs(12-i)/12)*85)) + '%';
    $('wave').append(bar);
  }
  addEventListener('popstate', route);
  route();
})();
