'use strict';
const el = id => document.getElementById(id);
const menu = el('menu');
function showMenu(open) {
  el('links').classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.onclick = () => showMenu(!el('links').classList.contains('open'));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) showMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && el('links').classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});

if (el('player')) setupDemo();

function setupDemo() {
  const player = el('player'), holder = player.parentElement;
  const modal = document.querySelector('dialog');
  const seek = el('seek'), toggle = el('toggle'), zoom = el('zoom');
  const lines = Array.from(el('lyrics').children);
  const step = Number(seek.max) / lines.length;
  const duration = lines.length * step;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const text = lines.map(line => {
    const span = document.createElement('span');
    span.textContent = line.textContent;
    line.replaceChildren(span);
    return span;
  });
  let time = 6.45, last = 0, frame = 0, active = -1;
  let playing = !reduced.matches, visible = true, opener;
  function paint() {
    const index = Math.min(lines.length - 1, Math.floor(time / step));
    if (index !== active) {
      lines.forEach((line, i) => {
        let pos = (i - index + lines.length) % lines.length;
        if (pos > lines.length / 2) pos -= lines.length;
        line.style.setProperty('--pos', Math.min(3, Math.max(-3, pos)));
        line.className = ['current','near','far'][Math.abs(pos)] || '';
      });
      active = index;
    }
    text[index].style.setProperty('--done', Math.min(100, 113 * (time / step - index)) + '%');
    seek.value = String(time);
    seek.style.setProperty('--val', (time / duration * 100) + '%');
    const clock = '0:' + String(Math.floor(time)).padStart(2,'0');
    if (el('now').textContent !== clock) {
      el('now').textContent = clock;
      seek.setAttribute('aria-valuetext', Math.floor(time) + ' saniye');
    }
  }
  function tick(stamp) {
    if (last) time = (time + (stamp - last) / 1000) % duration;
    last = stamp;
    paint();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    const running = playing && !document.hidden && (visible || modal.open);
    player.classList.toggle('paused', !running);
    toggle.setAttribute('aria-label', playing ? 'Durdur' : 'Oynat');
    paint();
    if (running) frame = requestAnimationFrame(tick);
  }
  function change(delta) {
    time = ((active + delta + lines.length) % lines.length) * step;
    sync();
  }
  el('prev').onclick = () => change(-1);
  el('next').onclick = () => change(1);
  toggle.onclick = () => { playing = !playing; sync(); };
  seek.oninput = () => { time = seek.valueAsNumber; sync(); };
  const buttons = player.querySelectorAll('[data-style]');
  buttons.forEach(button => button.onclick = () => {
    player.dataset.mode = button.dataset.style;
    buttons.forEach(b => b.setAttribute('aria-pressed',String(b === button)));
  });
  function setTitle(title) {
    zoom.setAttribute('aria-label', title);
    zoom.title = title;
  }
  function openDemo(event) {
    opener = event.currentTarget;
    holder.style.height = holder.offsetHeight + 'px';
    modal.append(player);
    setTitle('Tam ekrandan çık');
    modal.showModal();
    zoom.focus();
    sync();
  }
  el('watch').onclick = e => { playing = true; openDemo(e); };
  zoom.onclick = e => modal.open ? modal.close() : openDemo(e);
  modal.onclose = () => {
    holder.append(player);
    holder.style.height = '';
    setTitle('Tam ekranda göster');
    opener.focus({preventScroll:true});
    sync();
  };
  modal.onkeydown = e => {
    if (e.target === seek) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      change(e.key === 'ArrowLeft' ? -1 : 1);
    }
  };
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => { if (reduced.matches) { playing = false; sync(); } });
  new IntersectionObserver(([item]) => {
    visible = item.isIntersecting;
    sync();
  }).observe(holder);
  sync();
}

const scenes = document.querySelectorAll('[data-shot]');
for (const button of scenes) {
  button.onclick = () => {
    for (const item of scenes) item.setAttribute('aria-pressed', String(item === button));
    el('preview').src = el('shot-link').href = 'eclipse401/' + button.dataset.shot;
    el('preview').alt = 'Dize Lyrics · ' + button.textContent;
    el('shot-note').textContent = button.dataset.note;
  };
}
