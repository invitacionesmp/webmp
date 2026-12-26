/* ==========================================================================
   INVITACIONES DIGITALES MP — Motor 3D WebGL Suave con Three.js (v4.0)
   1) Atmósfera 3D Ambiental Suave (#webgl-bg): bokeh profundo + onda sutil
   2) Tarjeta de Invitación 3D Interactiva 360° en el Simulador (#card-3d-canvas)
   (Sin anillos metálicos alrededor del logo para preservar su esencia)
   ========================================================================== */

(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasThree = typeof window.THREE !== 'undefined';

  const state3D = {
    enabled: !reducedMotion,
    theme: document.documentElement.getAttribute('data-theme') || 'dark',
    cardVisible: false,
    cardAutoRotate: true,
    cardData: {
      evento: 'Mis 15 Años',
      nombre: 'Sofía',
      fecha: 'Sábado · 21:00 hs',
      lugar: 'Salón Los Jardines',
      style: 'gold'
    }
  };

  function createRenderer(canvas) {
    try {
      const r = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      if ('outputEncoding' in r && THREE.sRGBEncoding) {
        r.outputEncoding = THREE.sRGBEncoding;
      }
      return r;
    } catch {
      return null;
    }
  }

  // Textura bokeh circular ultra suave (sin bordes duros)
  function createSoftBokehTexture() {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, 'rgba(255, 244, 212, 0.95)');
    g.addColorStop(0.32, 'rgba(245, 196, 81, 0.45)');
    g.addColorStop(0.7, 'rgba(238, 130, 25, 0.08)');
    g.addColorStop(1, 'rgba(238, 130, 25, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 96, 96);
    return new THREE.CanvasTexture(c);
  }

  const PALETTES = {
    gold: {
      bg1: '#352452', bg2: '#141022', bg3: '#090712',
      accent: '#f8ce63', accent2: '#ee9b2b', text: '#fff7e4', soft: '#d5cbe6',
      edge: 0xf5c451
    },
    rose: {
      bg1: '#652645', bg2: '#2d1122', bg3: '#150710',
      accent: '#ffa3c6', accent2: '#f472b6', text: '#fff2f6', soft: '#f3cad8',
      edge: 0xf9a8d4
    },
    botanic: {
      bg1: '#1f4738', bg2: '#0f261d', bg3: '#07140f',
      accent: '#dfc076', accent2: '#b89143', text: '#f3fbf7', soft: '#c2ded1',
      edge: 0xd8b56c
    },
    infantil: {
      bg1: '#194985', bg2: '#102652', bg3: '#08122b',
      accent: '#ffd84d', accent2: '#ff7eb6', text: '#f7fbff', soft: '#cfe3ff',
      edge: 0xffd84d
    }
  };

  // =========================================================================
  // 1) ATMÓSFERA 3D AMBIENTAL SUAVE (#webgl-bg)
  // Movimiento lento, profundo y relajado (sin figuras girando rápido)
  // =========================================================================
  let bgUpdater = null;

  function initGlobalScene() {
    const canvas = document.getElementById('webgl-bg');
    if (!canvas || !hasThree) return;
    const renderer = createRenderer(canvas);
    if (!renderer) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 0, 26);

    const world = new THREE.Group();
    scene.add(world);

    const isMobile = window.innerWidth < 768;
    const bokehTex = createSoftBokehTexture();

    // Capa 1: Onda sedosa 3D de puntos muy sutil en el fondo lejano
    const cols = isMobile ? 22 : 34;
    const rows = isMobile ? 14 : 20;
    const waveCount = cols * rows;
    const wavePos = new Float32Array(waveCount * 3);
    const waveBase = [];
    let idx = 0;
    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const x = (ix - cols / 2) * 1.45;
        const z = (iz - rows / 2) * 1.45;
        wavePos[idx * 3] = x;
        wavePos[idx * 3 + 1] = -7.5;
        wavePos[idx * 3 + 2] = z - 8;
        waveBase.push({ x, z });
        idx++;
      }
    }
    const waveGeo = new THREE.BufferGeometry();
    waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePos, 3));
    const waveMat = new THREE.PointsMaterial({
      size: 0.28,
      map: bokehTex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const waveField = new THREE.Points(waveGeo, waveMat);
    waveField.rotation.x = 0.28;
    world.add(waveField);

    // Capa 2: Partículas bokeh doradas en profundidad 3D con deriva muy lenta
    const moteCount = isMobile ? 55 : 105;
    const motePos = new Float32Array(moteCount * 3);
    const moteMeta = [];
    for (let i = 0; i < moteCount; i++) {
      const x = (Math.random() - 0.5) * 40;
      const y = (Math.random() - 0.5) * 28;
      const z = -22 + Math.random() * 28;
      motePos[i * 3] = x;
      motePos[i * 3 + 1] = y;
      motePos[i * 3 + 2] = z;
      moteMeta.push({
        baseX: x,
        baseY: y,
        speed: 0.08 + Math.random() * 0.14,
        amp: 0.35 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2
      });
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.72,
      map: bokehTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    world.add(motes);

    // Respuesta muy sutil al cursor y al scroll
    let targetMX = 0, targetMY = 0, curMX = 0, curMY = 0;
    window.addEventListener('pointermove', e => {
      targetMX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMY = -(e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    function resize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    }
    resize();
    window.addEventListener('resize', resize);

    function applyThemeColors(theme) {
      const light = theme === 'light';
      moteMat.opacity = light ? 0.28 : 0.48;
      waveMat.opacity = light ? 0.16 : 0.28;
      moteMat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
      waveMat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
      moteMat.needsUpdate = true;
      waveMat.needsUpdate = true;
    }
    applyThemeColors(state3D.theme);
    bgUpdater = applyThemeColors;

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      if (!state3D.enabled || document.hidden) return;

      const t = clock.getElapsedTime();
      curMX += (targetMX - curMX) * 0.025;
      curMY += (targetMY - curMY) * 0.025;

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollRatio = Math.min(1, window.scrollY / maxScroll);

      // Movimiento de cámara muy calmo y elegante
      camera.position.x = curMX * 0.65;
      camera.position.y = curMY * 0.45 - scrollRatio * 1.8;
      camera.position.z = 26 - scrollRatio * 1.4;
      camera.lookAt(0, -scrollRatio * 1.4, -4);

      // Onda suave respirando lento
      const wArr = waveGeo.attributes.position.array;
      for (let i = 0; i < waveCount; i++) {
        const b = waveBase[i];
        wArr[i * 3 + 1] = -7.5 + Math.sin(b.x * 0.24 + t * 0.35) * 0.75 + Math.cos(b.z * 0.22 + t * 0.28) * 0.65;
      }
      waveGeo.attributes.position.needsUpdate = true;

      // Bokeh flotando suavemente
      const mArr = moteGeo.attributes.position.array;
      for (let i = 0; i < moteCount; i++) {
        const m = moteMeta[i];
        mArr[i * 3] = m.baseX + Math.sin(t * m.speed + m.phase) * m.amp;
        mArr[i * 3 + 1] = m.baseY + Math.cos(t * m.speed * 0.85 + m.phase) * m.amp;
      }
      moteGeo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
    }
    animate();
  }

  // =========================================================================
  // 2) TARJETA DE INVITACIÓN 3D INTERACTIVA 360° (#card-3d-canvas)
  // =========================================================================
  let cardController = null;

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapTextCentered(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
    const words = String(text || '').split(/\s+/);
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = w;
        if (lines.length === maxLines - 1) break;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    lines.slice(0, maxLines).forEach((ln, idx) => {
      ctx.fillText(ln, x, y + idx * lineHeight);
    });
    return lines.length;
  }

  function buildCardFrontCanvas(data) {
    const p = PALETTES[data.style] || PALETTES.gold;
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1170;
    const ctx = c.getContext('2d');

    const bg = ctx.createRadialGradient(200, 180, 40, 360, 585, 860);
    bg.addColorStop(0, p.bg1);
    bg.addColorStop(0.55, p.bg2);
    bg.addColorStop(1, p.bg3);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);

    const dots = [[110,160,3],[610,210,3.5],[140,940,2.5],[590,890,3],[520,120,2],[180,340,2],[550,620,2.5]];
    dots.forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = p.accent;
      ctx.globalAlpha = 0.5;
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 34, 34, c.width - 68, c.height - 68, 34);
    ctx.stroke();

    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 52, 52, c.width - 104, c.height - 104, 24);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = p.accent;
    ctx.font = '700 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', 360, 128);

    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
    const pillText = (data.evento || 'INVITACIÓN').toUpperCase();
    const tw = Math.min(540, ctx.measureText(pillText).width + 64);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 360 - tw / 2, 165, tw, 54, 27);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.accent;
    ctx.fillText(pillText, 360, 200);

    const nameStr = (data.nombre || 'Sofía').trim();
    const nameSize = nameStr.length > 14 ? 76 : (nameStr.length > 9 ? 96 : 122);
    const gradText = ctx.createLinearGradient(140, 290, 580, 440);
    gradText.addColorStop(0, '#ffffff');
    gradText.addColorStop(0.45, p.accent);
    gradText.addColorStop(1, p.accent2);
    ctx.fillStyle = gradText;
    ctx.font = `italic 700 ${nameSize}px "Playfair Display", Georgia, serif`;
    wrapTextCentered(ctx, nameStr, 360, 395, 560, nameSize * 1.05, 2);

    ctx.strokeStyle = p.accent;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, 520); ctx.lineTo(325, 520);
    ctx.moveTo(395, 520); ctx.lineTo(570, 520);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = p.accent;
    ctx.font = '700 26px Georgia, serif';
    ctx.fillText('❖', 360, 529);

    ctx.fillStyle = p.soft;
    ctx.font = '400 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Te espero para celebrar una', 360, 592);
    ctx.fillText('fiesta mágica e inolvidable', 360, 632);

    ctx.fillStyle = 'rgba(255,255,255,0.065)';
    ctx.strokeStyle = p.accent;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 88, 690, 544, 186, 26);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = p.accent;
    ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
    wrapTextCentered(ctx, data.fecha || 'Sábado · 21:00 hs', 360, 756, 500, 36, 2);

    ctx.fillStyle = p.text;
    ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
    wrapTextCentered(ctx, data.lugar || 'Salón Los Jardines', 360, 834, 500, 34, 1);

    ctx.fillStyle = p.accent;
    drawRoundedRect(ctx, 96, 926, 250, 68, 34);
    ctx.fill();
    ctx.fillStyle = '#120e07';
    ctx.font = '800 23px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('✓ CONFIRMAR', 221, 968);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 374, 926, 250, 68, 34);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.text;
    ctx.fillText('📍 UBICACIÓN', 499, 968);

    ctx.fillStyle = p.soft;
    ctx.globalAlpha = 0.72;
    ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('INVITACIONES DIGITALES MP · @INVITACIONES_CREATIVAS_MP', 360, 1076);
    ctx.globalAlpha = 1;

    return c;
  }

  function buildCardBackCanvas(data) {
    const p = PALETTES[data.style] || PALETTES.gold;
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1170;
    const ctx = c.getContext('2d');

    const bg = ctx.createRadialGradient(360, 500, 40, 360, 585, 860);
    bg.addColorStop(0, p.bg1);
    bg.addColorStop(0.55, p.bg2);
    bg.addColorStop(1, p.bg3);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.strokeStyle = p.accent;
    ctx.globalAlpha = 0.05;
    ctx.lineWidth = 1.5;
    for (let i = -600; i < 1400; i += 48) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 500, 1170);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 34, 34, c.width - 68, c.height - 68, 34);
    ctx.stroke();

    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 54, 54, c.width - 108, c.height - 108, 24);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const cx = 360, cy = 470;
    const sealGrad = ctx.createLinearGradient(cx - 120, cy - 120, cx + 120, cy + 120);
    sealGrad.addColorStop(0, '#fff2c2');
    sealGrad.addColorStop(0.5, p.accent);
    sealGrad.addColorStop(1, p.accent2);

    ctx.beginPath();
    ctx.arc(cx, cy, 134, 0, Math.PI * 2);
    ctx.strokeStyle = p.accent;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.beginPath();
    ctx.arc(cx, cy, 110, 0, Math.PI * 2);
    ctx.fillStyle = sealGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 94, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(20,14,6,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();

    const initial = ((data.nombre || 'M').trim()[0] || 'M').toUpperCase();
    ctx.fillStyle = '#181108';
    ctx.font = 'italic 700 112px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initial, cx, cy + 6);
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = p.accent;
    ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('INVITACIONES DIGITALES MP', 360, 690);

    ctx.fillStyle = p.soft;
    ctx.font = '400 25px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Lista para enviar por WhatsApp', 360, 742);
    ctx.fillText('con música, GPS y cuenta regresiva', 360, 780);

    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 140, 860, 440, 120, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.accent;
    ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('EDICIÓN 100% PERSONALIZADA', 360, 912);
    ctx.fillStyle = p.text;
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('✦  TikTok @ipivan  ✦', 360, 954);

    return c;
  }

  function initCard3D() {
    const canvas = document.getElementById('card-3d-canvas');
    const shell = document.getElementById('card3d-shell');
    if (!canvas || !shell || !hasThree) return;
    const renderer = createRenderer(canvas);
    if (!renderer) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    camera.position.set(0, 0, 8.2);

    scene.add(new THREE.AmbientLight(0xffffff, 0.92));

    const keyLight = new THREE.DirectionalLight(0xfff1cc, 1.25);
    keyLight.position.set(4, 5, 8);
    scene.add(keyLight);

    const sheenLight = new THREE.PointLight(0xffd26a, 1.5, 20);
    sheenLight.position.set(-4, 3, 5);
    scene.add(sheenLight);

    const cardGroup = new THREE.Group();
    scene.add(cardGroup);

    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0xf5c451,
      metalness: 0.85,
      roughness: 0.25
    });

    let frontTex = new THREE.CanvasTexture(buildCardFrontCanvas(state3D.cardData));
    let backTex = new THREE.CanvasTexture(buildCardBackCanvas(state3D.cardData));
    if (THREE.sRGBEncoding) {
      frontTex.encoding = THREE.sRGBEncoding;
      backTex.encoding = THREE.sRGBEncoding;
    }

    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      metalness: 0.16,
      roughness: 0.36
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: backTex,
      metalness: 0.2,
      roughness: 0.34
    });

    // Tarjeta 3D limpia y elegante como protagonista absoluta (sin anillos ni distracciones)
    const cardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.78, 4.5, 0.1),
      [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat]
    );
    cardGroup.add(cardMesh);

    // Chispitas ultra suaves alrededor de la tarjeta
    const bokehTex = createSoftBokehTexture();
    const spCount = 24;
    const spPos = new Float32Array(spCount * 3);
    for (let i = 0; i < spCount; i++) {
      spPos[i * 3] = (Math.random() - 0.5) * 6.4;
      spPos[i * 3 + 1] = (Math.random() - 0.5) * 6.4;
      spPos[i * 3 + 2] = -2.2 + Math.random() * 2.5;
    }
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
    const spMat = new THREE.PointsMaterial({
      size: 0.34,
      map: bokehTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const spPoints = new THREE.Points(spGeo, spMat);
    scene.add(spPoints);

    let isDragging = false;
    let prevX = 0, prevY = 0;
    let targetRotY = -0.22, targetRotX = 0.06;
    let curRotY = -0.22, curRotX = 0.06;

    shell.addEventListener('pointerdown', e => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      shell.setPointerCapture(e.pointerId);
    });
    shell.addEventListener('pointermove', e => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      targetRotY += dx * 0.011;
      targetRotX = Math.max(-0.7, Math.min(0.7, targetRotX + dy * 0.008));
    });
    const endDrag = () => { isDragging = false; };
    shell.addEventListener('pointerup', endDrag);
    shell.addEventListener('pointercancel', endDrag);

    function resize() {
      const w = shell.clientWidth || 380;
      const h = shell.clientHeight || 500;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    new ResizeObserver(resize).observe(shell);

    let inView = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        inView = entries[0].isIntersecting;
      }, { threshold: 0.05 }).observe(shell);
    }

    function updateTextures(data) {
      state3D.cardData = { ...state3D.cardData, ...data };
      const pal = PALETTES[state3D.cardData.style] || PALETTES.gold;
      edgeMat.color.setHex(pal.edge);

      const newFront = new THREE.CanvasTexture(buildCardFrontCanvas(state3D.cardData));
      const newBack = new THREE.CanvasTexture(buildCardBackCanvas(state3D.cardData));
      if (THREE.sRGBEncoding) {
        newFront.encoding = THREE.sRGBEncoding;
        newBack.encoding = THREE.sRGBEncoding;
      }
      frontMat.map = newFront;
      backMat.map = newBack;
      frontMat.needsUpdate = true;
      backMat.needsUpdate = true;
      frontTex.dispose();
      backTex.dispose();
      frontTex = newFront;
      backTex = newBack;
    }

    cardController = {
      updateTextures,
      resize,
      flip() { targetRotY += Math.PI; },
      reset() { targetRotY = -0.22; targetRotX = 0.06; },
      toggleAuto() {
        state3D.cardAutoRotate = !state3D.cardAutoRotate;
        return state3D.cardAutoRotate;
      }
    };

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      if (!state3D.cardVisible || !inView || document.hidden) return;

      const t = clock.getElapsedTime();
      if (state3D.cardAutoRotate && !isDragging) {
        targetRotY += 0.0032; // Giro mucho más sereno
      }
      curRotY += (targetRotY - curRotY) * 0.08;
      curRotX += (targetRotX - curRotX) * 0.08;

      cardGroup.rotation.y = curRotY;
      cardGroup.rotation.x = curRotX;
      cardGroup.position.y = Math.sin(t * 1.1) * 0.08;

      sheenLight.position.x = Math.cos(t * 0.45) * 4;
      sheenLight.position.y = Math.sin(t * 0.35) * 3;
      spPoints.rotation.y = t * 0.04;

      renderer.render(scene, camera);
    }
    animate();
  }

  initGlobalScene();
  initCard3D();

  window.MP3D = {
    available: hasThree,
    setEnabled(flag) {
      state3D.enabled = !!flag;
      document.body.classList.toggle('eco-3d', !state3D.enabled);
    },
    isEnabled() {
      return state3D.enabled;
    },
    setTheme(theme) {
      state3D.theme = theme;
      if (bgUpdater) bgUpdater(theme);
    },
    setCardVisible(vis) {
      state3D.cardVisible = !!vis;
      if (vis && cardController) {
        requestAnimationFrame(() => cardController.resize());
      }
    },
    updateCard(data) {
      state3D.cardData = { ...state3D.cardData, ...data };
      if (cardController) cardController.updateTextures(data);
    },
    flipCard() { if (cardController) cardController.flip(); },
    resetCard() { if (cardController) cardController.reset(); },
    toggleAutoRotate() { return cardController ? cardController.toggleAuto() : false; }
  };
})();
