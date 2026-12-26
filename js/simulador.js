/* ==========================================================================
   INVITACIONES DIGITALES MP — Simulador Interactivo Completo v5.0
   Incluye:
   - Reproductor de música real con Web Audio API (3 melodías genéricas offline)
   - Invitación vertical navegable (scroll real dentro del celular)
   - Carrusel de fotos interactivo (con flechas, dots, swipe y carga de fotos propias)
   - Itinerario dinámico por tipo de evento (timeline alternado izq/der)
   - Dress code, lluvia de sobres con Alias copiable y formulario RSVP real
   - Sincronización en vivo con la Tarjeta 3D (Three.js)
   ========================================================================== */

(() => {
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];

  // =========================================================================
  // 1) MOTOR DE AUDIO GENÉRICO (WEB AUDIO API — 100% OFFLINE SIN MP3 EXTERNOS)
  // =========================================================================
  const TRACKS = [
    {
      id: 'vals',
      name: 'Vals de Gala (Instrumental)',
      tempo: 108,
      type: 'triangle',
      // Progresión en 3/4 suave estilo caja musical / piano eléctrico
      notes: [
        261.63, 329.63, 392.00, 523.25, 392.00, 329.63,
        293.66, 349.23, 440.00, 587.33, 440.00, 349.23,
        246.94, 329.63, 392.00, 493.88, 392.00, 329.63,
        220.00, 261.63, 329.63, 440.00, 329.63, 261.63
      ],
      bass: [130.81, 146.83, 123.47, 110.00]
    },
    {
      id: 'romantico',
      name: 'Brisa Romántica (Acústico)',
      tempo: 92,
      type: 'sine',
      notes: [
        293.66, 369.99, 440.00, 587.33, 554.37, 440.00,
        246.94, 369.99, 493.88, 587.33, 493.88, 369.99,
        196.00, 293.66, 392.00, 493.88, 440.00, 392.00,
        220.00, 329.63, 440.00, 554.37, 440.00, 329.63
      ],
      bass: [146.83, 123.47, 98.00, 110.00]
    },
    {
      id: 'fiesta',
      name: 'Ritmo Festivo (Alegre)',
      tempo: 126,
      type: 'triangle',
      notes: [
        329.63, 392.00, 523.25, 659.25, 523.25, 392.00,
        349.23, 440.00, 523.25, 698.46, 523.25, 440.00,
        392.00, 493.88, 587.33, 783.99, 587.33, 493.88,
        523.25, 659.25, 783.99, 659.25, 523.25, 392.00
      ],
      bass: [130.81, 174.61, 196.00, 130.81]
    }
  ];

  class GentleSynthPlayer {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.playing = false;
      this.trackIdx = 0;
      this.step = 0;
      this.timer = null;
      this.muted = false;
      this.volume = 0.22;
      this.onUpdate = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : this.volume;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    playNote(freq, dur, vol = 0.35, wave = 'triangle') {
      if (!this.ctx || !this.master) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now);

      // Envolvente suave tipo piano / arpa
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }

    tick() {
      if (!this.playing) return;
      const tr = TRACKS[this.trackIdx];
      const idx = this.step % tr.notes.length;
      const freq = tr.notes[idx];
      const stepMs = (60 / tr.tempo) * 500; // corcheas fluidas

      // Nota melódica principal + armónico brillante sutil
      this.playNote(freq, (stepMs / 1000) * 2.1, 0.32, tr.type);
      if (idx % 3 === 0) {
        this.playNote(freq * 2, (stepMs / 1000) * 1.4, 0.07, 'sine');
      }
      // Bajo cálido al inicio de cada compás (cada 6 notas)
      if (idx % 6 === 0) {
        const bFreq = tr.bass[Math.floor(idx / 6) % tr.bass.length];
        this.playNote(bFreq, (stepMs / 1000) * 5.2, 0.26, 'sine');
      }

      this.step = (this.step + 1) % tr.notes.length;
      if (this.onUpdate) {
        this.onUpdate({
          playing: this.playing,
          track: tr,
          progress: ((this.step) / tr.notes.length) * 100
        });
      }
      this.timer = setTimeout(() => this.tick(), stepMs);
    }

    play() {
      if (!this.ensureContext()) return false;
      if (this.playing) return true;
      this.playing = true;
      this.tick();
      return true;
    }

    pause() {
      this.playing = false;
      clearTimeout(this.timer);
      if (this.onUpdate) {
        this.onUpdate({
          playing: false,
          track: TRACKS[this.trackIdx],
          progress: (this.step / TRACKS[this.trackIdx].notes.length) * 100
        });
      }
    }

    toggle() {
      if (this.playing) this.pause();
      else this.play();
    }

    setTrack(index, autoPlay = false) {
      this.trackIdx = (index + TRACKS.length) % TRACKS.length;
      this.step = 0;
      const wasPlaying = this.playing;
      clearTimeout(this.timer);
      this.playing = false;
      if (wasPlaying || autoPlay) {
        this.play();
      } else if (this.onUpdate) {
        this.onUpdate({ playing: false, track: TRACKS[this.trackIdx], progress: 0 });
      }
    }

    setMuted(m) {
      this.muted = m;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.04);
      }
    }
  }

  // =========================================================================
  // 2) PLANTILLAS POR TIPO DE EVENTO (ITINERARIO, DEDICATORIA, DRESS CODE)
  // =========================================================================
  const EVENT_PRESETS = {
    'Mis 15 Años': {
      dedicatoria: 'Con el amor de mi familia, quiero invitarte a compartir una noche soñada llena de música, alegría y recuerdos inolvidables.',
      anfitriones: 'Te esperan mis papás y toda mi familia',
      dress: 'Elegante / Formal · Vení listo/a para brillar en la pista.',
      regalo: 'Tu presencia es el mejor regalo. Si deseás tener un detalle, habrá buzón de sobres o podés usar el alias.',
      nota: 'Por favor confirmá tu asistencia con anticipación. ¡Los lugares son limitados!',
      cierre: 'Gracias por ser parte de esta noche mágica',
      timeline: [
        { hora: '21:00 hs', titulo: 'Recepción', ico: '🥂' },
        { hora: '21:45 hs', titulo: 'Entrada', ico: '✨' },
        { hora: '22:15 hs', titulo: 'Cena', ico: '🍽️' },
        { hora: '23:30 hs', titulo: 'Vals & Brindis', ico: '💃' },
        { hora: '00:00 hs', titulo: 'Fiesta & Baile', ico: '🎶' }
      ],
      defaultTrack: 0
    },
    '¡Nos Casamos!': {
      dedicatoria: 'Decidimos dar el gran sí y queremos celebrarlo rodeados de las personas que más queremos en el mundo.',
      anfitriones: 'Nuestra historia recién comienza',
      dress: 'Elegante Formal · Sugerimos evitar el color blanco.',
      regalo: 'Lo más importante es compartir este día con vos. Si querés ayudarnos con nuestra luna de miel, te dejamos nuestro alias.',
      nota: 'Confirmá asistencia e indicanos si tenés alguna preferencia alimentaria.',
      cierre: '¡Gracias por acompañarnos en el comienzo de nuestra nueva etapa!',
      timeline: [
        { hora: '18:30 hs', titulo: 'Ceremonia', ico: '💍' },
        { hora: '19:45 hs', titulo: 'Recepción', ico: '🥂' },
        { hora: '21:00 hs', titulo: 'Cena', ico: '🍽️' },
        { hora: '22:45 hs', titulo: 'Brindis & Vals', ico: '🍾' },
        { hora: '23:30 hs', titulo: '¡A Bailar!', ico: '🎶' }
      ],
      defaultTrack: 1
    },
    '¡Te espero en mi Cumple!': {
      dedicatoria: '¡Se viene un día súper especial lleno de juegos, risas, sorpresas y mucha diversión para festejar juntos!',
      anfitriones: '¡No te lo podés perder!',
      dress: 'Cómodo y festivo · ¡Traé muchas ganas de jugar y bailar!',
      regalo: 'El mejor regalo es que vengas a festejar conmigo. ¡Te espero con mucha emoción!',
      nota: 'Avisanos cuántos vienen así preparamos todo para recibirlos.',
      cierre: '¡Gracias por venir a festejar conmigo!',
      timeline: [
        { hora: '17:00 hs', titulo: 'Bienvenida', ico: '🎈' },
        { hora: '17:45 hs', titulo: 'Juegos & Show', ico: '🎪' },
        { hora: '18:45 hs', titulo: 'Merienda', ico: '🧁' },
        { hora: '19:30 hs', titulo: 'Torta & Piñata', ico: '🎂' },
        { hora: '20:30 hs', titulo: 'Sorpresitas', ico: '🎁' }
      ],
      defaultTrack: 2
    },
    'Mi Bautismo': {
      dedicatoria: 'Con inmensa alegría queremos invitarte a acompañarnos en la bendición de este día tan especial para nuestra familia.',
      anfitriones: 'Con amor, mamá, papá y padrinos',
      dress: 'Elegante Sport · Tonos claros y cómodos.',
      regalo: 'Tu cariño y compañía en este día es el regalo más hermoso que podemos recibir.',
      nota: 'Te agradecemos confirmar tu presencia para organizar el almuerzo familiar.',
      cierre: 'Gracias por compartir esta bendición con nosotros',
      timeline: [
        { hora: '11:00 hs', titulo: 'Ceremonia', ico: '🕊️' },
        { hora: '12:30 hs', titulo: 'Recepción', ico: '🥂' },
        { hora: '13:15 hs', titulo: 'Almuerzo', ico: '🍽️' },
        { hora: '15:00 hs', titulo: 'Mesa Dulce', ico: '🍰' },
        { hora: '16:30 hs', titulo: 'Recuerdos', ico: '📸' }
      ],
      defaultTrack: 1
    },
    'Baby Shower': {
      dedicatoria: 'Muy pronto llega un nuevo amor a nuestras vidas y queremos celebrar su dulce espera compartiendo una tarde inolvidable.',
      anfitriones: '¡Cada vez falta menos!',
      dress: 'Casual / Pastel · Vení cómodo/a para disfrutar los juegos.',
      regalo: 'Si querés traer un mimo para el bebé o sumarte a la lluvia de pañales, ¡será recibido con muchísimo amor!',
      nota: 'Confirmá tu asistencia para guardarte tu lugar en la merienda.',
      cierre: '¡Gracias por recibir a nuestro bebé con tanto amor!',
      timeline: [
        { hora: '16:30 hs', titulo: 'Bienvenida', ico: '🍼' },
        { hora: '17:15 hs', titulo: 'Merienda', ico: '🧁' },
        { hora: '18:00 hs', titulo: 'Juegos', ico: '🎲' },
        { hora: '19:00 hs', titulo: 'Apertura Regalos', ico: '🎁' },
        { hora: '19:45 hs', titulo: 'Fotos & Cierre', ico: '📸' }
      ],
      defaultTrack: 2
    }
  };

  // =========================================================================
  // 3) SLIDES ILUSTRATIVOS GENÉRICOS PARA EL CARRUSEL (SI NO SUBEN FOTOS PROPIAS)
  // =========================================================================
  const PALETTE_COLORS = {
    gold:     { c1: '#352452', c2: '#141022', ac: '#f8ce63', ac2: '#ee9b2b' },
    rose:     { c1: '#652645', c2: '#250e1c', ac: '#ffa3c6', ac2: '#f472b6' },
    botanic:  { c1: '#1e4838', c2: '#0d221a', ac: '#dfc076', ac2: '#8fd4b2' },
    infantil: { c1: '#1c5499', c2: '#0d234d', ac: '#ffd84d', ac2: '#ff7eb6' }
  };

  function makeArtSlide(paletteKey, idx, nombre) {
    const p = PALETTE_COLORS[paletteKey] || PALETTE_COLORS.gold;
    const safeName = (nombre || 'Tu Fiesta').replace(/[<>&"]/g, '');
    const themes = [
      {
        badge: 'FOTO 01 · PORTADA',
        caption: `Sesión previa de ${safeName}`,
        icon: '✨',
        svgInner: `
          <circle cx="200" cy="185" r="95" fill="none" stroke="${p.ac}" stroke-width="1.5" opacity="0.45"/>
          <circle cx="200" cy="185" r="76" fill="${p.ac}" opacity="0.12"/>
          <path d="M200 112 L212 162 L262 174 L212 186 L200 236 L188 186 L138 174 L188 162 Z" fill="${p.ac}" opacity="0.88"/>
          <circle cx="112" cy="108" r="4" fill="${p.ac2}" opacity="0.8"/>
          <circle cx="292" cy="130" r="3" fill="#fff" opacity="0.7"/>
          <circle cx="278" cy="260" r="4.5" fill="${p.ac}" opacity="0.65"/>`
      },
      {
        badge: 'FOTO 02 · CELEBRACIÓN',
        caption: 'Un brindis por los mejores momentos',
        icon: '🥂',
        svgInner: `
          <rect x="70" y="70" width="260" height="240" rx="130" fill="${p.ac}" opacity="0.09" stroke="${p.ac}" stroke-opacity="0.35"/>
          <path d="M165 130 L185 205 L165 205 L165 245 M150 245 L180 245" stroke="${p.ac}" stroke-width="4" fill="none" stroke-linecap="round"/>
          <path d="M235 130 L215 205 L235 205 L235 245 M220 245 L250 245" stroke="${p.ac2}" stroke-width="4" fill="none" stroke-linecap="round"/>
          <circle cx="200" cy="112" r="5" fill="#fff" opacity="0.85"/>
          <circle cx="185" cy="96" r="3" fill="${p.ac}" opacity="0.8"/>
          <circle cx="218" cy="98" r="3.5" fill="${p.ac2}" opacity="0.8"/>`
      },
      {
        badge: 'FOTO 03 · RECUERDOS',
        caption: 'Instantes que quedan para siempre',
        icon: '📸',
        svgInner: `
          <rect x="82" y="102" width="160" height="190" rx="16" fill="rgba(255,255,255,0.08)" stroke="${p.ac}" stroke-width="2" transform="rotate(-8 162 197)"/>
          <rect x="158" y="96" width="160" height="190" rx="16" fill="rgba(255,255,255,0.12)" stroke="${p.ac2}" stroke-width="2" transform="rotate(7 238 191)"/>
          <circle cx="236" cy="178" r="34" fill="${p.ac}" opacity="0.28"/>
          <path d="M222 178 l10 10 l20 -22" stroke="${p.ac}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
      },
      {
        badge: 'FOTO 04 · LA FIESTA',
        caption: 'Música, luces y toda nuestra gente',
        icon: '🎶',
        svgInner: `
          <circle cx="200" cy="190" r="110" fill="none" stroke="${p.ac}" stroke-dasharray="6 8" stroke-width="2" opacity="0.45"/>
          <circle cx="200" cy="190" r="72" fill="${p.ac2}" opacity="0.14"/>
          <path d="M180 225 V148 L242 136 V212" stroke="${p.ac}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="168" cy="225" r="13" fill="${p.ac}"/>
          <circle cx="230" cy="212" r="13" fill="${p.ac2}"/>`
      }
    ];
    const t = themes[idx % themes.length];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 460">
      <defs>
        <radialGradient id="g" cx="35%" cy="22%" r="80%">
          <stop offset="0%" stop-color="${p.c1}"/>
          <stop offset="100%" stop-color="${p.c2}"/>
        </radialGradient>
      </defs>
      <rect width="400" height="460" fill="url(#g)"/>
      ${t.svgInner}
      <text x="200" y="346" text-anchor="middle" fill="${p.ac}" font-family="system-ui,sans-serif" font-size="13" font-weight="700" letter-spacing="3">${t.badge}</text>
      <text x="200" y="378" text-anchor="middle" fill="#ffffff" font-family="Georgia,serif" font-style="italic" font-size="21">${t.caption}</text>
      <text x="200" y="418" text-anchor="middle" fill="rgba(255,255,255,0.52)" font-family="system-ui,sans-serif" font-size="12">Podés subir tus fotos reales desde el panel</text>
    </svg>`;
    return {
      src: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg),
      caption: t.caption
    };
  }

  // =========================================================================
  // 4) INICIALIZACIÓN DEL SIMULADOR COMPLETO
  // =========================================================================
  function initSimulator() {
    const phoneScreen = $('#phone-screen');
    if (!phoneScreen) return;

    const simEvento = $('#sim-evento');
    const simNombre = $('#sim-nombre');
    const simFecha = $('#sim-fecha');
    const simLugar = $('#sim-lugar');
    const simDireccion = $('#sim-direccion');
    const simDress = $('#sim-dress');
    const simTrackSelect = $('#sim-track');
    const simFotosInput = $('#sim-fotos');
    const simFotosClear = $('#sim-fotos-clear');

    const envCover = $('#envelope-cover');
    const phoneScroll = $('#phone-scroll');
    const tab3D = $('#tab-3d');
    const tabPhone = $('#tab-phone');
    const pane3D = $('#pane-3d');
    const panePhone = $('#pane-phone');

    const toast = msg => window.MPUI?.toast ? window.MPUI.toast(msg) : null;
    const confetti = (x, y) => window.MPUI?.confetti ? window.MPUI.confetti(x, y) : null;
    const sendWA = msg => window.MPUI?.openWA ? window.MPUI.openWA(msg) : null;

    let paletteKey = 'gold';
    let paletteName = 'Noche Dorada';
    let targetDate = new Date(Date.now() + 35 * 86400000);
    targetDate.setHours(21, 0, 0, 0);

    let userPhotos = []; // Array de { src, caption } cargadas por el usuario
    let slideIdx = 0;
    let carouselTimer = null;

    // Fecha por defecto en datetime-local
    if (simFecha) {
      const pad = n => String(n).padStart(2, '0');
      simFecha.value = `${targetDate.getFullYear()}-${pad(targetDate.getMonth() + 1)}-${pad(targetDate.getDate())}T21:00`;
    }

    // Reproductor de audio real
    const player = new GentleSynthPlayer();
    const playBtn = $('#player-play');
    const prevBtn = $('#player-prev');
    const nextBtn = $('#player-next');
    const muteBtn = $('#player-mute');
    const trackLabel = $('#player-title');
    const progFill = $('#player-progress');
    const eqWrap = $('#player-eq');

    player.onUpdate = ({ playing, track, progress }) => {
      if (playBtn) playBtn.textContent = playing ? '⏸' : '▶';
      if (trackLabel) trackLabel.textContent = track.name;
      if (progFill) progFill.style.width = `${progress.toFixed(1)}%`;
      if (eqWrap) eqWrap.classList.toggle('paused', !playing);
      if (simTrackSelect) simTrackSelect.value = String(player.trackIdx);
    };
    player.onUpdate({ playing: false, track: TRACKS[0], progress: 0 });

    playBtn?.addEventListener('click', () => player.toggle());
    prevBtn?.addEventListener('click', () => player.setTrack(player.trackIdx - 1, true));
    nextBtn?.addEventListener('click', () => player.setTrack(player.trackIdx + 1, true));
    muteBtn?.addEventListener('click', () => {
      const next = !player.muted;
      player.setMuted(next);
      muteBtn.textContent = next ? '🔇' : '🔊';
    });
    simTrackSelect?.addEventListener('change', e => {
      player.setTrack(Number(e.target.value), player.playing);
      if (!player.playing) player.play();
    });

    // Formato de fecha
    const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

    function formatFechaCompleta(d) {
      if (isNaN(d.getTime())) return 'Fecha a confirmar · 21:00 hs';
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]} · ${hh}:${mm} hs`;
    }

    // =========================================================================
    // CARRUSEL DE FOTOS INTERACTIVO
    // =========================================================================
    const trackEl = $('#carousel-track');
    const dotsEl = $('#carousel-dots');
    const captionEl = $('#carousel-caption');
    const heroPhotoEl = $('#sim-hero-photo');

    function getSlides() {
      if (userPhotos.length) return userPhotos;
      const name = simNombre?.value.trim() || 'Sofía';
      return [0, 1, 2, 3].map(i => makeArtSlide(paletteKey, i, name));
    }

    function renderCarousel() {
      const slides = getSlides();
      if (slideIdx >= slides.length) slideIdx = 0;

      // Foto principal del hero (primera foto subida o portada ilustrativa)
      if (heroPhotoEl) {
        heroPhotoEl.src = slides[0].src;
      }

      if (!trackEl || !dotsEl) return;
      trackEl.innerHTML = slides.map((s, i) => `
        <div class="sim-slide">
          <img src="${s.src}" alt="${s.caption || 'Foto ' + (i + 1)}" draggable="false">
        </div>
      `).join('');

      dotsEl.innerHTML = slides.map((_, i) => `
        <button type="button" class="car-dot ${i === slideIdx ? 'active' : ''}" data-idx="${i}" aria-label="Ver foto ${i + 1}"></button>
      `).join('');

      $$('.car-dot', dotsEl).forEach(dot => {
        dot.addEventListener('click', () => {
          goToSlide(Number(dot.dataset.idx));
          restartCarouselAuto();
        });
      });

      goToSlide(slideIdx);
    }

    function goToSlide(idx) {
      const slides = getSlides();
      if (!slides.length || !trackEl) return;
      slideIdx = (idx + slides.length) % slides.length;
      trackEl.style.transform = `translateX(-${slideIdx * 100}%)`;
      if (captionEl) captionEl.textContent = slides[slideIdx].caption || '';
      $$('.car-dot', dotsEl).forEach((d, i) => d.classList.toggle('active', i === slideIdx));
    }

    function restartCarouselAuto() {
      clearInterval(carouselTimer);
      carouselTimer = setInterval(() => {
        if (!panePhone?.hidden && !document.hidden) {
          goToSlide(slideIdx + 1);
        }
      }, 4200);
    }

    $('#car-prev')?.addEventListener('click', () => { goToSlide(slideIdx - 1); restartCarouselAuto(); });
    $('#car-next')?.addEventListener('click', () => { goToSlide(slideIdx + 1); restartCarouselAuto(); });

    // Soporte swipe táctil / drag en el carrusel
    const carViewport = $('#carousel-viewport');
    if (carViewport) {
      let sx = 0, swiping = false;
      carViewport.addEventListener('pointerdown', e => { sx = e.clientX; swiping = true; });
      carViewport.addEventListener('pointerup', e => {
        if (!swiping) return;
        swiping = false;
        const diff = e.clientX - sx;
        if (Math.abs(diff) > 36) {
          goToSlide(diff < 0 ? slideIdx + 1 : slideIdx - 1);
          restartCarouselAuto();
        }
      });
    }

    // Carga local de fotos propias del cliente (sin subir a ningún servidor)
    simFotosInput?.addEventListener('change', e => {
      const files = [...(e.target.files || [])].slice(0, 6);
      if (!files.length) return;
      // Liberar URLs previas
      userPhotos.forEach(p => { if (p.blob) URL.revokeObjectURL(p.src); });
      userPhotos = files.map((f, i) => ({
        src: URL.createObjectURL(f),
        caption: `Tu foto ${i + 1} · Vista previa real`,
        blob: true
      }));
      slideIdx = 0;
      if (simFotosClear) simFotosClear.hidden = false;
      renderCarousel();
      toast(`¡${files.length} foto(s) cargadas en tu invitación en vivo! 📸`);
    });

    simFotosClear?.addEventListener('click', () => {
      userPhotos.forEach(p => { if (p.blob) URL.revokeObjectURL(p.src); });
      userPhotos = [];
      if (simFotosInput) simFotosInput.value = '';
      simFotosClear.hidden = true;
      slideIdx = 0;
      renderCarousel();
      toast('Volviste a las imágenes de muestra ✨');
    });

    // =========================================================================
    // RENDER DEL ITINERARIO (TIMELINE ALTERNADO IZQUIERDA / DERECHA)
    // =========================================================================
    function renderTimeline(items) {
      const wrap = $('#sim-timeline');
      if (!wrap) return;
      wrap.innerHTML = items.map((it, idx) => {
        const side = idx % 2 === 0 ? 'left' : 'right';
        return `
          <div class="tl-row ${side}">
            <div class="tl-text">
              <strong>${it.titulo}</strong>
              <span>${it.hora}</span>
            </div>
            <div class="tl-node">${it.ico}</div>
            <div class="tl-spacer"></div>
          </div>
        `;
      }).join('');
    }

    // =========================================================================
    // SINCRONIZACIÓN COMPLETA DEL SIMULADOR + TARJETA 3D
    // =========================================================================
    let cardSyncTimer = null;
    function syncAll(changedEvent = false) {
      const evento = simEvento?.value || 'Mis 15 Años';
      const preset = EVENT_PRESETS[evento] || EVENT_PRESETS['Mis 15 Años'];
      const nombre = (simNombre?.value || 'Sofía').trim();
      const lugar = (simLugar?.value || 'Salón Los Jardines').trim();
      const direccion = (simDireccion?.value || 'Av. Principal 1234, Ciudad').trim();
      const dressVal = (simDress?.value || '').trim() || preset.dress;

      if (simFecha?.value) {
        const parsed = new Date(simFecha.value);
        if (!isNaN(parsed.getTime())) targetDate = parsed;
      }

      // Portada y sobre
      if ($('#out-seal')) $('#out-seal').textContent = (nombre[0] || 'M').toUpperCase();
      if ($('#env-evento')) $('#env-evento').textContent = evento;
      if ($('#out-evento')) $('#out-evento').textContent = evento;
      if ($('#out-nombre')) $('#out-nombre').textContent = nombre;
      if ($('#out-nombre-end')) $('#out-nombre-end').textContent = nombre;

      // Dedicatoria
      if ($('#out-dedicatoria')) $('#out-dedicatoria').textContent = preset.dedicatoria;
      if ($('#out-anfitriones')) $('#out-anfitriones').textContent = preset.anfitriones;

      // Fecha destacada estilo vitral
      if ($('#out-day-name')) $('#out-day-name').textContent = DIAS[targetDate.getDay()].toUpperCase();
      if ($('#out-day-num')) $('#out-day-num').textContent = String(targetDate.getDate()).padStart(2, '0');
      if ($('#out-month-year')) $('#out-month-year').textContent = `${MESES[targetDate.getMonth()].toUpperCase()} ${targetDate.getFullYear()}`;

      // Hora y lugar
      const hh = String(targetDate.getHours()).padStart(2, '0');
      const mm = String(targetDate.getMinutes()).padStart(2, '0');
      if ($('#out-hora')) $('#out-hora').textContent = `${hh}:${mm} HS`;
      if ($('#out-lugar')) $('#out-lugar').textContent = lugar;
      if ($('#out-direccion')) $('#out-direccion').textContent = direccion;

      // Detalles
      if ($('#out-dress')) $('#out-dress').textContent = dressVal;
      if ($('#out-regalo')) $('#out-regalo').textContent = preset.regalo;
      if ($('#out-nota')) $('#out-nota').textContent = preset.nota;
      if ($('#out-cierre')) $('#out-cierre').textContent = preset.cierre;

      // Itinerario
      renderTimeline(preset.timeline);

      // Si cambió el evento, adaptar pista sugerida (sin interrumpir si ya cambió manualmente)
      if (changedEvent && typeof preset.defaultTrack === 'number') {
        player.setTrack(preset.defaultTrack, player.playing);
      }

      // Carrusel (actualizar solo si no hay fotos propias)
      if (!userPhotos.length) {
        renderCarousel();
      }

      // Sincronizar con la Tarjeta 3D Three.js
      clearTimeout(cardSyncTimer);
      cardSyncTimer = setTimeout(() => {
        window.MP3D?.updateCard({
          evento,
          nombre,
          fecha: formatFechaCompleta(targetDate),
          lugar,
          style: paletteKey
        });
      }, 65);
    }

    // Cuenta regresiva cada segundo
    function tickCountdown() {
      if (!$('#cd-d')) return;
      const diff = Math.max(0, targetDate.getTime() - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      $('#cd-d').textContent = String(d).padStart(2, '0');
      $('#cd-h').textContent = String(h).padStart(2, '0');
      $('#cd-m').textContent = String(m).padStart(2, '0');
      $('#cd-s').textContent = String(s).padStart(2, '0');
    }

    simEvento?.addEventListener('change', () => syncAll(true));
    [simNombre, simFecha, simLugar, simDireccion, simDress].forEach(el => {
      el?.addEventListener('input', () => syncAll(false));
    });

    // Paleta visual
    $$('#palette-picker .palette-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('#palette-picker .palette-opt').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        paletteKey = btn.dataset.palette;
        paletteName = btn.textContent.trim();
        phoneScreen.dataset.style = paletteKey;
        syncAll(false);
      });
    });

    // Switcher Invitación Interactiva vs Tarjeta 3D
    function setPreviewMode(mode) {
      const use3D = mode === '3d' && Boolean(window.MP3D?.available);
      if (pane3D && panePhone) {
        pane3D.hidden = !use3D;
        panePhone.hidden = use3D;
      }
      if (tab3D && tabPhone) {
        tab3D.classList.toggle('active', use3D);
        tab3D.setAttribute('aria-selected', String(use3D));
        tabPhone.classList.toggle('active', !use3D);
        tabPhone.setAttribute('aria-selected', String(!use3D));
      }
      window.MP3D?.setCardVisible(use3D);
      if (use3D) player.pause();
    }

    tabPhone?.addEventListener('click', () => setPreviewMode('phone'));
    tab3D?.addEventListener('click', () => {
      if (!window.MP3D?.available) {
        toast('La Tarjeta 3D requiere conexión para cargar Three.js 🌐');
        return;
      }
      setPreviewMode('3d');
    });

    // Mostrar por defecto la Invitación Interactiva completa (con música, galería, itinerario y RSVP)
    setPreviewMode('phone');

    // Controles de la tarjeta 3D
    $('#btn-card-flip')?.addEventListener('click', () => window.MP3D?.flipCard());
    $('#btn-card-reset')?.addEventListener('click', () => window.MP3D?.resetCard());
    $('#btn-card-auto')?.addEventListener('click', e => {
      const running = window.MP3D?.toggleAutoRotate();
      e.currentTarget.textContent = running ? '⏸ Pausar giro' : '▶ Auto-rotar';
    });

    // Sobre interactivo de apertura
    $('#btn-open-env')?.addEventListener('click', e => {
      envCover?.classList.add('opened');
      confetti(e.clientX, e.clientY);
      player.play(); // Arranca la música genérica al abrir el sobre
      if (phoneScroll) phoneScroll.scrollTop = 0;
    });

    $('#btn-replay-env')?.addEventListener('click', () => {
      setPreviewMode('phone');
      player.pause();
      if (phoneScroll) phoneScroll.scrollTop = 0;
      envCover?.classList.remove('opened');
    });

    // Botón Ver Ubicación dentro del celular
    $('#sim-map')?.addEventListener('click', () => {
      const q = encodeURIComponent(`${simLugar?.value || 'Salón'} ${simDireccion?.value || ''}`.trim());
      toast(`En tu invitación real abre Google Maps directo a "${simLugar?.value || 'tu salón'}" 📍`);
      const mapNote = $('#sim-map-note');
      if (mapNote) {
        mapNote.innerHTML = `📍 <a href="https://maps.google.com/?q=${q}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">Probar búsqueda en Google Maps ↗</a>`;
      }
    });

    // Botón Alias / Lluvia de sobres interactivo
    $('#sim-alias-btn')?.addEventListener('click', async () => {
      const box = $('#sim-alias-box');
      if (box) box.hidden = !box.hidden;
      const slug = (simNombre?.value || 'fiesta').toLowerCase().replace(/[^a-z0-9]/g, '') || 'fiesta';
      const alias = `${slug}.evento.mp`;
      if ($('#sim-alias-val')) $('#sim-alias-val').textContent = alias;
      try {
        await navigator.clipboard.writeText(alias);
        toast(`Alias de prueba copiado: ${alias} 💳`);
      } catch {
        toast(`Alias de prueba: ${alias}`);
      }
    });

    // Formulario RSVP real dentro del celular
    $('#sim-rsvp-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const guest = ($('#rsvp-nombre')?.value || '').trim();
      const qty = $('#rsvp-cant')?.value || '1';
      const note = ($('#rsvp-extra')?.value || '').trim();
      if (!guest) {
        toast('Escribí un nombre de prueba para confirmar ✨');
        $('#rsvp-nombre')?.focus();
        return;
      }
      const btn = $('#sim-rsvp-submit');
      const rect = btn?.getBoundingClientRect();
      confetti(rect ? rect.left + rect.width / 2 : undefined, rect ? rect.top : undefined);

      const status = $('#sim-rsvp-status');
      if (status) {
        status.hidden = false;
        status.innerHTML = `<strong>¡Confirmación enviada! 🎉</strong><br>${guest} · ${qty} asistente(s)${note ? `<br><small>“${note}”</small>` : ''}<br><small style="opacity:.8">En la invitación real, esto llega directo a tu WhatsApp.</small>`;
      }
      toast(`¡Confirmación de prueba registrada para ${guest}! 🥂`);
    });

    // Volver arriba dentro del celular
    $('#sim-scroll-top')?.addEventListener('click', () => {
      phoneScroll?.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Pedir una invitación igual por WhatsApp
    $('#sim-pedir')?.addEventListener('click', e => {
      confetti(e.clientX, e.clientY);
      const msg = `Hola! Probé el simulador interactivo en su web y quiero pedir una invitación web completa así:\n\n• Evento: ${simEvento?.value}\n• Nombre(s): ${simNombre?.value || 'A definir'}\n• Fecha: ${formatFechaCompleta(targetDate)}\n• Lugar: ${simLugar?.value || 'A definir'}\n• Estilo visual: ${paletteName}\n• Con música, galería de fotos, itinerario y confirmación RSVP\n\n¿Me pasás opciones y presupuesto?`;
      sendWA(msg);
    });

    // Arranque inicial
    syncAll(false);
    renderCarousel();
    tickCountdown();
    setInterval(tickCountdown, 1000);
    restartCarouselAuto();

    // Pausar música si el usuario oculta la pestaña
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && player.playing) player.pause();
    });
  }

  window.addEventListener('DOMContentLoaded', initSimulator);
})();
