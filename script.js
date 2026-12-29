/* ============================================================================
 * Hylcyon Plainsphere — Single-File Game Script
 * Sections: Config · State · Input · Menu Backdrop · Renderer · Game · Bootstrap
 * ============================================================================ */

// ---------------------------------------------------------------------------
// 1. Config
// ---------------------------------------------------------------------------
const CONFIG = {
  CANVAS: {
    WIDTH: 960,
    HEIGHT: 540,
  },
  LOOP: {
    MAX_DT: 0.05,
  },
  COLORS: {
    BACKGROUND: "#0b1120",
    GRID: "rgba(148, 163, 184, 0.08)",
    PLAYER: "#38bdf8",
    PLAYER_OUTLINE: "#e0f2fe",
    TEXT_PRIMARY: "#f8fafc",
    TEXT_MUTED: "#94a3b8",
    OVERLAY_BG: "rgba(2, 6, 23, 0.72)",
  },
  PLAYER: {
    SIZE: 36,
    SPEED: 280,
  },
  LEVELS: [
    { id: 1, name: "Dawn Lagoon", difficulty: "Easy", desc: "Calm tides and gentle currents." },
    { id: 2, name: "Starlit Reef", difficulty: "Normal", desc: "Bright shoals beneath twin moons." },
    { id: 3, name: "Tempest Reach", difficulty: "Hard", desc: "Deep swells and shifting winds." },
  ],
  DEFAULT_SETTINGS: {
    soundEffects: true,
    glowEffects: true,
    showFps: true,
  },
};

// ---------------------------------------------------------------------------
// 2. State
// ---------------------------------------------------------------------------
const GamePhase = Object.freeze({
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  GAME_OVER: "GAME_OVER",
});

function createInitialState() {
  return {
    phase: GamePhase.MENU,
    menuScreen: "main",
    selectedLevel: 1,
    score: 0,
    elapsedTime: 0,
    fps: 0,
    frameCount: 0,
    settings: { ...CONFIG.DEFAULT_SETTINGS },
    player: {
      x: (CONFIG.CANVAS.WIDTH - CONFIG.PLAYER.SIZE) / 2,
      y: (CONFIG.CANVAS.HEIGHT - CONFIG.PLAYER.SIZE) / 2,
      size: CONFIG.PLAYER.SIZE,
      speed: CONFIG.PLAYER.SPEED,
      vx: 0,
      vy: 0,
    },
    entities: [],
  };
}

function resetState(state) {
  const prevLevel = state.selectedLevel ?? 1;
  const prevSettings = state.settings ? { ...state.settings } : { ...CONFIG.DEFAULT_SETTINGS };
  const fresh = createInitialState();
  Object.assign(state, fresh);
  state.selectedLevel = prevLevel;
  state.settings = prevSettings;
  state.phase = GamePhase.PLAYING;
  return state;
}

// ---------------------------------------------------------------------------
// 3. Input Manager
// ---------------------------------------------------------------------------
const PREVENT_DEFAULT_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
]);

class InputManager {
  constructor() {
    this.keysDown = new Set();
    this.listeners = new Set();

    this._onKeyDown = (event) => {
      if (PREVENT_DEFAULT_KEYS.has(event.code)) {
        event.preventDefault();
      }
      const isNewPress = !this.keysDown.has(event.code);
      this.keysDown.add(event.code);

      if (isNewPress) {
        for (const cb of this.listeners) {
          cb(event.code, event);
        }
      }
    };

    this._onKeyUp = (event) => {
      this.keysDown.delete(event.code);
    };

    this._onBlur = () => {
      this.keysDown.clear();
    };
  }

  attach() {
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
  }

  detach() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  onKeyPress(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }
}

// ---------------------------------------------------------------------------
// 4. Cove Environment (Layered Mystical Sheltered Cove Tide Pool)
// ---------------------------------------------------------------------------
class CoveEnvironment {
  constructor(width, height, starCount = 95, moteCount = 34) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.stars = this._createStars(starCount);
    this.motes = this._createMotes(moteCount);
  }

  _createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i += 1) {
      const bright = Math.random() > 0.78;
      stars.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.height * 0.56),
        radius: bright ? 1.8 + Math.random() * 1.4 : 0.7 + Math.random() * 1.1,
        baseAlpha: bright ? 0.65 + Math.random() * 0.35 : 0.25 + Math.random() * 0.45,
        speed: 0.8 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
        drift: 2 + Math.random() * 6,
        hue: Math.random() > 0.65 ? 195 : Math.random() > 0.5 ? 215 : 48,
        bright,
      });
    }
    return stars;
  }

  _createMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i += 1) {
      motes.push({
        x: Math.random() * this.width,
        y: this.height * (0.58 + Math.random() * 0.4),
        radius: 1.2 + Math.random() * 2.4,
        speedX: (Math.random() - 0.5) * 14,
        speedY: -4 - Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() > 0.5 ? 175 : 192,
      });
    }
    return motes;
  }

  update(dt) {
    this.time += dt;
    for (const m of this.motes) {
      m.x += m.speedX * dt + Math.sin(this.time * 0.8 + m.phase) * 6 * dt;
      m.y += m.speedY * dt;
      if (m.y < this.height * 0.55) {
        m.y = this.height + 10;
        m.x = Math.random() * this.width;
      }
      if (m.x < -10) m.x = this.width + 10;
      if (m.x > this.width + 10) m.x = -10;
    }
  }

  draw(ctx, glowEnabled = true) {
    this._drawSky(ctx);
    this._drawMoonlight(ctx, glowEnabled);
    this._drawStars(ctx, glowEnabled);
    this._drawDistantIslands(ctx);
    this._drawHorizonMist(ctx);
    this._drawOceanWaves(ctx, glowEnabled);
    this._drawGlowingWater(ctx, glowEnabled);
    this._drawCoveRocks(ctx);
    this._drawBioluminescentMotes(ctx, glowEnabled);
  }

  _drawSky(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, this.height * 0.62);
    sky.addColorStop(0, "#030712");
    sky.addColorStop(0.5, "#081730");
    sky.addColorStop(1, "#123456");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  _drawMoonlight(ctx, glowEnabled) {
    const mx = this.width * 0.5;
    const my = this.height * 0.34;

    if (glowEnabled) {
      const outerHalo = ctx.createRadialGradient(mx, my, 18, mx, my, 270);
      outerHalo.addColorStop(0, "rgba(186, 230, 253, 0.35)");
      outerHalo.addColorStop(0.32, "rgba(56, 189, 248, 0.14)");
      outerHalo.addColorStop(1, "rgba(8, 23, 48, 0)");
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(mx, my, 270, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "rgba(240, 249, 255, 0.96)";
    ctx.beginPath();
    ctx.arc(mx, my, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawStars(ctx, glowEnabled) {
    for (const s of this.stars) {
      const twinkle = 0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase);
      const alpha = s.baseAlpha * (0.45 + 0.55 * twinkle);
      const x = (s.x + Math.sin(this.time * 0.12 + s.phase) * s.drift + this.width) % this.width;
      const y = s.y;

      if (glowEnabled && s.bright) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, s.radius * 5);
        g.addColorStop(0, `hsla(${s.hue}, 95%, 88%, ${alpha})`);
        g.addColorStop(0.4, `hsla(${s.hue}, 90%, 72%, ${alpha * 0.35})`);
        g.addColorStop(1, `hsla(${s.hue}, 90%, 72%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, s.radius * 5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = `hsla(${s.hue}, 100%, 94%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawDistantIslands(ctx) {
    const horizonY = this.height * 0.54;

    // Far pale island silhouettes
    ctx.fillStyle = "#0d2642";
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 8);
    ctx.lineTo(130, horizonY - 26);
    ctx.quadraticCurveTo(210, horizonY - 46, 300, horizonY - 8);
    ctx.lineTo(390, horizonY + 8);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(590, horizonY + 8);
    ctx.quadraticCurveTo(680, horizonY - 52, 770, horizonY - 18);
    ctx.quadraticCurveTo(855, horizonY - 38, this.width, horizonY - 6);
    ctx.lineTo(this.width, horizonY + 12);
    ctx.closePath();
    ctx.fill();

    // Closer misty isle near left-center
    ctx.fillStyle = "#091c33";
    ctx.beginPath();
    ctx.moveTo(190, horizonY + 14);
    ctx.quadraticCurveTo(285, horizonY - 28, 375, horizonY + 14);
    ctx.closePath();
    ctx.fill();
  }

  _drawHorizonMist(ctx) {
    const horizonY = this.height * 0.54;
    const drift = Math.sin(this.time * 0.3) * 18;
    const mist = ctx.createLinearGradient(0, horizonY - 26, 0, horizonY + 26);
    mist.addColorStop(0, "rgba(125, 211, 252, 0)");
    mist.addColorStop(0.5, "rgba(125, 211, 252, 0.14)");
    mist.addColorStop(1, "rgba(14, 116, 144, 0)");
    ctx.fillStyle = mist;
    ctx.fillRect(drift - 24, horizonY - 26, this.width + 48, 52);
  }

  _drawOceanWaves(ctx, glowEnabled) {
    const horizonY = this.height * 0.54;

    const sea = ctx.createLinearGradient(0, horizonY, 0, this.height);
    sea.addColorStop(0, "#0b3d63");
    sea.addColorStop(0.45, "#062b47");
    sea.addColorStop(1, "#031526");
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizonY, this.width, this.height - horizonY);

    // Moonlight shimmer path on water
    const shimmerCenter = this.width * 0.5;
    for (let i = 0; i < 14; i += 1) {
      const y = horizonY + 8 + i * 16;
      const w = 40 + i * 15 + Math.sin(this.time * 2.1 + i * 0.85) * 16;
      const alpha = Math.max(0.03, 0.24 - i * 0.015);
      ctx.fillStyle = `rgba(186, 230, 253, ${alpha})`;
      ctx.fillRect(shimmerCenter - w / 2, y, w, 2.5);
    }

    const layers = [
      { y: horizonY + 18, amp: 7, freq: 0.012, speed: 0.9, color: "rgba(14, 116, 144, 0.42)", foam: "rgba(165, 243, 252, 0.25)" },
      { y: horizonY + 58, amp: 11, freq: 0.0095, speed: -1.25, color: "rgba(8, 82, 118, 0.55)", foam: "rgba(125, 211, 252, 0.22)" },
      { y: horizonY + 108, amp: 14, freq: 0.0078, speed: 1.55, color: "rgba(6, 56, 88, 0.72)", foam: "rgba(103, 232, 249, 0.28)" },
      { y: horizonY + 166, amp: 16, freq: 0.0062, speed: -1.85, color: "rgba(4, 30, 52, 0.9)", foam: "rgba(45, 212, 191, 0.24)" },
    ];

    for (const layer of layers) {
      ctx.beginPath();
      ctx.moveTo(0, this.height);
      for (let x = 0; x <= this.width; x += 24) {
        const waveY =
          layer.y +
          Math.sin(x * layer.freq + this.time * layer.speed) * layer.amp +
          Math.cos(x * layer.freq * 1.8 - this.time * layer.speed * 0.6) * (layer.amp * 0.35);
        ctx.lineTo(x, waveY);
      }
      ctx.lineTo(this.width, this.height);
      ctx.closePath();
      ctx.fillStyle = layer.color;
      ctx.fill();

      if (glowEnabled) {
        ctx.beginPath();
        for (let x = 0; x <= this.width; x += 24) {
          const waveY =
            layer.y +
            Math.sin(x * layer.freq + this.time * layer.speed) * layer.amp +
            Math.cos(x * layer.freq * 1.8 - this.time * layer.speed * 0.6) * (layer.amp * 0.35);
          if (x === 0) ctx.moveTo(x, waveY);
          else ctx.lineTo(x, waveY);
        }
        ctx.strokeStyle = layer.foam;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
  }

  _drawGlowingWater(ctx, glowEnabled) {
    if (!glowEnabled) return;

    const pulse = 0.5 + 0.5 * Math.sin(this.time * 1.4);
    const pool = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.84,
      20,
      this.width * 0.5,
      this.height * 0.84,
      360
    );
    pool.addColorStop(0, `rgba(45, 212, 191, ${0.18 + pulse * 0.1})`);
    pool.addColorStop(0.5, `rgba(56, 189, 248, ${0.08 + pulse * 0.05})`);
    pool.addColorStop(1, "rgba(3, 21, 38, 0)");
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(this.width * 0.5, this.height * 0.84, 360, 110, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawCoveRocks(ctx) {
    // Left sheltering cliff / rocks
    ctx.fillStyle = "#06101f";
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    ctx.lineTo(0, this.height * 0.32);
    ctx.quadraticCurveTo(45, this.height * 0.44, 88, this.height * 0.64);
    ctx.quadraticCurveTo(135, this.height * 0.72, 178, this.height * 0.86);
    ctx.quadraticCurveTo(215, this.height * 0.92, 250, this.height);
    ctx.closePath();
    ctx.fill();

    // Right sheltering cliff / rocks
    ctx.beginPath();
    ctx.moveTo(this.width, this.height);
    ctx.lineTo(this.width, this.height * 0.36);
    ctx.quadraticCurveTo(this.width - 52, this.height * 0.48, this.width - 96, this.height * 0.66);
    ctx.quadraticCurveTo(this.width - 148, this.height * 0.76, this.width - 196, this.height * 0.88);
    ctx.quadraticCurveTo(this.width - 235, this.height * 0.94, this.width - 270, this.height);
    ctx.closePath();
    ctx.fill();

    // Foreground tide-pool stones
    const stones = [
      { x: 145, y: this.height - 26, rx: 46, ry: 22 },
      { x: 230, y: this.height - 14, rx: 34, ry: 15 },
      { x: this.width - 165, y: this.height - 22, rx: 52, ry: 20 },
      { x: this.width - 260, y: this.height - 12, rx: 30, ry: 14 },
    ];
    ctx.fillStyle = "#08182b";
    for (const st of stones) {
      ctx.beginPath();
      ctx.ellipse(st.x, st.y, st.rx, st.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawBioluminescentMotes(ctx, glowEnabled) {
    if (!glowEnabled) return;
    for (const m of this.motes) {
      const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(this.time * 2.4 + m.phase));
      ctx.fillStyle = `hsla(${m.hue}, 95%, 72%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---------------------------------------------------------------------------
// 5. Renderer
// ---------------------------------------------------------------------------
class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = CONFIG.CANVAS.WIDTH;
    this.height = CONFIG.CANVAS.HEIGHT;
    this.environment = new CoveEnvironment(this.width, this.height);
    this.configureResolution();
  }

  update(dt) {
    this.environment.update(dt);
  }

  configureResolution() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(state) {
    this.clear();
    this.environment.draw(this.ctx, state.settings?.glowEffects ?? true);

    if (state.phase === GamePhase.MENU) {
      return;
    }

    this.drawPlayer(state.player);

    if (state.phase === GamePhase.PAUSED) {
      this.drawOverlay("PAUSED", "Press P or Esc to resume");
    } else if (state.phase === GamePhase.GAME_OVER) {
      this.drawOverlay("GAME OVER", `Final Score: ${state.score} — Press Enter to restart`);
    }
  }

  clear() {
    this.ctx.fillStyle = CONFIG.COLORS.BACKGROUND;
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  drawGrid(step = 40) {
    const ctx = this.ctx;
    ctx.strokeStyle = CONFIG.COLORS.GRID;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = step; x < this.width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = step; y < this.height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }

    ctx.stroke();
  }

  drawPlayer(player) {
    const ctx = this.ctx;
    ctx.fillStyle = CONFIG.COLORS.PLAYER;
    ctx.strokeStyle = CONFIG.COLORS.PLAYER_OUTLINE;
    ctx.lineWidth = 2;

    ctx.fillRect(player.x, player.y, player.size, player.size);
    ctx.strokeRect(player.x, player.y, player.size, player.size);
  }

  drawOverlay(title, subtitle) {
    const ctx = this.ctx;
    ctx.fillStyle = CONFIG.COLORS.OVERLAY_BG;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = CONFIG.COLORS.TEXT_PRIMARY;
    ctx.font = "700 44px system-ui, -apple-system, sans-serif";
    ctx.fillText(title, this.width / 2, this.height / 2 - 18);

    ctx.fillStyle = CONFIG.COLORS.TEXT_MUTED;
    ctx.font = "500 18px system-ui, -apple-system, sans-serif";
    ctx.fillText(subtitle, this.width / 2, this.height / 2 + 26);
  }
}

// ---------------------------------------------------------------------------
// 6. Game Controller
// ---------------------------------------------------------------------------
class Game {
  constructor(canvas, hudElements = {}) {
    this.state = createInitialState();
    this.renderer = new Renderer(canvas);
    this.input = new InputManager();
    this.hud = hudElements;

    this._rafId = null;
    this._lastTimestamp = 0;
    this._fpsTimer = 0;
    this._fpsFrames = 0;
    this._unsubscribeInput = null;

    this._loop = this._loop.bind(this);
  }

  start() {
    this.input.attach();
    this._unsubscribeInput = this.input.onKeyPress((code) => this.handleKeyPress(code));
    this._initMenuUi();
    this.updateHud();
    this.renderer.render(this.state);

    this._lastTimestamp = performance.now();
    this._rafId = requestAnimationFrame(this._loop);
  }

  _initMenuUi() {
    this.menuOverlay = document.getElementById("menu-overlay");
    if (!this.menuOverlay) return;

    this.menuPanels = Array.from(this.menuOverlay.querySelectorAll("[data-screen]"));

    this.menuOverlay.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => this.showMenuScreen(btn.dataset.nav));
    });

    this.menuOverlay.querySelectorAll("[data-action='play']").forEach((btn) => {
      btn.addEventListener("click", () => this.startPlay());
    });

    this._renderLevelCards();
    this._bindSettings();
    this.showMenuScreen(this.state.menuScreen);
    this._syncMenuVisibility();
  }

  _renderLevelCards() {
    const container = document.getElementById("level-list");
    if (!container) return;

    container.innerHTML = "";
    for (const lvl of CONFIG.LEVELS) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "level-card";
      card.classList.toggle("is-selected", lvl.id === this.state.selectedLevel);
      card.innerHTML = `
        <span class="level-diff">Level ${lvl.id} &middot; ${lvl.difficulty}</span>
        <span class="level-name">${lvl.name}</span>
        <span class="level-desc">${lvl.desc}</span>
      `;
      card.addEventListener("click", () => {
        this.state.selectedLevel = lvl.id;
        this._renderLevelCards();
        this.updateHud();
      });
      container.appendChild(card);
    }
  }

  _bindSettings() {
    const sfx = document.getElementById("setting-sfx");
    const glow = document.getElementById("setting-glow");
    const fps = document.getElementById("setting-fps");

    if (sfx) {
      sfx.checked = this.state.settings.soundEffects;
      sfx.addEventListener("change", () => {
        this.state.settings.soundEffects = sfx.checked;
      });
    }
    if (glow) {
      glow.checked = this.state.settings.glowEffects;
      glow.addEventListener("change", () => {
        this.state.settings.glowEffects = glow.checked;
      });
    }
    if (fps) {
      fps.checked = this.state.settings.showFps;
      fps.addEventListener("change", () => {
        this.state.settings.showFps = fps.checked;
        this.updateHud();
      });
    }
  }

  showMenuScreen(screenName) {
    this.state.menuScreen = screenName;
    if (!this.menuPanels) return;

    for (const panel of this.menuPanels) {
      const active = panel.dataset.screen === screenName;
      panel.classList.toggle("is-active", active);
      panel.setAttribute("aria-hidden", String(!active));
    }
  }

  _syncMenuVisibility() {
    if (!this.menuOverlay) return;
    this.menuOverlay.classList.toggle("is-visible", this.state.phase === GamePhase.MENU);
  }

  startPlay() {
    resetState(this.state);
    this._syncMenuVisibility();
    this.updateHud();
  }

  stop() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this._unsubscribeInput) {
      this._unsubscribeInput();
      this._unsubscribeInput = null;
    }
    this.input.detach();
  }

  handleKeyPress(code) {
    if (code === "Enter") {
      if (this.state.phase === GamePhase.MENU && this.state.menuScreen === "main") {
        this.startPlay();
      } else if (this.state.phase === GamePhase.GAME_OVER) {
        this.startPlay();
      }
      return;
    }

    if (code === "Escape" && this.state.phase === GamePhase.MENU && this.state.menuScreen !== "main") {
      this.showMenuScreen("main");
      return;
    }

    if (code === "KeyP" || code === "Escape") {
      if (this.state.phase === GamePhase.PLAYING) {
        this.state.phase = GamePhase.PAUSED;
        this.updateHud();
      } else if (this.state.phase === GamePhase.PAUSED) {
        this.state.phase = GamePhase.PLAYING;
        this.updateHud();
      }
    }
  }

  _loop(timestamp) {
    const rawDt = (timestamp - this._lastTimestamp) / 1000;
    this._lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), CONFIG.LOOP.MAX_DT);

    this.updateFps(rawDt);
    this.update(dt);
    this.renderer.render(this.state);

    this._rafId = requestAnimationFrame(this._loop);
  }

  updateFps(rawDt) {
    this._fpsFrames += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.state.fps = Math.round(this._fpsFrames / this._fpsTimer);
      this._fpsFrames = 0;
      this._fpsTimer = 0;
      this.updateHud();
    }
  }

  update(dt) {
    this.state.frameCount += 1;
    this.renderer.update(dt);

    if (this.state.phase !== GamePhase.PLAYING) {
      return;
    }

    this.state.elapsedTime += dt;
    this.updatePlayer(dt);
  }

  updatePlayer(dt) {
    const player = this.state.player;
    let dx = 0;
    let dy = 0;

    if (this.input.isDown("ArrowLeft") || this.input.isDown("KeyA")) dx -= 1;
    if (this.input.isDown("ArrowRight") || this.input.isDown("KeyD")) dx += 1;
    if (this.input.isDown("ArrowUp") || this.input.isDown("KeyW")) dy -= 1;
    if (this.input.isDown("ArrowDown") || this.input.isDown("KeyS")) dy += 1;

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    player.vx = dx * player.speed;
    player.vy = dy * player.speed;

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    const maxX = CONFIG.CANVAS.WIDTH - player.size;
    const maxY = CONFIG.CANVAS.HEIGHT - player.size;
    player.x = Math.max(0, Math.min(maxX, player.x));
    player.y = Math.max(0, Math.min(maxY, player.y));
  }

  updateHud() {
    if (this.hud.level) this.hud.level.textContent = String(this.state.selectedLevel);
    if (this.hud.score) this.hud.score.textContent = String(this.state.score);
    if (this.hud.state) this.hud.state.textContent = this.state.phase;
    if (this.hud.fps) this.hud.fps.textContent = String(this.state.fps);
    if (this.hud.fpsWrap) {
      this.hud.fpsWrap.style.display = this.state.settings.showFps ? "" : "none";
    }
  }
}

// ---------------------------------------------------------------------------
// 7. Bootstrap
// ---------------------------------------------------------------------------
function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Could not find #game-canvas element.");
  }

  const hud = {
    level: document.getElementById("hud-level"),
    score: document.getElementById("hud-score"),
    state: document.getElementById("hud-state"),
    fps: document.getElementById("hud-fps"),
    fpsWrap: document.getElementById("hud-fps-wrap"),
  };

  const game = new Game(canvas, hud);
  game.start();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
