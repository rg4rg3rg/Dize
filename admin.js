(() => {
  const $ = id => document.getElementById(id);
  const fields = ['intro','instagram','downloadUrl','theme','demoEnabled','demoInterval','demoLines','showFeatures'];
  const defaults = {
    intro:'Dize, şarkı sözlerini müziğin akışıyla buluşturan animasyonlu masaüstü deneyimi.',
    instagram:'halilbozkurt.t', downloadUrl:'https://github.com/rg4rg3rg/Dize/releases/download/v1.0.1/Dize.exe',
    theme:'aurora', demoEnabled:true, demoInterval:3200, showFeatures:true,
    demoLines:['Her ritimde yeni bir dize.','Kelimeler ışıkla buluşur.','Bir an, bir ses, bir hikâye.','Müzik akar, sözler parlar.']
  };
  const key = 'dize-admin-draft-v1';
  let published = {...defaults}, stopDemo = () => {}, previewTimer;
  function normalize(data) {
    const d = {...defaults, ...(data && typeof data === 'object' ? data : {})};
    return {
      intro:String(d.intro || '').slice(0,300),
      instagram:String(d.instagram || '').replace(/[^a-zA-Z0-9._]/g,'').slice(0,30),
      downloadUrl:String(d.downloadUrl || ''),
      theme:['aurora','graphite','rose'].includes(d.theme) ? d.theme : 'aurora',
      demoEnabled:d.demoEnabled !== false, showFeatures:d.showFeatures !== false,
      demoInterval:Math.max(1800,Math.min(10000,Number(d.demoInterval) || 3200)),
      demoLines:(Array.isArray(d.demoLines) ? d.demoLines : defaults.demoLines)
        .filter(x => typeof x === 'string' && x.trim()).slice(0,12).map(x => x.trim().slice(0,120))
    };
  }
  function read() {
    return normalize({
      intro:$('intro').value, instagram:$('instagram').value, downloadUrl:$('downloadUrl').value,
      theme:$('theme').value, demoEnabled:$('demoEnabled').checked, showFeatures:$('showFeatures').checked,
      demoInterval:Number($('demoInterval').value), demoLines:$('demoLines').value.split('\n')
    });
  }
  function write(d) {
    d = normalize(d);
    fields.forEach(k => {
      const el = $(k);
      if (el.type === 'checkbox') el.checked = d[k];
      else el.value = k === 'demoLines' ? d[k].join('\n') : d[k];
    });
    preview();
  }
  function preview() {
    const d = read();
    document.documentElement.dataset.theme = d.theme;
    $('speedLabel').textContent = (d.demoInterval / 1000).toFixed(1) + ' sn';
    $('preview-intro').textContent = d.intro || 'Açıklama önizlemesi';
    stopDemo();
    stopDemo = window.DizeDemo.mount($('preview-demo'), d);
  }
  function saveDraft() {
    const d = read();
    try { localStorage.setItem(key,JSON.stringify(d)); } catch {}
    clearTimeout(previewTimer);
    previewTimer = setTimeout(preview,120);
    $('status').textContent = 'Taslak bu tarayıcıya kaydedildi.';
  }
  function json() { return JSON.stringify(read(),null,2) + '\n'; }
  function valid() {
    if (!$('editor').reportValidity()) return false;
    try { if (new URL($('downloadUrl').value).protocol !== 'https:') throw new Error(); }
    catch { $('status').textContent = 'İndirme bağlantısı https:// ile başlamalı.'; return false; }
    if (!read().demoLines.length) { $('status').textContent = 'En az bir örnek söz gir.'; return false; }
    return true;
  }
  $('editor').addEventListener('input', e => { if (e.target.id !== 'importFile') saveDraft(); });
  $('editor').addEventListener('submit', e => {
    e.preventDefault(); if (!valid()) return;
    const url = URL.createObjectURL(new Blob([json()],{type:'application/json'}));
    const a = document.createElement('a'); a.href=url; a.download='site-content.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
    $('status').textContent = 'JSON indirildi. GitHub’da yayın dosyasını güncelle.';
  });
  $('copyJson').addEventListener('click',async () => {
    if (!valid()) return;
    try { await navigator.clipboard.writeText(json()); $('status').textContent='JSON panoya kopyalandı.'; }
    catch { $('status').textContent='Panoya erişilemedi. JSON indir düğmesini kullan.'; }
  });
  $('reset').addEventListener('click',() => {
    try { localStorage.removeItem(key); } catch {}
    write(published); $('status').textContent='Yayındaki ayarlar yüklendi.';
  });
  $('importFile').addEventListener('change',async e => {
    const file=e.target.files[0]; if (!file) return;
    try {
      const data=JSON.parse(await file.text());
      if (!data || Array.isArray(data) || typeof data !== 'object' || !('intro' in data)) throw new Error();
      write(data); saveDraft(); $('status').textContent='JSON içe aktarıldı.';
    } catch { $('status').textContent='Dosya geçerli bir Dize JSON dosyası değil.'; }
    e.target.value='';
  });
  write(defaults);
  fetch('site-content.json',{cache:'no-cache'}).then(r => r.json()).then(d => {
    published=normalize(d);
    let draft=null; try { draft=JSON.parse(localStorage.getItem(key)); } catch {}
    write(draft || published);
  }).catch(() => { try { const d=JSON.parse(localStorage.getItem(key)); if(d) write(d); } catch {} });
})();
