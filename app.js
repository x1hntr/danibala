(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  const conPuntero = matchMedia('(hover: hover) and (pointer: fine)');

  const ICONOS = {
    sol: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/>',
    hoja: '<path d="M5 19C3 9 10 4 20 4c0 10-5 17-15 15ZM4 21c3-6 7-9 11-11"/>',
    corazon: '<path d="M12 20S3 14.5 3 8.5C3 5.8 5 4 7.5 4c2 0 3.500 1.100 4.500 3 1-1.900 2.500-3 4.500-3C19 4 21 5.800 21 8.500 21 14.500 12 20 12 20Z"/>',
    estrella: '<path d="m12 3 2.700 5.800 6.300.7-4.700 4.300 1.300 6.200L12 16.800 6.400 20l1.300-6.200L3 9.500l6.300-.7Z"/>',
    cafe: '<path d="M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6ZM17 10h1.500a2.500 2.500 0 0 1 0 5H17M8 3c-1 1.500 1 2 0 3.500M12 3c-1 1.500 1 2 0 3.500"/>',
    flor: '<circle cx="12" cy="12" r="2.500"/><path d="M12 9.500C8 3 16 3 12 9.500ZM14.500 12c6.500-4 6.500 4 0 0ZM12 14.500c4 6.500-4 6.500 0 0ZM9.500 12c-6.500 4-6.500-4 0 0Z"/>'
  };
  const TONOS = ['#e2eef9', '#f4ead6', '#dbeee6', '#e4e9f0', '#fcf0cc', '#d8ecf0'];
  const icono = (nombre) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[nombre]}</svg>`;

  /* ---------- Muro de mensajes ---------- */
  const claves = Object.keys(ICONOS);
  const mensajes = (window.MENSAJES || [])
    .filter((m) => m && m.nombre && m.mensaje)
    .map((m, i) => ({ ...m, icono: ICONOS[m.icono] ? m.icono : claves[i % claves.length] }));

  const nodo = (etiqueta, clase, texto) => {
    const el = document.createElement(etiqueta);
    el.className = clase;
    if (texto) el.textContent = texto; // textContent: el texto nunca se interpreta como HTML
    return el;
  };

  // Si la ruta está mal escrita, la foto se quita y la tarjeta sigue viéndose bien
  function imagen(m, clase) {
    const img = nodo('img', clase);
    img.alt = `Foto de ${m.nombre}`;
    img.onerror = () => img.remove();
    img.onload = () => img.classList.toggle('vertical', img.naturalHeight > img.naturalWidth * .8);
    img.decoding = 'async';
    img.src = m.foto;
    return img;
  }

  mensajes.forEach((m, i) => {
    const li = nodo('li', '');
    li.style.setProperty('--giro', `${[-1.6, 1.2, -0.6, 1.8][i % 4]}deg`);
    const boton = nodo('button', 'tarjeta');
    boton.type = 'button';
    boton.style.setProperty('--tono', TONOS[i % TONOS.length]);
    const dibujo = nodo('span', 'icono');
    dibujo.innerHTML = icono(m.icono);
    const firma = nodo('span', 'firma', m.nombre);
    if (m.ejemplo) firma.append(nodo('small', 'ejemplo', 'Ejemplo'));
    boton.append(dibujo, nodo('span', 'cuerpo', m.mensaje), firma);
    if (m.foto) boton.prepend(imagen(m, 'foto'));
    else if (m.ejemplo) boton.prepend(nodo('span', 'foto hueco', 'Aquí va la foto'));
    boton.addEventListener('click', () => leer(i));
    boton.addEventListener('pointermove', inclinar);
    boton.addEventListener('pointerleave', () => { boton.style.removeProperty('--rx'); boton.style.removeProperty('--ry'); });
    li.append(boton);
    $('tarjetas').append(li);
  });
  if (!mensajes.length) document.querySelector('.guia').textContent = 'Los mensajes del equipo aparecerán aquí.';

  function inclinar(e) {
    if (calma.matches || !conPuntero.matches) return;
    const r = this.getBoundingClientRect();
    this.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 9}deg`);
    this.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 9}deg`);
  }

  /* ---------- Lectura ampliada ---------- */
  const dialogo = $('lectura');
  let actual = 0;
  function leer(i) {
    actual = (i + mensajes.length) % mensajes.length;
    const m = mensajes[actual];
    $('lectura-icono').innerHTML = icono(m.icono);
    $('lectura-foto').replaceChildren(...(m.foto ? [imagen(m, 'foto-grande')] : []));
    $('lectura-mensaje').textContent = m.mensaje;
    $('lectura-nombre').textContent = m.nombre;
    $('anterior').hidden = $('siguiente').hidden = mensajes.length < 2;
    if (!dialogo.open) dialogo.showModal();
    dialogo.scrollTop = 0;
  }
  $('anterior').onclick = () => leer(actual - 1);
  $('siguiente').onclick = () => leer(actual + 1);
  $('cerrar').onclick = () => dialogo.close();
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  dialogo.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') leer(actual - 1);
    if (e.key === 'ArrowRight') leer(actual + 1);
  });

  // En el teléfono se pasa de mensaje deslizando el dedo
  let inicio = null;
  dialogo.addEventListener('touchstart', (e) => { inicio = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  dialogo.addEventListener('touchend', (e) => {
    if (!inicio) return;
    const dx = e.changedTouches[0].clientX - inicio.clientX;
    const dy = e.changedTouches[0].clientY - inicio.clientY;
    inicio = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) leer(actual + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* ---------- Aparición escalonada ---------- */
  const observador = new IntersectionObserver((entradas) => {
    entradas.filter((e) => e.isIntersecting).forEach((e, orden) => {
      e.target.style.setProperty('--espera', `${orden * 160}ms`);
      e.target.classList.add('visible');
      observador.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });

  /* ---------- Abrir y volver ---------- */
  const bienvenida = $('bienvenida');
  const contenido = $('contenido');
  document.body.style.overflow = 'hidden';

  const texto = $('mensaje-principal');
  const palabras = texto.textContent.trim().split(/\s+/);
  texto.textContent = '';
  palabras.forEach((p, i) => {
    const span = nodo('span', '', p);
    span.style.setProperty('--i', i);
    texto.append(span, ' ');
  });

  $('abrir').addEventListener('click', () => {
    $('abrir').disabled = true;
    const r = $('abrir').getBoundingClientRect();
    estallar(r.left + r.width / 2, r.top + r.height / 2, 60);
    contenido.hidden = false;
    scrollTo({ top: 0, behavior: 'instant' });
    bienvenida.classList.add('saliendo');
    setTimeout(() => {
      bienvenida.hidden = true;
      document.body.style.overflow = '';
      contenido.classList.add('abierto');
      $('titulo-principal').focus({ preventScroll: true });
      document.querySelectorAll('#tarjetas li, .final').forEach((el) => observador.observe(el));
    }, calma.matches ? 0 : 1000);
  });

  $('repetir').addEventListener('click', () => {
    scrollTo({ top: 0, behavior: 'instant' });
    contenido.hidden = true;
    contenido.classList.remove('abierto');
    document.querySelectorAll('.visible').forEach((el) => el.classList.remove('visible'));
    bienvenida.classList.remove('saliendo');
    bienvenida.hidden = false;
    document.body.style.overflow = 'hidden';
    $('aviso').textContent = '';
    $('abrir').disabled = false;
    $('abrir').focus();
  });

  $('abrazo').addEventListener('click', (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    estallar(r.left + r.width / 2, r.top, 90, true);
    $('aviso').textContent = 'Un abrazo enorme de todo el equipo.';
  });

  // Profundidad sutil: el brote sigue ligeramente al cursor
  addEventListener('pointermove', (e) => {
    if (calma.matches || !conPuntero.matches) return;
    const dibujo = document.querySelector('.brote');
    dibujo.style.setProperty('--px', `${(e.clientX / innerWidth - .5) * 16}px`);
    dibujo.style.setProperty('--py', `${(e.clientY / innerHeight - .5) * 10}px`);
  });

  /* ---------- Partículas y destellos ---------- */
  const lienzo = $('particulas');
  const ctx = lienzo.getContext('2d');
  const COLORES = ['#f5bd4f', '#8ec5ea', '#ffffff', '#7fd1a8', '#4f97d1'];
  let ancho, alto, flotantes = [], rafagas = [], cuadro = 0, antes = 0;
  const azar = (a, b) => a + Math.random() * (b - a);

  function ajustar() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    ancho = innerWidth; alto = innerHeight;
    lienzo.width = ancho * dpr; lienzo.height = alto * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flotantes = Array.from({ length: Math.min(45, Math.round(ancho / 28)) }, () => ({
      x: azar(0, ancho), y: azar(0, alto), t: azar(1.2, 3.5), v: azar(6, 18), f: azar(0, 6.28),
      c: COLORES[Math.floor(azar(0, 3))]
    }));
  }

  function estallar(x, y, cantidad, corazones = false) {
    if (calma.matches) return;
    for (let i = 0; i < cantidad; i++) {
      const a = azar(0, 6.28), v = azar(60, 380);
      rafagas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180, t: azar(3, 8), vida: azar(1.2, 2.2),
        c: COLORES[i % COLORES.length], corazon: corazones && i % 2 === 0 });
    }
  }

  function destello(x, y, t) {
    ctx.beginPath();
    ctx.moveTo(x, y - t * 2);
    ctx.quadraticCurveTo(x, y, x + t * 2, y);
    ctx.quadraticCurveTo(x, y, x, y + t * 2);
    ctx.quadraticCurveTo(x, y, x - t * 2, y);
    ctx.quadraticCurveTo(x, y, x, y - t * 2);
    ctx.fill();
  }

  function corazon(x, y, t) {
    ctx.beginPath();
    ctx.moveTo(x, y + t);
    ctx.bezierCurveTo(x - t * 2, y - t * .4, x - t * .8, y - t * 1.6, x, y - t * .5);
    ctx.bezierCurveTo(x + t * .8, y - t * 1.6, x + t * 2, y - t * .4, x, y + t);
    ctx.fill();
  }

  function pintar(ahora) {
    const dt = Math.min((ahora - antes) / 1000 || 0, .05);
    antes = ahora;
    ctx.clearRect(0, 0, ancho, alto);
    flotantes.forEach((p) => {
      p.y -= p.v * dt;
      if (p.y < -10) { p.y = alto + 10; p.x = azar(0, ancho); }
      ctx.globalAlpha = .25 + .45 * (1 + Math.sin(ahora / 900 + p.f)) / 2;
      ctx.fillStyle = p.c;
      destello(p.x + Math.sin(ahora / 2000 + p.f) * 12, p.y, p.t);
    });
    rafagas = rafagas.filter((p) => (p.vida -= dt) > 0);
    rafagas.forEach((p) => {
      p.vy += 260 * dt; p.vx *= .985;
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = Math.min(1, p.vida);
      ctx.fillStyle = p.c;
      (p.corazon ? corazon : destello)(p.x, p.y, p.t * (p.corazon ? 1.4 : 1));
    });
    cuadro = requestAnimationFrame(pintar);
  }

  function animar() {
    cancelAnimationFrame(cuadro);
    ctx.clearRect(0, 0, ancho, alto);
    rafagas = [];
    if (!calma.matches && !document.hidden) cuadro = requestAnimationFrame(pintar);
  }

  addEventListener('resize', ajustar);
  document.addEventListener('visibilitychange', animar);
  calma.addEventListener('change', animar);
  ajustar();
  animar();
})();
