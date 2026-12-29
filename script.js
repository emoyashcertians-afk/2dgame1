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
    WIDTH: 34,
    HEIGHT: 46,
    SPEED: 260,
    ACCEL: 14,
    FRICTION: 12,
    HIGH_FRICTION: 28,
    HIGH_FRICTION_SPEED_MULT: 0.78,
    ZERO_ACCEL: 5.5,
    ZERO_FRICTION: 0.45,
    ZERO_SPEED_MULT: 1.18,
  },
  // Solid rock/stone hitboxes matching the sheltered cove foreground
  OBSTACLES: [
    { x: 0, y: 310, w: 92, h: 230 },     // Left lower cliff
    { x: 92, y: 430, w: 90, h: 110 },   // Left rock outcrop
    { x: 868, y: 320, w: 92, h: 220 },  // Right lower cliff
    { x: 778, y: 440, w: 90, h: 100 },  // Right rock outcrop
    { x: 104, y: 496, w: 82, h: 44 },   // Left tide-pool stone
    { x: 750, y: 500, w: 96, h: 40 },   // Right tide-pool stone
  ],
  // Fixed single-screen floating cove platforms
  PLATFORMS: [
    { x: 380, y: 448, w: 200, h: 20 },  // Center sanctuary ledge (player spawn)
    { x: 145, y: 382, w: 155, h: 18 },  // Lower-left stone ledge
    { x: 660, y: 382, w: 155, h: 18 },  // Lower-right stone ledge
    { x: 255, y: 298, w: 140, h: 16 },  // Upper-left floating slab
    { x: 565, y: 298, w: 140, h: 16 },  // Upper-right floating slab
  ],
  // Two interconnected tidepool-eddy planisphere nodes (Level 1 default)
  PLANISPHERE_NODES: [
    { id: 1, x: 245, y: 342, radius: 28, label: "I", symbol: "star" },
    { id: 2, x: 715, y: 342, radius: 28, label: "II", symbol: "moon" },
  ],
  // Level 2 advanced 3-node layout with interconnected stations & pathways
  LEVEL2_NODES: [
    { id: 1, x: 210, y: 365, radius: 26, label: "I", symbol: "star" },
    { id: 2, x: 480, y: 268, radius: 26, label: "II", symbol: "constellation" },
    { id: 3, x: 750, y: 365, radius: 26, label: "III", symbol: "moon" },
  ],
  LEVEL2_PLATFORMS: [
    { x: 390, y: 458, w: 180, h: 18 },  // Center spawn sanctuary
    { x: 120, y: 405, w: 175, h: 18 },  // West tide ledge (Node I)
    { x: 665, y: 405, w: 175, h: 18 },  // East tide ledge (Node III)
    { x: 270, y: 348, w: 110, h: 16 },  // West stepping stone
    { x: 580, y: 348, w: 110, h: 16 },  // East stepping stone
    { x: 400, y: 306, w: 160, h: 16 },  // Central upper dais (Node II)
  ],
  // Unique constellation star patterns tied to each planisphere node
  CONSTELLATIONS: {
    1: {
      name: "Tide-Star",
      stars: [
        { x: 155, y: 150 },
        { x: 220, y: 108 },
        { x: 295, y: 132 },
        { x: 245, y: 196 },
      ],
      edges: [[0, 1], [1, 2], [2, 3], [3, 0]],
    },
    2: {
      name: "Moon-Crown",
      stars: [
        { x: 665, y: 132 },
        { x: 735, y: 102 },
        { x: 805, y: 148 },
        { x: 725, y: 194 },
      ],
      edges: [[0, 1], [1, 2], [2, 3], [3, 1]],
    },
    3: {
      name: "Reef-Beacon",
      stars: [
        { x: 430, y: 82 },
        { x: 480, y: 52 },
        { x: 530, y: 82 },
        { x: 480, y: 108 },
      ],
      edges: [[0, 1], [1, 2], [2, 3], [3, 0]],
    },
  },
  // Sky portal centered high above the cove
  SKY_PORTAL: {
    x: 480,
    y: 132,
    radius: 44,
  },
  // Receding moon-tide eddy hazards (inactive on beginner-friendly Level 1)
  MOON_TIDE_EDDIES: [
    { x: 335, y: 392, baseRadius: 24, maxRadius: 48, phase: 0 },
    { x: 625, y: 392, baseRadius: 24, maxRadius: 48, phase: 2.1 },
    { x: 480, y: 368, baseRadius: 22, maxRadius: 42, phase: 4.2 },
  ],
  LEVELS: [
    { id: 1, name: "Sheltered Cove", difficulty: "Beginner", desc: "A safe, single-screen cove. Align two planisphere nodes; no timer or tide hazards.", timeLimit: null },
    { id: 2, name: "Starlit Reef", difficulty: "Normal", desc: "Sequential 3-node puzzle with receding eddies & friction switching.", timeLimit: 60 },
    { id: 3, name: "Tempest Reach", difficulty: "Hard", desc: "Zero-friction mastery across surging tides.", timeLimit: 55 },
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
  VICTORY: "VICTORY",
  FAILURE: "FAILURE",
});

function createInitialProgress() {
  return {
    unlockedLevels: new Set([1]), // Level 2+ unlock upon completing previous level
    completedLevels: new Set(),
    bestScores: {},
  };
}

function createInitialState() {
  const defaultLevel = CONFIG.LEVELS[0];
  return {
    phase: GamePhase.MENU,
    menuScreen: "main",
    selectedLevel: defaultLevel.id,
    score: 0,
    elapsedTime: 0,
    timeRemaining: defaultLevel.timeLimit,
    fps: 0,
    frameCount: 0,
    settings: { ...CONFIG.DEFAULT_SETTINGS },
    frictionMode: "normal", // "normal" | "high" | "zero"
    progress: createInitialProgress(),
    player: {
      x: (CONFIG.CANVAS.WIDTH - CONFIG.PLAYER.WIDTH) / 2,
      y: 448 - CONFIG.PLAYER.HEIGHT,
      width: CONFIG.PLAYER.WIDTH,
      height: CONFIG.PLAYER.HEIGHT,
      speed: CONFIG.PLAYER.SPEED,
      vx: 0,
      vy: 0,
      facing: 1,
      animTime: 0,
      isMoving: false,
      dashTimer: 0,
      dashCooldown: 0,
      trail: [],
    },
    obstacles: CONFIG.OBSTACLES.map((o) => ({ ...o })),
    platforms: CONFIG.PLATFORMS.map((p) => ({ ...p })),
    nodes: CONFIG.PLANISPHERE_NODES.map((n, idx) => {
      const startAngle = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      return {
        ...n,
        angle: startAngle,
        targetAngle: startAngle,
        goalAngle: 0,
        activated: false,
      };
    }),
    portal: { ...CONFIG.SKY_PORTAL, open: false, openProgress: 0, particles: [] },
    eddies: CONFIG.MOON_TIDE_EDDIES.map((e) => ({
      ...e,
      radius: e.baseRadius,
      active: defaultLevel.id > 1,
      surging: false,
      warning: false,
    })),
    eddyCooldown: 0,
    entities: [],
    effects: [],
    feedback: null, // { text, kind: "success" | "error", timer }
    nearbyTarget: null,
    mouse: { x: 0, y: 0, hoveredTarget: null },
  };
}

function resetState(state) {
  const prevLevel = state.selectedLevel ?? 1;
  const prevSettings = state.settings ? { ...state.settings } : { ...CONFIG.DEFAULT_SETTINGS };
  const prevProgress = state.progress ?? createInitialProgress();
  const levelConfig = CONFIG.LEVELS.find((l) => l.id === prevLevel) ?? CONFIG.LEVELS[0];
  const fresh = createInitialState();
  Object.assign(state, fresh);
  state.selectedLevel = prevLevel;
  state.settings = prevSettings;
  state.progress = prevProgress; // Preserve progress across all transitions
  state.timeRemaining = levelConfig.timeLimit;
  state.frictionMode = prevLevel === 1 ? "normal" : prevLevel === 2 ? "high" : "zero";
  state.eddies = CONFIG.MOON_TIDE_EDDIES.map((e) => ({
    ...e,
    radius: e.baseRadius,
    active: prevLevel > 1,
    surging: false,
    warning: false,
  }));
  state.eddyCooldown = 0;

  if (prevLevel >= 2) {
    state.platforms = CONFIG.LEVEL2_PLATFORMS.map((p) => ({ ...p }));
    state.nodes = CONFIG.LEVEL2_NODES.map((n, idx) => {
      const startAngle = idx % 2 === 0 ? Math.PI / 2 : -Math.PI / 2;
      return {
        ...n,
        angle: startAngle,
        targetAngle: startAngle,
        goalAngle: 0,
        activated: false,
      };
    });
  }

  state.phase = GamePhase.PLAYING;
  return state;
}

function normalizeAngle(rad) {
  const tau = Math.PI * 2;
  return ((rad % tau) + tau) % tau;
}

function isAngleAligned(angle, goal, epsilon = 0.05) {
  const diff = Math.abs(normalizeAngle(angle) - normalizeAngle(goal));
  return diff < epsilon || Math.PI * 2 - diff < epsilon;
}

/**
 * Axis-aligned bounding box (AABB) sprite collision check.
 */
function checkAABBCollision(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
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
// 3.5 Sound Effects (Web Audio API — zero external assets)
// ---------------------------------------------------------------------------
class SoundFX {
  constructor() {
    this.ctx = null;
  }

  _ensureContext() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, duration = 0.12, type = "sine", gainPeak = 0.08, delay = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(name, enabled = true) {
    if (!enabled) return;
    if (name === "rotate") this._tone(520, 0.08, "triangle", 0.06);
    else if (name === "align") {
      this._tone(523.25, 0.18, "sine", 0.09, 0);
      this._tone(659.25, 0.24, "sine", 0.08, 0.07);
    } else if (name === "error") this._tone(190, 0.16, "sawtooth", 0.05);
    else if (name === "dash") this._tone(420, 0.11, "sine", 0.05);
    else if (name === "portalOpen") {
      this._tone(440, 0.22, "sine", 0.08, 0);
      this._tone(554.37, 0.24, "sine", 0.08, 0.08);
      this._tone(659.25, 0.3, "sine", 0.09, 0.16);
    } else if (name === "victory") {
      this._tone(523.25, 0.22, "sine", 0.09, 0);
      this._tone(659.25, 0.24, "sine", 0.09, 0.1);
      this._tone(783.99, 0.28, "sine", 0.09, 0.2);
      this._tone(1046.5, 0.42, "sine", 0.1, 0.32);
    } else if (name === "failure") {
      this._tone(320, 0.24, "triangle", 0.07, 0);
      this._tone(240, 0.32, "triangle", 0.07, 0.14);
    }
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

    const glow = state.settings?.glowEffects ?? true;
    this.drawConstellations(state.nodes, state.portal, state.elapsedTime, glow);
    this.drawSkyPortal(state.portal, state.elapsedTime, glow, state.mouse?.hoveredTarget);
    this.drawMoonTideEddies(state.eddies, state.elapsedTime);
    this.drawPlatforms(state.platforms);
    this.drawPlanisphereNodes(state.nodes, state.elapsedTime, glow, state.mouse?.hoveredTarget);
    this.drawEffects(state.effects);
    this.drawPlayer(state.player, glow);
    this.drawInteractionPrompt(state.nearbyTarget, state.elapsedTime);
    this.drawFeedbackToast(state.feedback);
    if (state.phase === GamePhase.PLAYING) {
      this.drawFrictionBadge(state);
      if (state.selectedLevel === 1) {
        this.drawTutorialBanner(state);
      }
    }
  }

  drawFrictionBadge(state) {
    const ctx = this.ctx;
    const mode = state.frictionMode ?? "normal";
    const styles = {
      normal: { label: "NORMAL GRIP [F]", bg: "rgba(8, 47, 73, 0.78)", border: "#38bdf8", text: "#bae6fd" },
      high: { label: "HIGH FRICTION [F]", bg: "rgba(120, 53, 15, 0.82)", border: "#fbbf24", text: "#fef3c7" },
      zero: { label: "ZERO FRICTION [F]", bg: "rgba(14, 116, 144, 0.85)", border: "#67e8f9", text: "#ecfeff" },
    };
    const st = styles[mode] ?? styles.normal;

    ctx.save();
    ctx.font = "700 10.5px system-ui, sans-serif";
    const w = ctx.measureText(st.label).width + 20;
    const h = 22;
    const x = CONFIG.CANVAS.WIDTH - w - 16;
    const y = 16;

    ctx.fillStyle = st.bg;
    ctx.strokeStyle = st.border;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = st.text;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(st.label, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
  }

  drawTutorialBanner(state) {
    const ctx = this.ctx;
    const aligned = state.nodes.filter((n) => n.activated).length;
    const total = state.nodes.length;

    let step = "Step 1/4";
    let msg = "Use WASD or Arrow keys to move toward Node I.";
    if (aligned === total) {
      step = "Step 4/4";
      msg = "Sky Portal unlocked! Walk into it, press E, or click it.";
    } else if (aligned >= 1) {
      step = "Step 3/4";
      msg = "Great! Now align the other node to complete the constellations.";
    } else if (state.nearbyTarget && state.nearbyTarget.kind === "node") {
      step = "Step 2/4";
      msg = "Press Q / R (or Left / Right-Click) to rotate the star wheel.";
    }

    const fullText = `${step}: ${msg}`;
    ctx.save();
    ctx.font = "600 12.5px system-ui, -apple-system, sans-serif";
    const w = Math.min(CONFIG.CANVAS.WIDTH - 40, ctx.measureText(fullText).width + 28);
    const h = 28;
    const x = CONFIG.CANVAS.WIDTH / 2 - w / 2;
    const y = CONFIG.CANVAS.HEIGHT - 38;

    ctx.fillStyle = "rgba(8, 22, 46, 0.86)";
    ctx.strokeStyle = "rgba(94, 234, 212, 0.65)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e0f2fe";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fullText, CONFIG.CANVAS.WIDTH / 2, y + h / 2 + 0.5);
    ctx.restore();
  }

  drawMoonTideEddies(eddies, time) {
    if (!eddies || eddies.length === 0) return;
    const ctx = this.ctx;
    for (const e of eddies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      if (!e.active) {
        // Dormant / inactive calm tide-pool ring (Level 1)
        ctx.strokeStyle = "rgba(125, 211, 252, 0.16)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.ellipse(0, 0, e.radius, e.radius * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (e.surging) {
        // Active surging moon-tide hazard blocking the pathway
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, e.radius);
        g.addColorStop(0, "rgba(244, 63, 94, 0.55)");
        g.addColorStop(0.7, "rgba(190, 18, 60, 0.28)");
        g.addColorStop(1, "rgba(136, 19, 55, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, e.radius, e.radius * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(251, 113, 133, 0.9)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, e.radius, e.radius * 0.46, 0, time * 3.4, time * 3.4 + Math.PI * 1.65);
        ctx.stroke();
      } else if (e.warning) {
        // Warning indicator ring before surge
        const pulse = 0.5 + 0.5 * Math.sin(time * 10);
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.45 + pulse * 0.5})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.ellipse(0, 0, e.radius, e.radius * 0.44, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Receded calm eddy between surges
        ctx.strokeStyle = "rgba(244, 63, 94, 0.28)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, e.radius, e.radius * 0.4, 0, time * 1.2, time * 1.2 + Math.PI * 1.2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawFeedbackToast(feedback) {
    if (!feedback || feedback.timer <= 0) return;
    const ctx = this.ctx;
    const alpha = Math.min(1, feedback.timer / 0.4);
    const isOk = feedback.kind === "success";
    const text = feedback.text;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = "700 13px system-ui, -apple-system, sans-serif";
    const w = ctx.measureText(text).width + 28;
    const h = 30;
    const x = CONFIG.CANVAS.WIDTH / 2 - w / 2;
    const y = 26;

    ctx.fillStyle = isOk ? "rgba(6, 78, 59, 0.9)" : "rgba(127, 29, 29, 0.9)";
    ctx.strokeStyle = isOk ? "#5eead4" : "#fca5a5";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, CONFIG.CANVAS.WIDTH / 2, y + h / 2 + 0.5);
    ctx.restore();
  }

  drawConstellations(nodes, portal, time, glowEnabled = true) {
    if (!nodes) return;
    const ctx = this.ctx;
    const allComplete = nodes.every((n) => n.activated);

    for (const n of nodes) {
      const pattern = CONFIG.CONSTELLATIONS[n.id];
      if (!pattern) continue;
      const active = n.activated;

      // Connect matching stars with animated glowing lines
      ctx.save();
      ctx.beginPath();
      for (const [i, j] of pattern.edges) {
        const a = pattern.stars[i];
        const b = pattern.stars[j];
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      if (glowEnabled && active) {
        ctx.shadowColor = "#fde047";
        ctx.shadowBlur = 12;
      }
      ctx.strokeStyle = active
        ? "rgba(253, 224, 71, 0.85)"
        : "rgba(125, 211, 252, 0.24)";
      ctx.lineWidth = active ? 2.4 : 1.2;
      if (active) {
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -time * 24;
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Draw constellation stars
      for (let idx = 0; idx < pattern.stars.length; idx += 1) {
        const s = pattern.stars[idx];
        const pulse = 0.5 + 0.5 * Math.sin(time * 3 + n.id + idx);
        const r = active ? 4.2 + pulse * 1.4 : 2.6 + pulse * 0.6;

        if (glowEnabled && active) {
          const g = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, 15);
          g.addColorStop(0, "rgba(254, 240, 138, 0.9)");
          g.addColorStop(1, "rgba(253, 224, 71, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 15, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = active ? "#fef08a" : "rgba(186, 230, 253, 0.72)";
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // When the full celestial arrangement is complete, beam both constellations into the Sky Portal
    if (allComplete && portal) {
      ctx.save();
      if (glowEnabled) {
        ctx.shadowColor = "#bae6fd";
        ctx.shadowBlur = 14;
      }
      ctx.strokeStyle = "rgba(254, 240, 138, 0.85)";
      ctx.lineWidth = 2.6;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = -time * 36;
      for (const n of nodes) {
        const pattern = CONFIG.CONSTELLATIONS[n.id];
        if (!pattern) continue;
        const anchor = pattern.stars[1];
        ctx.beginPath();
        ctx.moveTo(anchor.x, anchor.y);
        ctx.lineTo(portal.x, portal.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  drawEffects(effects) {
    if (!effects || effects.length === 0) return;
    const ctx = this.ctx;
    for (const fx of effects) {
      ctx.save();
      ctx.strokeStyle = `rgba(${fx.color}, ${fx.alpha})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawInteractionPrompt(target, time) {
    if (!target) return;
    const ctx = this.ctx;
    const bob = Math.sin(time * 5) * 2.5;
    const px = target.x;
    const py = target.y - target.radius - 26 + bob;
    const text =
      target.kind === "portal"
        ? "[E / Click] Enter Portal"
        : `[Q/R or L/R Click] Rotate ${target.label}`;

    ctx.save();
    ctx.font = "600 12px system-ui, -apple-system, sans-serif";
    const tw = ctx.measureText(text).width;
    const bw = tw + 18;
    const bh = 24;

    ctx.fillStyle = "rgba(8, 22, 46, 0.88)";
    ctx.strokeStyle = target.kind === "portal" ? "#bae6fd" : "#5eead4";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(px - bw / 2, py - bh / 2, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f0f9ff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, px, py + 0.5);
    ctx.restore();
  }

  drawSkyPortal(portal, time, glowEnabled = true, hovered = null) {
    if (!portal) return;
    const ctx = this.ctx;
    const { x, y, radius, open } = portal;
    const p = portal.openProgress ?? (open ? 1 : 0);
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.6);
    const isHovered = hovered && hovered.kind === "portal";
    const activeRadius = radius * (0.72 + 0.28 * p);

    ctx.save();
    ctx.translate(x, y);

    if (glowEnabled) {
      const auraR = activeRadius * (1.8 + 0.8 * p);
      const aura = ctx.createRadialGradient(0, 0, activeRadius * 0.2, 0, 0, auraR);
      if (p > 0.05) {
        aura.addColorStop(0, `rgba(224, 242, 254, ${0.75 * p})`);
        aura.addColorStop(0.4, `rgba(56, 189, 248, ${0.38 * p})`);
        aura.addColorStop(0.7, `rgba(45, 212, 191, ${0.18 * p})`);
        aura.addColorStop(1, "rgba(14, 116, 144, 0)");
      } else {
        aura.addColorStop(0, `rgba(125, 211, 252, ${0.18 + pulse * 0.08})`);
        aura.addColorStop(1, "rgba(14, 116, 144, 0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inner swirling vortex
    const vortex = ctx.createRadialGradient(0, 0, 2, 0, 0, activeRadius - 4);
    if (p > 0.05) {
      vortex.addColorStop(0, `rgba(240, 249, 255, ${0.9 * p})`);
      vortex.addColorStop(0.45, `rgba(56, 189, 248, ${0.65 * p})`);
      vortex.addColorStop(1, "rgba(12, 42, 78, 0.85)");
    } else {
      vortex.addColorStop(0, "rgba(30, 58, 95, 0.5)");
      vortex.addColorStop(1, "rgba(8, 22, 46, 0.65)");
    }
    ctx.fillStyle = vortex;
    ctx.beginPath();
    ctx.arc(0, 0, activeRadius - 4, 0, Math.PI * 2);
    ctx.fill();

    // Outer rotating celestial rune ring
    ctx.save();
    ctx.rotate(time * (0.25 + p * 0.9));
    ctx.strokeStyle = isHovered ? "#fef08a" : p > 0.5 ? "#bae6fd" : "rgba(125, 211, 252, 0.65)";
    ctx.lineWidth = isHovered ? 4.5 : 2.5 + p * 1.4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, activeRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Counter-rotating inner ring when opening/open
    if (p > 0.05) {
      ctx.save();
      ctx.rotate(-time * 1.25);
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.75 * p})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, activeRadius * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Orbiting portal particles
    if (portal.particles && portal.particles.length > 0) {
      for (const pt of portal.particles) {
        const px = Math.cos(pt.angle) * pt.dist;
        const py = Math.sin(pt.angle) * pt.dist;
        ctx.fillStyle = `rgba(186, 230, 253, ${pt.alpha * p})`;
        ctx.beginPath();
        ctx.arc(px, py, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = "rgba(8, 22, 46, 0.9)";
    ctx.strokeStyle = open ? "rgba(94, 234, 212, 0.8)" : "rgba(148, 163, 184, 0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-78, radius + 12, 156, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = open ? "#99f6e4" : "#cbd5e1";
    ctx.font = "700 10px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(open ? "SKY PORTAL · OPEN" : "SKY PORTAL · LOCKED", 0, radius + 23);

    ctx.restore();
  }

  drawPlatforms(platforms) {
    if (!platforms) return;
    const ctx = this.ctx;

    for (const p of platforms) {
      // Soft under-shadow
      ctx.fillStyle = "rgba(2, 6, 23, 0.4)";
      ctx.beginPath();
      ctx.roundRect(p.x + 4, p.y + 6, p.w, p.h, 8);
      ctx.fill();

      // Main mossy stone slab
      const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      grad.addColorStop(0, "#1e3a5f");
      grad.addColorStop(1, "#0f1e33");
      ctx.fillStyle = grad;
      ctx.strokeStyle = "rgba(125, 211, 252, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 8);
      ctx.fill();
      ctx.stroke();

      // Glowing moss / tide-line highlight on top edge
      ctx.fillStyle = "rgba(94, 234, 212, 0.55)";
      ctx.fillRect(p.x + 10, p.y + 1, p.w - 20, 2.5);
    }
  }

  drawPlanisphereNodes(nodes, time, glowEnabled = true, hovered = null) {
    if (!nodes || nodes.length === 0) return;
    const ctx = this.ctx;

    // Interconnecting energy tether between the two tidepool-eddy nodes
    if (nodes.length >= 2) {
      const a = nodes[0];
      const b = nodes[1];
      const ay = a.y + Math.sin(time * 2.1 + a.id * 1.4) * 4;
      const by = b.y + Math.sin(time * 2.1 + b.id * 1.4) * 4;
      const bothActive = a.activated && b.activated;
      const anyActive = a.activated || b.activated;

      ctx.save();
      const midX = (a.x + b.x) / 2;
      const midY = (ay + by) / 2 - 22 + Math.sin(time * 1.8) * 8;
      ctx.beginPath();
      ctx.moveTo(a.x, ay);
      ctx.quadraticCurveTo(midX, midY, b.x, by);
      ctx.strokeStyle = bothActive
        ? "rgba(253, 224, 71, 0.85)"
        : anyActive
          ? "rgba(94, 234, 212, 0.65)"
          : "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = bothActive ? 3.5 : 2;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -time * 28;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    for (const n of nodes) {
      const bob = Math.sin(time * 2.1 + n.id * 1.4) * 4;
      const ny = n.y + bob;
      const r = n.radius;
      const active = n.activated;
      const isHovered = hovered && hovered.kind === "node" && hovered.id === n.id;

      ctx.save();
      ctx.translate(n.x, ny);

      // Tidepool eddy swirl beneath the node
      ctx.strokeStyle = active ? "rgba(253, 224, 71, 0.35)" : "rgba(45, 212, 191, 0.28)";
      ctx.lineWidth = 1.6;
      for (let ring = 0; ring < 2; ring += 1) {
        const er = r + 10 + ring * 9;
        ctx.beginPath();
        ctx.ellipse(0, r * 0.65, er, er * 0.28, 0, time * 1.4 + ring, time * 1.4 + ring + Math.PI * 1.4);
        ctx.stroke();
      }

      // Outer glow aura
      if (glowEnabled) {
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 2.1);
        g.addColorStop(0, active ? "rgba(253, 224, 71, 0.65)" : "rgba(103, 232, 249, 0.5)");
        g.addColorStop(0.5, active ? "rgba(250, 204, 21, 0.18)" : "rgba(14, 116, 144, 0.16)");
        g.addColorStop(1, "rgba(14, 116, 144, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rotating mechanical gear ring (driven by player rotation angle)
      ctx.save();
      ctx.rotate(n.angle);
      ctx.strokeStyle = active ? "#fde047" : isHovered ? "#ffffff" : "#7dd3fc";
      ctx.lineWidth = isHovered ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
      ctx.stroke();

      for (let t = 0; t < 12; t += 1) {
        const ang = (t / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (r + 3), Math.sin(ang) * (r + 3));
        ctx.lineTo(Math.cos(ang) * (r + 9), Math.sin(ang) * (r + 9));
        ctx.stroke();
      }

      // Alignment notch marker at the top (0 rad goal aligns with top marker)
      ctx.fillStyle = active ? "#fef08a" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(0, -(r + 11), 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Four distinct celestial symbols arranged around the rotating wheel
      const ringSymbols = ["star", "moon", "constellation", "comet"];
      for (let i = 0; i < ringSymbols.length; i += 1) {
        const ang = (i * Math.PI) / 2 - Math.PI / 2;
        const sx = Math.cos(ang) * (r - 1);
        const sy = Math.sin(ang) * (r - 1);
        const isGoal = i === 0;
        const symColor = isGoal
          ? (active ? "#fef08a" : "#7dd3fc")
          : "rgba(226, 232, 240, 0.85)";
        this.drawCelestialSymbol(ctx, ringSymbols[i], sx, sy, 6.2, symColor, glowEnabled && isGoal);
      }
      ctx.restore();

      // Subtle identifier badge below the wheel
      ctx.fillStyle = "rgba(8, 22, 46, 0.78)";
      ctx.beginPath();
      ctx.roundRect(-28, r + 16, 56, 16, 6);
      ctx.fill();
      ctx.fillStyle = active ? "#fef08a" : "#bae6fd";
      ctx.font = "700 9.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(active ? `${n.label} LOCKED` : `NODE ${n.label}`, 0, r + 24.5);

      // Fixed top target notch so the player can clearly see alignment
      ctx.fillStyle = active ? "#fde047" : "rgba(255, 255, 255, 0.7)";
      ctx.beginPath();
      ctx.moveTo(0, -(r + 15));
      ctx.lineTo(-4, -(r + 22));
      ctx.lineTo(4, -(r + 22));
      ctx.closePath();
      ctx.fill();

      // Circular star-wheel mask backdrop
      ctx.fillStyle = active ? "#1e293b" : "#0b223d";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Counter-rotating inner astrolabe ring
      ctx.save();
      ctx.rotate(-time * 0.55 * (n.id === 1 ? 1 : -1));
      ctx.strokeStyle = active ? "rgba(254, 240, 138, 0.75)" : "rgba(125, 211, 252, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Distinct celestial symbol inside each star-wheel mask
      ctx.fillStyle = active ? "#fef08a" : "#bae6fd";
      if (n.symbol === "star") {
        // 4-point guiding star
        ctx.beginPath();
        for (let i = 0; i < 8; i += 1) {
          const rad = i % 2 === 0 ? r * 0.46 : r * 0.16;
          const a = (i / 8) * Math.PI * 2 - Math.PI / 2 + time * 0.2;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        // Crescent moon
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = active ? "#1e293b" : "#0b223d";
        ctx.beginPath();
        ctx.arc(r * 0.16, -r * 0.08, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing center core
      const core = ctx.createRadialGradient(0, 0, 1, 0, 0, 7);
      core.addColorStop(0, "#ffffff");
      core.addColorStop(1, active ? "rgba(253, 224, 71, 0)" : "rgba(56, 189, 248, 0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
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

  drawCelestialSymbol(ctx, type, x, y, size, color, glow = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;

    if (glow) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
    }

    if (type === "star") {
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const rad = i % 2 === 0 ? size : size * 0.35;
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else if (type === "moon") {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#0b223d";
      ctx.beginPath();
      ctx.arc(size * 0.35, -size * 0.15, size * 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === "constellation") {
      const pts = [
        { px: -size * 0.7, py: size * 0.45 },
        { px: 0, py: -size * 0.65 },
        { px: size * 0.7, py: size * 0.35 },
      ];
      ctx.beginPath();
      ctx.moveTo(pts[0].px, pts[0].py);
      ctx.lineTo(pts[1].px, pts[1].py);
      ctx.lineTo(pts[2].px, pts[2].py);
      ctx.stroke();
      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(p.px, p.py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Comet / nova diamond with tail
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.75);
      ctx.lineTo(size * 0.5, 0);
      ctx.lineTo(0, size * 0.75);
      ctx.lineTo(-size * 0.5, 0);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  drawPlayer(player, glowEnabled = true) {
    const ctx = this.ctx;

    // Draw fading sparkle trail behind the walking explorer
    if (glowEnabled && player.trail.length > 0) {
      for (const p of player.trail) {
        ctx.fillStyle = `rgba(125, 211, 252, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const cx = player.x + player.width / 2;
    const baseY = player.y + player.height;
    const t = player.animTime;

    // Subtle idle breathing vs. rhythmic walking bob
    const bob = player.isMoving ? Math.abs(Math.sin(t * 10)) * 4.5 : Math.sin(t * 2.6) * 2.2;
    const legSwing = player.isMoving ? Math.sin(t * 10) * 6 : 0;
    const lean = player.isMoving ? 0.08 : 0;
    const cloakSway = player.isMoving ? Math.sin(t * 10) * 4 : Math.sin(t * 2.2) * 1.8;

    ctx.save();
    ctx.translate(cx, baseY - bob);
    ctx.scale(player.facing, 1);
    ctx.rotate(lean);

    // Soft ground shadow
    ctx.fillStyle = "rgba(2, 6, 23, 0.42)";
    ctx.beginPath();
    ctx.ellipse(0, bob - 2, 16, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots / Legs (animated while walking)
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.roundRect(-8 + legSwing, -10, 7, 10, 3);
    ctx.roundRect(2 - legSwing, -10, 7, 10, 3);
    ctx.fill();

    // Flowing explorer cloak
    ctx.fillStyle = "#0f766e";
    ctx.strokeStyle = "#5eead4";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, -28);
    ctx.lineTo(10, -28);
    ctx.quadraticCurveTo(15, -16, 13 + cloakSway * 0.4, -7);
    ctx.lineTo(-15 - cloakSway, -6);
    ctx.quadraticCurveTo(-14, -17, -10, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden belt sash
    ctx.fillStyle = "#facc15";
    ctx.fillRect(-10, -17, 20, 3);

    // Head & glowing eyes
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(1, -33, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(4, -33.5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Mystic explorer hood / hat
    ctx.fillStyle = "#1e3a8a";
    ctx.strokeStyle = "#93c5fd";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-11, -34);
    ctx.quadraticCurveTo(0, -49, 12, -34);
    ctx.quadraticCurveTo(1, -37, -11, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wooden staff with glowing arcane orb
    ctx.strokeStyle = "#a16207";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(12, -6);
    ctx.lineTo(15, -36);
    ctx.stroke();

    const orbX = 15;
    const orbY = -39 + Math.sin(t * 4) * 1.6;
    if (glowEnabled) {
      const orbGlow = ctx.createRadialGradient(orbX, orbY, 1, orbX, orbY, 18);
      orbGlow.addColorStop(0, "rgba(186, 230, 253, 0.95)");
      orbGlow.addColorStop(0.45, "rgba(56, 189, 248, 0.45)");
      orbGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = orbGlow;
      ctx.beginPath();
      ctx.arc(orbX, orbY, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.arc(orbX, orbY, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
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
    this.sfx = new SoundFX();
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
    this._bindMouse();
    this._initMenuUi();
    this.updateHud();
    this.renderer.render(this.state);

    this._lastTimestamp = performance.now();
    this._rafId = requestAnimationFrame(this._loop);
  }

  _bindMouse() {
    const canvas = this.renderer.canvas;
    const toLogical = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * CONFIG.CANVAS.WIDTH,
        y: ((e.clientY - rect.top) / rect.height) * CONFIG.CANVAS.HEIGHT,
      };
    };

    canvas.addEventListener("mousemove", (e) => {
      const pt = toLogical(e);
      this.state.mouse.x = pt.x;
      this.state.mouse.y = pt.y;
      if (this.state.phase !== GamePhase.PLAYING) {
        this.state.mouse.hoveredTarget = null;
        canvas.style.cursor = "default";
        return;
      }
      const target = this._findTargetAt(pt.x, pt.y);
      this.state.mouse.hoveredTarget = target;
      canvas.style.cursor = target ? "pointer" : "default";
    });

    canvas.addEventListener("click", (e) => {
      if (this.state.phase !== GamePhase.PLAYING) return;
      const pt = toLogical(e);
      const target = this._findTargetAt(pt.x, pt.y);
      if (target) {
        this.interactWithTarget(target, 1); // Left-click rotates clockwise
      }
    });

    canvas.addEventListener("contextmenu", (e) => {
      if (this.state.phase !== GamePhase.PLAYING) return;
      const pt = toLogical(e);
      const target = this._findTargetAt(pt.x, pt.y);
      if (target && target.kind === "node") {
        e.preventDefault();
        this.interactWithTarget(target, -1); // Right-click rotates anticlockwise
      }
    });

    canvas.addEventListener("wheel", (e) => {
      if (this.state.phase !== GamePhase.PLAYING) return;
      const pt = toLogical(e);
      const target = this._findTargetAt(pt.x, pt.y);
      if (target && target.kind === "node") {
        e.preventDefault();
        this.interactWithTarget(target, e.deltaY > 0 ? 1 : -1);
      }
    }, { passive: false });
  }

  _findTargetAt(x, y) {
    for (const node of this.state.nodes) {
      if (!node.activated && Math.hypot(x - node.x, y - node.y) <= node.radius + 14) {
        return { kind: "node", id: node.id, x: node.x, y: node.y, radius: node.radius, label: node.label, node };
      }
    }
    if (this.state.portal.open && Math.hypot(x - this.state.portal.x, y - this.state.portal.y) <= this.state.portal.radius + 10) {
      return { kind: "portal", x: this.state.portal.x, y: this.state.portal.y, radius: this.state.portal.radius };
    }
    return null;
  }

  _initMenuUi() {
    this.menuOverlay = document.getElementById("menu-overlay");
    this.stateOverlay = document.getElementById("state-overlay");
    if (!this.menuOverlay) return;

    this.menuPanels = Array.from(this.menuOverlay.querySelectorAll("[data-screen]"));
    this.statePanels = this.stateOverlay
      ? Array.from(this.stateOverlay.querySelectorAll("[data-state-panel]"))
      : [];

    this.menuOverlay.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => this.showMenuScreen(btn.dataset.nav));
    });

    this.menuOverlay.querySelectorAll("[data-action='play']").forEach((btn) => {
      btn.addEventListener("click", () => this.startPlay());
    });

    if (this.stateOverlay) {
      this.stateOverlay.querySelectorAll("[data-state-action]").forEach((btn) => {
        btn.addEventListener("click", () => this.handleStateAction(btn.dataset.stateAction));
      });
    }

    this._renderLevelCards();
    this._bindSettings();
    this._bindRoomSwitchButton();
    this.showMenuScreen(this.state.menuScreen);
    this._syncOverlays();
  }

  _bindRoomSwitchButton() {
    this.roomSwitchBtn = document.getElementById("btn-room-switch");
    if (!this.roomSwitchBtn) return;
    this.roomSwitchBtn.addEventListener("click", () => {
      if (this.state.phase !== GamePhase.PLAYING) return;
      const next = this.state.frictionMode === "zero" ? "high" : "zero";
      this.setFrictionMode(next);
    });
  }

  setFrictionMode(mode) {
    this.state.frictionMode = mode;
    const msg =
      mode === "zero"
        ? "Zero-Friction Room: Sliding!"
        : mode === "high"
          ? "High-Friction Room: Heavy Grip"
          : "Normal Grip";
    this.showFeedback(msg, "success", 1.2);
    this._syncRoomSwitchButton();
  }

  _syncRoomSwitchButton() {
    if (!this.roomSwitchBtn) return;
    const playing = this.state.phase === GamePhase.PLAYING;
    this.roomSwitchBtn.hidden = !playing;
    const isZero = this.state.frictionMode === "zero";
    this.roomSwitchBtn.classList.toggle("is-zero", isZero);
    this.roomSwitchBtn.textContent = isZero
      ? "Switch to High Friction [F]"
      : "Switch to Zero Friction [F]";
  }

  handleStateAction(action) {
    if (action === "resume") {
      this.transitionTo(GamePhase.PLAYING);
    } else if (action === "restart") {
      this.startPlay();
    } else if (action === "next") {
      const nextId = Math.min(CONFIG.LEVELS.length, this.state.selectedLevel + 1);
      this.state.selectedLevel = nextId;
      this.startPlay();
    } else if (action === "menu") {
      this.transitionTo(GamePhase.MENU);
      this._renderLevelCards();
      this.showMenuScreen("main");
    }
  }

  transitionTo(phase) {
    this.state.phase = phase;
    this._syncOverlays();
    this._syncRoomSwitchButton();
    this.updateHud();
  }

  _renderLevelCards() {
    const container = document.getElementById("level-list");
    if (!container) return;

    container.innerHTML = "";
    for (const lvl of CONFIG.LEVELS) {
      const card = document.createElement("button");
      card.type = "button";
      const unlocked = this.state.progress.unlockedLevels.has(lvl.id);
      const completed = this.state.progress.completedLevels.has(lvl.id);
      const best = this.state.progress.bestScores[lvl.id];
      card.className = "level-card";
      card.disabled = !unlocked;
      card.classList.toggle("is-selected", lvl.id === this.state.selectedLevel);
      card.classList.toggle("is-complete", completed);
      card.style.opacity = unlocked ? "1" : "0.48";
      card.style.cursor = unlocked ? "pointer" : "not-allowed";
      card.innerHTML = `
        <span class="level-diff">Level ${lvl.id} &middot; ${lvl.difficulty}${completed ? " &middot; Cleared" : unlocked ? "" : " &middot; Locked"}</span>
        <span class="level-name">${lvl.name}</span>
        <span class="level-desc">${!unlocked ? `Complete Level ${lvl.id - 1} to unlock.` : best ? `Best: ${best}` : lvl.desc}</span>
      `;
      if (unlocked) {
        card.addEventListener("click", () => {
          this.state.selectedLevel = lvl.id;
          this._renderLevelCards();
          this.updateHud();
        });
      }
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

  _syncOverlays() {
    if (this.menuOverlay) {
      this.menuOverlay.classList.toggle("is-visible", this.state.phase === GamePhase.MENU);
    }
    if (this.stateOverlay) {
      const showState =
        this.state.phase === GamePhase.PAUSED ||
        this.state.phase === GamePhase.VICTORY ||
        this.state.phase === GamePhase.FAILURE;
      this.stateOverlay.classList.toggle("is-visible", showState);
      for (const panel of this.statePanels) {
        const active = panel.dataset.statePanel === this.state.phase;
        panel.classList.toggle("is-active", active);
        panel.setAttribute("aria-hidden", String(!active));
      }
    }
  }

  startPlay() {
    resetState(this.state);
    this._syncOverlays();
    this._syncRoomSwitchButton();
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
      } else if (this.state.phase === GamePhase.VICTORY || this.state.phase === GamePhase.FAILURE) {
        this.startPlay();
      }
      return;
    }

    if (code === "Escape" && this.state.phase === GamePhase.MENU && this.state.menuScreen !== "main") {
      this.showMenuScreen("main");
      return;
    }

    if (code === "KeyE" || code === "KeyR" || code === "Space") {
      if (this.state.phase === GamePhase.PLAYING && this.state.nearbyTarget) {
        this.interactWithTarget(this.state.nearbyTarget, 1); // Clockwise
      }
      return;
    }

    if (code === "KeyQ") {
      if (this.state.phase === GamePhase.PLAYING && this.state.nearbyTarget && this.state.nearbyTarget.kind === "node") {
        this.interactWithTarget(this.state.nearbyTarget, -1); // Anticlockwise
      }
      return;
    }

    if (code === "KeyF" && this.state.phase === GamePhase.PLAYING) {
      const next = this.state.frictionMode === "zero" ? "high" : "zero";
      this.setFrictionMode(next);
      return;
    }

    if (code === "Digit1" && this.state.phase === GamePhase.PLAYING) {
      this.setFrictionMode("high");
      return;
    }

    if (code === "Digit2" && this.state.phase === GamePhase.PLAYING) {
      this.setFrictionMode("zero");
      return;
    }

    if (code === "ShiftLeft" || code === "ShiftRight") {
      if (this.state.phase === GamePhase.PLAYING) {
        this.triggerDash();
      }
      return;
    }

    if (code === "KeyP" || code === "Escape") {
      if (this.state.phase === GamePhase.PLAYING) {
        this.transitionTo(GamePhase.PAUSED);
      } else if (this.state.phase === GamePhase.PAUSED) {
        this.transitionTo(GamePhase.PLAYING);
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
    if (this.state.timeRemaining !== null) {
      this.state.timeRemaining = Math.max(0, this.state.timeRemaining - dt);
    }
    this.updatePlayer(dt);
    this.updateEddies(dt);
    this.updateEffects(dt);
    this.checkObjectives();
    this.updateHud();

    if (this.state.timeRemaining !== null && this.state.timeRemaining <= 0) {
      this.sfx.play("failure", this.state.settings.soundEffects);
      this.transitionTo(GamePhase.FAILURE);
    }
  }

  updateEddies(dt) {
    if (this.state.eddyCooldown > 0) {
      this.state.eddyCooldown = Math.max(0, this.state.eddyCooldown - dt);
    }
    const p = this.state.player;
    const pcx = p.x + p.width / 2;
    const pcy = p.y + p.height - 6;

    for (const e of this.state.eddies) {
      if (!e.active) continue;
      // 0..1 wave cycle: receded -> warning -> surging -> receding
      const wave = 0.5 + 0.5 * Math.sin(this.state.elapsedTime * 0.9 + e.phase);
      e.warning = wave > 0.48 && wave <= 0.68;
      e.surging = wave > 0.68;
      e.radius = e.baseRadius + (e.maxRadius - e.baseRadius) * wave;

      if (e.surging && this.state.eddyCooldown <= 0) {
        const dx = (pcx - e.x) / e.radius;
        const dy = (pcy - e.y) / (e.radius * 0.48);
        if (dx * dx + dy * dy < 1) {
          // Gently push explorer away & apply minor time penalty
          const len = Math.hypot(pcx - e.x, pcy - e.y) || 1;
          p.vx = ((pcx - e.x) / len) * 260;
          p.vy = ((pcy - e.y) / len) * 220;
          if (this.state.timeRemaining !== null) {
            this.state.timeRemaining = Math.max(0, this.state.timeRemaining - 3);
          }
          this.state.eddyCooldown = 1.2;
          this.spawnRipple(e.x, e.y, "244, 63, 94");
          this.sfx.play("error", this.state.settings.soundEffects);
          this.showFeedback("Moon-Tide Eddy! -3s", "error", 1.3);
        }
      }
    }
  }

  spawnRipple(x, y, color = "103, 232, 249") {
    this.state.effects.push({ x, y, radius: 12, alpha: 0.95, color });
  }

  showFeedback(text, kind = "success", duration = 1.6) {
    this.state.feedback = { text, kind, timer: duration };
  }

  validateConstellationAlignment() {
    let alignedCount = 0;
    for (const node of this.state.nodes) {
      const aligned = isAngleAligned(node.targetAngle, node.goalAngle);
      node.activated = aligned;
      if (aligned) alignedCount += 1;
    }
    const complete = alignedCount === this.state.nodes.length;
    this.state.portal.open = complete;
    return complete;
  }

  updateEffects(dt) {
    if (this.state.feedback) {
      this.state.feedback.timer -= dt;
      if (this.state.feedback.timer <= 0) this.state.feedback = null;
    }

    for (const node of this.state.nodes) {
      const alpha = 1 - Math.exp(-12 * dt);
      node.angle += (node.targetAngle - node.angle) * alpha;
    }

    // Animate sky portal opening & swirling particles
    const portal = this.state.portal;
    const targetOpen = portal.open ? 1 : 0;
    portal.openProgress += (targetOpen - portal.openProgress) * (1 - Math.exp(-4.5 * dt));

    if (portal.open && portal.particles.length < 22 && Math.random() < 0.5) {
      portal.particles.push({
        angle: Math.random() * Math.PI * 2,
        dist: portal.radius + 14 + Math.random() * 22,
        speed: 1.8 + Math.random() * 1.4,
        size: 1.5 + Math.random() * 2,
        alpha: 0.85,
      });
    }
    for (let i = portal.particles.length - 1; i >= 0; i -= 1) {
      const pt = portal.particles[i];
      pt.angle += pt.speed * dt;
      pt.dist -= dt * 22;
      pt.alpha -= dt * 0.45;
      if (pt.dist < 4 || pt.alpha <= 0) portal.particles.splice(i, 1);
    }

    for (let i = this.state.effects.length - 1; i >= 0; i -= 1) {
      const fx = this.state.effects[i];
      fx.radius += dt * 95;
      fx.alpha -= dt * 1.9;
      if (fx.alpha <= 0) this.state.effects.splice(i, 1);
    }
  }

  interactWithTarget(target, direction = 1) {
    if (target.kind === "node" && target.node) {
      const node = target.node;

      // On Level 2+, enforce sequential node activation (I -> II -> III)
      if (this.state.selectedLevel >= 2 && !node.activated) {
        const nextRequired = this.state.nodes.find((n) => !n.activated);
        if (nextRequired && nextRequired.id !== node.id) {
          this.spawnRipple(node.x, node.y, "248, 113, 113");
          this.showFeedback(`Complete Node ${nextRequired.label} first!`, "error", 1.5);
          return;
        }
      }

      const wasAligned = node.activated;
      node.targetAngle += direction * (Math.PI / 2);

      const allComplete = this.validateConstellationAlignment();

      if (node.activated && !wasAligned) {
        this.state.score += 100;
        this.spawnRipple(node.x, node.y, "253, 224, 71");
        if (allComplete) {
          this.spawnRipple(this.state.portal.x, this.state.portal.y, "186, 230, 253");
          this.sfx.play("portalOpen", this.state.settings.soundEffects);
          this.showFeedback("Constellations Complete — Sky Portal Open!", "success", 2.2);
        } else {
          this.sfx.play("align", this.state.settings.soundEffects);
          this.showFeedback(`Node ${node.label} Aligned!`, "success");
        }
      } else {
        this.spawnRipple(node.x, node.y, "248, 113, 113");
        this.sfx.play("rotate", this.state.settings.soundEffects);
        this.showFeedback(`Node ${node.label} Misaligned — Keep Rotating`, "error", 1.2);
      }
      this.updateHud();
    } else if (target.kind === "portal") {
      if (this.validateConstellationAlignment()) {
        this._triggerVictory();
      } else {
        this.spawnRipple(this.state.portal.x, this.state.portal.y, "248, 113, 113");
        this.showFeedback("Portal Locked — Align All Nodes First", "error", 1.8);
      }
    }
  }

  _triggerVictory() {
    const lvl = this.state.selectedLevel;
    this.state.score += Math.round(this.state.timeRemaining * 10);
    this.state.progress.completedLevels.add(lvl);
    this.state.progress.unlockedLevels.add(Math.min(CONFIG.LEVELS.length, lvl + 1));
    const prevBest = this.state.progress.bestScores[lvl] ?? 0;
    if (this.state.score > prevBest) {
      this.state.progress.bestScores[lvl] = this.state.score;
    }
    const summary = document.getElementById("victory-summary");
    if (summary) {
      const unlockMsg = lvl < CONFIG.LEVELS.length ? ` Level ${lvl + 1} unlocked!` : "";
      summary.textContent = `Level ${lvl} completed!${unlockMsg} Score: ${this.state.score} · Best: ${this.state.progress.bestScores[lvl]}`;
    }
    const nextBtn = document.getElementById("btn-next-level");
    if (nextBtn) {
      nextBtn.style.display = lvl < CONFIG.LEVELS.length ? "" : "none";
      nextBtn.textContent = `Continue to Level ${lvl + 1}`;
    }
    this.sfx.play("victory", this.state.settings.soundEffects);
    this.transitionTo(GamePhase.VICTORY);
  }

  checkObjectives() {
    const p = this.state.player;
    const pcx = p.x + p.width / 2;
    const pcy = p.y + p.height / 2;

    let nearest = null;
    let bestDist = Infinity;

    for (const node of this.state.nodes) {
      if (!node.activated) {
        const d = Math.hypot(pcx - node.x, pcy - node.y);
        if (d < 86 && d < bestDist) {
          bestDist = d;
          nearest = { kind: "node", id: node.id, x: node.x, y: node.y, radius: node.radius, label: node.label, node };
        }
      }
    }

    const allDone = this.state.nodes.every((n) => n.activated);
    this.state.portal.open = allDone;

    if (allDone) {
      const pd = Math.hypot(pcx - this.state.portal.x, pcy - this.state.portal.y);
      if (pd < this.state.portal.radius + 64) {
        nearest = { kind: "portal", x: this.state.portal.x, y: this.state.portal.y, radius: this.state.portal.radius };
      }
      if (pd < this.state.portal.radius + 10) {
        this._triggerVictory();
      }
    }

    this.state.nearbyTarget = nearest;
  }

  triggerDash() {
    const p = this.state.player;
    if (p.dashCooldown > 0) return;

    let dx = 0;
    let dy = 0;
    if (this.input.isDown("ArrowLeft") || this.input.isDown("KeyA")) dx -= 1;
    if (this.input.isDown("ArrowRight") || this.input.isDown("KeyD")) dx += 1;
    if (this.input.isDown("ArrowUp") || this.input.isDown("KeyW")) dy -= 1;
    if (this.input.isDown("ArrowDown") || this.input.isDown("KeyS")) dy += 1;

    if (dx === 0 && dy === 0) dx = p.facing;
    const len = Math.hypot(dx, dy) || 1;
    const dashSpeed = 540;
    p.vx = (dx / len) * dashSpeed;
    p.vy = (dy / len) * dashSpeed;
    p.dashTimer = 0.16;
    p.dashCooldown = 1.4;
    this.sfx.play("dash", this.state.settings.soundEffects);
    this.spawnRipple(p.x + p.width / 2, p.y + p.height / 2, "103, 232, 249");
  }

  updatePlayer(dt) {
    const player = this.state.player;
    if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);
    if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);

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

    if (player.dashTimer <= 0) {
      const mode = this.state.frictionMode ?? "normal";
      let maxSpeed = player.speed;
      let accelRate = CONFIG.PLAYER.ACCEL;
      let frictionRate = CONFIG.PLAYER.FRICTION;

      if (mode === "high") {
        maxSpeed = player.speed * CONFIG.PLAYER.HIGH_FRICTION_SPEED_MULT;
        frictionRate = CONFIG.PLAYER.HIGH_FRICTION;
      } else if (mode === "zero") {
        maxSpeed = player.speed * CONFIG.PLAYER.ZERO_SPEED_MULT;
        accelRate = CONFIG.PLAYER.ZERO_ACCEL;
        frictionRate = CONFIG.PLAYER.ZERO_FRICTION;
      }

      const targetVx = dx * maxSpeed;
      const targetVy = dy * maxSpeed;
      const blend = dx !== 0 || dy !== 0 ? accelRate : frictionRate;
      const alpha = 1 - Math.exp(-blend * dt);

      player.vx += (targetVx - player.vx) * alpha;
      player.vy += (targetVy - player.vy) * alpha;
    }

    if (Math.abs(player.vx) < 1) player.vx = 0;
    if (Math.abs(player.vy) < 1) player.vy = 0;

    if (dx > 0) player.facing = 1;
    else if (dx < 0) player.facing = -1;

    player.isMoving = Math.hypot(player.vx, player.vy) > 12;
    player.animTime += dt;

    // Resolve X axis movement with obstacle collision
    const nextX = player.x + player.vx * dt;
    const boxX = { x: nextX, y: player.y, w: player.width, h: player.height };
    if (!this.state.obstacles.some((obs) => checkAABBCollision(boxX, obs))) {
      player.x = nextX;
    } else {
      player.vx = 0;
    }

    // Resolve Y axis movement with obstacle collision
    const nextY = player.y + player.vy * dt;
    const boxY = { x: player.x, y: nextY, w: player.width, h: player.height };
    if (!this.state.obstacles.some((obs) => checkAABBCollision(boxY, obs))) {
      player.y = nextY;
    } else {
      player.vy = 0;
    }

    // Keep player within playable cove boundaries
    const minY = 64;
    const maxX = CONFIG.CANVAS.WIDTH - player.width;
    const maxY = CONFIG.CANVAS.HEIGHT - player.height;
    player.x = Math.max(0, Math.min(maxX, player.x));
    player.y = Math.max(minY, Math.min(maxY, player.y));

    // Update subtle sparkle trail when moving
    if (player.isMoving && Math.random() < 0.45) {
      player.trail.push({
        x: player.x + player.width / 2 + (Math.random() - 0.5) * 14,
        y: player.y + player.height - 6,
        radius: 1.5 + Math.random() * 2,
        alpha: 0.7,
      });
    }
    for (let i = player.trail.length - 1; i >= 0; i -= 1) {
      const p = player.trail[i];
      p.alpha -= dt * 1.4;
      p.y -= dt * 10;
      if (p.alpha <= 0) player.trail.splice(i, 1);
    }
  }

  updateHud() {
    if (this.hud.level) this.hud.level.textContent = String(this.state.selectedLevel);
    const done = this.state.nodes.filter((n) => n.activated).length;
    const total = this.state.nodes.length;
    if (this.hud.nodes) {
      this.hud.nodes.textContent = `${done}/${total}`;
    }
    if (this.hud.objective) {
      const remaining = this.state.nodes.filter((n) => !n.activated);
      if (this.state.phase === GamePhase.VICTORY) {
        this.hud.objective.textContent = "Level complete!";
      } else if (remaining.length === 0) {
        this.hud.objective.textContent = "Enter the Sky Portal!";
      } else {
        const names = remaining.map((n) => n.label).join(" & ");
        this.hud.objective.textContent = `Align Node ${names} (${remaining.length} left)`;
      }
    }
    if (this.hud.time) {
      this.hud.time.textContent =
        this.state.timeRemaining === null ? "∞" : String(Math.ceil(this.state.timeRemaining));
    }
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
    nodes: document.getElementById("hud-nodes"),
    objective: document.getElementById("hud-objective"),
    time: document.getElementById("hud-time"),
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
