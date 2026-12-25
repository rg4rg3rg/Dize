(() => {
  function mount(root, options = {}) {
    const line = root.querySelector('#demo-line');
    const button = root.querySelector('#demo-toggle');
    const lines = (Array.isArray(options.demoLines) ? options.demoLines : [])
      .filter(x => typeof x === 'string' && x.trim()).slice(0, 12);
    if (!lines.length) lines.push('Her ritimde yeni bir dize.');
    const interval = Math.max(1800, Math.min(10000, Number(options.demoInterval) || 3200));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0, timer = null, paused = reduced.matches || options.demoEnabled === false;
    function render() {
      const words = lines[index].trim().split(/\s+/);
      line.replaceChildren(...words.map((word, i) => {
        const span = document.createElement('span');
        span.className = 'demo-word' + (i === words.length - 1 ? ' last-word' : '');
        span.style.setProperty('--word-delay', (i * 85) + 'ms');
        span.textContent = word + (i < words.length - 1 ? ' ' : '');
        return span;
      }));
    }
    function sync() {
      clearInterval(timer);
      root.classList.toggle('is-paused', paused);
      button.textContent = paused ? '▶ Oynat' : 'Ⅱ Duraklat';
      button.setAttribute('aria-pressed', String(paused));
      button.hidden = options.demoEnabled === false;
      if (!paused) timer = setInterval(() => {
        if (document.hidden) return;
        index = (index + 1) % lines.length;
        render();
      }, interval);
    }
    function toggle() { paused = !paused; sync(); }
    render(); sync(); button.addEventListener('click', toggle);
    return () => { clearInterval(timer); button.removeEventListener('click', toggle); };
  }
  window.DizeDemo = { mount };
})();
