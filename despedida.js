(function () {
  'use strict';

  var MENOS_MOVIMIENTO = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s) { return document.querySelector(s); }

  fetch('data/despedida.json', { cache: 'no-cache' })
    .then(function (r) { return r.json(); })
    .then(iniciar)
    .catch(function (e) { console.error('No se pudo cargar despedida.json', e); listo(); });

  function iniciar(d) {
    document.querySelectorAll('[data-campo]').forEach(function (el) {
      var v = d[el.getAttribute('data-campo')];
      if (v) el.textContent = v;
    });
    if (d.nombre) $('.portada__para').textContent = 'Para ' + d.nombre;

    pintarDias(d.fechaInicio, d.fechaFin);
    pintarLista(d.loQueMeLlevo || []);
    if (d.notaLista) $('#notaLista').textContent = d.notaLista;
    if (d.despedida && d.despedida.parrafos) {
      $('#despedida').hidden = false;
      $('#despedidaTitulo').textContent = d.despedida.titulo || '';
      d.despedida.parrafos.forEach(function (t) {
        var p = document.createElement('p');
        p.className = 'revela';
        p.textContent = t;
        $('#despedidaTexto').appendChild(p);
      });
    }
    if (d.collage) {
      $('#collage').hidden = false;
      $('#collageImg').src = d.collage;
    }
    pintarVideo(d.video);
    pintarCierre(d.cierre || {});
    $('#credito').textContent = (d.musica && d.musica.credito) || '';
    $('#autor').textContent = [d.firmaAutor, d.version].filter(Boolean).join(' · ');
    iniciarMusica(d.musica);
    iniciarRevelado();
    iniciarCielo();
  }

  function fecha(iso) {
    var p = iso.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2] || 1);
  }
  function pintarDias(ini, fin) {
    if (!ini) return;
    var a = fecha(ini), b = fin ? fecha(fin) : new Date();
    var dias = Math.round((b - a) / 86400000);
    $('#dias').textContent = dias.toLocaleString('es');
    var fmt = function (x) { return x.toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', ''); };
    $('#rango').textContent = fmt(a) + '  —  ' + fmt(b);
  }

  function pintarLista(items) {
    var ol = $('#items');
    items.forEach(function (it, i) {
      var li = document.createElement('li');
      li.className = 'revela';
      li.style.transitionDelay = Math.min(i * 0.05, 0.3) + 's';
      var ic = document.createElement('span');
      ic.className = 'lista__icono';
      ic.setAttribute('aria-hidden', 'true');
      ic.textContent = it.icono || '✦';
      var tx = document.createElement('span');
      tx.textContent = it.texto;
      li.appendChild(ic); li.appendChild(tx);
      ol.appendChild(li);
    });
  }

  function pintarVideo(v) {
    if (!v || !v.archivo) return;
    $('#video').hidden = false;
    $('#videoTitulo').textContent = v.titulo || '';
    $('#videoEl').src = v.archivo;
    if (v.poster) $('#videoEl').poster = v.poster;
  }

  function pintarCierre(c) {
    var cont = $('#cierreTexto');
    (c.parrafos || []).forEach(function (t) {
      var p = document.createElement('p');
      p.className = 'revela';
      p.textContent = t;
      cont.appendChild(p);
    });
    $('#firma').textContent = c.firma ? '— ' + c.firma : '';
  }

  function iniciarMusica(m) {
    if (!m || !m.archivo) return;
    var btn = $('#musica'), audio = $('#audio');
    audio.src = m.archivo;
    audio.volume = 0.55;
    btn.hidden = false;
    var video = $('#videoEl');
    if (video) video.addEventListener('play', function () {
      if (!audio.paused) {
        audio.pause();
        btn.setAttribute('aria-pressed', 'false');
        btn.setAttribute('aria-label', 'Reproducir música');
      }
    });
    btn.addEventListener('click', function () {
      if (audio.paused) {
        audio.play().then(function () {
          btn.setAttribute('aria-pressed', 'true');
          btn.setAttribute('aria-label', 'Pausar música');
        }).catch(function () {});
      } else {
        audio.pause();
        btn.setAttribute('aria-pressed', 'false');
        btn.setAttribute('aria-label', 'Reproducir música');
      }
    });
  }

  function iniciarRevelado() {
    var els = document.querySelectorAll('.revela');
    if (!('IntersectionObserver' in window) || MENOS_MOVIMIENTO) {
      els.forEach(function (e) { e.classList.add('visto'); });
      return;
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); }
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  var yaListo = false;
  function listo() {
    if (yaListo) return;
    yaListo = true;
    document.body.classList.add('listo');
  }

  function hayWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }

  function iniciarCielo() {
    var canvas = $('#cielo');
    if (window.THREE && hayWebGL()) {
      try { corazonQueSeVuelveEstrellas(canvas); return; }
      catch (e) { console.error('Three.js falló, uso cielo 2D', e); }
    }
    cielo2D(canvas);
    listo();
  }

  /* Corazón de partículas que se arma, late un momento y se deshace en estrellas */
  function corazonQueSeVuelveEstrellas(canvas) {
    var T = window.THREE;
    var renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    var scene = new T.Scene();
    var camara = new T.PerspectiveCamera(58, 1, 0.1, 120);
    camara.position.set(0, 0, 14);

    function sprite() {
      var c = document.createElement('canvas'); c.width = c.height = 64;
      var g = c.getContext('2d');
      var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.3, 'rgba(255,228,238,0.85)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
      return new T.CanvasTexture(c);
    }
    function ptoCorazon(t) {
      return [
        16 * Math.pow(Math.sin(t), 3),
        13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
      ];
    }

    var area = window.innerWidth * window.innerHeight;
    var N = Math.max(2200, Math.min(Math.round(area / 160), 6500));
    var esc = 0.2, altoCorazon = 3.2;
    var inicio = new Float32Array(N * 3), casa = new Float32Array(N * 3), fin = new Float32Array(N * 3);
    var pos = new Float32Array(N * 3), col = new Float32Array(N * 3), colIni = new Float32Array(N * 3), colFin = new Float32Array(N * 3);
    var retraso = new Float32Array(N), fase = new Float32Array(N);
    var cOro = new T.Color('#ffd7a8'), cRosa = new T.Color('#ff7fae'), cVino = new T.Color('#d76b9a'), cBlanco = new T.Color('#ffffff');
    var cEstrella = new T.Color('#fff1e0'), cEstrella2 = new T.Color('#f0cf9a');

    // contorno como polígono, para rellenar el interior de forma pareja (sin la línea brillante del centro)
    var poli = [];
    for (var q = 0; q < 160; q++) poli.push(ptoCorazon(q / 160 * Math.PI * 2));
    function dentro(x, y) {
      var adentro = false;
      for (var a = 0, b = poli.length - 1; a < poli.length; b = a++) {
        var xa = poli[a][0], ya = poli[a][1], xb = poli[b][0], yb = poli[b][1];
        if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) adentro = !adentro;
      }
      return adentro;
    }
    function ptoInterior() {
      for (;;) {
        var x = (Math.random() - 0.5) * 32, y = Math.random() * 30 - 17;
        if (dentro(x / 0.94, y / 0.94)) return [x, y];
      }
    }

    for (var i = 0; i < N; i++) {
      var borde = i < N * 0.42;
      var p = borde ? ptoCorazon(Math.random() * Math.PI * 2) : ptoInterior();
      var k = borde ? (0.92 + Math.random() * 0.1) : 1;
      var jx = borde ? (Math.random() - 0.5) * 0.7 : 0, jy = borde ? (Math.random() - 0.5) * 0.7 : 0;
      casa[i * 3] = (p[0] * k + jx) * esc;
      casa[i * 3 + 1] = (p[1] * k + jy) * esc + altoCorazon;
      casa[i * 3 + 2] = (Math.random() - 0.5) * (borde ? 0.8 : 2.6) * esc;

      // de dónde viene: una nube amplia y tenue
      var r = 9 + Math.random() * 14, a1 = Math.random() * Math.PI * 2, a2 = Math.acos(2 * Math.random() - 1);
      inicio[i * 3] = r * Math.sin(a2) * Math.cos(a1);
      inicio[i * 3 + 1] = r * Math.sin(a2) * Math.sin(a1) + altoCorazon;
      inicio[i * 3 + 2] = r * Math.cos(a2) - 6;

      // a dónde va: un cielo de estrellas, con sesgo hacia arriba
      fin[i * 3] = (Math.random() - 0.5) * 64;
      fin[i * 3 + 1] = (Math.random() - 0.35) * 44;
      fin[i * 3 + 2] = -6 - Math.random() * 30;

      var c0 = borde ? (Math.random() < 0.5 ? cOro : cBlanco) : (Math.random() < 0.62 ? cRosa : cVino);
      var c1 = Math.random() < 0.7 ? cEstrella : cEstrella2;
      colIni[i * 3] = c0.r; colIni[i * 3 + 1] = c0.g; colIni[i * 3 + 2] = c0.b;
      colFin[i * 3] = c1.r; colFin[i * 3 + 1] = c1.g; colFin[i * 3 + 2] = c1.b;
      // el corazón se deshace de abajo hacia arriba y de afuera hacia adentro
      retraso[i] = Math.random() * 0.45 + (1 - (casa[i * 3 + 1] - altoCorazon + 3.2) / 6.4) * 0.25;
      fase[i] = Math.random() * Math.PI * 2;
    }
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    var mat = new T.PointsMaterial({
      size: 0.11, map: sprite(), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending
    });
    var puntos = new T.Points(geo, mat);
    scene.add(puntos);

    function medir() {
      var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camara.aspect = w / h;
      camara.position.z = w < 560 ? 17 : 14;
      camara.updateProjectionMatrix();
    }
    medir();
    var rz;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(medir, 200); });

    // Línea de tiempo (segundos)
    var T_JUNTAR = 2.6, T_LATIR = 2.4, T_SOLTAR = 6.5;
    var t0 = performance.now(), visible = true;

    function suave(x) { return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); }
    function salida(x) { return x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3); }

    function pintar(seg) {
      var a = pos, c = col;
      var juntar = suave(seg / T_JUNTAR);
      var tLatir = seg - T_JUNTAR;
      var tSoltar = seg - T_JUNTAR - T_LATIR;
      var latido = tLatir > 0 && tSoltar < 0 ? 1 + Math.max(0, Math.sin(tLatir * 5.2)) * 0.035 : 1;

      for (var i = 0; i < N; i++) {
        var i3 = i * 3;
        var s = tSoltar <= 0 ? 0 : salida((tSoltar / T_SOLTAR - retraso[i]) / (1 - 0.7));
        for (var e = 0; e < 3; e++) {
          var h = casa[i3 + e];
          if (e < 2) h = e === 1 ? (h - altoCorazon) * latido + altoCorazon : h * latido;
          var x = inicio[i3 + e] + (h - inicio[i3 + e]) * juntar;
          // al soltarse, cada partícula sube un poco antes de quedarse en su lugar del cielo
          var arco = e === 1 ? Math.sin(s * Math.PI) * 2.2 : 0;
          a[i3 + e] = x + (fin[i3 + e] - x) * s + arco;
          c[i3 + e] = colIni[i3 + e] + (colFin[i3 + e] - colIni[i3 + e]) * s;
        }
        // parpadeo de estrellas una vez sueltas
        if (s > 0.98) {
          var brillo = 0.55 + 0.45 * Math.sin(seg * 1.3 + fase[i]);
          c[i3] *= brillo; c[i3 + 1] *= brillo; c[i3 + 2] *= brillo;
        }
      }
      mat.opacity = 0.25 + 0.75 * juntar;
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    }

    var scrollY = 0;
    window.addEventListener('scroll', function () { scrollY = window.scrollY || 0; }, { passive: true });

    if (MENOS_MOVIMIENTO) {
      pintar(T_JUNTAR + T_LATIR + T_SOLTAR + 10);
      renderer.render(scene, camara);
      listo();
      return;
    }

    var avisoListo = T_JUNTAR + T_LATIR + T_SOLTAR * 0.45;
    function frame() {
      requestAnimationFrame(frame);
      if (!visible) return;
      var seg = (performance.now() - t0) / 1000;
      pintar(seg);
      if (seg > avisoListo) listo();
      puntos.rotation.y = Math.sin(seg * 0.12) * 0.18;
      puntos.rotation.z = seg > avisoListo ? (seg - avisoListo) * 0.004 : 0;
      camara.position.y = -Math.min(scrollY / window.innerHeight, 4) * 1.4;
      camara.lookAt(0, camara.position.y + 1.2, 0);
      renderer.render(scene, camara);
    }
    frame();
    document.addEventListener('visibilitychange', function () { visible = !document.hidden; });
  }

  /* Respaldo sin WebGL: estrellas en canvas 2D */
  function cielo2D(canvas) {
    var g = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2), estrellas = [];
    function medir() {
      canvas.width = window.innerWidth * dpr; canvas.height = window.innerHeight * dpr;
      estrellas = [];
      var n = Math.round(window.innerWidth * window.innerHeight / 2500);
      for (var i = 0; i < n; i++) estrellas.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + 0.3, f: Math.random() * 6.28 });
    }
    medir();
    window.addEventListener('resize', medir);
    function pintar(ms) {
      g.clearRect(0, 0, canvas.width, canvas.height);
      estrellas.forEach(function (s) {
        var b = MENOS_MOVIMIENTO ? 0.7 : 0.45 + 0.4 * Math.sin(ms / 900 + s.f);
        g.fillStyle = 'rgba(255,238,222,' + b + ')';
        g.beginPath(); g.arc(s.x * canvas.width, s.y * canvas.height, s.r * dpr, 0, 6.28); g.fill();
      });
      if (!MENOS_MOVIMIENTO) requestAnimationFrame(pintar);
    }
    pintar(0);
  }
})();
