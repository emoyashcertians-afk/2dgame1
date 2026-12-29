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
// 4. Menu Backdrop (Glowing Stars + Animated Ocean)
// ---------------------------------------------------------------------------
class MenuBackdrop {
  constructor(width, height, starCount = 95) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.stars = this._createStars(starCount);
  }

  _createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i += 1) {
      const bright = Math.random() > 0.78;
      stars.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.height * 0.62),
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

  update(dt) {
    this.time += dt;
  }

  draw(ctx, glowEnabled = true) {
    this._drawSky(ctx);
    this._drawMoonGlow(ctx, glowEnabled);
    this._drawStars(ctx, glowEnabled);
    this._drawOcean(ctx);
  }

  _drawSky(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, this.height * 0.68);
    sky.addColorStop(0, "#040814");
    sky.addColorStop(0.55, "#0a1630");
    sky.addColorStop(1, "#123052");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  _drawMoonGlow(ctx, glowEnabled) {
    const mx = this.width * 0.5;
    const my = this.height * 0.54;

    if (glowEnabled) {
      const halo = ctx.createRadialGradient(mx, my, 12, mx, my, 240);
      halo.addColorStop(0, "rgba(186, 230, 253, 0.38)");
      halo.addColorStop(0.35, "rgba(56, 189, 248, 0.14)");
      halo.addColorStop(1, "rgba(10, 22, 48, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, 240, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "rgba(224, 242, 254, 0.9)";
    ctx.beginPath();
    ctx.arc(mx, my, 28, 0, Math.PI * 2);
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

  _drawOcean(ctx) {
    const horizonY = this.height * 0.58;

    const sea = ctx.createLinearGradient(0, horizonY, 0, this.height);
    sea.addColorStop(0, "#0d3b66");
    sea.addColorStop(0.45, "#08294a");
    sea.addColorStop(1, "#041224");
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizonY, this.width, this.height - horizonY);

    const shimmerCenter = this.width * 0.5;
    for (let i = 0; i < 12; i += 1) {
      const y = horizonY + 10 + i * 16;
      const w = 44 + i * 16 + Math.sin(this.time * 2.2 + i * 0.9) * 14;
      const alpha = Math.max(0.03, 0.22 - i * 0.015);
      ctx.fillStyle = `rgba(186, 230, 253, ${alpha})`;
      ctx.fillRect(shimmerCenter - w / 2, y, w, 2.5);
    }

    const layers = [
      { y: horizonY + 18, amp: 8, freq: 0.011, speed: 1.0, color: "rgba(14, 116, 144, 0.35)" },
      { y: horizonY + 56, amp: 12, freq: 0.009, speed: -1.35, color: "rgba(8, 76, 122, 0.52)" },
      { y: horizonY + 102, amp: 16, freq: 0.0075, speed: 1.7, color: "rgba(6, 48, 86, 0.72)" },
      { y: horizonY + 158, amp: 20, freq: 0.006, speed: -2.0, color: "rgba(4, 24, 48, 0.9)" },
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
    this.backdrop = new MenuBackdrop(this.width, this.height);
    this.configureResolution();
  }

  update(dt) {
    this.backdrop.update(dt);
  }

  configureResolution() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(state) {
    this.clear();

    if (state.phase === GamePhase.MENU) {
      this.backdrop.draw(this.ctx, state.settings?.glowEffects ?? true);
      return;
    }

    this.drawGrid();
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
