(() => {
const wave=document.querySelector('.wave');
if(wave) for(let i=0;i<48;i++){const bar=document.createElement('i');bar.style.height=(8+Math.abs(Math.sin(i*1.73)*Math.cos(i*.21))*40)+'px';bar.style.animationDelay=(-i*.045)+'s';wave.append(bar)}
fetch('site-content.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(data=>{if(!data)return;const intro=document.getElementById('intro');if(intro&&data.intro)intro.textContent=data.intro;const dev=document.getElementById('developer');if(dev&&data.instagram&&/^[a-zA-Z0-9._]+$/.test(data.instagram)){dev.textContent='Geliştirici '+data.instagram+' ↗';dev.href='https://www.instagram.com/'+data.instagram+'/'}const dl=document.getElementById('download');if(dl&&data.downloadUrl&&data.downloadUrl.startsWith('https://')){dl.href=data.downloadUrl;dl.textContent='Windows sürümünü indir ↗'}}).catch(()=>{});
})();
