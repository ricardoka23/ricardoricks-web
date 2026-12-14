/* =====================================================================
   EXTRAS · Ricardo Ricks
   Caja de ritmos, maqueta vs máster, vídeo de portada, mapa de
   colaboraciones, cursor neón, historias, reserva y el easter egg "507".

   MATERIAL PARA CAMBIAR MÁS ADELANTE (deja '' para usar lo de prueba):
   ===================================================================== */
const CONFIG = {
  // Clip de vídeo para la portada (mp4 corto, sin sonido, ~5-10 MB).
  VIDEO_PORTADA: '',
  // Sonidos propios para los pads: { kick: 'audio/kick.wav', ... }.
  // Si un sonido no está aquí, se usa el sintetizado.
  SONIDOS: {},
  // Dos versiones del mismo fragmento (misma duración) para el antes/después.
  MEZCLA: { maqueta: '', master: '' },
  // Tag de productor que suena con el easter egg "507".
  TAG: '',
  // Servicios del estudio. Pon el precio cuando lo tengas: precio: '40 €/h'.
  SERVICIOS: [
    { id: 'grabacion', nombre: 'Grabación', horas: 2, precio: '' },
    { id: 'produccion', nombre: 'Producción de beat', horas: 3, precio: '' },
    { id: 'mezcla', nombre: 'Mezcla + Máster', horas: 2, precio: '' },
    { id: 'videoclip', nombre: 'Videoclip', horas: 4, precio: '' },
  ],
  HORAS: ['10:00', '13:00', '16:00', '19:00'],
  DIAS_CERRADO: [0], // 0 = domingo
  // Historias de "detrás de cámaras"
  HISTORIAS: [
    { foto: 'estudio-morado', titulo: 'Sesión', texto: 'Cocinando beats en RKM Studio' },
    { foto: 'estudio-selfie', titulo: 'Estudio', texto: 'Aranjuez · cabina lista' },
    { foto: 'rkm-mural-vertical', titulo: 'Mural', texto: 'La casa de RK Music' },
    { foto: 'gorra-rk', titulo: 'RK', texto: 'RK Multimedia Studio' },
    { foto: 'capucha-rk', titulo: 'Vibes', texto: 'Mood de lanzamiento' },
    { foto: 'gorro-anillos', titulo: 'Detalles', texto: 'Productor 507' },
  ],
};

{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------- Motor de audio (Web Audio) ---------------- */
  let ac, master, analyser, mixIn, busMaq, busMas, levelData;
  const buffers = {};
  function audio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = .8;
    analyser = ac.createAnalyser(); analyser.fftSize = 256; levelData = new Uint8Array(analyser.frequencyBinCount);
    master.connect(analyser); analyser.connect(ac.destination);
    // Cadena del antes/después
    mixIn = ac.createGain();
    busMaq = ac.createGain(); busMas = ac.createGain();
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.Q.value = .4;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
    const maqVol = ac.createGain(); maqVol.gain.value = .32;
    mixIn.connect(hp); hp.connect(lp); lp.connect(maqVol); maqVol.connect(busMaq);
    const low = ac.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 110; low.gain.value = 5;
    const air = ac.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 7000; air.gain.value = 5;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -22; comp.ratio.value = 6; comp.attack.value = .004; comp.release.value = .12;
    const masVol = ac.createGain(); masVol.gain.value = 1.25;
    mixIn.connect(low); low.connect(air); air.connect(comp); comp.connect(masVol); masVol.connect(busMas);
    busMaq.connect(master); busMas.connect(master);
    Object.entries(CONFIG.SONIDOS).forEach(([k, url]) => url && fetch(url).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(d => { buffers[k] = d; }).catch(() => {}));
    return ac;
  }
  let ruido;
  const noise = () => {
    if (ruido) return ruido;
    ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ruido;
  };
  const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dec); };
  function osc(type, f, t, dur, out, peak = .8, f2) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * .6);
    env(g, t, .003, peak, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05);
  }
  function nz(t, dur, out, type, freq, peak = .6, q = .8) {
    const s = ac.createBufferSource(); s.buffer = noise();
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); env(g, t, .002, peak, dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  }
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const SONIDOS = {
    kick: (t, o) => osc('sine', 160, t, .42, o, 1, 42),
    snare: (t, o) => { nz(t, .18, o, 'highpass', 1400, .5); osc('triangle', 190, t, .12, o, .4, 150); },
    clap: (t, o) => [0, .012, .026].forEach((d, i) => nz(t + d, i === 2 ? .2 : .03, o, 'bandpass', 1300, .7, 1.4)),
    hat: (t, o) => nz(t, .045, o, 'highpass', 8000, .35),
    open: (t, o) => nz(t, .32, o, 'highpass', 7000, .3),
    rim: (t, o) => { osc('square', 820, t, .04, o, .25); nz(t, .02, o, 'bandpass', 2500, .3, 3); },
    perc: (t, o) => osc('sine', 340, t, .16, o, .6, 220),
    tom: (t, o) => osc('sine', 210, t, .3, o, .7, 110),
    b1: (t, o) => bajo(t, o, 36), b2: (t, o) => bajo(t, o, 39), b3: (t, o) => bajo(t, o, 41), b4: (t, o) => bajo(t, o, 43),
    stab: (t, o) => acorde(t, o, [60, 63, 67]), stab2: (t, o) => acorde(t, o, [58, 62, 65]),
    riser: (t, o) => { nz(t, 1.2, o, 'bandpass', 600, .25, 2); osc('sawtooth', 200, t, 1.1, o, .12, 1600); },
    horn: (t, o) => [0, .16, .32].forEach(d => [466, 470, 233].forEach(f => osc('sawtooth', f, t + d, .13, o, .12))),
  };
  function bajo(t, o, n) {
    const ws = ac.createWaveShaper(), c = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 2.5); }
    ws.curve = c; ws.connect(o); osc('sine', midi(n) * 1.5, t, .9, ws, .9, midi(n));
  }
  function acorde(t, o, notas) {
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3500, t); f.frequency.exponentialRampToValueAtTime(500, t + .35); f.connect(o);
    notas.forEach(n => [-6, 6].forEach(d => { const os = ac.createOscillator(), g = ac.createGain(); os.type = 'sawtooth'; os.frequency.value = midi(n); os.detune.value = d; env(g, t, .005, .07, .38); os.connect(g); g.connect(f); os.start(t); os.stop(t + .45); }));
  }
  function tocar(k, t, out) {
    audio(); t = t ?? ac.currentTime; out = out || master;
    if (buffers[k]) { const s = ac.createBufferSource(); s.buffer = buffers[k]; s.connect(out); s.start(t); return; }
    SONIDOS[k]?.(t, out);
  }

  /* ---------------- 1 · Caja de ritmos ---------------- */
  const PADS = [
    ['kick', 'Kick', '1'], ['snare', 'Snare', '2'], ['clap', 'Clap', '3'], ['hat', 'Hi-hat', '4'],
    ['open', 'Open hat', 'Q'], ['rim', 'Rim', 'W'], ['perc', 'Perc', 'E'], ['tom', 'Tom', 'R'],
    ['b1', '808 · C', 'A'], ['b2', '808 · D#', 'S'], ['b3', '808 · F', 'D'], ['b4', '808 · G', 'F'],
    ['stab', 'Stab', 'Z'], ['stab2', 'Stab 2', 'X'], ['riser', 'Riser', 'C'], ['horn', 'Horn', 'V'],
  ];
  const pads = $('pads'), steps = $('steps');
  if (pads) {
    pads.innerHTML = PADS.map(([k, n, key], i) => `<button type="button" class="pad p${i % 4}" data-k="${k}"><span>${esc(n)}</span><kbd>${key}</kbd></button>`).join('');
    steps.innerHTML = '<i></i>'.repeat(16);
    const flash = k => { const b = pads.querySelector(`[data-k="${k}"]`); if (!b) return; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); };
    pads.addEventListener('pointerdown', e => { const b = e.target.closest('.pad'); if (!b) return; e.preventDefault(); tocar(b.dataset.k); flash(b.dataset.k); });
    pads.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.k) { e.preventDefault(); tocar(e.target.dataset.k); flash(e.target.dataset.k); } });
    const teclas = Object.fromEntries(PADS.map(([k, , key]) => [key.toLowerCase(), k]));
    let labVisible = false;
    new IntersectionObserver(es => { labVisible = es[0].isIntersecting; }).observe($('lab'));
    addEventListener('keydown', e => {
      if (!labVisible || e.repeat || e.metaKey || e.ctrlKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
      const k = teclas[e.key.toLowerCase()]; if (k) { tocar(k); flash(k); }
    });

    // Secuenciador con patrones
    const P = (s) => s.split('').map(c => c === 'x');
    const LOOPS = {
      dembow: { bpm: 112, pistas: { kick: P('x...x...x...x...'), snare: P('...x..x....x..x.'), hat: P('x.x.x.x.x.x.x.x.'), b1: P('x.......x.......'), perc: P('..........x.....') } },
      reggaeton: { bpm: 96, pistas: { kick: P('x...x...x...x...'), rim: P('...x..x....x..x.'), hat: P('..x...x...x...x.'), b2: P('x.....x.x.......'), stab: P('x.......x.......') } },
      trap: { bpm: 140, pistas: { kick: P('x......x..x.....'), clap: P('........x.......'), hat: P('x.x.x.xxx.x.x.xx'), b3: P('x......x..x.....'), open: P('......x.......x.') } },
    };
    const seq = { loop: null, paso: 0, next: 0, timer: null, out: null, onStep: null };
    function arrancar(nombre, out) {
      audio(); parar(); seq.loop = LOOPS[nombre]; seq.paso = 0; seq.next = ac.currentTime + .06; seq.out = out || master;
      const sch = () => {
        const dt = 60 / seq.loop.bpm / 4;
        while (seq.next < ac.currentTime + .12) {
          const p = seq.paso % 16, t = seq.next;
          Object.entries(seq.loop.pistas).forEach(([k, pat]) => { if (pat[p]) { tocar(k, t, seq.out); if (seq.out === master) setTimeout(() => flash(k), Math.max(0, (t - ac.currentTime) * 1000)); } });
          setTimeout(() => { [...steps.children].forEach((s, i) => s.classList.toggle('on', i === p)); }, Math.max(0, (t - ac.currentTime) * 1000));
          seq.paso++; seq.next += dt;
        }
      };
      sch(); seq.timer = setInterval(sch, 25);
    }
    function parar() { clearInterval(seq.timer); seq.timer = null; seq.loop = null; [...steps.children].forEach(s => s.classList.remove('on')); document.querySelectorAll('[data-loop]').forEach(b => { b.classList.remove('on'); b.textContent = b.textContent.replace('■', '▶'); }); mixBtn && (mixBtn.textContent = '▶ Escuchar'); }
    document.querySelectorAll('[data-loop]').forEach(b => b.addEventListener('click', () => {
      const on = b.classList.contains('on'); parar(); if (on) return;
      arrancar(b.dataset.loop); b.classList.add('on'); b.textContent = b.textContent.replace('▶', '■');
    }));

    /* ---------------- 2 · Maqueta vs máster ---------------- */
    const ab = $('ab'), abc = $('abc'), abl = $('abl'), mixBtn = $('mixplay');
    let pos = .5, mixOn = false, mixEls = null;
    const aplicar = () => {
      abl.style.left = `${pos * 100}%`; ab.style.setProperty('--p', `${pos * 100}%`); ab.setAttribute('aria-valuenow', Math.round(pos * 100));
      if (ac) { busMaq.gain.setTargetAtTime(Math.cos(pos * Math.PI / 2), ac.currentTime, .03); busMas.gain.setTargetAtTime(Math.sin(pos * Math.PI / 2), ac.currentTime, .03); }
      if (mixEls) { mixEls[0].volume = Math.cos(pos * Math.PI / 2); mixEls[1].volume = Math.sin(pos * Math.PI / 2); }
    };
    function ondas() {
      const r = abc.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      abc.width = r.width * dpr; abc.height = r.height * dpr; const c = abc.getContext('2d'); c.scale(dpr, dpr);
      const W = r.width, H = r.height, cs = getComputedStyle(document.body), n = Math.floor(W / 4);
      const a2 = cs.getPropertyValue('--a2').trim() || '#c6ff1a', a3 = cs.getPropertyValue('--a3').trim() || '#6b2cff';
      for (let i = 0; i < n; i++) {
        const x = i * 4, beat = Math.pow(Math.abs(Math.sin(i * .19)), 6), v = .25 + .5 * Math.abs(Math.sin(i * .7) * Math.cos(i * .13)) + beat * .3;
        const lado = x / W < pos;
        const h = lado ? v * H * .32 : Math.min(.95, v * 1.25 + .1) * H * .46;
        c.fillStyle = lado ? '#ffffff40' : (i % 2 ? a2 : a3);
        c.fillRect(x, H / 2 - h, 2.5, h * 2);
      }
    }
    const mover = e => { const r = ab.getBoundingClientRect(); pos = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); aplicar(); ondas(); };
    let arr = false;
    ab.addEventListener('pointerdown', e => { arr = true; ab.setPointerCapture(e.pointerId); mover(e); });
    ab.addEventListener('pointermove', e => arr && mover(e));
    ab.addEventListener('pointerup', () => { arr = false; });
    ab.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { pos = Math.min(1, Math.max(0, pos + (e.key === 'ArrowRight' ? .05 : -.05))); aplicar(); ondas(); e.preventDefault(); } });
    mixBtn.addEventListener('click', () => {
      audio();
      if (mixOn) { mixOn = false; parar(); mixEls?.forEach(a => a.pause()); mixBtn.textContent = '▶ Escuchar'; return; }
      parar(); mixOn = true; mixBtn.textContent = '■ Parar';
      if (CONFIG.MEZCLA.maqueta && CONFIG.MEZCLA.master) {
        mixEls = mixEls || [new Audio(CONFIG.MEZCLA.maqueta), new Audio(CONFIG.MEZCLA.master)];
        mixEls.forEach(a => { a.loop = true; a.currentTime = 0; a.play(); });
      } else arrancar('dembow', mixIn);
      mixBtn.textContent = '■ Parar'; aplicar();
    });
    const ro = new ResizeObserver(ondas); ro.observe(ab); aplicar();
    window.rrParar = parar;
  }

  /* ---------------- 3 · Vídeo de portada + contador ---------------- */
  const vid = $('heroVideo');
  if (vid && CONFIG.VIDEO_PORTADA && !reduce) {
    vid.src = CONFIG.VIDEO_PORTADA; vid.hidden = false; document.body.classList.add('con-video');
    vid.play().catch(() => {});
  }
  // Doble reloj Panamá – Madrid (sabor latino en Europa)
  const hP = $('hPty'), hM = $('hMad');
  if (hP && hM) {
    const f = tz => new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: tz });
    const fP = f('America/Panama'), fM = f('Europe/Madrid');
    const tic = () => { const d = new Date(); hP.textContent = fP.format(d); hM.textContent = fM.format(d); };
    tic(); setInterval(tic, 15000);
  }

  /* ---------------- 4 · Mapa de colaboraciones ---------------- */
  const svg = $('map');
  function mapa(temas) {
    if (!svg || svg.dataset.ok) return; svg.dataset.ok = 1;
    const quitar = /^(ricardo ricks|rk multimedia studio)$/i, porArt = new Map();
    temas.forEach(t => String(t.artista).split(/\s*(?:,|&|\s+y\s+|\s+x\s+|feat\.?|ft\.?|\/)\s*/i).map(a => a.trim()).filter(a => a && !quitar.test(a)).forEach(a => {
      if (!porArt.has(a)) porArt.set(a, []); porArt.get(a).push(t);
    }));
    const arts = [...porArt.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, innerWidth < 700 ? 10 : 14);
    const movil = innerWidth < 700, W = movil ? 420 : 800, Hh = movil ? 660 : 560, cx = W / 2, cy = Hh / 2;
    svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
    const max = arts[0]?.[1].length || 1;
    let html = `<defs><radialGradient id="mg"><stop offset="0" stop-color="var(--a2)" stop-opacity=".35"/><stop offset="1" stop-color="var(--a2)" stop-opacity="0"/></radialGradient></defs><circle cx="${cx}" cy="${cy}" r="${movil ? 200 : 230}" fill="url(#mg)" class="m-glow"/>`;
    const nodos = arts.map(([a, ts], i) => {
      const ang = i / arts.length * Math.PI * 2 - Math.PI / 2, f = movil ? 1 : (i % 2 ? 1 : .74);
      const rx = movil ? 140 : 320, ry = movil ? 270 : 215;
      if (movil) { const lado = i % 2, fila = Math.floor(i / 2); return { a, ts, x: lado ? 330 - (fila % 2) * 24 : 90 + (fila % 2) * 24, y: 70 + fila * 122 + lado * 40, r: 16 + 16 * ts.length / max, i }; }
      return { a, ts, x: cx + Math.cos(ang) * rx * f, y: cy + Math.sin(ang) * ry * f, r: 14 + 18 * ts.length / max, i };
    });
    html += nodos.map(n => `<path class="m-line" data-i="${n.i}" d="M${cx} ${cy} Q ${(cx + n.x) / 2 + (n.y - cy) * .25} ${(cy + n.y) / 2 - (n.x - cx) * .25} ${n.x} ${n.y}" style="--d:${n.i * .15}s"/>`).join('');
    html += nodos.map(n => `<g class="m-node" data-i="${n.i}" tabindex="0" role="button" aria-label="${esc(n.a)}: ${n.ts.length} temas" style="--d:${n.i * -.7}s"><circle cx="${n.x}" cy="${n.y}" r="${n.r}"/><text x="${n.x}" y="${n.y + n.r + 16}" text-anchor="middle">${esc(n.a)}</text><text class="m-n" x="${n.x}" y="${n.y + 4}" text-anchor="middle">${n.ts.length}</text></g>`).join('');
    html += `<g class="m-core"><circle cx="${cx}" cy="${cy}" r="${movil ? 36 : 46}"/><text x="${cx}" y="${cy + 8}" text-anchor="middle">RR</text></g>`;
    svg.innerHTML = html;
    const now = $('mapnow'); let k = 0;
    const tocarNodo = g => {
      const n = nodos[+g.dataset.i]; const conId = n.ts.filter(t => t.spotify); const t = conId[k++ % Math.max(1, conId.length)];
      svg.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
      g.classList.add('on'); svg.querySelector(`.m-line[data-i="${g.dataset.i}"]`)?.classList.add('on');
      if (t && window.rrPlay) { window.rrPlay(t.spotify, 'track'); now.textContent = `▶ ${t.titulo} · ${n.a}`; }
      else now.textContent = `${n.a} · sin enlace de Spotify todavía`;
    };
    svg.addEventListener('click', e => { const g = e.target.closest('.m-node'); if (g) tocarNodo(g); });
    svg.addEventListener('keydown', e => { const g = e.target.closest('.m-node'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tocarNodo(g); } });
    svg.addEventListener('pointerover', e => { const g = e.target.closest('.m-node'); svg.querySelectorAll('.m-line').forEach(l => l.classList.toggle('hov', !!g && l.dataset.i === g.dataset.i)); });
  }
  if (window.rrTemas) mapa(window.rrTemas); else document.addEventListener('rr:temas', e => mapa(e.detail), { once: true });

  /* ---------------- 5 · Cursor neón + nivel para el visualizador ---------------- */
  const cur = $('cur'), trail = $('trail');
  let nivel = 0;
  function leerNivel(t) {
    let v = 0;
    if (ac && analyser && ac.state === 'running') { analyser.getByteFrequencyData(levelData); for (let i = 0; i < 8; i++) v += levelData[i]; v = v / 8 / 255; }
    if (document.body.classList.contains('playing')) v = Math.max(v, Math.pow(Math.max(0, Math.sin(t / 1000 * Math.PI * 96 / 60)), 10)); // pulso a 96 bpm mientras suena Spotify
    nivel += (v - nivel) * (v > nivel ? .6 : .12);
    window.rrLevel = (v > .02 || nivel > .02) ? Math.min(1, nivel * 1.3) : undefined;
    document.documentElement.style.setProperty('--lvl', nivel.toFixed(3));
  }
  if (fino && !reduce && cur) {
    document.body.classList.add('neon-cursor');
    const c = trail.getContext('2d'); let W, H; const pts = []; let mx = -100, my = -100, rx = -100, ry = -100;
    const tam = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; trail.width = W * d; trail.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
    tam(); addEventListener('resize', tam);
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; pts.push({ x: mx, y: my, v: 1 }); if (pts.length > 24) pts.shift(); }, { passive: true });
    addEventListener('pointerover', e => cur.classList.toggle('big', !!e.target.closest('a,button,[role=button],[role=slider],input,select,textarea,label')));
    addEventListener('pointerdown', () => cur.classList.add('down')); addEventListener('pointerup', () => cur.classList.remove('down'));
    document.addEventListener('pointerleave', () => { mx = my = -100; });
    let col = '#c6ff1a';
    const loop = t => {
      leerNivel(t);
      rx += (mx - rx) * .22; ry += (my - ry) * .22;
      cur.style.transform = `translate(${rx}px,${ry}px) scale(${1 + nivel * .9})`;
      c.clearRect(0, 0, W, H);
      if (pts.length > 1) {
        if (t % 1000 < 20) col = getComputedStyle(document.body).getPropertyValue('--a2').trim() || col;
        c.lineCap = 'round'; c.lineJoin = 'round';
        for (let i = 1; i < pts.length; i++) { const p = pts[i], q = pts[i - 1]; p.v *= .9; c.strokeStyle = col; c.globalAlpha = p.v * (i / pts.length) * (.5 + nivel); c.lineWidth = 2 + i / pts.length * 4 + nivel * 6; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(p.x, p.y); c.stroke(); }
        c.globalAlpha = 1; if (pts[0].v < .05) pts.shift();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } else {
    const loop = t => { leerNivel(t); setTimeout(() => requestAnimationFrame(loop), 33); };
    requestAnimationFrame(loop);
  }

  /* ---------------- 6 · Reserva del estudio ---------------- */
  const svcs = $('svcs'), cal = $('cal'), slots = $('slots'), sum = $('ressum'), go = $('resgo');
  if (svcs) {
    const sel = { s: null, d: null, h: null };
    svcs.innerHTML = CONFIG.SERVICIOS.map(s => `<button type="button" data-s="${s.id}"><b>${esc(s.nombre)}</b><span class="mono">${s.horas} h · ${esc(s.precio || 'precio a consultar')}</span></button>`).join('');
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const dias = Array.from({ length: 21 }, (_, i) => { const d = new Date(hoy); d.setDate(d.getDate() + i + 1); return d; });
    const fmt = new Intl.DateTimeFormat('es-ES', { weekday: 'short' }), fmtM = new Intl.DateTimeFormat('es-ES', { month: 'short' }), fmtL = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    // Huecos de ejemplo (deterministas): cuando tengas agenda real se conecta aquí.
    const libre = (d, h) => ((d.getDate() * 7 + d.getMonth() * 3 + h * 5) % 9) > 2;
    cal.innerHTML = dias.map((d, i) => { const cerrado = CONFIG.DIAS_CERRADO.includes(d.getDay()); const n = cerrado ? 0 : CONFIG.HORAS.filter((_, h) => libre(d, h)).length;
      return `<button type="button" data-d="${i}" ${cerrado || !n ? 'disabled' : ''}><span class="mono">${fmt.format(d)}</span><b>${d.getDate()}</b><span class="mono">${fmtM.format(d)}</span><i style="--n:${n}"></i></button>`; }).join('');
    const pintar = () => {
      svcs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.s === sel.s));
      cal.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.d === sel.d));
      if (sel.d != null) { const d = dias[sel.d]; slots.innerHTML = CONFIG.HORAS.map((h, i) => `<button type="button" data-h="${h}" ${libre(d, i) ? '' : 'disabled'} class="${sel.h === h ? 'on' : ''}">${h}${libre(d, i) ? '' : ' · ocupado'}</button>`).join(''); }
      const s = CONFIG.SERVICIOS.find(x => x.id === sel.s);
      sum.textContent = s && sel.d != null && sel.h ? `${s.nombre} · ${fmtL.format(dias[sel.d])} · ${sel.h} (${s.horas} h)` : 'Elige servicio, día y hora.';
      go.disabled = !(s && sel.d != null && sel.h);
    };
    svcs.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { sel.s = b.dataset.s; pintar(); } });
    cal.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b && !b.disabled) { sel.d = +b.dataset.d; sel.h = null; pintar(); } });
    slots.addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (b && !b.disabled) { sel.h = b.dataset.h; pintar(); } });
    go.addEventListener('click', () => {
      const motivo = $('motivo'), msg = document.querySelector('#form textarea[name=mensaje]');
      if (motivo) motivo.value = 'Estudio';
      if (msg) msg.value = `Quiero reservar: ${sum.textContent}.\n\nMi proyecto: `;
      $('contacto').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      setTimeout(() => { document.querySelector('#form input[name=nombre]')?.focus({ preventScroll: true }); }, 700);
    });
  }

  /* ---------------- 7 · Historias "detrás de cámaras" ---------------- */
  const bubbles = $('bubbles'), story = $('story');
  if (bubbles) {
    const H = CONFIG.HISTORIAS;
    bubbles.innerHTML = H.map((h, i) => `<button type="button" data-s="${i}"><span class="ring"><img src="img/fotos/mini/${h.foto}.webp" alt="" loading="lazy"></span><span class="mono">${esc(h.titulo)}</span></button>`).join('');
    const bars = $('sbars'), simg = $('simg'), scap = $('scap'), stime = $('stime');
    bars.innerHTML = H.map(() => '<i><b></b></i>').join('');
    let si = 0, tm = null, vistos = new Set();
    const DUR = 5000;
    const ver = i => {
      if (i < 0) i = 0; if (i >= H.length) return cerrar();
      si = i; vistos.add(i); const h = H[i];
      simg.innerHTML = `<img src="img/fotos/${h.foto}.webp" alt="${esc(h.texto)}">`;
      scap.textContent = h.texto; stime.textContent = `${i + 1} h`;
      [...bars.children].forEach((b, k) => { b.className = k < i ? 'done' : k === i ? 'run' : ''; });
      clearTimeout(tm); tm = setTimeout(() => ver(si + 1), DUR);
      bubbles.children[i].classList.add('seen');
    };
    const abrir = i => { story.hidden = false; document.body.classList.add('lock'); ver(i); $('sx').focus(); };
    const cerrar = () => { clearTimeout(tm); story.hidden = true; document.body.classList.remove('lock'); };
    bubbles.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) abrir(+b.dataset.s); });
    $('sx').onclick = cerrar; $('sp').onclick = () => ver(si - 1); $('sn').onclick = () => ver(si + 1);
    // Mantener pulsado = pausa
    let pausa = 0;
    simg.addEventListener('pointerdown', () => { clearTimeout(tm); story.classList.add('paused'); pausa = Date.now(); });
    addEventListener('pointerup', () => { if (!pausa) return; pausa = 0; story.classList.remove('paused'); tm = setTimeout(() => ver(si + 1), 1800); });
    addEventListener('keydown', e => { if (story.hidden) return; if (e.key === 'Escape') cerrar(); if (e.key === 'ArrowRight') ver(si + 1); if (e.key === 'ArrowLeft') ver(si - 1); });
  }

  /* ---------------- 8 · Easter egg "507" ---------------- */
  const egg = $('egg'); let buf = '', toques = 0, tt;
  function disparar() {
    if (!egg || !egg.hidden) return;
    audio(); window.rrParar?.();
    if (CONFIG.TAG) new Audio(CONFIG.TAG).play().catch(() => {});
    else { const t = ac.currentTime; tocar('riser', t); tocar('horn', t + 1.05); tocar('kick', t + 1.05); tocar('b1', t + 1.05); tocar('clap', t + 1.4); tocar('horn', t + 1.6);
      if ('speechSynthesis' in window) setTimeout(() => { const u = new SpeechSynthesisUtterance('Ricardo Ricks'); u.lang = 'es-ES'; u.rate = .85; u.pitch = .6; speechSynthesis.speak(u); }, 1150); }
    egg.hidden = false; egg.classList.remove('go'); void egg.offsetWidth; egg.classList.add('go');
    // confeti neón
    const cs = getComputedStyle(document.body), cols = ['--a1', '--a2', '--a3', '--a4'].map(v => cs.getPropertyValue(v).trim());
    for (let i = 0; i < 60; i++) { const p = document.createElement('i'); p.style.cssText = `--x:${Math.random() * 100}vw;--r:${Math.random() * 720 - 360}deg;--t:${1.6 + Math.random() * 1.4}s;--dl:${1 + Math.random() * .5}s;background:${cols[i % 4]}`; egg.appendChild(p); }
    setTimeout(() => { egg.hidden = true; egg.querySelectorAll('i').forEach(p => p.remove()); }, 4200);
  }
  addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
    buf = (buf + e.key).slice(-3); if (buf === '507') disparar();
  });
  // En móvil: tocar 3 veces seguidas el sello "507" de la portada
  document.querySelector('.badge')?.addEventListener('click', () => { toques++; clearTimeout(tt); tt = setTimeout(() => { toques = 0; }, 700); if (toques >= 3) { toques = 0; disparar(); } });
  window.rr507 = disparar;
}
