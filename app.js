{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('year').textContent = new Date().getFullYear();

  // ---------- Menú móvil ----------
  const top = document.querySelector('.top'), mb = document.querySelector('.menu-btn');
  const cerrar = () => { top.classList.remove('open'); document.body.classList.remove('lock'); mb.setAttribute('aria-expanded', 'false'); mb.textContent = 'Menú'; };
  mb.addEventListener('click', () => {
    if (top.classList.contains('open')) return cerrar();
    top.classList.add('open'); document.body.classList.add('lock'); mb.setAttribute('aria-expanded', 'true'); mb.textContent = 'Cerrar';
  });
  document.querySelectorAll('#menu a').forEach(a => a.addEventListener('click', cerrar));

  // ---------- Entrar siempre arriba ----------
  // El navegador recordaba la posición de la última visita (o el #ancla del último clic)
  // y abría la web a mitad de página. Ahora siempre empieza en la portada,
  // salvo que alguien llegue con un enlace directo a una sección.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const alInicio = () => { if (!location.hash) window.scrollTo({ top: 0, behavior: 'instant' }); };
  alInicio();
  addEventListener('load', alInicio);
  addEventListener('pageshow', e => { if (e.persisted) alInicio(); });
  // Los enlaces internos hacen scroll sin dejar el #ancla en la dirección,
  // así al recargar no se queda clavada en la sección del último clic.
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const id = a.getAttribute('href').slice(1);
    const dest = id ? document.getElementById(id) : null;
    if (!dest) return;
    e.preventDefault();
    if (id === 'inicio') window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    else dest.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  });

  // ---------- Indicador de sección activa en el menú ----------
  const menu = document.getElementById('menu');
  const ind = document.createElement('span'); ind.className = 'nav-ind'; ind.setAttribute('aria-hidden', 'true');
  menu.appendChild(ind);
  const links = [...menu.querySelectorAll('a[href^="#"]')];
  const porId = Object.fromEntries(links.map(a => [a.getAttribute('href').slice(1), a]));
  const secciones = [...document.querySelectorAll('main > section[id]')];
  let activo = null;
  const moverInd = () => {
    if (!activo) { ind.classList.remove('on'); return; }
    ind.style.transform = `translateX(${activo.offsetLeft + activo.offsetWidth / 2}px)`;
    ind.classList.add('on');
  };
  const spy = () => {
    const linea = innerHeight * .35;
    let link = null;
    for (const s of secciones) {
      if (s.getBoundingClientRect().top > linea) break;
      if (porId[s.id]) link = porId[s.id];          // Fotos, Sello, Estudio… y sus subsecciones
      else if (s.id === 'inicio') link = null;
    }
    // al final de la página, Booking
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) link = porId.contacto;
    if (link === activo) return;
    links.forEach(a => { a.classList.toggle('act', a === link); a.toggleAttribute('aria-current', a === link); });
    activo = link; moverInd();
    if (link && menu.scrollWidth > menu.clientWidth && !top.classList.contains('open')) {
      menu.scrollTo({ left: link.offsetLeft - menu.clientWidth / 2 + link.offsetWidth / 2, behavior: 'smooth' });
    }
  };
  let spyPend = false;
  addEventListener('scroll', () => { if (!spyPend) { spyPend = true; requestAnimationFrame(() => { spyPend = false; spy(); }); } }, { passive: true });
  addEventListener('resize', () => { spy(); moverInd(); });
  addEventListener('load', () => { spy(); moverInd(); });
  if (document.fonts) document.fonts.ready.then(moverInd);
  spy();

  // ---------- Visualizador de la portada ----------
  const cv = document.getElementById('viz');
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, t = 0, mx = .5, my = .5;
  let C = {};
  const SOLO_ONDA = true; // con foto de portada solo se dibuja la onda
  const leerColores = () => { const cs = getComputedStyle(document.body); C = { a1: cs.getPropertyValue('--a1').trim() || '#e60012', a2: cs.getPropertyValue('--a2').trim() || '#ffd23f', a3: cs.getPropertyValue('--a3').trim() || '#1d3cff' }; };
  leerColores();
  function size() {
    const r = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * r; cv.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0);
  }
  const ro = new ResizeObserver(() => { size(); if (reduce) draw(); });
  ro.observe(cv);
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; });
  function amp(i, n) { // "espectro" falso pero con ritmo: bombo cada ~0.5s
    const kick = (window.rrLevel ?? Math.pow(Math.max(0, Math.sin(t * 6.3)), 8));
    return .25 + .35 * Math.abs(Math.sin(i * .37 + t * 2.1) * Math.cos(i * .11 - t * 1.3)) + kick * .45 * (1 - i / n);
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const cx = W * (W > 800 ? .68 : .5) + (mx - .5) * 30, cy = H * (W > 800 ? .44 : .36) + (my - .5) * 30;
    const R = Math.min(W, H) * (W > 800 ? .2 : .22);
    const n = 120;
    const kick = (window.rrLevel ?? Math.pow(Math.max(0, Math.sin(t * 6.3)), 8));
    if (!SOLO_ONDA) {
    // anillo de barras
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * .15;
      const k = i < n / 2 ? i : n - i;
      const len = R * 1.1 * amp(k, n / 2);
      const x1 = cx + Math.cos(a) * R, y1 = cy + Math.sin(a) * R;
      const x2 = cx + Math.cos(a) * (R + len), y2 = cy + Math.sin(a) * (R + len);
      ctx.globalAlpha = i % 4 ? .6 : .9; ctx.strokeStyle = i % 4 === 0 ? '#fff' : i % 3 === 0 ? C.a2 : C.a1;
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // disco central
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * .95);
    g.addColorStop(0, C.a1); g.addColorStop(.65, C.a3); g.addColorStop(1, '#050505');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * (.92 + kick * .05), 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1;
    for (let r = R * .3; r < R * .9; r += 6) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); }
    ctx.fillStyle = '#050505'; ctx.beginPath(); ctx.arc(cx, cy, R * .07, 0, 7); ctx.fill();
    }
    // ecualizador en el suelo de la portada
    const cols = [C.a1, C.a2, C.a3 || C.a1, '#ffffff'];
    const bw = W < 600 ? 8 : 12, gap = 4, nb = Math.ceil(W / (bw + gap));
    for (let i = 0; i < nb; i++) {
      const k = Math.abs(i - nb / 2) / (nb / 2);
      const h = H * (W < 600 ? .09 : .13) * (amp(i % 60, 60) * (1.15 - k * .5));
      ctx.globalAlpha = .28 + .4 * (1 - k);
      ctx.fillStyle = cols[Math.floor(i / 6) % cols.length];
      ctx.fillRect(i * (bw + gap), H - h, bw, h);
    }
    ctx.globalAlpha = 1;
  }
  let vis = true;
  new IntersectionObserver(e => { vis = e[0].isIntersecting; }).observe(cv);
  function loop() { if (vis) { t += 1 / 60; draw(); } requestAnimationFrame(loop); }
  size();
  reduce ? draw() : loop();

  // ---------- Aparición al hacer scroll ----------
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .12 });
  const watch = root => root.querySelectorAll('.rv:not(.on)').forEach(el => io.observe(el));
  watch(document);

  // ---------- Catálogo desde catalogo.csv ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',' || c === ';') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const head = rows.shift().map(h => h.trim().toLowerCase());
    return rows.filter(r => r.some(v => v.trim())).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
  }

  // Portadas generadas (se sustituyen por la portada real si añades una columna "portada" con la ruta de la imagen)
  // Cada portada usa los colores de la paleta (variables --a1..--a4)
  const arts = [
    ['#0c0c0c', 'radial-gradient(circle at 70% 30%,var(--a1) 0 22%,transparent 23%),repeating-linear-gradient(0deg,#ffffff10 0 2px,transparent 2px 8px)', '#fff'],
    ['var(--a2)', 'repeating-radial-gradient(circle at 20% 110%,#000 0 8px,transparent 8px 20px)', '#000'],
    ['var(--a3)', 'conic-gradient(from 200deg at 60% 60%,var(--a4),transparent 30%,var(--a1) 60%,transparent 80%)', '#fff'],
    ['#f2f0ec', 'linear-gradient(135deg,transparent 46%,var(--a1) 46% 54%,transparent 54%)', '#0a0a0a'],
    ['var(--a4)', 'radial-gradient(circle at 30% 30%,#fff6 0 12%,transparent 13%),repeating-linear-gradient(90deg,#0002 0 2px,transparent 2px 14px)', '#000'],
    ['#111', 'repeating-linear-gradient(-45deg,var(--a2) 0 14px,transparent 14px 40px)', '#fff'],
    ['var(--a1)', 'radial-gradient(ellipse at 50% 120%,var(--a2),transparent 60%)', '#fff'],
    ['#151515', 'radial-gradient(circle at 25% 35%,var(--a3) 0 30%,transparent 31%),radial-gradient(circle at 75% 65%,var(--a4) 0 18%,transparent 19%)', '#fff'],
  ];
  const tracks = document.getElementById('tracks');
  const q = document.getElementById('q');
  const rolSel = document.getElementById('rol');
  const count = document.getElementById('count');
  let temas = [], todo = false;
  const mas = document.getElementById('mas');

  // Botón de cada tema: ▶ suena en la web (Spotify), ↗ abre otra web,
  // y si aún no tenemos el enlace directo, busca el tema en Spotify.
  // Los temas retirados de las tiendas se muestran sin enlace.
  const buscar = x => 'https://open.spotify.com/search/' + encodeURIComponent(`${x.titulo} ${x.artista.split(/,| y | feat/)[0]}`);
  function boton(x) {
    if (/retirad/i.test(x.estado)) return '<span class="off mono" title="Ya no está en las plataformas">fuera de tiendas</span>';
    if (x.spotify) return `<button class="go" type="button" data-sp="${esc(x.spotify)}" aria-label="Reproducir ${esc(x.titulo)}">▶</button>`;
    if (x.enlace) return `<a class="go" href="${esc(x.enlace)}" target="_blank" rel="noopener" aria-label="Abrir ${esc(x.titulo)} en otra web" title="Abrir en otra web">↗</a>`;
    return `<a class="go find" href="${buscar(x)}" target="_blank" rel="noopener" aria-label="Buscar ${esc(x.titulo)} en Spotify" title="Buscar en Spotify">↗</a>`;
  }
  let singles = [];
  const lanzEl = document.getElementById('lanz');
  const ORDEN_TIPO = { 'Álbum': 0, 'EP': 1, 'Recopilatorio': 2 };
  function pintarLanz() {
    const grupos = new Map();
    temas.filter(x => x.tipo && !/^single$/i.test(x.tipo)).forEach(x => {
      const k = x.lanzamiento || x.titulo;
      if (!grupos.has(k)) grupos.set(k, { nombre: k, tipo: x.tipo, artista: x.artista.split(/,| y /)[0], anio: x.anio, rol: x.rol, temas: +x.temas || 0, enlace: x.enlace, pistas: [] });
      const g = grupos.get(k);
      if (x.pista) g.pistas.push(x);
    });
    const lista = [...grupos.values()].sort((a, b) => (ORDEN_TIPO[a.tipo] ?? 3) - (ORDEN_TIPO[b.tipo] ?? 3));
    lanzEl.innerHTML = lista.map((g, i) => {
      g.pistas.sort((a, b) => a.pista - b.pista);
      const [c1, art, ink] = arts[(i + 3) % arts.length];
      const n = g.pistas.length || g.temas;
      const etiqueta = g.tipo;
      const primero = g.pistas.find(p => p.spotify);
      const cuerpo = g.pistas.length
        ? `<ol class="tracks mini">${g.pistas.map(x => `<li><div><b>${esc(x.titulo)}</b><small>${esc(x.artista)}</small></div><span class="meta mono">${esc(x.rol)}</span>${boton(x)}</li>`).join('')}</ol>`
        : g.enlace ? `<a class="btn ghost" href="${esc(g.enlace)}" target="_blank" rel="noopener">Escuchar el disco completo ↗</a>`
        : `<p class="mono pend">Tracklist completo muy pronto.</p><a class="btn ghost" href="${buscar({ titulo: g.nombre, artista: g.artista })}" target="_blank" rel="noopener">Buscar en Spotify ↗</a>`;
      return `<details class="disco rv">
        <summary>
          <span class="sleeve mini" style="--c1:${c1};--art:${art};color:${ink}" aria-hidden="true"><em>${esc(etiqueta)}</em><b>${esc(g.nombre.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2))}</b></span>
          <span class="d-info"><b>${esc(g.nombre)}</b><small>${esc(g.artista)}</small>
            <span class="mono">${esc(etiqueta)}${n ? ` · ${n} temas` : ''}${g.anio ? ' · ' + esc(g.anio) : ''}</span></span>
          ${primero ? `<button class="go" type="button" data-sp="${esc(primero.spotify)}" aria-label="Reproducir ${esc(g.nombre)}">▶</button>` : '<span class="go plus" aria-hidden="true">+</span>'}
        </summary>
        <div class="d-body">${cuerpo}</div>
      </details>`;
    }).join('');
    lanzEl.querySelectorAll('summary .go[data-sp]').forEach(b => b.addEventListener('click', e => e.stopPropagation()));
    watch(lanzEl);
  }

  function pintar() {
    const t = q.value.trim().toLowerCase(), r = rolSel.value;
    const lista = singles.filter(x => (!t || (x.titulo + ' ' + x.artista).toLowerCase().includes(t)) && (!r || x.rol.startsWith(r)));
    const filtrando = t || r;
    const ver = filtrando || todo ? lista : lista.slice(0, 10);
    mas.hidden = filtrando || todo || lista.length <= 10;
    mas.textContent = 'Ver todos los singles ↓';
    tracks.innerHTML = ver.map(x => `<li>
      <div><b>${esc(x.titulo)}</b><small>${esc(x.artista)}</small></div>
      <span class="meta mono">${esc(x.rol)}${x.anio ? ' · ' + esc(x.anio) : ''}</span>
      ${boton(x)}
    </li>`).join('');
    marcar();
    count.textContent = filtrando ? (lista.length ? `${lista.length} resultado${lista.length > 1 ? 's' : ''}` : 'Nada por aquí. Prueba con otro nombre.') : '';
  }

  fetch('catalogo.csv')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(txt => {
      temas = parseCSV(txt).sort((a, b) => (+b.anio || 0) - (+a.anio || 0));
      window.rrTemas = temas; document.dispatchEvent(new CustomEvent('rr:temas', { detail: temas }));
            const roles = [...new Set(temas.map(x => x.rol.split(' (')[0]))].filter(Boolean).sort();
      rolSel.innerHTML += roles.map(x => `<option>${esc(x)}</option>`).join('');
      const dest = document.getElementById('destacados');
      dest.innerHTML = temas.filter(x => /^s[ií]/i.test(x.destacado)).slice(0, 8).map((x, i) => {
        const [c1, art, ink] = arts[i % arts.length];
        const img = x.portada ? `;--art:url('${esc(x.portada)}') center/cover` : `;--art:${art}`;
        const light = x.portada ? '' : `;color:${ink}`;
        const tag = x.spotify ? 'button' : x.enlace ? 'a' : 'div';
        const href = x.spotify ? ` type="button" data-sp="${esc(x.spotify)}" aria-label="Reproducir ${esc(x.titulo)}"`
          : x.enlace ? ` href="${esc(x.enlace)}" target="_blank" rel="noopener"` : ' tabindex="0"';
        return `<${tag} class="cover"${href}>
          <span class="vinyl" aria-hidden="true"></span>
          <span class="sleeve" style="--c1:${c1}${img}${light}">
            <span><em>RR·${String(i + 1).padStart(2, '0')}</em><em>${esc(x.anio)}</em></span>
            <span style="display:block"><b>${esc(x.titulo)}</b><br><span>${esc(x.artista)}</span></span>
          </span>${x.spotify ? '<span class="pbtn" aria-hidden="true">▶</span>' : x.enlace ? '<span class="pbtn" aria-hidden="true">↗</span>' : ''}</${tag}>`;
      }).join('');
      dest.querySelectorAll('em').forEach(e => e.style.fontStyle = 'normal');
      watch(dest);
      carrusel(dest);
      singles = temas.filter(x => !x.tipo || /^single$/i.test(x.tipo));
      pintarLanz();
      pintar();
    })
    .catch(() => { count.textContent = 'No se pudo cargar el catálogo.'; });

  mas.addEventListener('click', () => { todo = true; pintar(); });
  q.addEventListener('input', pintar);
  rolSel.addEventListener('change', pintar);

  // ---------- Carrusel con arrastre, flechas e inclinación 3D ----------
  function carrusel(el) {
    const prog = document.getElementById('prog');
    const paso = () => (el.firstElementChild?.offsetWidth || 260) + 20;
    document.getElementById('prev').onclick = () => el.scrollBy({ left: -paso(), behavior: 'smooth' });
    document.getElementById('next').onclick = () => el.scrollBy({ left: paso(), behavior: 'smooth' });
    const upd = () => {
      const max = el.scrollWidth - el.clientWidth;
      const vis = el.clientWidth / el.scrollWidth;
      prog.style.width = (vis * 100) + '%';
      prog.style.transform = `translateX(${max > 0 ? (el.scrollLeft / max) * (1 / vis - 1) * 100 : 0}%)`;
    };
    el.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    el.addEventListener('keydown', e => { if (e.key === 'ArrowRight') el.scrollBy({ left: paso(), behavior: 'smooth' }); if (e.key === 'ArrowLeft') el.scrollBy({ left: -paso(), behavior: 'smooth' }); });
    let down = false, x0 = 0, s0 = 0, moved = false;
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; x0 = e.clientX; s0 = el.scrollLeft; });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - x0; if (Math.abs(dx) > 5) { moved = true; el.classList.add('drag'); } el.scrollLeft = s0 - dx; });
    addEventListener('pointerup', () => { down = false; el.classList.remove('drag'); });
    el.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    if (!reduce) el.querySelectorAll('.cover').forEach(c => {
      const sl = c.querySelector('.sleeve');
      c.addEventListener('pointermove', e => {
        if (down) return;
        const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        c.classList.add('tilt'); sl.style.transform = `translateX(-6%) rotateY(${px * 18}deg) rotateX(${-py * 18}deg)`;
      });
      c.addEventListener('pointerleave', () => { c.classList.remove('tilt'); sl.style.transform = ''; });
    });
  }

  // ---------- Contador animado ----------
  function contar(el, fin) {
    if (reduce) { el.textContent = fin; return; }
    let n = 0; const t0 = performance.now();
    const f = now => { const k = Math.min(1, (now - t0) / 1400); n = Math.round(fin * (1 - Math.pow(1 - k, 3))); el.textContent = n; if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }

  // ---------- Titulares que se montan letra a letra ----------
  document.querySelectorAll('.split').forEach(h => {
    let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const ws = document.createElement('span'); ws.className = 'w';
          [...w].forEach(ch => { const c = document.createElement('span'); c.className = 'ch'; c.textContent = ch; c.style.transitionDelay = (i++ * 28) + 'ms'; ws.append(c); });
          frag.append(ws);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
    walk(h);
    h.setAttribute('aria-label', h.textContent);
    io.observe(h);
  });

  // ---------- Parallax de fotos y cinta que acelera con el scroll ----------
  const tracksMq = [...document.querySelectorAll('.marquee .track, .tape .track')];
  const fotos = [...document.querySelectorAll('.feature .duo, .studio-bg')];
  let lastY = scrollY, vel = 0;
  if (!reduce) {
    const tick = () => {
      const y = scrollY; vel = vel * .9 + Math.abs(y - lastY) * .1; lastY = y;
      const rate = 1 + Math.min(vel / 6, 4);
      tracksMq.forEach(t => t.getAnimations().forEach(a => a.playbackRate = rate));
      fotos.forEach(f => { const r = f.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) f.style.transform = `translateY(${(r.top + r.height / 2 - innerHeight / 2) * -.12}px) scale(1.12)`; });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ---------- Botones magnéticos ----------
  if (!reduce) document.querySelectorAll('.play, .btn, .mag').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });

  // Paleta fija: Neón
  leerColores();

  // ---------- Portada: versiones, pase de fotos y foco que sigue al ratón ----------
  const hero = document.querySelector('.hero');
  const slides = [...hero.querySelectorAll('.slide')], stories = [...hero.querySelectorAll('.stories i')];
  let si = 0, timer = 0;
  const mostrar = i => {
    si = i % slides.length;
    slides.forEach((s, k) => s.classList.toggle('on', k === si));
    stories.forEach((b, k) => { b.classList.toggle('done', k < si); b.classList.remove('now'); });
    void hero.offsetWidth; stories[si]?.classList.add('now');
  };
  const ponerHero = h => {
    document.body.dataset.hero = h; clearInterval(timer); mostrar(0);
    arrancarPase();
    document.querySelectorAll('.hp2 button').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === h));
  };
  // El pase de fotos funciona en las tres versiones; flechas y barritas para moverse
  function arrancarPase() { clearInterval(timer); if (!reduce) timer = setInterval(() => mostrar(si + 1), 4500); }
  const saltar = d => { mostrar((si + d + slides.length) % slides.length); arrancarPase(); };
  document.getElementById('hprev')?.addEventListener('click', () => saltar(-1));
  stories.forEach((b, k) => b.addEventListener('click', () => { mostrar(k); arrancarPase(); }));
  document.querySelector('.hero .np')?.addEventListener('click', () => document.querySelector('.hero .play')?.click());
  document.getElementById('hnext')?.addEventListener('click', () => saltar(1));
  let hx = 0; hero.addEventListener('touchstart', e => { hx = e.touches[0].clientX; }, { passive: true });
  hero.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - hx; if (Math.abs(dx) > 60) saltar(dx < 0 ? 1 : -1); });
  document.querySelectorAll('.hp2 button').forEach(b => b.addEventListener('click', () => ponerHero(b.dataset.h)));
  ponerHero(document.body.dataset.hero);
  hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); hero.style.setProperty('--mx', (e.clientX - r.left) + 'px'); hero.style.setProperty('--my', (e.clientY - r.top) + 'px'); });

  // ---------- Galería ----------
  const fotosGal = [
    ['rkm-mural', 'En el mural de RKM STUDIO', 1], ['cuero-fondo-negro', 'Sesión de fotos'], ['deportivo', 'Madrid'],
    ['estudio-morado', 'En el estudio'], ['calle-blanco', 'Aranjuez', 1], ['cardigan', 'Sesión de fotos'],
    ['corazon-gafas', 'Con el corazón'], ['gorra-azul', 'RK'], ['nieve-azul', 'Invierno'],
    ['estatuas', 'De viaje'], ['capucha-rk', 'RK'], ['rkm-mural-vertical', 'RKM STUDIO'],
    ['estudio-selfie', 'Produciendo'], ['corazon-selfie', 'Selfie'], ['gorro-anillos', 'Detalles'], ['gorra-rk', 'RK Music'],
  ];
  // Muro tipo collage con inclinación 3D
  const LQ = {"calle-blanco": "data:image/webp;base64,UklGRnoAAABXRUJQVlA4IG4AAADwAwCdASoUAAsAPu1iqU2ppaOiMAgBMB2JZQCdACLT9b3q/TldJkwAAP3VOy4PM8Zz8GJdq3ElmlydTF7DNLuvabYI3sW1Gd55ipX0ztsc7XxQYHFP4UortudmMG8kvjnmXEGBZMUf/2ljVI8AAA==", "capucha-rk": "data:image/webp;base64,UklGRoIAAABXRUJQVlA4IHYAAAAQBACdASoLABQAPu1iqU2ppaQiMAgBMB2JZQCdMoADKkF5baRjTzVo0AD8cbs18tsLzY+E8SCcmyb7Vm6wq4VSLrPq4D5a8HTmnx0Hr6TRiv3CI2wn5kbmeB9mhz6a84C/gjV3DSyLWdqz8qZINeblR+4qgAAA", "cardigan": "data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAAAwBACdASoLABQAPu1iqU2ppaOiMAgBMB2JYwC/OBu1Za3Y+bTavjpENQAA/mpG0+VEbWVNMiyiiuEdON2hIm3xsM4qAmJkwSpN5GXKn3LQYpxN7EoLjLKJFvO2UjvcqMYca98eX+ldsGTwErigHFa8n3FyTxQL1bAAAA==", "corazon-gafas": "data:image/webp;base64,UklGRq4AAABXRUJQVlA4IKIAAAAwBACdASoPABQAPu1iqU2ppaOiMAgBMB2JYgC7AYyAoY0TeOUZr8dLBugA/piu3L/FOQ9LxxgLChx3eXHtTarCimlnYcP5pNDr1D7n/QD/YQxFc1jc0ut8dq6/VkGvPzzuXJ9rOe1Oa+bFWtaH19T2jh54ocjCYvBHDmMF64UywNGpR9K96f2tUC0HxLxpjB0ss/CclS2zpOlElEUQKEjuAAA=", "corazon-selfie": "data:image/webp;base64,UklGRp4AAABXRUJQVlA4IJIAAAAQBACdASoLABQAPu1iqU2ppaOiMAgBMB2JYgC06CIgaxGSzVen5dHpgADyoTEP0ipkXGTkCFvFh7o4XH8v1CkfETzdjrHXcG4c9SY3rp/5CvxAkCQFjfQAQBRkTw/1ZcHwZ0gLyAw0nZfU8LQFj9SBvaoKEldEUfVac6wp0bhWscSODNAnpydYNzAy918eE7zgAA==", "cuero-fondo-negro": "data:image/webp;base64,UklGRmoAAABXRUJQVlA4IF4AAADQAwCdASoLABQAPu1iqU2ppaOiMAgBMB2JZwCdABuw3zXwlciXGgAA/vLczJFQRYfxL7N3jZLfLaoNgAPGyM1wb1fDll/CtvBrOo2f11Q98I88r5R1voS6KohvWgAA", "cuero-retrato": "data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAADQAwCdASoJABQAPu1iqU2ppaOiMAgBMB2JZQC+SCPg+7RRQUieGgAA/u+NWqbVwtn6x/7wVu8crIeYzezSUJgdOLgECnO69iqiTWKYhjcjZYvAAAA=", "deportivo": "data:image/webp;base64,UklGRn4AAABXRUJQVlA4IHIAAACwAwCdASoNABQAPu1iqU2ppaOiMAgBMB2JQAAFs+uZSfZ2lst4IAD5OCx72ch1a+Sc7JPbPjFFe7LpPPy8M+eCN8er626AnjjEYTbPv0xcDL5DT8P9tXnnrYVO/0B9P6Rdbd0vsWtN8LjScUj8b5mgAAA=", "estatuas": "data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAADQBACdASoUABQAPu1wsFIppiSiqAgBMB2JZwDO7AppnFXJH/6gZXl7iA0q1H04AAD+7/IWxc4CsdxFIZZSQiYliiUAChUuZPc0UkVPqiSo5hKx7c9O6Al2+6jhQO5KNhfoftz/NeCQS+ffHpGAeMj5JItbAXCF4zdPK0wgegA=", "estudio-morado": "data:image/webp;base64,UklGRnwAAABXRUJQVlA4IHAAAAAQBACdASoLABQAPu1iqU2ppaOiMAgBMB2JQBfnA3XPhpzI7vnT9YLKQADhyQW25t/c1X1EjPjr6GHtgnnqH9MnZEpyJ4g2JVuuMW/LnWarSf7CUS+G49+oF8H3lUyvpbdjOpyFb1ygnsm61mmiIAAA", "estudio-selfie": "data:image/webp;base64,UklGRpoAAABXRUJQVlA4II4AAABQBACdASoLABQAPu1iqU2ppaQiMAgBMB2JYgC7IIjDHFV5p3TbGSYKhWuwAPwBjkOnzuuAfWR23mJ98FHhNbqef6JCz5kPl61r6A+J1mEoBeNFWDRPujt+5cG+kXUaUNG1eMPprh/s3TXin5aZmQdmjUXCFIL2cJ//a7MbCT4hOhm3/EjXG+A1DwcaAAAA", "gorra-azul": "data:image/webp;base64,UklGRqoAAABXRUJQVlA4IJ4AAADQBACdASoPABQAPu1iqU2ppaOiMAgBMB2JZgCdMoR2WdDQ+uFx0KiG3zN/B4x1AAD82MqNPgJ7BHGFEsQnsy8DYl/fdj7i7ByJGbt9FwQbCo/uwJmPClt7SEjavEeEsHtMlgPZRjkOBZhc9JL7k3q1T3lWqBpguuzFcnQASYP9ZgdmtQ6cSmqUjQagEvln9+EAfFnfoKJYZ3XELAAAAA==", "gorra-rk": "data:image/webp;base64,UklGRpAAAABXRUJQVlA4IIQAAADwAwCdASoPABQAPu1iqU2ppaOiMAgBMB2JZQDCgCG5YyCvWa5igwbAAP7njFVwZXm7oGjgvByhEcsNuHgaF8RUbAioWI5NtWF7kbfYHY89Hmeyr4bxmvPeVb6wFUmW5teKLYhlK+5Ai1SUN+S6xM0y/4HOHKIgv2p5KwW0Ok57XTiC0AA=", "gorro-anillos": "data:image/webp;base64,UklGRpYAAABXRUJQVlA4IIoAAAAQBACdASoPABQAPu1iqU2ppaOiMAgBMB2JQBdgA0VLjcPKfv6EbGy1YAD+0MTgDT0W+7xWJtyw2XtNPZ/e25ZR9viqYwsmWo6FxGm66WftJiGHnSVzwhnc1KtJX5TODFa1CyOJvA/hMsdOtBFPOgmvCj95LT6337aVURuaX4j6ESw/552i97AAAAA=", "nieve-azul": "data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAABQBACdASoLABQAPu1iqU2ppaOiMAgBMB2JZgCsMoMjbEZi0B9xltg41jzQAP5oqhuaZ/P6w1vMrm1KRQdk7FvNIJSwfk6xFReISpp2qFOHH809NhLPuMe+rdYbjo+CBZZxumw8GdTN4eJkHG2HXMb6Lg4ANTuRggVAAA==", "rkm-mural-vertical": "data:image/webp;base64,UklGRpoAAABXRUJQVlA4II4AAAAwBACdASoLABQAPu1iqU2ppaQiMAgBMB2JbAC7ABuUPfxPHAg/dENmlLAA/nge+nXksUq8vKuQK0XZDxdIZGEKMpYdDWWsdbyFRhVosTkFELmEYFeU3COFMBrsTbjqi422+iA8ffYJPMV4LhYeaV7142tyL2jy4VbBxEMFE97GQ98n8LoOYVgtL8dWvQAA", "rkm-mural": "data:image/webp;base64,UklGRpoAAABXRUJQVlA4II4AAAAwBACdASoUAAsAPu1iqU2ppaOiMAgBMB2JbACdIIjDM3TLNLyDvTXGz6QA/ulNyC/eiwSrxMu7VyfbwgRNrEG6sMNy6ItrXTNfQ98EFwUTkqubigtky1sOb3ttgApvZp68o6DWM4EVy3WVHpzVrFPXzConfq7wBFinj3/PUONV6Yga/1p5Yl9AnM4UhgAA"};
  const wall = document.getElementById('wall');
  const formas = ['t', '', '', 'w', '', 't', '', '', 'w', '', 't', '', '', '', 'w', ''];
  wall.innerHTML = fotosGal.map(([f, c, land], i) => `<button type="button" class="card ${land ? 'w' : formas[i] || ''}" data-g="${i}" style="--d:${(i % 6) * 70}ms" aria-label="Abrir foto: ${esc(c)}"><span class="card-in" style="background-image:url(${LQ[f]})"><img src="img/fotos/mini/${f}.webp" alt="${esc(c)}" ${i < 6 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" onload="this.classList.add('ok')"><span class="glare"></span><span class="cap mono"><b>${String(i + 1).padStart(2, '0')}</b> ${esc(c)}</span></span></button>`).join('');
  const cards = [...wall.children];
  const visW = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); visW.unobserve(e.target); } }), { threshold: .12 });
  cards.forEach(c => visW.observe(c));
  if (matchMedia('(hover:hover)').matches && !reduce) cards.forEach(c => {
    const inn = c.firstElementChild;
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      inn.style.transform = `rotateY(${x * 18}deg) rotateX(${-y * 18}deg) scale(1.04)`; inn.style.setProperty('--gx', `${(x + .5) * 100}%`); inn.style.setProperty('--gy', `${(y + .5) * 100}%`); });
    c.addEventListener('pointerleave', () => { inn.style.transform = ''; });
  });

  // Visor de cine a pantalla completa
  const lb = document.getElementById('lb'), stage = document.getElementById('cstage'), cbg = document.getElementById('cbg'), lbc = document.getElementById('lbc');
  const strip = document.getElementById('cstrip'), cnum = document.getElementById('cnum'), cprog = document.getElementById('cprog'), cplay = document.getElementById('cplay');
  document.getElementById('ctot').textContent = `/ ${String(fotosGal.length).padStart(2, '0')}`;
  strip.innerHTML = fotosGal.map(([f, c], i) => `<button type="button" data-t="${i}" aria-label="${esc(c)}"><img src="img/fotos/mini/${f}.webp" alt="" loading="lazy"></button>`).join('');
  let gi = -1, antes = null, auto = null, dir = 1;
  const efectos = ['wipe', 'zoom', 'slide', 'iris'];
  const ver = (i, d = 1) => {
    i = (i + fotosGal.length) % fotosGal.length; if (i === gi) return;
    dir = d; gi = i; const [f, c] = fotosGal[i];
    const fig = document.createElement('figure'); fig.className = `shot fx-${reduce ? 'fade' : efectos[i % efectos.length]} ${d < 0 ? 'back' : ''}`;
    fig.innerHTML = `<img src="img/fotos/${f}.webp" alt="${esc(c)}">`;
    stage.querySelectorAll('.shot').forEach(o => { o.classList.add('out'); setTimeout(() => o.remove(), 900); });
    stage.appendChild(fig);
    cbg.style.backgroundImage = `url(${LQ[f]})`;
    [i + 1, i - 1].forEach(k => { const g = fotosGal[(k + fotosGal.length) % fotosGal.length][0]; new Image().src = `img/fotos/${g}.webp`; });
    lbc.textContent = c; cnum.textContent = String(i + 1).padStart(2, '0');
    cnum.classList.remove('tick'); void cnum.offsetWidth; cnum.classList.add('tick');
    strip.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
    strip.children[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
    if (auto) { cprog.style.animation = 'none'; void cprog.offsetWidth; cprog.style.animation = ''; }
  };
  const parar = () => { clearInterval(auto); auto = null; lb.classList.remove('auto'); cplay.textContent = '▶'; };
  const play = () => { parar(); auto = setInterval(() => ver(gi + 1), 3800); lb.classList.add('auto'); cplay.textContent = '❚❚'; cprog.style.animation = 'none'; void cprog.offsetWidth; cprog.style.animation = ''; };
  cplay.onclick = () => auto ? parar() : play();
  const abrir = (i, desde) => {
    antes = desde; gi = -1; lb.hidden = false; document.body.classList.add('lock');
    const r = desde.getBoundingClientRect();
    lb.style.setProperty('--ox', `${r.left + r.width / 2}px`); lb.style.setProperty('--oy', `${r.top + r.height / 2}px`);
    lb.classList.remove('open'); void lb.offsetWidth; lb.classList.add('open');
    ver(i); document.getElementById('lbx').focus();
  };
  wall.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) abrir(+b.dataset.g, b); });
  strip.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { parar(); ver(+b.dataset.t, +b.dataset.t < gi ? -1 : 1); } });
  const cerrarLb = () => { parar(); lb.classList.add('closing'); setTimeout(() => { lb.hidden = true; lb.classList.remove('closing', 'open'); stage.innerHTML = ''; document.body.classList.remove('lock'); antes?.focus(); }, reduce ? 0 : 380); };
  document.getElementById('lbx').onclick = cerrarLb;
  document.getElementById('lbp').onclick = () => { parar(); ver(gi - 1, -1); };
  document.getElementById('lbn').onclick = () => { parar(); ver(gi + 1); };
  stage.addEventListener('click', e => { if (e.target === stage) cerrarLb(); });
  addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') cerrarLb(); if (e.key === 'ArrowRight') { parar(); ver(gi + 1); } if (e.key === 'ArrowLeft') { parar(); ver(gi - 1, -1); } if (e.key === ' ') { e.preventDefault(); auto ? parar() : play(); } });
  let tx = 0; lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) { parar(); ver(gi + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); } });

  // Ajusta los títulos para que ninguna palabra se salga ni se parta
  const ajustar = () => document.querySelectorAll('h2').forEach(h => {
    h.style.fontSize = ''; const w = h.clientWidth; if (!w) return;
    if (h.scrollWidth > w + 1) h.style.fontSize = `${parseFloat(getComputedStyle(h).fontSize) * w / h.scrollWidth * .97}px`;
  });
  document.fonts?.ready.then(ajustar); addEventListener('resize', ajustar); ajustar();

  // ---------- Reproductor (Spotify, dentro de la web) ----------
  const publicada = /netlify\.app$|github\.io$|ricardoricks\.com$|^localhost$/.test(location.hostname);
  const bar = document.getElementById('bar'), frame = document.getElementById('barframe'), note = document.getElementById('barnote');
  let sonando = '';
  function marcar() {
    document.querySelectorAll('.tracks li').forEach(li => li.classList.toggle('on', !!sonando && li.querySelector(`[data-sp="${sonando}"]`) !== null));
  }
  function reproducir(id, tipo) {
    sonando = tipo === 'track' ? id : '';
    bar.hidden = false; document.body.classList.add('playing');
    const t = temas.find(x => x.spotify === id);
    const nombre = t ? `${t.titulo} · ${t.artista}` : 'Ricardo Ricks Producer (playlist)';
    if (publicada) {
      frame.hidden = false; note.hidden = true;
      frame.src = `https://open.spotify.com/embed/${tipo}/${id}?utm_source=generator&theme=0&autoplay=1`;
    } else {
      frame.hidden = true; note.hidden = false;
      const enlace = `https://open.spotify.com/${tipo}/${id}`;
      note.innerHTML = `<b>▶ ${esc(nombre)}</b><br>En tu web publicada suena aquí mismo. Esta vista previa no carga reproductores externos. <a href="${enlace}" target="_blank" rel="noopener">Escuchar en Spotify ↗</a>`;
    }
    marcar();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sp],[data-pl]');
    if (!b) return;
    e.preventDefault();
    b.dataset.sp ? reproducir(b.dataset.sp, 'track') : reproducir(b.dataset.pl, 'playlist');
  });
  document.getElementById('barx').addEventListener('click', () => {
    bar.hidden = true; frame.src = 'about:blank'; sonando = ''; document.body.classList.remove('playing'); marcar();
  });

  // "Reserva tu sesión" preselecciona Estudio
  document.querySelectorAll('[data-tipo]').forEach(b => b.addEventListener('click', () => {
    document.getElementById('motivo').value = b.dataset.tipo;
  }));

  // ---------- Formulario (Netlify Forms) ----------
  const form = document.getElementById('form');
  const estado = document.getElementById('estado');
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!/netlify\.app$|ricardoricks\.com$|^localhost$/.test(location.hostname)) {
      estado.textContent = 'Versión de prueba: el formulario se activa con la web definitiva. Mientras tanto, escríbeme por Instagram.';
      return;
    }
    estado.textContent = 'Enviando…';
    fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)).toString() })
      .then(r => { if (!r.ok) throw new Error(r.status); form.reset(); estado.textContent = 'Recibido. Te escribo pronto.'; })
      .catch(() => { estado.textContent = 'No se pudo enviar. Escríbeme por Instagram.'; });
  });
  window.rrPlay = (id, tipo = 'track') => reproducir(id, tipo);
}
