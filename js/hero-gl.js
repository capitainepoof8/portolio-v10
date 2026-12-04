"use strict";

/* ==========================================================================
   Visuel WebGL du haut de la page d'accueil
   Nappes de lumière floues et lentes (masses gaussiennes + bruit simplex très basse
   fréquence) qui réagissent doucement au pointeur.
   WebGL 1 natif, sans dépendance. Repli CSS via la classe « no-webgl ».
   ========================================================================== */
(() => {
  const canvas = document.querySelector("canvas[data-hero-gl]");
  if (!canvas) return;

  const parent = canvas.parentElement;
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const MAX_DPR = 1.5;

  /* --- Couleurs lues dans les variables CSS de :root --- */
  const rootStyle = getComputedStyle(document.documentElement);
  function readColor(name, fallback) {
    const value = rootStyle.getPropertyValue(name).trim() || fallback;
    return hexToVec3(value) || hexToVec3(fallback);
  }
  function hexToVec3(hex) {
    let h = String(hex).replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    if (!/^[0-9a-f]{6}$/i.test(h)) return null;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  }
  const colors = {
    u_accent: readColor("--accent", "#2b3bff"),
    u_highlight: readColor("--highlight", "#c6f432"),
    u_bg: readColor("--bg", "#f2f3f7"),
    u_dark: readColor("--dark", "#0c0c14")
  };

  /* --- Shaders --- */
  const VERTEX = `
    attribute vec2 a_position;
    void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
  `;

  const FRAGMENT = `
    precision highp float;
    uniform float u_time;
    uniform vec2 u_resolution;
    uniform vec2 u_mouse;
    uniform vec3 u_accent;
    uniform vec3 u_highlight;
    uniform vec3 u_bg;
    uniform vec3 u_dark;

    // Bruit simplex 2D (Ashima Arts / Ian McEwan, licence MIT).
    vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
    float snoise(vec2 v) {
      const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
      vec2 i = floor(v + dot(v, C.yy));
      vec2 x0 = v - i + dot(i, C.xx);
      vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod(i, 289.0);
      vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
      vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
      m = m * m; m = m * m;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
      vec3 g;
      g.x = a0.x * x0.x + h.x * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    // Bruit très lent à 2 octaves : seulement de grandes ondulations.
    float fbm(vec2 p) {
      return 0.65 * snoise(p) + 0.35 * snoise(p * 1.9 + vec2(17.3, 9.1));
    }

    // Masse lumineuse floue : gaussienne anisotrope autour d'un centre.
    float blob(vec2 p, vec2 c, vec2 size) {
      vec2 d = (p - c) / size;
      return exp(-dot(d, d));
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution.xy;
      // Échelle fondée sur la plus petite dimension : même densité sur mobile et desktop.
      float minSide = min(u_resolution.x, u_resolution.y);
      vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / minSide;
      vec2 hs = 0.5 * u_resolution.xy / minSide;
      float t = u_time * 0.045;

      // Légère déformation très basse fréquence : les masses ondulent sans se strier.
      vec2 w = vec2(snoise(p * 0.7 + vec2(t, 0.0)), snoise(p * 0.7 + vec2(3.7, -t)));
      vec2 pw = p + 0.07 * w;

      // Le pointeur attire une lueur douce, lissée côté JavaScript.
      vec2 m = (u_mouse - 0.5) * u_resolution.xy / minSide;
      float glow = exp(-dot(pw - m, pw - m) * 5.0);

      // Quelques grandes masses bleues qui glissent lentement (Lissajous).
      float b1 = blob(pw, hs * vec2(0.45, 0.35) + 0.16 * vec2(sin(t * 1.3), cos(t * 1.1)), vec2(0.55, 0.42));
      float b2 = blob(pw, hs * vec2(-0.1, -0.5) + 0.18 * vec2(cos(t * 0.9 + 1.0), sin(t * 1.2)), vec2(0.7, 0.4));
      float b3 = blob(pw, hs * vec2(0.8, -0.2) + 0.14 * vec2(sin(t * 0.8 + 2.0), cos(t * 1.4 + 0.5)), vec2(0.45, 0.6));
      float mass = 1.0 - (1.0 - b1) * (1.0 - 0.85 * b2) * (1.0 - 0.8 * b3);
      mass += 0.18 * fbm(pw * 0.9 + t);
      mass += 0.22 * glow;
      mass = smoothstep(0.05, 0.95, mass);

      // Fond nuit vers bleu profond, puis nappes accent.
      vec3 night = mix(u_dark, u_accent * 0.32, smoothstep(-0.6, 0.7, uv.y + 0.3 * uv.x - 0.3));
      vec3 col = mix(night, u_accent, mass * 0.9);

      // Reflets clairs diffus au cœur des masses.
      float sheen = smoothstep(0.55, 1.0, mass) * (0.5 + 0.5 * snoise(pw * 0.8 - t));
      col = mix(col, mix(u_accent, u_bg, 0.7), sheen * 0.3);

      // Petite lueur vert citron, discrète et localisée en haut à droite.
      float lime = blob(pw, hs * vec2(0.55, 0.55) + 0.1 * vec2(cos(t * 1.7), sin(t * 1.3)), vec2(0.2, 0.15));
      col = mix(col, u_highlight, lime * 0.5);

      // Zone sombre en bas à gauche, derrière le titre, puis bords profonds.
      float titleZone = 1.0 - smoothstep(0.0, 0.95, length(uv * vec2(1.0, 1.35)));
      col = mix(col, u_dark, titleZone * 0.7);
      float edge = 1.0 - smoothstep(0.35, 1.3, length(p / max(hs, vec2(0.01)) * 0.75));
      col = mix(u_dark, col, edge);

      // Grain très léger contre les bandes de dégradé.
      float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      col += grain * 0.012;
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  /* --- Initialisation WebGL (repli si indisponible) --- */
  let gl = null;
  let program = null;
  const uniforms = {};
  let buffer = null;

  function fallback() {
    if (parent) parent.classList.add("no-webgl");
  }

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(log || "Compilation du shader impossible");
    }
    return shader;
  }

  function setup() {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || "Édition de liens impossible");
    }
    gl.useProgram(program);

    // Un rectangle plein écran (deux triangles).
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    ["u_time", "u_resolution", "u_mouse", "u_accent", "u_highlight", "u_bg", "u_dark"].forEach((name) => {
      uniforms[name] = gl.getUniformLocation(program, name);
    });
    Object.keys(colors).forEach((name) => gl.uniform3fv(uniforms[name], colors[name]));
  }

  try {
    gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" })
      || canvas.getContext("experimental-webgl");
    if (!gl) throw new Error("WebGL indisponible");
    setup();
  } catch (error) {
    fallback();
    return;
  }

  /* --- État de l'animation --- */
  const mouse = { x: 0.65, y: 0.5, targetX: 0.65, targetY: 0.5 };
  let startTime = performance.now();
  let frameId = 0;
  let inView = true;
  let ready = false;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
  }

  function draw(now) {
    if (!gl || gl.isContextLost()) return;
    const reduced = reduceQuery.matches;
    // Mouvement réduit : temps figé et pointeur ignoré.
    const time = reduced ? 8 : (now - startTime) / 1000;
    if (!reduced) {
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;
    }
    gl.uniform1f(uniforms.u_time, time);
    gl.uniform2f(uniforms.u_resolution, canvas.width, canvas.height);
    gl.uniform2f(uniforms.u_mouse, reduced ? 0.65 : mouse.x, reduced ? 0.5 : mouse.y);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    if (!ready) {
      ready = true;
      canvas.classList.add("is-ready");
    }
  }

  function loop(now) {
    frameId = 0;
    draw(now);
    schedule();
  }

  function schedule() {
    if (frameId || reduceQuery.matches || !inView || document.hidden) return;
    frameId = requestAnimationFrame(loop);
  }

  function stop() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
  }

  // Une image fixe (mouvement réduit) ou reprise de la boucle selon la préférence.
  function refresh() {
    resize();
    draw(performance.now());
    if (reduceQuery.matches) stop();
    else schedule();
  }

  /* --- Événements --- */
  window.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mouse.targetX = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    mouse.targetY = Math.min(1, Math.max(0, 1 - (event.clientY - rect.top) / rect.height));
  }, { passive: true });

  if ("ResizeObserver" in window) {
    new ResizeObserver(() => { resize(); if (reduceQuery.matches) draw(performance.now()); }).observe(canvas);
  } else {
    window.addEventListener("resize", () => { resize(); if (reduceQuery.matches) draw(performance.now()); });
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      inView = entries[entries.length - 1].isIntersecting;
      if (inView) schedule(); else stop();
    }).observe(canvas);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop(); else schedule();
  });

  if (reduceQuery.addEventListener) reduceQuery.addEventListener("change", refresh);
  else if (reduceQuery.addListener) reduceQuery.addListener(refresh);

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    stop();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    try {
      setup();
      refresh();
    } catch (error) {
      fallback();
    }
  });

  refresh();
})();
