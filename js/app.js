/* ==========================================================================
   INVITACIONES DIGITALES MP — Lógica Interactiva v3.0 (con Three.js 3D)
   Funciona tanto en servidor web como abriendo index.html localmente (file://)
   ========================================================================== */

(() => {
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = window.matchMedia('(hover: none)').matches;

  const store = {
    get(k, fallback) {
      try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; }
      catch { return fallback; }
    },
    set(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
    }
  };

  // Config global
  const cfg = window.MP_CONFIG || {};
  const rawPhone = (typeof WHATSAPP !== 'undefined' && WHATSAPP) ? WHATSAPP : (cfg.whatsapp || '');
  const phoneClean = String(rawPhone).replace(/\D/g, '');
  if (cfg.ubicacion && $('#footer-ubicacion')) {
    $('#footer-ubicacion').textContent = cfg.ubicacion;
  }
  if (cfg.whatsappVisible && $('#wa-display-hero')) {
    $('#wa-display-hero').textContent = cfg.whatsappVisible;
  }
  if (cfg.instagram) {
    ['#link-ig-hero', '#link-ig-footer'].forEach(sel => { if ($(sel)) $(sel).href = cfg.instagram; });
  }
  if (cfg.tiktok) {
    ['#link-tiktok-hero', '#link-tt-footer'].forEach(sel => { if ($(sel)) $(sel).href = cfg.tiktok; });
  }

  // =========================================================================
  // TOAST DE NOTIFICACIONES
  // =========================================================================
  let toastTimer = null;
  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2900);
  }

  // =========================================================================
  // WHATSAPP INTELIGENTE (con vista previa si aún no se cargó número)
  // =========================================================================
  const waModal = $('#wa-modal');
  let lastWaText = '';

  function abrirWhatsApp(mensaje) {
    lastWaText = mensaje;
    if (phoneClean.length >= 8) {
      const url = `https://wa.me/${phoneClean}?text=${encodeURIComponent(mensaje)}`;
      window.open(url, '_blank', 'noopener');
    } else if (waModal) {
      $('#wa-preview-text').textContent = mensaje;
      waModal.showModal();
    } else {
      showToast('Configurá tu número de WhatsApp en js/config.js');
    }
  }

  $$('[data-wa]').forEach(el => {
    const msg = el.dataset.wa;
    if (phoneClean.length >= 8) {
      el.href = `https://wa.me/${phoneClean}?text=${encodeURIComponent(msg)}`;
      el.target = '_blank';
      el.rel = 'noopener';
    } else {
      el.href = '#';
      el.addEventListener('click', e => {
        e.preventDefault();
        abrirWhatsApp(msg);
      });
    }
  });

  if (waModal) {
    $('#wa-modal-close').onclick = () => waModal.close();
    waModal.addEventListener('click', e => { if (e.target === waModal) waModal.close(); });
    $('#wa-copy-btn').onclick = async () => {
      try {
        await navigator.clipboard.writeText(lastWaText);
        showToast('¡Mensaje copiado al portapapeles! ✨');
      } catch {
        showToast('Seleccioná el texto para copiarlo.');
      }
    };
  }

  // =========================================================================
  // TEMA CLARO / OSCURO + CONTROL 3D WEBGL
  // =========================================================================
  const root = document.documentElement;
  const savedTheme = store.get('mp_theme', 'dark');
  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    const sun = $('#ico-sun'), moon = $('#ico-moon');
    if (sun && moon) {
      sun.style.display = theme === 'dark' ? 'block' : 'none';
      moon.style.display = theme === 'light' ? 'block' : 'none';
    }
    window.MP3D?.setTheme(theme);
    store.set('mp_theme', theme);
  }
  applyTheme(savedTheme);
  $('#theme-toggle')?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    showToast(next === 'light' ? 'Modo claro activado ☀️' : 'Modo oscuro activado 🌙');
  });

  // Control 3D WebGL ON/OFF
  const toggle3DBtn = $('#toggle-3d');
  const saved3D = store.get('mp_3d', !reducedMotion);
  function apply3DState(enabled) {
    const ok = enabled && Boolean(window.MP3D?.available);
    window.MP3D?.setEnabled(ok);
    if (toggle3DBtn) {
      toggle3DBtn.setAttribute('aria-pressed', String(ok));
      if (!window.MP3D?.available) toggle3DBtn.title = 'Requiere conexión para cargar Three.js';
    }
    store.set('mp_3d', enabled);
  }
  apply3DState(saved3D);
  toggle3DBtn?.addEventListener('click', () => {
    if (!window.MP3D?.available) {
      showToast('Conectate a internet para activar el motor 3D Three.js 🌐');
      return;
    }
    const next = !window.MP3D.isEnabled();
    apply3DState(next);
    showToast(next ? 'Motor 3D WebGL activado ✨' : 'Modo Eco (3D pausado) ⚡');
  });

  // =========================================================================
  // MENÚ MÓVIL
  // =========================================================================
  const drawer = $('#mobile-drawer');
  const setDrawer = open => {
    if (!drawer) return;
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  $('#menu-open')?.addEventListener('click', () => setDrawer(true));
  $('#menu-close')?.addEventListener('click', () => setDrawer(false));
  drawer?.addEventListener('click', e => { if (e.target === drawer) setDrawer(false); });
  $$('#mobile-drawer a').forEach(a => a.addEventListener('click', () => setDrawer(false)));

  // =========================================================================
  // SCROLL PROGRESS, HEADER STICKY & VOLVER ARRIBA
  // =========================================================================
  const progressBar = $('#scroll-progress');
  const header = $('#site-header');
  const backTop = $('#back-top');

  function onScroll() {
    const y = window.scrollY;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) progressBar.style.width = h > 0 ? `${Math.min(100, (y / h) * 100)}%` : '0%';
    header?.classList.toggle('scrolled', y > 24);
    backTop?.classList.toggle('visible', y > 420);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  backTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // =========================================================================
  // REVEAL AL HACER SCROLL & CONTADORES ANIMADOS
  // =========================================================================
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(el => io.observe(el));

    const counterIO = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.count) || 0;
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        const dur = 1100;
        const start = performance.now();
        function step(now) {
          const p = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        counterIO.unobserve(el);
      });
    }, { threshold: 0.35 });
    $$('[data-count]').forEach(el => counterIO.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('in'));
    $$('[data-count]').forEach(el => {
      el.textContent = `${el.dataset.prefix || ''}${el.dataset.count}${el.dataset.suffix || ''}`;
    });
  }

  // =========================================================================
  // MOTOR DE CONFETI CELEBRATORIO
  // =========================================================================
  const cCanvas = $('#confetti-canvas');
  let cParticles = [];
  let cRunning = false;

  function lanzarConfeti(originX = window.innerWidth / 2, originY = window.innerHeight * 0.55) {
    if (!cCanvas || reducedMotion) return;
    cCanvas.width = window.innerWidth;
    cCanvas.height = window.innerHeight;
    const colors = ['#ffe082', '#f5c451', '#ee8219', '#ff7eb6', '#72efdd', '#ffffff'];
    for (let i = 0; i < 65; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 7.5 + 3;
      cParticles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4.2,
        size: Math.random() * 6 + 4,
        color: colors[i % colors.length],
        rot: Math.random() * 360,
        vrot: (Math.random() - 0.5) * 14,
        life: 1
      });
    }
    if (!cRunning) {
      cRunning = true;
      requestAnimationFrame(stepConfeti);
    }
  }

  function stepConfeti() {
    const ctx = cCanvas.getContext('2d');
    ctx.clearRect(0, 0, cCanvas.width, cCanvas.height);
    cParticles = cParticles.filter(p => p.life > 0.02);
    for (const p of cParticles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.vx *= 0.985;
      p.rot += p.vrot;
      p.life -= 0.014;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
      ctx.restore();
    }
    if (cParticles.length > 0) {
      requestAnimationFrame(stepConfeti);
    } else {
      ctx.clearRect(0, 0, cCanvas.width, cCanvas.height);
      cRunning = false;
    }
  }

  // =========================================================================
  // LOGO LIMPIO EN LA PORTADA (INCLINACIÓN MUY SUAVE SIN ANILLOS)
  // =========================================================================
  const heroStage = $('#hero-stage');
  const logoClean = $('#logo-clean');
  if (heroStage && logoClean && !reducedMotion && !isTouchDevice) {
    heroStage.addEventListener('pointermove', e => {
      const r = heroStage.getBoundingClientRect();
      const dx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const dy = ((e.clientY - r.top) / r.height - 0.5) * 2;
      logoClean.style.animation = 'none';
      logoClean.style.transform = `perspective(900px) rotateY(${(dx * 7).toFixed(2)}deg) rotateX(${(-dy * 7).toFixed(2)}deg) translateY(-3px)`;
    });
    heroStage.addEventListener('pointerleave', () => {
      logoClean.style.transform = '';
      logoClean.style.animation = '';
    });
  }

  // =========================================================================
  // TILT 3D + BRILLO ESPECULAR EN TARJETAS & BOTONES MAGNÉTICOS
  // =========================================================================
  function bindTiltCards(scope = document) {
    if (reducedMotion || isTouchDevice) return;
    $$('.tilt-card', scope).forEach(card => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = '1';
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        const rotY = (x - 0.5) * 10;
        const rotX = (0.5 - y) * 10;
        card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-6px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }
  bindTiltCards();

  if (!reducedMotion && !isTouchDevice) {
    $$('.boton:not(.sm):not(.full)').forEach(btn => {
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.2;
        btn.style.transform = `translate(${dx.toFixed(1)}px, ${(dy - 3).toFixed(1)}px)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  // =========================================================================
  // FALLBACK 2D SI NO HAY INTERNET PARA CARGAR THREE.JS
  // =========================================================================
  if (!window.MP3D?.available && !reducedMotion) {
    const fallbackCanvas = $('#webgl-bg');
    if (fallbackCanvas) {
      const ctx = fallbackCanvas.getContext('2d');
      if (ctx) {
        let W = 0, H = 0;
        const resize = () => { W = fallbackCanvas.width = window.innerWidth; H = fallbackCanvas.height = window.innerHeight; };
        resize();
        window.addEventListener('resize', resize);
        const pts = Array.from({ length: 34 }, () => ({
          x: Math.random() * W, y: Math.random() * H,
          r: Math.random() * 2 + 0.8, vy: -(Math.random() * 0.35 + 0.12),
          vx: (Math.random() - 0.5) * 0.2, p: Math.random() * 6.28
        }));
        const loop = t => {
          ctx.clearRect(0, 0, W, H);
          pts.forEach(p => {
            p.y += p.vy; p.x += p.vx + Math.sin(t * 0.001 + p.p) * 0.12;
            if (p.y < -8) { p.y = H + 8; p.x = Math.random() * W; }
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(245,196,81,0.45)';
            ctx.fill();
          });
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      }
    }
  }

  // =========================================================================
  // CATÁLOGO INTERACTIVO + FAVORITOS + VISOR PRO
  // =========================================================================
  const lista = Array.isArray(window.CATALOGO) ? window.CATALOGO : [];
  let favs = new Set(store.get('mp_favs', []));
  let state = { categoria: 'Todos', tipo: 'todos', query: '' };
  let visibleItems = [];
  let currentIndex = 0;

  const itemKey = item => `${item.titulo}__${item.archivo}`;
  const saveFavs = () => store.set('mp_favs', [...favs]);

  function updateFavUI() {
    const validCount = lista.filter(i => favs.has(itemKey(i))).length;
    if ($('#fav-pill-count')) $('#fav-pill-count').textContent = validCount;
    if ($('#fav-count')) $('#fav-count').textContent = validCount;
    $('#fav-bar')?.classList.toggle('visible', validCount > 0);
  }

  function toggleFav(item) {
    const k = itemKey(item);
    if (favs.has(k)) {
      favs.delete(k);
      showToast(`Quitado de favoritos: ${item.titulo}`);
    } else {
      favs.add(k);
      showToast(`Guardado en favoritos ❤️ ${item.titulo}`);
    }
    saveFavs();
    updateFavUI();
    pintar();
  }

  function media(item, mini) {
    const tag = { imagen: 'img', video: 'video', web: 'iframe' }[item.tipo] || 'img';
    const el = document.createElement(tag);
    el.src = item.archivo + (mini && item.tipo === 'video' ? '#t=0.5' : '');
    if (tag === 'img') { el.alt = item.titulo; el.loading = 'lazy'; }
    if (tag === 'video') {
      el.playsInline = true;
      el.preload = 'metadata';
      el.muted = mini;
      el.controls = !mini;
      el.loop = true;
    }
    if (tag === 'iframe') {
      el.sandbox = 'allow-scripts allow-popups';
      el.loading = 'lazy';
      el.title = item.titulo;
      if (mini) el.tabIndex = -1;
    }
    return el;
  }

  const escalar = new ResizeObserver(es => es.forEach(e =>
    e.target.style.setProperty('--escala', e.contentRect.width / 390)
  ));

  const visor = $('#visor');
  function renderVisor(idx) {
    if (!visibleItems.length) return;
    currentIndex = (idx + visibleItems.length) % visibleItems.length;
    const item = visibleItems[currentIndex];
    $('#visor-titulo').textContent = item.titulo;
    $('#visor-sub').textContent = `${item.categoria} · Formato ${item.tipo.toUpperCase()}`;
    $('#contenido').replaceChildren(media(item, false));
    $('#abrir').href = item.archivo;

    const favBtn = $('#visor-fav');
    const isSaved = favs.has(itemKey(item));
    favBtn.textContent = isSaved ? '♥' : '♡';
    favBtn.style.color = isSaved ? '#ff5c8a' : '';
    favBtn.onclick = () => {
      toggleFav(item);
      const nowSaved = favs.has(itemKey(item));
      favBtn.textContent = nowSaved ? '♥' : '♡';
      favBtn.style.color = nowSaved ? '#ff5c8a' : '';
    };

    const msg = `Hola! Me encantó el diseño "${item.titulo}" (${item.categoria} · formato ${item.tipo}). ¿Me pasás info y precio?`;
    const btnQuiero = $('#quiero');
    if (phoneClean.length >= 8) {
      btnQuiero.href = `https://wa.me/${phoneClean}?text=${encodeURIComponent(msg)}`;
      btnQuiero.target = '_blank';
      btnQuiero.rel = 'noopener';
      btnQuiero.onclick = null;
    } else {
      btnQuiero.href = '#';
      btnQuiero.onclick = e => { e.preventDefault(); visor.close(); abrirWhatsApp(msg); };
    }

    $('#copiar-link').onclick = async () => {
      try {
        const fullUrl = new URL(item.archivo, window.location.href).href;
        await navigator.clipboard.writeText(fullUrl);
        showToast('Enlace del diseño copiado 🔗');
      } catch {
        showToast('Podés abrir el diseño con "Abrir aparte".');
      }
    };

    const showNav = visibleItems.length > 1;
    $('#visor-prev').style.display = showNav ? 'grid' : 'none';
    $('#visor-next').style.display = showNav ? 'grid' : 'none';
  }

  function abrirVisor(idx) {
    renderVisor(idx);
    visor.showModal();
  }

  if (visor) {
    $('#visor-close').onclick = () => visor.close();
    $('#visor-prev').onclick = () => renderVisor(currentIndex - 1);
    $('#visor-next').onclick = () => renderVisor(currentIndex + 1);
    $('#visor-wide').onclick = () => visor.classList.toggle('wide');
    visor.addEventListener('click', e => { if (e.target === visor) visor.close(); });
    visor.onclose = () => {
      $('#contenido').replaceChildren();
      visor.classList.remove('wide');
    };
    document.addEventListener('keydown', e => {
      if (!visor.open) return;
      if (e.key === 'ArrowLeft') renderVisor(currentIndex - 1);
      if (e.key === 'ArrowRight') renderVisor(currentIndex + 1);
    });
  }

  const tipoLabel = { web: '🌐 Web', video: '🎬 Video', imagen: '🖼️ Imagen' };

  function pintar() {
    escalar.disconnect();
    const q = state.query.trim().toLowerCase();
    visibleItems = lista.filter(item => {
      if (state.categoria !== 'Todos' && item.categoria !== state.categoria) return false;
      if (state.tipo === 'favoritos' && !favs.has(itemKey(item))) return false;
      if (state.tipo !== 'todos' && state.tipo !== 'favoritos' && item.tipo !== state.tipo) return false;
      if (q) {
        const hay = `${item.titulo} ${item.categoria} ${item.tipo} ${item.descripcion || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const grilla = $('#grilla');
    if (!visibleItems.length) {
      grilla.innerHTML = `<div class="empty-state">
        <div style="font-size:2rem;margin-bottom:8px">✨</div>
        <strong>No encontramos diseños con esos filtros.</strong>
        <p style="margin:6px 0 16px">Probá limpiando la búsqueda o consultanos por un diseño 100% personalizado.</p>
        <button type="button" class="boton sm borde" id="reset-filtros">Ver todos los diseños</button>
      </div>`;
      $('#reset-filtros')?.addEventListener('click', () => {
        state = { categoria: 'Todos', tipo: 'todos', query: '' };
        if ($('#buscador')) $('#buscador').value = '';
        syncFilterButtons();
        pintar();
      });
      return;
    }

    grilla.replaceChildren(...visibleItems.map((item, idx) => {
      const card = document.createElement('article');
      card.className = 'tarjeta tilt-card';
      card.tabIndex = 0;
      const saved = favs.has(itemKey(item));

      card.innerHTML = `
        <div class="mini">
          <div class="card-badges">
            <span class="badge-type ${item.tipo}">${tipoLabel[item.tipo] || item.tipo}</span>
            ${item.destacado ? '<span class="badge-star">★ Top</span>' : ''}
          </div>
          <button type="button" class="fav-toggle ${saved ? 'saved' : ''}" aria-label="Guardar en favoritos" title="Guardar en favoritos">
            ${saved ? '♥' : '♡'}
          </button>
          <div class="card-hover-cta">Ver vista previa ↗</div>
        </div>
        <div class="card-body">
          <div class="card-cat"></div>
          <div class="card-title"></div>
          ${item.descripcion ? '<div class="card-desc"></div>' : ''}
        </div>
      `;

      card.querySelector('.card-cat').textContent = item.categoria;
      card.querySelector('.card-title').textContent = item.titulo;
      if (item.descripcion) card.querySelector('.card-desc').textContent = item.descripcion;

      const mini = card.querySelector('.mini');
      const el = media(item, true);
      mini.prepend(el);
      escalar.observe(mini);

      if (item.tipo === 'video') {
        card.addEventListener('mouseenter', () => el.play().catch(() => {}));
        card.addEventListener('mouseleave', () => el.pause());
      }

      card.querySelector('.fav-toggle').addEventListener('click', e => {
        e.stopPropagation();
        toggleFav(item);
      });

      card.addEventListener('click', () => abrirVisor(idx));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirVisor(idx); }
      });

      return card;
    }));

    bindTiltCards(grilla);
  }

  function syncFilterButtons() {
    $$('#filtros button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === state.categoria)));
    $$('#filtros-tipo button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tipo === state.tipo)));
  }

  const cats = ['Todos', ...new Set(lista.map(i => i.categoria))];
  const filtrosEl = $('#filtros');
  if (filtrosEl) {
    filtrosEl.append(...cats.map(c => {
      const count = c === 'Todos' ? lista.length : lista.filter(i => i.categoria === c).length;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill-btn';
      b.dataset.cat = c;
      b.setAttribute('aria-pressed', String(c === 'Todos'));
      b.innerHTML = `${c} <span class="pill-count">${count}</span>`;
      b.onclick = () => { state.categoria = c; syncFilterButtons(); pintar(); };
      return b;
    }));
  }

  $$('#filtros-tipo button').forEach(b => {
    b.addEventListener('click', () => {
      state.tipo = b.dataset.tipo;
      syncFilterButtons();
      pintar();
    });
  });

  $('#buscador')?.addEventListener('input', e => {
    state.query = e.target.value;
    pintar();
  });

  $('#fav-clear')?.addEventListener('click', () => {
    favs.clear();
    saveFavs();
    updateFavUI();
    if (state.tipo === 'favoritos') { state.tipo = 'todos'; syncFilterButtons(); }
    pintar();
    showToast('Lista de favoritos vaciada');
  });

  $('#fav-send')?.addEventListener('click', e => {
    const items = lista.filter(i => favs.has(itemKey(i)));
    if (!items.length) return;
    const listado = items.map(i => `• ${i.titulo} (${i.categoria} - ${i.tipo})`).join('\n');
    const msg = `Hola! Guardé estos diseños favoritos en su web y quiero consultar precios:\n\n${listado}`;
    lanzarConfeti(e.clientX, e.clientY);
    abrirWhatsApp(msg);
  });

  updateFavUI();
  pintar();

  // Puente de utilidades compartidas para js/simulador.js
  window.MPUI = {
    toast: showToast,
    confetti: lanzarConfeti,
    openWA: abrirWhatsApp
  };

  // =========================================================================
  // WIZARD / ARMÁ TU PEDIDO EN 30 SEGUNDOS
  // =========================================================================
  function bindSingleChips(containerId, onChange) {
    const box = $(containerId);
    if (!box) return;
    $$('.choice-chip', box).forEach(chip => {
      chip.addEventListener('click', () => {
        $$('.choice-chip', box).forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        onChange();
      });
    });
  }

  function updateWizardSummary() {
    const evento = $('#wiz-evento .choice-chip.selected')?.textContent.trim() || '15 años';
    const formato = $('#wiz-formato .choice-chip.selected')?.textContent.trim() || 'Invitación Web Interactiva';
    const extras = $$('#wiz-extras .choice-chip.selected').map(c => c.textContent.trim());
    const nombre = $('#wiz-nombre')?.value.trim() || 'A definir';
    const fechaRaw = $('#wiz-fecha')?.value;
    let fecha = 'A definir';
    if (fechaRaw) {
      const [y, m, d] = fechaRaw.split('-');
      fecha = `${d}/${m}/${y}`;
    }

    $('#sum-evento').textContent = evento;
    $('#sum-formato').textContent = formato;
    $('#sum-extras').textContent = extras.length ? extras.join(', ') : 'Básico';
    $('#sum-nombre').textContent = nombre;
    $('#sum-fecha').textContent = fecha;
  }

  bindSingleChips('#wiz-evento', updateWizardSummary);
  bindSingleChips('#wiz-formato', updateWizardSummary);
  $$('#wiz-extras .choice-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      chip.classList.toggle('selected');
      updateWizardSummary();
    });
  });
  $('#wiz-nombre')?.addEventListener('input', updateWizardSummary);
  $('#wiz-fecha')?.addEventListener('input', updateWizardSummary);
  updateWizardSummary();

  $('#wiz-enviar')?.addEventListener('click', e => {
    lanzarConfeti(e.clientX, e.clientY);
    const msg = `Hola! Armé mi pedido desde la web de Invitaciones Digitales MP ✨\n\n• Evento: ${$('#sum-evento').textContent}\n• Formato: ${$('#sum-formato').textContent}\n• Extras: ${$('#sum-extras').textContent}\n• Nombre / Título: ${$('#sum-nombre').textContent}\n• Fecha estimada: ${$('#sum-fecha').textContent}\n\n¿Me pasás el presupuesto?`;
    abrirWhatsApp(msg);
  });
})();
