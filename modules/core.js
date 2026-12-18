'use strict';
window.Explorey = (() => {
  const $ = id => document.getElementById(id);
  const paths = {
    menu: 'M3 6h18M3 12h18M3 18h18',
    sound: 'M3 9h4l5-4v14l-5-4H3z M15 8q4 4 0 8M18 5q7 7 0 14',
    mute: 'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
    grid: 'M12 1l4.5 4.5L12 10 7.5 5.5z M18.5 7.5 23 12l-4.5 4.5L14 12z M12 14l4.5 4.5L12 23l-4.5-4.5z M5.5 7.5 10 12l-4.5 4.5L1 12z',
    hint: 'M9 17c0-3-4-3.8-4-8a7 7 0 0 1 14 0c0 4.2-4 5-4 8z M9.5 20h5 M11 22.5h2 M12 17v-6l-2-2m2 2 2-2',
    close: 'M5 5l14 14M5 19 19 5',
    again: 'M4 11a8 8 0 1 1 2 6M4 5v6h6',
    import: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    export: 'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
    edit: 'm4 15 12-12q1-1 2 0l3 3-13 13-5 1z M14 5l5 5',
    book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    wind: 'M3 8h12a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M4 16h8a3 3 0 1 1-3 3',
    voice: 'M2 10v4M6 7v10M10 3v18M14 6v12M18 9v6M22 11v2',
    add: 'M12 3v18M3 12h18',
    wave: 'M2 7q2-3 5 0t5 0 5 0 5 0M2 13q2-3 5 0t5 0 5 0 5 0M2 19q2-3 5 0t5 0 5 0 5 0',
    flower: 'M12 9C1-3 23-3 12 9C24-2 26 19 14 12C24 23 5 25 12 14C1 24-1 3 10 11 M12 14V23M12 22Q5 23 4 17Q11 17 12 22',
    loom: 'M12 1 Q13 11 23 12 Q13 13 12 23 Q11 13 1 12 Q11 11 12 1z M5 5L8 8M5 19L8 16M19 5L16 8M19 19L16 16',
    moon: 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11ZM17 3v7M13.5 6.5h7'
  };
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    path.setAttribute('d',paths[name]);
    path.setAttribute('fill','none');
    path.setAttribute('stroke','currentColor');
    path.setAttribute('stroke-width',name === 'grid' ? 1.4 : 1.65);
    path.setAttribute('stroke-linecap','round');
    path.setAttribute('stroke-linejoin','round');
    svg.append(path);
    return svg;
  }
  for (const el of document.querySelectorAll('[data-icon]')) {
    if (!el.querySelector('svg')) el.prepend(icon(el.dataset.icon));
  }
  const clamp = (v, min=0, max=1) => Math.max(min, Math.min(v,max));
  function element(tag, className, label) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (label !== undefined) el.textContent = label;
    return el;
  }
  function button(label, action, glyph, className='option') {
    const el = element('button',className,label);
    if (glyph) el.prepend(icon(glyph));
    el.onclick = action;
    return el;
  }
  const settings = {
    get(key, fallback) {
      try { return JSON.parse(localStorage.getItem('explorey:'+key)) ?? fallback; }
      catch { return fallback; }
    },
    set(key,value) {
      try { localStorage.setItem('explorey:'+key,JSON.stringify(value)); return true; }
      catch { return false; }
    }
  };
  let timer;
  function notify(message) {
    clearTimeout(timer);
    $('toast').textContent = message;
    $('toast').hidden = false;
    timer = setTimeout(() => $('toast').hidden = true,3300);
  }
  function surface(canvas,width,height) {
    const scale = Math.min(2.5,devicePixelRatio || 1);
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale,0,0,scale,0,0);
    return ctx;
  }
  const modules = new Map();
  return { $,clamp,element,button,icon,settings,notify,surface,modules,
    calm: settings.get('calm', matchMedia('(prefers-reduced-motion: reduce)').matches) };
})();
