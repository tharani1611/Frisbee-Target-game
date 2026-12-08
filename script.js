/* ==========================================================================
   FRISBEE TARGET — Complete 2D HTML5 Canvas Sports Game Engine
   Vanilla JavaScript + HTML5 Canvas + Web Audio API (Zero external assets)
   ========================================================================== */

(() => {
  'use strict';

  // ------------------------------------------------------------------------
  // 1. CONSTANTS & LEVEL DEFINITIONS
  // ------------------------------------------------------------------------
  const ARENA_W = 1280;
  const ARENA_H = 720;
  const PLAYER_X = ARENA_W * 0.5;
  const PLAYER_Y = 638;

  const PLAY_BOUNDS = {
    left: 26,
    right: ARENA_W - 26,
    top: 96,
    bottom: ARENA_H - 18,
    targetMinY: 135,
    targetMaxY: 465,
    targetMinX: 74,
    targetMaxX: ARENA_W - 74
  };

  const PHYSICS = {
    minSpeed: 560,
    maxSpeed: 1220,
    gravity: 255,
    airDrag: 0.14,
    frisbeeRadius: 17,
    maxAimAngle: 1.24, // ~71 deg left/right from straight up
    wallBounceRestitution: 0.84,
    maxWallBounces: 2
  };

  const STORAGE_KEY = 'frisbee_target_save_v1';

  const TARGET_SCORES = {
    normal: 100,
    fast: 150,
    zigzag: 200,
    rotating: 225,
    bonus: 250,
    golden: 500
  };

  const LEVELS = [
    {
      id: 1,
      name: 'Rookie Throw',
      subtitle: 'Learn aim, power, and timing on steady targets.',
      targetGoal: 5,
      timeLimit: 60,
      throwLimit: 12,
      minAccuracy: 0,
      maxConcurrentTargets: 2,
      targetTypes: ['normal'],
      radiusRange: [40, 46],
      speedRange: [72, 108],
      hazards: [],
      barriers: [],
      windBase: 0,
      windDynamic: false,
      speedEscalation: 0
    },
    {
      id: 2,
      name: 'Moving Targets',
      subtitle: 'Faster, zig-zag, and bonus targets enter the arena.',
      targetGoal: 8,
      timeLimit: 55,
      throwLimit: 14,
      minAccuracy: 0,
      maxConcurrentTargets: 3,
      targetTypes: ['normal', 'fast', 'zigzag', 'bonus'],
      radiusRange: [28, 36],
      speedRange: [130, 215],
      hazards: [],
      barriers: [],
      windBase: 0,
      windDynamic: false,
      speedEscalation: 0
    },
    {
      id: 3,
      name: 'Hazard Arena',
      subtitle: 'Dodge animated plasma hazards while chaining combos.',
      targetGoal: 10,
      timeLimit: 55,
      throwLimit: 16,
      minAccuracy: 0,
      maxConcurrentTargets: 3,
      targetTypes: ['normal', 'fast', 'zigzag', 'bonus'],
      radiusRange: [25, 33],
      speedRange: [155, 245],
      hazards: [
        { kind: 'bar', x: 300, y: 415, halfLen: 46, thickness: 10, vx: 140, minX: 140, maxX: 590, phase: 0 },
        { kind: 'bar', x: 980, y: 345, halfLen: 46, thickness: 10, vx: -145, minX: 690, maxX: 1140, phase: 1.5 },
        { kind: 'zone', x: 640, y: 250, radius: 30, vx: 110, minX: 400, maxX: 880, phase: 2.2 }
      ],
      barriers: [],
      windBase: 0,
      windDynamic: false,
      speedEscalation: 0
    },
    {
      id: 4,
      name: 'Precision Challenge',
      subtitle: 'Rotating shields, moving barriers, strong wind, 60% accuracy min.',
      targetGoal: 12,
      timeLimit: 50,
      throwLimit: 22,
      minAccuracy: 60,
      maxConcurrentTargets: 3,
      targetTypes: ['fast', 'zigzag', 'rotating', 'bonus'],
      radiusRange: [22, 28],
      speedRange: [195, 290],
      hazards: [],
      barriers: [
        { x: 420, y: 415, halfLen: 60, thickness: 11, vx: 165, minX: 140, maxX: 1140, phase: 0 },
        { x: 860, y: 290, halfLen: 52, thickness: 11, vx: -195, minX: 140, maxX: 1140, phase: 1.8 }
      ],
      windBase: 225,
      windDynamic: true,
      windShiftInterval: 14,
      speedEscalation: 0.1
    },
    {
      id: 5,
      name: 'Ultimate Frisbee Master',
      subtitle: 'Every target, golden discs, shifting wind, hazards & escalating speed.',
      targetGoal: 15,
      timeLimit: 50,
      throwLimit: 24,
      minAccuracy: 0,
      maxConcurrentTargets: 4,
      targetTypes: ['normal', 'fast', 'zigzag', 'rotating', 'bonus', 'golden'],
      radiusRange: [21, 27],
      speedRange: [190, 285],
      hazards: [
        { kind: 'bar', x: 310, y: 420, halfLen: 46, thickness: 10, vx: 175, minX: 130, maxX: 600, phase: 0.4 },
        { kind: 'bar', x: 970, y: 325, halfLen: 46, thickness: 10, vx: -185, minX: 680, maxX: 1150, phase: 2.1 },
        { kind: 'zone', x: 640, y: 245, radius: 30, vx: 140, minX: 350, maxX: 930, phase: 1.2 }
      ],
      barriers: [],
      windBase: -245,
      windDynamic: true,
      windShiftInterval: 11,
      speedEscalation: 0.35
    }
  ];

  // ------------------------------------------------------------------------
  // 2. DOM REFERENCES
  // ------------------------------------------------------------------------
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  let canvasDpr = 1;

  function syncCanvasResolution() {
    const nextDpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const targetW = Math.round(ARENA_W * nextDpr);
    const targetH = Math.round(ARENA_H * nextDpr);
    if (canvas.width !== targetW || canvas.height !== targetH || canvasDpr !== nextDpr) {
      canvasDpr = nextDpr;
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }

  const screens = {
    LOADING: document.getElementById('screen-loading'),
    MENU: document.getElementById('screen-menu'),
    LEVEL_SELECT: document.getElementById('screen-level-select'),
    HOW_TO_PLAY: document.getElementById('screen-how-to-play'),
    SETTINGS: document.getElementById('screen-settings'),
    TUTORIAL_INTRO: document.getElementById('screen-tutorial-intro'),
    PAUSED: document.getElementById('screen-pause'),
    LEVEL_COMPLETE: document.getElementById('screen-level-complete'),
    GAME_OVER: document.getElementById('screen-game-over'),
    WIN: document.getElementById('screen-win')
  };

  const dom = {
    loadingBarFill: document.getElementById('loading-bar-fill'),
    hud: document.getElementById('hud'),
    lowTimeVignette: document.getElementById('low-time-vignette'),
    srAnnouncer: document.getElementById('sr-announcer'),
    tutorialHint: document.getElementById('tutorial-hint'),
    tutorialHintText: document.getElementById('tutorial-hint-text'),
    hudLevel: document.getElementById('hud-level'),
    hudLevelName: document.getElementById('hud-level-name'),
    hudWind: document.getElementById('hud-wind'),
    hudWindArrows: document.getElementById('hud-wind-arrows'),
    hudScore: document.getElementById('hud-score'),
    hudTimerBox: document.getElementById('hud-timer-box'),
    hudTimerRing: document.getElementById('hud-timer-ring'),
    hudTime: document.getElementById('hud-time'),
    hudTargets: document.getElementById('hud-targets'),
    hudThrowsPill: document.getElementById('hud-throws-pill'),
    hudThrows: document.getElementById('hud-throws'),
    hudComboPill: document.getElementById('hud-combo-pill'),
    hudCombo: document.getElementById('hud-combo'),
    hudAccuracy: document.getElementById('hud-accuracy'),
    hudAccuracyReq: document.getElementById('hud-accuracy-req'),
    hudHazardsPill: document.getElementById('hud-hazards-pill'),
    hudHazards: document.getElementById('hud-hazards'),
    hudProgressPct: document.getElementById('hud-progress-pct'),
    hudProgressFill: document.getElementById('hud-progress-fill'),
    btnHudSound: document.getElementById('btn-hud-sound'),

    menuHighScore: document.getElementById('menu-high-score'),
    menuBestAccuracy: document.getElementById('menu-best-accuracy'),
    menuTotalStars: document.getElementById('menu-total-stars'),

    levelCardsGrid: document.getElementById('level-cards-grid'),
    toggleSound: document.getElementById('toggle-sound'),
    toggleMusic: document.getElementById('toggle-music'),
    sliderVolume: document.getElementById('slider-volume'),
    volumeValue: document.getElementById('volume-value'),
    toggleParticles: document.getElementById('toggle-particles'),
    toggleShake: document.getElementById('toggle-shake'),
    btnResetProgress: document.getElementById('btn-reset-progress'),
    resetConfirmBox: document.getElementById('reset-confirm-box'),
    resetStatusMsg: document.getElementById('reset-status-msg'),

    pauseSubtitle: document.getElementById('pause-subtitle'),
    completeLevelLabel: document.getElementById('complete-level-label'),
    completeStars: document.getElementById('complete-stars'),
    completeNewBest: document.getElementById('complete-new-best'),
    completeScore: document.getElementById('complete-score'),
    completeAccuracy: document.getElementById('complete-accuracy'),
    completeTargets: document.getElementById('complete-targets'),
    completeThrows: document.getElementById('complete-throws'),
    completeCombo: document.getElementById('complete-combo'),
    completeTime: document.getElementById('complete-time'),

    gameoverReason: document.getElementById('gameover-reason'),
    gameoverScore: document.getElementById('gameover-score'),
    gameoverTargets: document.getElementById('gameover-targets'),
    gameoverAccuracy: document.getElementById('gameover-accuracy'),
    gameoverCombo: document.getElementById('gameover-combo'),

    winTotalScore: document.getElementById('win-total-score'),
    winBestAccuracy: document.getElementById('win-best-accuracy'),
    winBestCombo: document.getElementById('win-best-combo'),
    winLevelsCompleted: document.getElementById('win-levels-completed'),
    winTotalTargets: document.getElementById('win-total-targets'),
    winStarsEarned: document.getElementById('win-stars-earned')
  };

  // ------------------------------------------------------------------------
  // 3. LOCAL STORAGE & SAVE DATA
  // ------------------------------------------------------------------------
  const {
    clamp,
    normalizeAngle,
    pointToSegmentDist,
    stepVelocity,
    getWindTier,
    isAngleInShieldArc,
    computeAccuracy,
    computeHitPoints,
    calculateStars,
    createDefaultSave,
    mergeSaveData
  } = window.GameLogic;

  function loadSaveData() {
    const fallback = createDefaultSave();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return mergeSaveData(parsed);
    } catch (_) {
      return fallback;
    }
  }

  function persistSaveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch (_) {
      // Ignore storage quota / strict privacy errors gracefully
    }
  }

  let saveData = loadSaveData();

  // ------------------------------------------------------------------------
  // 4. WEB AUDIO SOUND & MUSIC ENGINE
  // ------------------------------------------------------------------------
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.musicTimer = null;
      this.musicStep = 0;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    getMasterGain() {
      const vol = Number(saveData.settings.volume);
      return Number.isFinite(vol) ? clamp(vol, 0, 1) : 0.85;
    }

    tone(freq, endFreq, duration, type = 'sine', volume = 0.14, delay = 0) {
      const scaledVol = volume * this.getMasterGain();
      if (!saveData.settings.sound || scaledVol <= 0.0005) return;
      const ac = this.ensureContext();
      if (!ac) return;

      const t = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
      }

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(scaledVol, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    noiseBurst(duration, filterFreq, volume = 0.12) {
      const scaledVol = volume * this.getMasterGain();
      if (!saveData.settings.sound || scaledVol <= 0.0005) return;
      const ac = this.ensureContext();
      if (!ac) return;

      const bufferSize = Math.floor(ac.sampleRate * duration);
      const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const src = ac.createBufferSource();
      src.buffer = buffer;

      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, ac.currentTime);
      filter.Q.value = 1.4;

      const gain = ac.createGain();
      gain.gain.setValueAtTime(scaledVol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start();
    }

    playClick() {
      this.tone(540, 740, 0.06, 'triangle', 0.1);
    }

    playThrow(power) {
      this.noiseBurst(0.18, 850 + power * 650, 0.14);
      this.tone(240 + power * 120, 480 + power * 180, 0.12, 'sine', 0.08);
    }

    playBounce() {
      this.tone(360, 190, 0.09, 'triangle', 0.12);
    }

    playBlocked() {
      this.tone(220, 140, 0.12, 'square', 0.09);
      this.tone(440, 310, 0.08, 'triangle', 0.07, 0.02);
    }

    playHit(combo, isPerfect, type) {
      const pitchBoost = Math.min(combo, 8) * 38;
      this.tone(440 + pitchBoost, 680 + pitchBoost, 0.14, 'triangle', 0.15);
      if (isPerfect) {
        this.tone(880 + pitchBoost, 1320 + pitchBoost, 0.22, 'sine', 0.16, 0.04);
      }
      if (type === 'bonus') {
        this.tone(660, 990, 0.16, 'sine', 0.14, 0.05);
        this.tone(990, 1320, 0.18, 'sine', 0.12, 0.11);
      } else if (type === 'golden') {
        [587.3, 783.99, 987.77, 1174.66].forEach((f, idx) => {
          this.tone(f, f * 1.03, 0.2, 'sine', 0.14, idx * 0.055);
        });
      }
    }

    playComboMilestone() {
      this.tone(523.25, 523.25, 0.12, 'triangle', 0.12, 0);
      this.tone(659.25, 659.25, 0.12, 'triangle', 0.12, 0.06);
      this.tone(783.99, 1046.5, 0.24, 'sine', 0.14, 0.12);
    }

    playHazard() {
      this.tone(175, 78, 0.24, 'sawtooth', 0.15);
      this.tone(135, 65, 0.28, 'square', 0.1, 0.05);
    }

    playMiss() {
      this.tone(210, 110, 0.18, 'sine', 0.09);
    }

    playLevelComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.tone(n, n * 1.01, 0.22, 'triangle', 0.14, i * 0.09);
      });
    }

    playGameOver() {
      const notes = [392, 349.23, 311.13, 246.94];
      notes.forEach((n, i) => {
        this.tone(n, n * 0.96, 0.24, 'sawtooth', 0.09, i * 0.12);
      });
    }

    syncMusicState(shouldPlay) {
      if (!saveData.settings.music || !shouldPlay) {
        this.stopMusic();
        return;
      }
      if (this.musicTimer) return;
      const ac = this.ensureContext();
      if (!ac) return;

      const bassSeq = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
      const padSeq = [220, 261.63, 293.66, 329.63];

      this.musicTimer = setInterval(() => {
        const masterGain = this.getMasterGain();
        if (!saveData.settings.music || game.state !== 'PLAYING' || masterGain <= 0.0005) return;
        const ctxAudio = this.ensureContext();
        if (!ctxAudio || ctxAudio.state !== 'running') return;

        const now = ctxAudio.currentTime;
        const step = this.musicStep % bassSeq.length;

        // Subtle stadium bass pulse
        const osc = ctxAudio.createOscillator();
        const gain = ctxAudio.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bassSeq[step], now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.045 * masterGain, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(gain);
        gain.connect(ctxAudio.destination);
        osc.start(now);
        osc.stop(now + 0.28);

        // Soft pad accent on every 4th beat
        if (this.musicStep % 4 === 0) {
          const padOsc = ctxAudio.createOscillator();
          const padGain = ctxAudio.createGain();
          padOsc.type = 'sine';
          padOsc.frequency.setValueAtTime(padSeq[(this.musicStep / 4) % padSeq.length], now);
          padGain.gain.setValueAtTime(0.001, now);
          padGain.gain.linearRampToValueAtTime(0.026 * masterGain, now + 0.08);
          padGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
          padOsc.connect(padGain);
          padGain.connect(ctxAudio.destination);
          padOsc.start(now);
          padOsc.stop(now + 0.9);
        }

        this.musicStep++;
      }, 310);
    }

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }
  }

  const audio = new SoundEngine();

  // ------------------------------------------------------------------------
  // 5. BACKGROUND ARENA ENVIRONMENT & PARTICLES
  // ------------------------------------------------------------------------
  const bgAmbientMotes = Array.from({ length: 42 }, () => ({
    x: Math.random() * ARENA_W,
    y: 70 + Math.random() * 520,
    r: 1.2 + Math.random() * 2.4,
    vx: -10 + Math.random() * 20,
    vy: -18 - Math.random() * 14,
    alpha: 0.2 + Math.random() * 0.45
  }));

  const stadiumCrowd = Array.from({ length: 76 }, (_, i) => ({
    x: 40 + (i / 75) * (ARENA_W - 80),
    y: 470 + (i % 3) * 14 + (Math.random() * 4 - 2),
    r: 8 + (i % 3),
    phase: Math.random() * Math.PI * 2,
    color: i % 5 === 0 ? '#1b2b62' : i % 3 === 0 ? '#15204d' : '#10183c'
  }));

  const windStreaks = Array.from({ length: 18 }, () => ({
    x: Math.random() * ARENA_W,
    y: 120 + Math.random() * 420,
    len: 45 + Math.random() * 75,
    alpha: 0.14 + Math.random() * 0.22
  }));

  // ------------------------------------------------------------------------
  // 6. GAME STATE & ENTITIES
  // ------------------------------------------------------------------------
  const game = {
    state: 'LOADING',
    settingsReturnState: 'MENU',
    currentLevelIndex: 0,
    timeTotal: 60,
    timeLeft: 60,
    score: 0,
    targetsHit: 0,
    targetGoal: 5,
    throwsRemaining: 12,
    throwsTotal: 12,
    throwsUsed: 0,
    successfulHits: 0,
    combo: 0,
    bestCombo: 0,
    hazardHits: 0,
    maxHazardHits: 3,

    wind: 0,
    windTarget: 0,
    windTimer: 0,

    aimAngle: 0, // radians from straight up (-PI/2)
    power: 0.62, // 0.18..1.0
    powerDir: 1,
    isCharging: false,
    chargeSource: null, // 'mouse' | 'space'
    chargeHoldElapsed: 0,
    mouseDownPos: null,
    slingshotPos: null,
    slingshotMode: false,

    throwAnimTimer: 0,
    reloadTimer: 0,
    crowdExcitement: 0,
    shakeTimer: 0,
    shakeDuration: 0.25,
    shakeIntensity: 0,

    activeFrisbee: null,
    ghostDiscs: [],
    targets: [],
    hazards: [],
    barriers: [],
    particles: [],
    shockwaves: [],
    floatingTexts: [],
    confetti: [],

    tutorialFlags: {
      aimed: false,
      powered: false,
      threw: false
    },

    keys: {
      left: false,
      right: false,
      up: false,
      down: false,
      space: false
    },

    lastHudKey: ''
  };

  // ------------------------------------------------------------------------
  // 7. INPUT HANDLING (KEYBOARD, MOUSE & TOUCH POINTERS)
  // ------------------------------------------------------------------------
  let activePointerId = null;

  function resetInputState() {
    game.keys.left = false;
    game.keys.right = false;
    game.keys.up = false;
    game.keys.down = false;
    game.keys.space = false;
    game.isCharging = false;
    game.chargeSource = null;
    game.mouseDownPos = null;
    game.slingshotPos = null;
    game.slingshotMode = false;
    activePointerId = null;
  }

  function clientToArena(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: PLAYER_X, y: PLAYER_Y - 200 };
    return {
      x: ((clientX - rect.left) / rect.width) * ARENA_W,
      y: ((clientY - rect.top) / rect.height) * ARENA_H
    };
  }

  /** Draws a rounded rectangle path with fallback for browsers lacking ctx.roundRect. */
  function drawRoundedRect(targetCtx, x, y, w, h, r) {
    if (typeof targetCtx.roundRect === 'function') {
      targetCtx.roundRect(x, y, w, h, r);
      return;
    }
    const radius = Math.min(r, w * 0.5, h * 0.5);
    targetCtx.moveTo(x + radius, y);
    targetCtx.lineTo(x + w - radius, y);
    targetCtx.quadraticCurveTo(x + w, y, x + w, y + radius);
    targetCtx.lineTo(x + w, y + h - radius);
    targetCtx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    targetCtx.lineTo(x + radius, y + h);
    targetCtx.quadraticCurveTo(x, y + h, x, y + h - radius);
    targetCtx.lineTo(x, y + radius);
    targetCtx.quadraticCurveTo(x, y, x + radius, y);
    targetCtx.closePath();
  }

  function updateAimFromPoint(px, py) {
    if (game.slingshotMode || py > PLAYER_Y + 14) {
      const dx = PLAYER_X - px;
      const dy = py - PLAYER_Y;
      if (Math.hypot(dx, dy) > 12) {
        game.aimAngle = clamp(Math.atan2(dx, Math.max(20, dy)), -PHYSICS.maxAimAngle, PHYSICS.maxAimAngle);
      }
    } else {
      const dx = px - PLAYER_X;
      const dy = Math.max(24, PLAYER_Y - py);
      game.aimAngle = clamp(Math.atan2(dx, dy), -PHYSICS.maxAimAngle, PHYSICS.maxAimAngle);
    }
    game.tutorialFlags.aimed = true;
  }

  function canPrepareThrow() {
    return (
      game.state === 'PLAYING' &&
      !game.activeFrisbee &&
      game.reloadTimer <= 0 &&
      game.throwsRemaining > 0
    );
  }

  function fireFrisbee() {
    if (!canPrepareThrow()) return;

    const speed = PHYSICS.minSpeed + (PHYSICS.maxSpeed - PHYSICS.minSpeed) * game.power;
    const vx = Math.sin(game.aimAngle) * speed;
    const vy = -Math.cos(game.aimAngle) * speed;

    game.activeFrisbee = {
      x: PLAYER_X + Math.sin(game.aimAngle) * 26,
      y: PLAYER_Y - Math.cos(game.aimAngle) * 26,
      vx,
      vy,
      radius: PHYSICS.frisbeeRadius,
      spin: 0,
      spinSpeed: 18 + game.power * 10,
      bounces: 0,
      flightTime: 0,
      trail: []
    };

    game.throwsRemaining--;
    game.throwsUsed++;
    game.throwAnimTimer = 0.28;
    game.tutorialFlags.threw = true;
    game.isCharging = false;
    game.chargeSource = null;
    game.slingshotMode = false;

    audio.playThrow(game.power);
    updateHUD();
  }

  canvas.addEventListener('pointermove', (e) => {
    if (game.state !== 'PLAYING') return;
    if (game.isCharging && game.chargeSource === 'mouse' && activePointerId !== null && e.pointerId !== activePointerId) {
      return;
    }
    const pt = clientToArena(e.clientX, e.clientY);

    if (game.isCharging && game.chargeSource === 'mouse' && game.mouseDownPos) {
      const distFromPlayer = Math.hypot(pt.x - PLAYER_X, pt.y - PLAYER_Y);
      if (pt.y > PLAYER_Y + 14 && distFromPlayer > 25) {
        game.slingshotMode = true;
        game.slingshotPos = pt;
        game.power = clamp((distFromPlayer - 20) / 145, 0.18, 1.0);
        game.tutorialFlags.powered = true;
      } else {
        game.slingshotMode = false;
        game.slingshotPos = null;
      }
    }
    updateAimFromPoint(pt.x, pt.y);
  });

  canvas.addEventListener('pointerdown', (e) => {
    if ((e.pointerType === 'mouse' && e.button !== 0) || game.state !== 'PLAYING') return;
    audio.ensureContext();
    const pt = clientToArena(e.clientX, e.clientY);
    updateAimFromPoint(pt.x, pt.y);

    if (!canPrepareThrow()) return;

    activePointerId = e.pointerId;
    if (typeof canvas.setPointerCapture === 'function') {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {
        // Ignore capture failure on synthetic or unsupported pointers
      }
    }

    game.isCharging = true;
    game.chargeSource = 'mouse';
    game.chargeHoldElapsed = 0;
    game.mouseDownPos = pt;
    game.slingshotMode = pt.y > PLAYER_Y + 14 && Math.hypot(pt.x - PLAYER_X, pt.y - PLAYER_Y) < 160;
    game.slingshotPos = game.slingshotMode ? pt : null;
    game.powerDir = 1;
  });

  function releaseActivePointer(e, shouldFire) {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    if (game.isCharging && game.chargeSource === 'mouse') {
      if (shouldFire && game.state === 'PLAYING') {
        fireFrisbee();
      } else {
        game.isCharging = false;
        game.chargeSource = null;
        game.slingshotMode = false;
      }
    }
    activePointerId = null;
  }

  window.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    releaseActivePointer(e, true);
  });

  window.addEventListener('pointercancel', (e) => {
    releaseActivePointer(e, false);
  });

  canvas.addEventListener('wheel', (e) => {
    if (game.state !== 'PLAYING') return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    game.power = clamp(game.power + delta, 0.18, 1.0);
    game.tutorialFlags.powered = true;
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const isGameplayKey = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code);
    const isMenuButtonFocused = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if (isGameplayKey && (game.state === 'PLAYING' || game.state === 'TUTORIAL_INTRO' || !isMenuButtonFocused)) {
      e.preventDefault();
    }

    audio.ensureContext();

    if (e.code === 'Escape' && !e.repeat) {
      if (game.state === 'PLAYING') {
        pauseGame();
      } else if (game.state === 'PAUSED') {
        resumeGame();
      } else if (game.state === 'LEVEL_SELECT' || game.state === 'HOW_TO_PLAY') {
        setGameState('MENU');
      } else if (game.state === 'SETTINGS') {
        setGameState(game.settingsReturnState || 'MENU');
      }
      return;
    }

    if (e.code === 'KeyP' && !e.repeat) {
      if (game.state === 'PLAYING') {
        pauseGame();
      } else if (game.state === 'PAUSED') {
        resumeGame();
      }
      return;
    }

    if (e.code === 'KeyR' && !e.repeat) {
      if (game.state === 'PLAYING' || game.state === 'PAUSED' || game.state === 'GAME_OVER') {
        startLevel(game.currentLevelIndex, true);
      }
      return;
    }

    if (e.code === 'KeyM' && !e.repeat) {
      toggleSoundSetting();
      return;
    }

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') game.keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') game.keys.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') game.keys.up = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') game.keys.down = true;

    if (e.code === 'Enter' && !e.repeat && !isMenuButtonFocused) {
      if (game.state === 'TUTORIAL_INTRO') {
        audio.playClick();
        beginLevelFromTutorial();
        return;
      }
    }

    if (e.code === 'Space' && !e.repeat) {
      game.keys.space = true;
      if (game.state === 'TUTORIAL_INTRO') {
        beginLevelFromTutorial();
        return;
      }
      if (canPrepareThrow()) {
        game.isCharging = true;
        game.chargeSource = 'space';
        game.chargeHoldElapsed = 0;
        game.powerDir = 1;
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') game.keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') game.keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') game.keys.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') game.keys.down = false;

    if (e.code === 'Space') {
      game.keys.space = false;
      if (game.isCharging && game.chargeSource === 'space') {
        if (game.state === 'PLAYING') {
          fireFrisbee();
        } else {
          game.isCharging = false;
          game.chargeSource = null;
        }
      }
    }
  });

  window.addEventListener('blur', () => {
    resetInputState();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state === 'PLAYING') {
      pauseGame();
    }
  });

  // ------------------------------------------------------------------------
  // 8. SCREEN MANAGEMENT & UI BINDINGS
  // ------------------------------------------------------------------------
  function setGameState(nextState) {
    game.state = nextState;
    Object.entries(screens).forEach(([key, el]) => {
      if (!el) return;
      const show = key === nextState;
      el.classList.toggle('hidden', !show);
      el.classList.toggle('active', show);
    });

    const showHud =
      nextState === 'PLAYING' ||
      nextState === 'PAUSED' ||
      nextState === 'TUTORIAL_INTRO';
    dom.hud.classList.toggle('hidden', !showHud);

    const showTutorialHint =
      nextState === 'PLAYING' && game.currentLevelIndex === 0;
    dom.tutorialHint.classList.toggle('hidden', !showTutorialHint);

    if (nextState !== 'PLAYING') {
      dom.lowTimeVignette.classList.add('hidden');
      resetInputState();
    }

    audio.syncMusicState(nextState === 'PLAYING');

    if (nextState === 'MENU') {
      refreshMenuCareerStats();
    } else if (nextState === 'LEVEL_SELECT') {
      renderLevelSelectCards();
    } else if (nextState === 'SETTINGS') {
      if (dom.resetStatusMsg) dom.resetStatusMsg.classList.add('hidden');
      syncSettingsUI();
    }

    if (nextState === 'PLAYING') {
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    } else if (nextState !== 'LOADING' && screens[nextState]) {
      const targetBtn =
        screens[nextState].querySelector('.btn-primary') ||
        screens[nextState].querySelector('button:not(:disabled)');
      if (targetBtn) {
        requestAnimationFrame(() => targetBtn.focus({ preventScroll: true }));
      }
    }
  }

  function announceStatus(message) {
    if (dom.srAnnouncer) {
      dom.srAnnouncer.textContent = message;
    }
  }

  function refreshMenuCareerStats() {
    let totalStars = 0;
    for (let i = 1; i <= 5; i++) {
      totalStars += saveData.levels[i].stars;
    }
    dom.menuHighScore.textContent = saveData.career.highestScore.toLocaleString();
    dom.menuBestAccuracy.textContent = `${saveData.career.bestAccuracy}%`;
    dom.menuTotalStars.textContent = `${totalStars} / 15 ★`;
  }

  function renderLevelSelectCards() {
    dom.levelCardsGrid.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const unlocked = lvl.id <= saveData.unlockedLevel;
      const record = saveData.levels[lvl.id];

      const card = document.createElement('article');
      card.className = `level-card${unlocked ? '' : ' locked'}`;

      const starsHtml = [1, 2, 3]
        .map((n) => `<span class="${n <= record.stars ? '' : 'star-dim'}">★</span>`)
        .join('');

      const reqNote = lvl.minAccuracy > 0 ? ` • Min ${lvl.minAccuracy}% Acc` : '';
      const windNote = lvl.windBase !== 0 ? ' • Wind' : '';
      const hazNote = lvl.hazards.length > 0 ? ' • Hazards' : '';

      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-num">LEVEL ${lvl.id}</span>
          <span class="level-stars" aria-label="${record.stars} of 3 stars">${starsHtml}</span>
        </div>
        <h3 class="level-title">${lvl.name}</h3>
        <p class="level-meta">Hit ${lvl.targetGoal} targets • ${lvl.timeLimit}s • ${lvl.throwLimit} throws${reqNote}${hazNote}${windNote}</p>
        <div class="level-best">Best: <strong>${record.bestScore}</strong> • ${record.bestAccuracy}% Acc</div>
      `;

      if (unlocked) {
        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'btn btn-primary level-play-btn';
        playBtn.textContent = record.completed ? 'REPLAY' : 'PLAY';
        playBtn.addEventListener('click', () => {
          audio.playClick();
          startLevel(idx, false);
        });
        card.appendChild(playBtn);
      } else {
        const lockEl = document.createElement('div');
        lockEl.className = 'lock-badge';
        lockEl.innerHTML = '<span>🔒</span><span>LOCKED</span>';
        card.appendChild(lockEl);
      }

      dom.levelCardsGrid.appendChild(card);
    });
  }

  function syncSettingsUI() {
    const { sound, music, particles, screenShake, volume } = saveData.settings;
    applyToggleBtn(dom.toggleSound, sound);
    applyToggleBtn(dom.toggleMusic, music);
    applyToggleBtn(dom.toggleParticles, particles);
    if (dom.toggleShake) applyToggleBtn(dom.toggleShake, screenShake);
    const pct = Math.round((Number.isFinite(Number(volume)) ? clamp(Number(volume), 0, 1) : 0.85) * 100);
    if (dom.sliderVolume) dom.sliderVolume.value = String(pct);
    if (dom.volumeValue) dom.volumeValue.textContent = `${pct}%`;
    const isAudible = sound && pct > 0;
    dom.btnHudSound.textContent = isAudible ? '🔊' : '🔇';
    dom.btnHudSound.setAttribute('aria-pressed', String(sound));
    dom.btnHudSound.setAttribute('aria-label', isAudible ? 'Mute Sound (M)' : 'Unmute Sound (M)');
    dom.resetConfirmBox.classList.add('hidden');
  }

  function applyToggleBtn(btn, isOn) {
    btn.classList.toggle('on', isOn);
    btn.textContent = isOn ? 'ON' : 'OFF';
    btn.setAttribute('aria-pressed', String(isOn));
  }

  function toggleSoundSetting() {
    saveData.settings.sound = !saveData.settings.sound;
    persistSaveData();
    syncSettingsUI();
    if (saveData.settings.sound) audio.playClick();
  }

  function bindUIEvents() {
    document.getElementById('btn-play').addEventListener('click', () => {
      audio.playClick();
      const targetIdx = Math.min(4, Math.max(0, saveData.unlockedLevel - 1));
      startLevel(targetIdx, false);
    });

    document.getElementById('btn-level-select').addEventListener('click', () => {
      audio.playClick();
      setGameState('LEVEL_SELECT');
    });

    document.getElementById('btn-how-to-play').addEventListener('click', () => {
      audio.playClick();
      setGameState('HOW_TO_PLAY');
    });

    document.getElementById('btn-settings').addEventListener('click', () => {
      audio.playClick();
      game.settingsReturnState = 'MENU';
      setGameState('SETTINGS');
    });

    document.getElementById('btn-levels-back').addEventListener('click', () => {
      audio.playClick();
      setGameState('MENU');
    });

    document.getElementById('btn-how-back').addEventListener('click', () => {
      audio.playClick();
      setGameState('MENU');
    });

    document.getElementById('btn-settings-back').addEventListener('click', () => {
      audio.playClick();
      setGameState(game.settingsReturnState || 'MENU');
    });

    dom.toggleSound.addEventListener('click', () => {
      toggleSoundSetting();
    });

    dom.toggleMusic.addEventListener('click', () => {
      saveData.settings.music = !saveData.settings.music;
      persistSaveData();
      syncSettingsUI();
      audio.playClick();
      audio.syncMusicState(game.state === 'PLAYING');
    });

    if (dom.sliderVolume) {
      dom.sliderVolume.addEventListener('input', (e) => {
        const pct = clamp(Number(e.target.value) || 0, 0, 100);
        saveData.settings.volume = pct / 100;
        persistSaveData();
        syncSettingsUI();
      });
    }

    dom.toggleParticles.addEventListener('click', () => {
      saveData.settings.particles = !saveData.settings.particles;
      persistSaveData();
      syncSettingsUI();
      audio.playClick();
    });

    if (dom.toggleShake) {
      dom.toggleShake.addEventListener('click', () => {
        saveData.settings.screenShake = !saveData.settings.screenShake;
        if (!saveData.settings.screenShake) {
          game.shakeTimer = 0;
          game.shakeIntensity = 0;
        }
        persistSaveData();
        syncSettingsUI();
        audio.playClick();
      });
    }

    dom.btnResetProgress.addEventListener('click', () => {
      audio.playClick();
      dom.resetConfirmBox.classList.remove('hidden');
    });

    document.getElementById('btn-cancel-reset').addEventListener('click', () => {
      audio.playClick();
      dom.resetConfirmBox.classList.add('hidden');
    });

    document.getElementById('btn-confirm-reset').addEventListener('click', () => {
      audio.playClick();
      const keptSettings = { ...saveData.settings };
      saveData = createDefaultSave();
      saveData.settings = keptSettings;
      persistSaveData();
      syncSettingsUI();
      refreshMenuCareerStats();
      if (dom.resetStatusMsg) {
        dom.resetStatusMsg.classList.remove('hidden');
        setTimeout(() => dom.resetStatusMsg.classList.add('hidden'), 2600);
      }
    });

    document.getElementById('btn-start-level-1').addEventListener('click', () => {
      audio.playClick();
      beginLevelFromTutorial();
    });

    document.getElementById('btn-hud-sound').addEventListener('click', toggleSoundSetting);
    document.getElementById('btn-hud-pause').addEventListener('click', () => {
      audio.playClick();
      pauseGame();
    });
    document.getElementById('btn-hud-restart').addEventListener('click', () => {
      audio.playClick();
      startLevel(game.currentLevelIndex, true);
    });
    document.getElementById('btn-hud-home').addEventListener('click', () => {
      audio.playClick();
      setGameState('MENU');
    });

    document.getElementById('btn-resume').addEventListener('click', () => {
      audio.playClick();
      resumeGame();
    });
    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      audio.playClick();
      startLevel(game.currentLevelIndex, true);
    });
    document.getElementById('btn-pause-settings').addEventListener('click', () => {
      audio.playClick();
      game.settingsReturnState = 'PAUSED';
      setGameState('SETTINGS');
    });
    document.getElementById('btn-pause-menu').addEventListener('click', () => {
      audio.playClick();
      setGameState('MENU');
    });

    document.getElementById('btn-next-level').addEventListener('click', () => {
      audio.playClick();
      const nextIdx = Math.min(LEVELS.length - 1, game.currentLevelIndex + 1);
      startLevel(nextIdx, false);
    });
    document.getElementById('btn-complete-replay').addEventListener('click', () => {
      audio.playClick();
      startLevel(game.currentLevelIndex, true);
    });
    document.getElementById('btn-complete-levels').addEventListener('click', () => {
      audio.playClick();
      setGameState('LEVEL_SELECT');
    });

    document.getElementById('btn-retry').addEventListener('click', () => {
      audio.playClick();
      startLevel(game.currentLevelIndex, true);
    });
    document.getElementById('btn-gameover-levels').addEventListener('click', () => {
      audio.playClick();
      setGameState('LEVEL_SELECT');
    });
    document.getElementById('btn-gameover-menu').addEventListener('click', () => {
      audio.playClick();
      setGameState('MENU');
    });

    document.getElementById('btn-win-play-again').addEventListener('click', () => {
      audio.playClick();
      startLevel(0, false);
    });
    document.getElementById('btn-win-levels').addEventListener('click', () => {
      audio.playClick();
      setGameState('LEVEL_SELECT');
    });
    document.getElementById('btn-win-menu').addEventListener('click', () => {
      audio.playClick();
      setGameState('MENU');
    });
  }

  // ------------------------------------------------------------------------
  // 9. LEVEL INITIALIZATION & TARGET / HAZARD SPAWNING
  // ------------------------------------------------------------------------
  function startLevel(levelIndex, skipTutorial) {
    const cfg = LEVELS[levelIndex] || LEVELS[0];
    game.currentLevelIndex = levelIndex;

    game.timeTotal = cfg.timeLimit;
    game.timeLeft = cfg.timeLimit;
    game.score = 0;
    game.targetsHit = 0;
    game.targetGoal = cfg.targetGoal;
    game.throwsRemaining = cfg.throwLimit;
    game.throwsTotal = cfg.throwLimit;
    game.throwsUsed = 0;
    game.successfulHits = 0;
    game.combo = 0;
    game.bestCombo = 0;
    game.hazardHits = 0;

    game.wind = cfg.windBase;
    game.windTarget = cfg.windBase;
    game.windTimer = cfg.windShiftInterval || 12;

    game.aimAngle = 0;
    game.power = 0.62;
    game.powerDir = 1;
    game.isCharging = false;
    game.chargeSource = null;
    game.activeFrisbee = null;
    game.ghostDiscs = [];
    game.targets = [];
    game.hazards = cfg.hazards.map((h) => ({ ...h }));
    game.barriers = cfg.barriers.map((b) => ({ ...b }));
    game.particles = [];
    game.shockwaves = [];
    game.floatingTexts = [];
    game.confetti = [];
    game.reloadTimer = 0;
    game.throwAnimTimer = 0;
    game.shakeTimer = 0;
    game.shakeDuration = 0.25;
    game.shakeIntensity = 0;
    game.crowdExcitement = 0;
    game.lastHudKey = '';
    audio.musicStep = 0;

    game.tutorialFlags = {
      aimed: false,
      powered: false,
      threw: false
    };

    for (let i = 0; i < cfg.maxConcurrentTargets; i++) {
      spawnTarget(i);
    }

    updateHUD();

    if (levelIndex === 0 && !skipTutorial) {
      setGameState('TUTORIAL_INTRO');
    } else {
      setGameState('PLAYING');
      announceStatus(`Level ${cfg.id}: ${cfg.name}. Hit ${cfg.targetGoal} targets.`);
    }
  }

  function beginLevelFromTutorial() {
    setGameState('PLAYING');
  }

  function pauseGame() {
    if (game.state !== 'PLAYING') return;
    const cfg = LEVELS[game.currentLevelIndex];
    dom.pauseSubtitle.textContent = `Level ${cfg.id} — ${cfg.name}`;
    game.isCharging = false;
    setGameState('PAUSED');
  }

  function resumeGame() {
    if (game.state !== 'PAUSED') return;
    setGameState('PLAYING');
  }

  function pickTargetType(cfg) {
    // Guarantee golden targets show up meaningfully in Level 5
    if (
      cfg.id === 5 &&
      [3, 8, 12].includes(game.targetsHit) &&
      !game.targets.some((t) => t.type === 'golden')
    ) {
      return 'golden';
    }

    const pool = cfg.targetTypes;
    const weights = {
      normal: 40,
      fast: 28,
      zigzag: 24,
      rotating: 24,
      bonus: 14,
      golden: 9
    };

    let total = 0;
    for (const t of pool) total += weights[t] || 15;
    let roll = Math.random() * total;
    for (const t of pool) {
      roll -= weights[t] || 15;
      if (roll <= 0) return t;
    }
    return pool[0];
  }

  function spawnTarget(laneHint = -1) {
    const cfg = LEVELS[game.currentLevelIndex];
    const type = pickTargetType(cfg);

    const [minR, maxR] = cfg.radiusRange;
    let radius = minR + Math.random() * (maxR - minR);
    if (type === 'fast') radius *= 0.84;
    if (type === 'golden') radius *= 0.86;
    if (type === 'bonus') radius *= 0.92;
    radius = Math.max(18, Math.round(radius));

    const [minS, maxS] = cfg.speedRange;
    const progressFactor = cfg.speedEscalation
      ? 1 + cfg.speedEscalation * (game.targetsHit / cfg.targetGoal)
      : 1;

    let speed = (minS + Math.random() * (maxS - minS)) * progressFactor;
    if (type === 'fast') speed *= 1.32;
    if (type === 'golden') speed *= 1.38;
    if (type === 'rotating') speed *= 0.88;

    const lanes = cfg.maxConcurrentTargets;
    const laneIdx = laneHint >= 0 ? laneHint % lanes : Math.floor(Math.random() * lanes);
    const laneSpan = (PLAY_BOUNDS.targetMaxY - PLAY_BOUNDS.targetMinY) / lanes;
    const baseY =
      PLAY_BOUNDS.targetMinY +
      laneIdx * laneSpan +
      laneSpan * (0.28 + Math.random() * 0.44);

    const dir = Math.random() < 0.5 ? 1 : -1;
    const x =
      PLAY_BOUNDS.targetMinX +
      radius +
      Math.random() * (PLAY_BOUNDS.targetMaxX - PLAY_BOUNDS.targetMinX - radius * 2);

    game.targets.push({
      type,
      x,
      y: baseY,
      baseY,
      radius,
      vx: dir * speed,
      ampY: type === 'zigzag' ? 32 + Math.random() * 24 : 0,
      freqY: type === 'zigzag' ? 2.8 + Math.random() * 1.4 : 0,
      phase: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: type === 'rotating' ? (Math.random() < 0.5 ? 1 : -1) * (1.85 + Math.random() * 0.65) : 1.1,
      pulse: Math.random() * Math.PI * 2,
      spawnScale: 0.2
    });
  }

  // ------------------------------------------------------------------------
  // 10. PARTICLE, SHOCKWAVE & FLOATING TEXT EFFECTS
  // ------------------------------------------------------------------------
  function spawnBurst(x, y, color, count = 22, speedMax = 280) {
    if (!saveData.settings.particles) return;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * speedMax;
      game.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2 + Math.random() * 3.8,
        color,
        life: 0.42 + Math.random() * 0.45,
        maxLife: 0.87
      });
    }
  }

  function spawnShockwave(x, y, color, maxRadius = 68) {
    game.shockwaves.push({
      x,
      y,
      radius: 8,
      maxRadius,
      color,
      life: 0.36,
      maxLife: 0.36
    });
  }

  function addFloatingText(x, y, text, color = '#ffffff', size = 22, life = 1.0) {
    const marginX = Math.min(260, Math.max(120, text.length * size * 0.34));
    game.floatingTexts.push({
      x: clamp(x, marginX, ARENA_W - marginX),
      y: clamp(y, 132, ARENA_H - 90),
      text,
      color,
      size,
      life,
      maxLife: life
    });
  }

  function prefersReducedMotion() {
    return typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function triggerShake(intensity, duration = 0.2) {
    if (!saveData.settings.screenShake || prefersReducedMotion()) return;
    game.shakeIntensity = Math.max(game.shakeIntensity, intensity);
    game.shakeTimer = Math.max(game.shakeTimer, duration);
    game.shakeDuration = Math.max(game.shakeDuration, game.shakeTimer);
  }

  function spawnConfettiBurst(amount = 110) {
    if (prefersReducedMotion()) return;
    const palette = ['#00f0ff', '#ffd43b', '#39ff14', '#ff3cac', '#ff9f1a', '#ffffff'];
    for (let i = 0; i < amount; i++) {
      game.confetti.push({
        x: Math.random() * ARENA_W,
        y: -20 - Math.random() * 240,
        vx: -70 + Math.random() * 140,
        vy: 110 + Math.random() * 190,
        w: 6 + Math.random() * 7,
        h: 4 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        rotSpd: -5 + Math.random() * 10,
        color: palette[i % palette.length]
      });
    }
  }

  // ------------------------------------------------------------------------
  // 11. PHYSICS, COLLISIONS & GAME LOOP UPDATE
  // ------------------------------------------------------------------------
  function isInsideRotatingShield(target, fx, fy) {
    if (target.type !== 'rotating') return false;
    const angle = Math.atan2(fy - target.y, fx - target.x);
    return isAngleInShieldArc(angle, target.rotation, 0.66);
  }

  function updateTargets(dt) {
    for (const t of game.targets) {
      t.spawnScale = Math.min(1, t.spawnScale + dt * 4.5);
      t.pulse += dt * 4.2;
      t.rotation += t.rotSpeed * dt;
      t.phase += t.freqY * dt;

      t.x += t.vx * dt;
      if (t.x - t.radius < PLAY_BOUNDS.targetMinX) {
        t.x = PLAY_BOUNDS.targetMinX + t.radius;
        t.vx = Math.abs(t.vx);
      } else if (t.x + t.radius > PLAY_BOUNDS.targetMaxX) {
        t.x = PLAY_BOUNDS.targetMaxX - t.radius;
        t.vx = -Math.abs(t.vx);
      }

      if (t.type === 'zigzag') {
        t.y = clamp(
          t.baseY + Math.sin(t.phase) * t.ampY,
          PLAY_BOUNDS.targetMinY + t.radius,
          PLAY_BOUNDS.targetMaxY - t.radius
        );
      }
    }
  }

  function updateObstacles(dt) {
    const moveList = (list) => {
      for (const item of list) {
        item.phase += dt * 5;
        item.x += item.vx * dt;
        const extent = item.kind === 'zone' ? item.radius : item.halfLen;
        if (item.x - extent < item.minX) {
          item.x = item.minX + extent;
          item.vx = Math.abs(item.vx);
        } else if (item.x + extent > item.maxX) {
          item.x = item.maxX - extent;
          item.vx = -Math.abs(item.vx);
        }
      }
    };
    moveList(game.hazards);
    moveList(game.barriers);
  }

  function handleTargetHit(target, idx, f) {
    const dist = Math.hypot(f.x - target.x, f.y - target.y);
    const isPerfect = dist <= target.radius * 0.38;

    game.targetsHit++;
    game.successfulHits++;
    game.combo++;
    if (game.combo > game.bestCombo) game.bestCombo = game.combo;

    const basePts = TARGET_SCORES[target.type] || 100;
    const totalAdded = computeHitPoints(basePts, game.combo, isPerfect);
    game.score += totalAdded;

    const scoreCard = dom.hudScore && dom.hudScore.parentElement;
    if (scoreCard) {
      scoreCard.classList.add('pop');
      setTimeout(() => scoreCard.classList.remove('pop'), 180);
    }

    game.crowdExcitement = 1.0;

    // Visual hit disc feedback (ghost spinning away)
    game.ghostDiscs.push({
      x: target.x,
      y: target.y,
      radius: target.radius,
      color: getTargetPrimaryColor(target.type),
      life: 0.25,
      maxLife: 0.25
    });

    const pColor = getTargetPrimaryColor(target.type);
    spawnBurst(target.x, target.y, pColor, target.type === 'golden' ? 38 : 24, 340);
    spawnShockwave(target.x, target.y, pColor, target.radius * 2.2);
    if (isPerfect) {
      spawnShockwave(target.x, target.y, '#ffd43b', target.radius * 3.1);
    }

    if (target.type === 'golden') {
      addFloatingText(target.x, target.y - 16, `GOLDEN HIT! +${totalAdded}`, '#ffd43b', 27, 1.25);
      triggerShake(6, 0.22);
    } else if (isPerfect) {
      addFloatingText(target.x, target.y - 16, `PERFECT! +${totalAdded}`, '#ffffff', 25, 1.15);
      triggerShake(4.5, 0.16);
    } else {
      addFloatingText(target.x, target.y - 10, `+${totalAdded}`, pColor, 22, 0.95);
      addFloatingText(target.x, target.y - 36, 'NICE SHOT!', '#dffbff', 16, 0.9);
      triggerShake(2.5, 0.1);
    }

    if (game.combo === 3) {
      addFloatingText(ARENA_W * 0.5, 180, 'COMBO x3!', '#00f0ff', 30, 1.15);
      audio.playComboMilestone();
    } else if (game.combo === 5) {
      addFloatingText(ARENA_W * 0.5, 180, 'HOT STREAK!', '#ff9f1a', 34, 1.25);
      audio.playComboMilestone();
    } else if (game.combo === 10) {
      addFloatingText(ARENA_W * 0.5, 180, 'ON FIRE!', '#ff3cac', 38, 1.35);
      audio.playComboMilestone();
    }

    audio.playHit(game.combo, isPerfect, target.type);

    game.targets.splice(idx, 1);
    game.activeFrisbee = null;
    game.reloadTimer = 0.14;

    if (game.targetsHit < game.targetGoal) {
      spawnTarget();
    }

    updateHUD();
    announceStatus(`Target hit! ${game.targetsHit} of ${game.targetGoal}. Score ${game.score}.`);
    evaluatePostThrowState();
  }

  function handleFrisbeeMiss(reasonLabel = 'MISS') {
    if (!game.activeFrisbee) return;
    const f = game.activeFrisbee;
    if (game.combo > 0) {
      addFloatingText(f.x, clamp(f.y, 140, 620), 'COMBO LOST', '#ff8b96', 18, 0.9);
    } else {
      addFloatingText(f.x, clamp(f.y, 140, 620), reasonLabel, '#9eb0d6', 16, 0.75);
    }
    game.combo = 0;
    game.activeFrisbee = null;
    game.reloadTimer = 0.12;
    audio.playMiss();
    updateHUD();
    announceStatus(`Target hit! ${game.targetsHit} of ${game.targetGoal}. Score ${game.score}.`);
    evaluatePostThrowState();
  }

  function handleHazardCollision(hazard, f) {
    game.score = Math.max(0, game.score - 100);
    game.combo = 0;
    game.hazardHits++;

    spawnBurst(f.x, f.y, '#ff4757', 30, 320);
    spawnShockwave(f.x, f.y, '#ff4757', 74);
    triggerShake(9, 0.28);
    addFloatingText(f.x, f.y - 16, 'HAZARD HIT! -100 • COMBO LOST!', '#ff6b81', 21, 1.25);
    audio.playHazard();

    game.activeFrisbee = null;
    game.reloadTimer = 0.2;
    updateHUD();

    if (game.hazardHits >= game.maxHazardHits) {
      triggerGameOver('Hazard collision');
      return;
    }

    evaluatePostThrowState();
  }

  function updateFrisbee(dt) {
    const f = game.activeFrisbee;
    if (!f) return;

    f.flightTime += dt;
    f.spin += f.spinSpeed * dt;

    // Trail snapshot
    if (saveData.settings.particles) {
      f.trail.push({ x: f.x, y: f.y });
      if (f.trail.length > 14) f.trail.shift();
    }

    // Apply wind, air friction, and gravity
    const nextVel = stepVelocity(f.vx, f.vy, game.wind, PHYSICS.gravity, PHYSICS.airDrag, dt);
    f.vx = nextVel.vx;
    f.vy = nextVel.vy;

    const totalDx = f.vx * dt;
    const totalDy = f.vy * dt;
    const moveDist = Math.hypot(totalDx, totalDy);
    const steps = Math.max(1, Math.ceil(moveDist / 6));
    const stepDx = totalDx / steps;
    const stepDy = totalDy / steps;

    for (let s = 0; s < steps; s++) {
      f.x += stepDx;
      f.y += stepDy;

      // Side arena wall bounces
      if (f.x - f.radius < PLAY_BOUNDS.left) {
        f.x = PLAY_BOUNDS.left + f.radius;
        f.vx = Math.abs(f.vx) * PHYSICS.wallBounceRestitution;
        f.bounces++;
        spawnBurst(f.x, f.y, '#00f0ff', 10, 160);
        audio.playBounce();
        if (f.bounces > PHYSICS.maxWallBounces) {
          handleFrisbeeMiss('OUT OF BOUNDS');
          return;
        }
      } else if (f.x + f.radius > PLAY_BOUNDS.right) {
        f.x = PLAY_BOUNDS.right - f.radius;
        f.vx = -Math.abs(f.vx) * PHYSICS.wallBounceRestitution;
        f.bounces++;
        spawnBurst(f.x, f.y, '#00f0ff', 10, 160);
        audio.playBounce();
        if (f.bounces > PHYSICS.maxWallBounces) {
          handleFrisbeeMiss('OUT OF BOUNDS');
          return;
        }
      }

      // Top / bottom boundary exit
      if (f.y + f.radius < PLAY_BOUNDS.top || f.y - f.radius > PLAY_BOUNDS.bottom) {
        handleFrisbeeMiss('MISS');
        return;
      }

      // Check hazard collisions
      for (const h of game.hazards) {
        if (h.kind === 'zone') {
          if (Math.hypot(f.x - h.x, f.y - h.y) <= f.radius + h.radius * 0.85) {
            handleHazardCollision(h, f);
            return;
          }
        } else {
          const res = pointToSegmentDist(f.x, f.y, h.x - h.halfLen, h.y, h.x + h.halfLen, h.y);
          if (res.dist <= f.radius + h.thickness) {
            handleHazardCollision(h, f);
            return;
          }
        }
      }

      // Check solid moving barriers (Level 4)
      for (const b of game.barriers) {
        const res = pointToSegmentDist(f.x, f.y, b.x - b.halfLen, b.y, b.x + b.halfLen, b.y);
        if (res.dist <= f.radius + b.thickness) {
          const push = f.radius + b.thickness - res.dist + 2;
          f.x += res.nx * push;
          f.y += res.ny * push;
          const dot = f.vx * res.nx + f.vy * res.ny;
          f.vx = (f.vx - 2 * dot * res.nx) * 0.86;
          f.vy = (f.vy - 2 * dot * res.ny) * 0.86;
          spawnBurst(f.x, f.y, '#9fb6ff', 10, 180);
          audio.playBounce();
          break;
        }
      }

      // Check target collisions
      for (let i = 0; i < game.targets.length; i++) {
        const t = game.targets[i];
        const dist = Math.hypot(f.x - t.x, f.y - t.y);

        // Rotating shield rim deflection check
        if (t.type === 'rotating') {
          const shieldOuter = t.radius + 11 + f.radius * 0.5;
          const shieldInner = t.radius - 4;
          if (dist <= shieldOuter && dist >= shieldInner && isInsideRotatingShield(t, f.x, f.y)) {
            const nx = (f.x - t.x) / Math.max(1, dist);
            const ny = (f.y - t.y) / Math.max(1, dist);
            f.x = t.x + nx * (shieldOuter + 2);
            f.y = t.y + ny * (shieldOuter + 2);
            const dot = f.vx * nx + f.vy * ny;
            if (dot < 0) {
              f.vx = (f.vx - 2 * dot * nx) * 0.78;
              f.vy = (f.vy - 2 * dot * ny) * 0.78;
            }
            spawnBurst(f.x, f.y, '#ff6b81', 12, 200);
            addFloatingText(t.x, t.y - t.radius - 14, 'BLOCKED!', '#ff8b96', 16, 0.75);
            audio.playBlocked();
            continue;
          }
        }

        if (dist <= t.radius + f.radius * 0.75) {
          handleTargetHit(t, i, f);
          return;
        }
      }
    }

    if (f.flightTime > 3.8 || (f.flightTime > 0.5 && Math.hypot(f.vx, f.vy) < 95)) {
      handleFrisbeeMiss('MISS');
    }
  }

  function evaluatePostThrowState() {
    const cfg = LEVELS[game.currentLevelIndex];
    const accuracy = computeAccuracy(game.successfulHits, game.throwsUsed, 100);

    if (game.targetsHit >= game.targetGoal) {
      if (cfg.minAccuracy > 0 && accuracy < cfg.minAccuracy) {
        // Check if remaining throws could theoretically lift accuracy above threshold
        const maxPossibleAcc = ((game.successfulHits + game.throwsRemaining) / game.throwsTotal) * 100;
        if (game.throwsRemaining > 0 && maxPossibleAcc >= cfg.minAccuracy) {
          spawnTarget();
          addFloatingText(
            ARENA_W * 0.5,
            190,
            `NEED ${cfg.minAccuracy}% ACCURACY! HIT EXTRA TARGETS!`,
            '#ffd43b',
            22,
            1.4
          );
          return;
        }
        triggerGameOver(`Too many missed throws (Accuracy ${accuracy}% < ${cfg.minAccuracy}%)`);
        return;
      }

      completeCurrentLevel();
      return;
    }

    if (game.throwsRemaining <= 0 && !game.activeFrisbee) {
      triggerGameOver('Too many missed throws');
    }
  }

  function completeCurrentLevel() {
    const cfg = LEVELS[game.currentLevelIndex];
    const accuracy = computeAccuracy(game.successfulHits, game.throwsUsed, 100);
    const stars = calculateStars(accuracy, game.timeLeft, cfg.timeLimit, game.bestCombo);

    // Time remaining bonus to score
    const timeBonus = Math.ceil(game.timeLeft) * 15;
    game.score += timeBonus;

    // Persist progression & records
    const rec = saveData.levels[cfg.id];
    const isNewBest = game.score > rec.bestScore;
    rec.completed = true;
    rec.stars = Math.max(rec.stars, stars);
    rec.bestScore = Math.max(rec.bestScore, game.score);
    rec.bestAccuracy = Math.max(rec.bestAccuracy, accuracy);
    rec.bestCombo = Math.max(rec.bestCombo, game.bestCombo);

    if (cfg.id < 5 && saveData.unlockedLevel < cfg.id + 1) {
      saveData.unlockedLevel = cfg.id + 1;
    }

    saveData.career.highestScore = Math.max(saveData.career.highestScore, game.score);
    saveData.career.bestAccuracy = Math.max(saveData.career.bestAccuracy, accuracy);
    saveData.career.bestCombo = Math.max(saveData.career.bestCombo, game.bestCombo);
    saveData.career.totalTargetsHit += game.targetsHit;
    persistSaveData();

    audio.playLevelComplete();
    spawnConfettiBurst(cfg.id === 5 ? 160 : 90);

    if (cfg.id === 5) {
      showFinalVictoryScreen();
      return;
    }

    dom.completeLevelLabel.textContent = `Level ${cfg.id} — ${cfg.name}`;
    if (dom.completeNewBest) {
      dom.completeNewBest.classList.toggle('hidden', !isNewBest);
    }
    dom.completeScore.textContent = game.score.toLocaleString();
    dom.completeAccuracy.textContent = `${accuracy}%`;
    dom.completeTargets.textContent = `${game.targetsHit} / ${cfg.targetGoal}`;
    dom.completeThrows.textContent = `${game.throwsUsed} / ${cfg.throwLimit}`;
    dom.completeCombo.textContent = `x${game.bestCombo}`;
    dom.completeTime.textContent = `${Math.ceil(game.timeLeft)}s`;

    const starSpans = dom.completeStars.querySelectorAll('.star');
    starSpans.forEach((el, idx) => {
      el.classList.remove('earned');
      if (idx < stars) {
        setTimeout(() => el.classList.add('earned'), 120 + idx * 170);
      }
    });

    setGameState('LEVEL_COMPLETE');
    announceStatus(`Level ${cfg.id} complete! Score ${game.score}, ${stars} stars earned.`);
  }

  function showFinalVictoryScreen() {
    let totalScore = 0;
    let bestAcc = 0;
    let bestCombo = 0;
    let completedCount = 0;
    let totalStars = 0;

    for (let i = 1; i <= 5; i++) {
      const r = saveData.levels[i];
      totalScore += r.bestScore;
      bestAcc = Math.max(bestAcc, r.bestAccuracy);
      bestCombo = Math.max(bestCombo, r.bestCombo);
      if (r.completed) completedCount++;
      totalStars += r.stars;
    }

    dom.winTotalScore.textContent = Math.max(totalScore, game.score).toLocaleString();
    dom.winBestAccuracy.textContent = `${Math.max(bestAcc, saveData.career.bestAccuracy)}%`;
    dom.winBestCombo.textContent = `x${Math.max(bestCombo, game.bestCombo)}`;
    dom.winLevelsCompleted.textContent = `${completedCount} / 5`;
    dom.winTotalTargets.textContent = saveData.career.totalTargetsHit.toLocaleString();
    dom.winStarsEarned.textContent = `${totalStars} / 15 ★`;

    setGameState('WIN');
  }

  function triggerGameOver(reason) {
    const cfg = LEVELS[game.currentLevelIndex];
    const accuracy = computeAccuracy(game.successfulHits, game.throwsUsed, 0);

    dom.gameoverReason.textContent = reason;
    dom.gameoverScore.textContent = game.score.toLocaleString();
    dom.gameoverTargets.textContent = `${game.targetsHit} / ${cfg.targetGoal}`;
    dom.gameoverAccuracy.textContent = `${accuracy}%`;
    dom.gameoverCombo.textContent = `x${game.bestCombo}`;

    audio.playGameOver();
    triggerShake(8, 0.25);
    setGameState('GAME_OVER');
    announceStatus(`Game over: ${reason}. Final score ${game.score}.`);
  }

  // ------------------------------------------------------------------------
  // 12. HUD UPDATES (DIRTY CHECKED FOR PERFORMANCE)
  // ------------------------------------------------------------------------
  function updateHUD() {
    const cfg = LEVELS[game.currentLevelIndex];
    const accuracy = computeAccuracy(game.successfulHits, game.throwsUsed, 100);
    const secs = Math.max(0, Math.ceil(game.timeLeft));
    const progressPct = Math.min(100, Math.round((game.targetsHit / cfg.targetGoal) * 100));
    const { sign: windSign, tier: windTier } = getWindTier(game.wind);

    const hudKey = `${cfg.id}|${game.score}|${secs}|${game.targetsHit}|${game.throwsRemaining}|${game.combo}|${accuracy}|${game.hazardHits}|${windSign}|${windTier}`;
    if (hudKey === game.lastHudKey) return;
    game.lastHudKey = hudKey;

    dom.hudLevel.textContent = String(cfg.id);
    dom.hudLevelName.textContent = cfg.name.toUpperCase();
    dom.hudScore.textContent = String(game.score).padStart(4, '0');
    dom.hudTime.textContent = String(secs);

    const ringOffset = 94.25 * (1 - Math.max(0, game.timeLeft / cfg.timeLimit));
    dom.hudTimerRing.style.strokeDashoffset = ringOffset.toFixed(2);
    const lowTime = secs <= 10 && game.state === 'PLAYING';
    dom.hudTimerBox.classList.toggle('warning', lowTime);
    dom.lowTimeVignette.classList.toggle('hidden', !lowTime);

    dom.hudTargets.textContent = `${game.targetsHit} / ${cfg.targetGoal}`;
    dom.hudThrows.textContent = String(game.throwsRemaining);
    dom.hudThrowsPill.classList.toggle(
      'low-throws',
      game.throwsRemaining <= 2 && game.targetsHit < cfg.targetGoal
    );
    dom.hudCombo.textContent = `x${game.combo}`;
    dom.hudComboPill.classList.toggle('hot', game.combo >= 3);

    dom.hudAccuracy.textContent = `${accuracy}%`;
    if (cfg.minAccuracy > 0) {
      dom.hudAccuracyReq.classList.remove('hidden');
      dom.hudAccuracyReq.textContent = `MIN ${cfg.minAccuracy}%`;
      dom.hudAccuracyReq.classList.toggle('warn', game.throwsUsed > 0 && accuracy < cfg.minAccuracy);
    } else {
      dom.hudAccuracyReq.classList.add('hidden');
    }

    if (cfg.hazards.length > 0) {
      dom.hudHazardsPill.classList.remove('hidden');
      dom.hudHazards.textContent = `${game.hazardHits} / ${game.maxHazardHits}`;
    } else {
      dom.hudHazardsPill.classList.add('hidden');
    }

    if (windSign !== 0) {
      dom.hudWind.classList.remove('hidden');
      const arrow = windSign > 0 ? '→' : '←';
      dom.hudWindArrows.textContent = arrow.repeat(windTier);
      const dirWord = windSign > 0 ? 'right' : 'left';
      dom.hudWind.title = `Crosswind blowing ${dirWord} (Strength ${windTier}/3)`;
    } else {
      dom.hudWind.classList.add('hidden');
    }

    dom.hudProgressPct.textContent = `${progressPct}%`;
    dom.hudProgressFill.style.width = `${progressPct}%`;

    // Contextual tutorial hint on Level 1
    if (cfg.id === 1 && game.state === 'PLAYING') {
      if (!game.tutorialFlags.aimed) {
        dom.tutorialHintText.textContent = 'Adjust your angle. (← / → or Move Mouse)';
      } else if (!game.tutorialFlags.powered) {
        dom.tutorialHintText.textContent = 'Charge your power. (↑ / ↓ or Hold SPACE / Click)';
      } else if (!game.tutorialFlags.threw) {
        dom.tutorialHintText.textContent = 'Aim at the moving target — Press SPACE to throw!';
      } else {
        dom.tutorialHintText.textContent = `Great throw! Hit ${cfg.targetGoal - game.targetsHit} more target(s) to clear Rookie Throw.`;
      }
    }
  }

  // ------------------------------------------------------------------------
  // 13. MAIN SIMULATION UPDATE
  // ------------------------------------------------------------------------
  function updateSimulation(dt, nowSec) {
    // Always animate arena ambiance & confetti
    for (const m of bgAmbientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < 40) {
        m.y = 580;
        m.x = Math.random() * ARENA_W;
      }
      if (m.x < 0) m.x += ARENA_W;
      if (m.x > ARENA_W) m.x -= ARENA_W;
    }

    if (game.crowdExcitement > 0) {
      game.crowdExcitement = Math.max(0, game.crowdExcitement - dt * 0.65);
    }

    if (game.state === 'WIN' || game.state === 'LEVEL_COMPLETE') {
      for (const c of game.confetti) {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.rotSpd * dt;
        if (c.y > ARENA_H + 20) {
          if (game.state === 'WIN') {
            c.y = -20;
            c.x = Math.random() * ARENA_W;
          }
        }
      }
    }

    // Visual effects decay
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
      if (p.life <= 0) game.particles.splice(i, 1);
    }

    for (let i = game.shockwaves.length - 1; i >= 0; i--) {
      const sw = game.shockwaves[i];
      sw.life -= dt;
      const pct = 1 - sw.life / sw.maxLife;
      sw.radius = 8 + (sw.maxRadius - 8) * pct;
      if (sw.life <= 0) game.shockwaves.splice(i, 1);
    }

    for (let i = game.ghostDiscs.length - 1; i >= 0; i--) {
      const g = game.ghostDiscs[i];
      g.life -= dt;
      if (g.life <= 0) game.ghostDiscs.splice(i, 1);
    }

    for (let i = game.floatingTexts.length - 1; i >= 0; i--) {
      const ft = game.floatingTexts[i];
      ft.y -= 34 * dt;
      ft.life -= dt;
      if (ft.life <= 0) game.floatingTexts.splice(i, 1);
    }

    if (game.shakeTimer > 0) {
      game.shakeTimer = Math.max(0, game.shakeTimer - dt);
      if (game.shakeTimer === 0) game.shakeIntensity = 0;
    }

    if (game.state !== 'PLAYING') return;

    // Timer countdown
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      updateHUD();
      triggerGameOver('Time expired');
      return;
    }

    // Dynamic wind shift (Levels 4 & 5)
    const cfg = LEVELS[game.currentLevelIndex];
    if (cfg.windDynamic) {
      game.windTimer -= dt;
      if (game.windTimer <= 0) {
        game.windTimer = cfg.windShiftInterval || 12;
        const flip = game.windTarget >= 0 ? -1 : 1;
        game.windTarget = flip * (170 + Math.random() * 100);
        const dirText = game.windTarget > 0 ? 'WIND SHIFT →→→' : '←←← WIND SHIFT';
        addFloatingText(ARENA_W * 0.5, 148, dirText, '#39ff14', 20, 1.15);
      }
      game.wind += (game.windTarget - game.wind) * Math.min(1, dt * 2.5);
    }

    // Wind streaks animation
    if (Math.abs(game.wind) > 15) {
      for (const ws of windStreaks) {
        ws.x += game.wind * 2.4 * dt;
        if (ws.x > ARENA_W + 100) ws.x = -100;
        if (ws.x < -100) ws.x = ARENA_W + 100;
      }
    }

    // Keyboard aim & power controls
    if (game.keys.left) {
      game.aimAngle = clamp(game.aimAngle - 1.75 * dt, -PHYSICS.maxAimAngle, PHYSICS.maxAimAngle);
      game.tutorialFlags.aimed = true;
    }
    if (game.keys.right) {
      game.aimAngle = clamp(game.aimAngle + 1.75 * dt, -PHYSICS.maxAimAngle, PHYSICS.maxAimAngle);
      game.tutorialFlags.aimed = true;
    }
    if (game.keys.up) {
      game.power = clamp(game.power + 0.85 * dt, 0.18, 1.0);
      game.tutorialFlags.powered = true;
    }
    if (game.keys.down) {
      game.power = clamp(game.power - 0.85 * dt, 0.18, 1.0);
      game.tutorialFlags.powered = true;
    }

    // Hold-to-charge sweep (after 130ms tap threshold so tap-to-throw still uses ↑/↓ power)
    if (game.isCharging && !game.slingshotMode) {
      game.chargeHoldElapsed += dt;
      if (game.chargeHoldElapsed > 0.13) {
        game.power += game.powerDir * 0.95 * dt;
        if (game.power >= 1.0) {
          game.power = 1.0;
          game.powerDir = -1;
        } else if (game.power <= 0.18) {
          game.power = 0.18;
          game.powerDir = 1;
        }
        game.tutorialFlags.powered = true;
      }
    }

    if (game.reloadTimer > 0) game.reloadTimer = Math.max(0, game.reloadTimer - dt);
    if (game.throwAnimTimer > 0) game.throwAnimTimer = Math.max(0, game.throwAnimTimer - dt);

    updateTargets(dt);
    updateObstacles(dt);
    updateFrisbee(dt);
    updateHUD();
  }

  // ------------------------------------------------------------------------
  // 14. CANVAS RENDERING ENGINE
  // ------------------------------------------------------------------------
  function getTargetPrimaryColor(type) {
    switch (type) {
      case 'fast': return '#39ff14';
      case 'zigzag': return '#ff3cac';
      case 'rotating': return '#5b8cff';
      case 'bonus': return '#ff9f1a';
      case 'golden': return '#ffd43b';
      default: return '#00f0ff';
    }
  }

  const skyGrad = ctx.createLinearGradient(0, 0, 0, ARENA_H);
  skyGrad.addColorStop(0, '#070b1e');
  skyGrad.addColorStop(0.55, '#11173d');
  skyGrad.addColorStop(0.75, '#1c1544');
  skyGrad.addColorStop(1, '#082722');

  const turfGrad = ctx.createLinearGradient(0, 520, 0, ARENA_H);
  turfGrad.addColorStop(0, '#0a3d30');
  turfGrad.addColorStop(0.5, '#0d4e3b');
  turfGrad.addColorStop(1, '#073125');

  function renderArenaBackground(nowSec) {
    // Deep stadium night sky
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);

    // Volumetric moving stadium light beams
    ctx.save();
    const sweep1 = Math.sin(nowSec * 0.55) * 0.16;
    const sweep2 = Math.cos(nowSec * 0.48) * 0.16;

    drawLightBeam(95, 45, 0.42 + sweep1, 760, 'rgba(0, 220, 255, 0.08)');
    drawLightBeam(ARENA_W - 95, 45, Math.PI - 0.42 + sweep2, 760, 'rgba(138, 86, 255, 0.09)');
    drawLightBeam(ARENA_W * 0.5, -20, Math.PI * 0.5 + Math.sin(nowSec * 0.35) * 0.12, 680, 'rgba(255, 255, 255, 0.045)');
    ctx.restore();

    // Stadium floodlight towers
    drawFloodlightTower(70, 50);
    drawFloodlightTower(ARENA_W - 70, 50);

    // Grandstand tiers & animated crowd silhouettes
    ctx.fillStyle = '#0d1332';
    ctx.fillRect(0, 465, ARENA_W, 85);

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 515);
    ctx.lineTo(ARENA_W, 515);
    ctx.stroke();

    const cheerSpeed = 2.4 + game.crowdExcitement * 9;
    const cheerAmp = 1.6 + game.crowdExcitement * 7;
    for (const fan of stadiumCrowd) {
      const bob = Math.sin(nowSec * cheerSpeed + fan.phase) * cheerAmp;
      ctx.fillStyle = fan.color;
      ctx.beginPath();
      ctx.arc(fan.x, fan.y + bob, fan.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(fan.x - fan.r * 0.9, fan.y + bob + 4, fan.r * 1.8, 16);
    }

    // Illuminated emerald turf field
    ctx.fillStyle = turfGrad;
    ctx.fillRect(0, 520, ARENA_W, ARENA_H - 520);

    // Turf mowed stripes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.028)';
    for (let x = 0; x < ARENA_W; x += 128) {
      if ((x / 128) % 2 === 0) {
        ctx.fillRect(x, 520, 64, ARENA_H - 520);
      }
    }

    // Field markings & glowing sideline border
    ctx.strokeStyle = 'rgba(130, 255, 215, 0.25)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(26, 522);
    ctx.lineTo(ARENA_W - 26, 522);
    ctx.stroke();

    // Throwing circle arcs
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(PLAYER_X, PLAYER_Y + 6, 95, 34, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.ellipse(PLAYER_X, PLAYER_Y + 6, 170, 58, 0, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Arena side wall bounce rails
    ctx.fillStyle = 'rgba(0, 240, 255, 0.16)';
    ctx.fillRect(16, PLAY_BOUNDS.top, 10, PLAY_BOUNDS.bottom - PLAY_BOUNDS.top);
    ctx.fillRect(ARENA_W - 26, PLAY_BOUNDS.top, 10, PLAY_BOUNDS.bottom - PLAY_BOUNDS.top);

    // Floating background particles
    if (saveData.settings.particles) {
      for (const m of bgAmbientMotes) {
        ctx.fillStyle = `rgba(140, 235, 255, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Wind streaks on field sky when active
    if (Math.abs(game.wind) > 15 && game.state === 'PLAYING') {
      ctx.save();
      ctx.lineCap = 'round';
      for (const ws of windStreaks) {
        ctx.strokeStyle = `rgba(90, 255, 175, ${ws.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ws.x, ws.y);
        ctx.lineTo(ws.x + (game.wind > 0 ? ws.len : -ws.len), ws.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawLightBeam(ox, oy, angle, length, color) {
    const spread = 0.22;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(angle - spread) * length, oy + Math.sin(angle - spread) * length);
    ctx.lineTo(ox + Math.cos(angle + spread) * length, oy + Math.sin(angle + spread) * length);
    ctx.closePath();
    ctx.fill();
  }

  function drawFloodlightTower(x, y) {
    ctx.save();
    ctx.fillStyle = '#202b5c';
    ctx.fillRect(x - 16, y - 10, 32, 18);
    ctx.fillStyle = '#b8f7ff';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(x + i * 9, y - 1, 3.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderObstacles(nowSec) {
    // Moving Hazards & Animated Hazard Zones (Levels 3 & 5)
    for (const h of game.hazards) {
      ctx.save();
      const pulse = 0.65 + 0.35 * Math.sin(nowSec * 9 + h.phase);

      if (h.kind === 'zone') {
        ctx.translate(h.x, h.y);
        ctx.shadowColor = '#ff2e63';
        ctx.shadowBlur = 18 * pulse;

        // Pulsing danger field
        const zoneGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, h.radius);
        zoneGrad.addColorStop(0, 'rgba(255, 190, 90, 0.85)');
        zoneGrad.addColorStop(0.5, 'rgba(255, 46, 99, 0.45)');
        zoneGrad.addColorStop(1, 'rgba(255, 46, 99, 0.08)');
        ctx.fillStyle = zoneGrad;
        ctx.beginPath();
        ctx.arc(0, 0, h.radius * (0.95 + pulse * 0.08), 0, Math.PI * 2);
        ctx.fill();

        // Rotating dashed warning perimeter
        ctx.rotate(nowSec * 2.2 + h.phase);
        ctx.strokeStyle = '#ff4757';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated inner hazard X pattern
        ctx.rotate(-nowSec * 4.4);
        ctx.strokeStyle = '#ffd5dd';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-10, -10);
        ctx.lineTo(10, 10);
        ctx.moveTo(10, -10);
        ctx.lineTo(-10, 10);
        ctx.stroke();
      } else {
        // Outer crimson glow
        ctx.shadowColor = '#ff3b5c';
        ctx.shadowBlur = 18 * pulse;

        // Energy bar body
        const grad = ctx.createLinearGradient(h.x - h.halfLen, h.y, h.x + h.halfLen, h.y);
        grad.addColorStop(0, '#ff2e63');
        grad.addColorStop(0.5, '#ff9a3c');
        grad.addColorStop(1, '#ff2e63');

        ctx.strokeStyle = grad;
        ctx.lineWidth = h.thickness * 1.75;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(h.x - h.halfLen, h.y);
        ctx.lineTo(h.x + h.halfLen, h.y);
        ctx.stroke();

        // Core plasma filament
        ctx.strokeStyle = '#fff0f3';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(h.x - h.halfLen + 8, h.y);
        ctx.lineTo(h.x + h.halfLen - 8, h.y);
        ctx.stroke();

        // End node caps
        [-1, 1].forEach((side) => {
          const cx = h.x + side * h.halfLen;
          ctx.fillStyle = '#2b0918';
          ctx.strokeStyle = '#ff6b81';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, h.y, h.thickness * 1.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      }

      ctx.restore();
    }

    // Solid Deflector Barriers (Level 4)
    for (const b of game.barriers) {
      ctx.save();
      ctx.shadowColor = '#70a1ff';
      ctx.shadowBlur = 12;

      ctx.strokeStyle = '#4868b8';
      ctx.lineWidth = b.thickness * 1.85;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x - b.halfLen, b.y);
      ctx.lineTo(b.x + b.halfLen, b.y);
      ctx.stroke();

      ctx.strokeStyle = '#d6e4ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x - b.halfLen + 6, b.y);
      ctx.lineTo(b.x + b.halfLen - 6, b.y);
      ctx.stroke();

      ctx.restore();
    }
  }

  function renderTargets(nowSec) {
    for (const t of game.targets) {
      ctx.save();
      ctx.translate(t.x, t.y);
      const scale = t.spawnScale * (1 + Math.sin(t.pulse) * 0.03);
      ctx.scale(scale, scale);

      const primary = getTargetPrimaryColor(t.type);
      ctx.shadowColor = primary;
      ctx.shadowBlur = t.type === 'golden' ? 24 : 15;

      // Outer ring
      ctx.fillStyle = '#10183a';
      ctx.strokeStyle = primary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Middle ring
      ctx.fillStyle = t.type === 'golden' ? '#fff7c2' : '#eef5ff';
      ctx.beginPath();
      ctx.arc(0, 0, t.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();

      // Inner ring
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.arc(0, 0, t.radius * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // Bullseye core
      ctx.fillStyle = t.type === 'golden' ? '#ff9f1a' : '#ff3b5c';
      ctx.beginPath();
      ctx.arc(0, 0, t.radius * 0.25, 0, Math.PI * 2);
      ctx.fill();

      if (t.type === 'golden' || t.type === 'bonus') {
        const starR = t.radius * 0.2;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -starR);
        ctx.lineTo(starR * 0.35, -starR * 0.35);
        ctx.lineTo(starR, 0);
        ctx.lineTo(starR * 0.35, starR * 0.35);
        ctx.lineTo(0, starR);
        ctx.lineTo(-starR * 0.35, starR * 0.35);
        ctx.lineTo(-starR, 0);
        ctx.lineTo(-starR * 0.35, -starR * 0.35);
        ctx.closePath();
        ctx.fill();
      }

      // Type-specific visual accents
      if (t.type === 'fast') {
        const dir = t.vx >= 0 ? -1 : 1;
        ctx.strokeStyle = 'rgba(57, 255, 20, 0.75)';
        ctx.lineWidth = 2.5;
        for (let k = 1; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(dir * (t.radius + 6 + k * 7), -7);
          ctx.lineTo(dir * (t.radius + 14 + k * 7), 0);
          ctx.lineTo(dir * (t.radius + 6 + k * 7), 7);
          ctx.stroke();
        }
      } else if (t.type === 'zigzag') {
        ctx.strokeStyle = '#ff3cac';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, t.radius + 6, nowSec * 3, nowSec * 3 + Math.PI * 1.4);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (t.type === 'rotating') {
        ctx.save();
        ctx.rotate(t.rotation);
        ctx.strokeStyle = '#ff4757';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        // Two opposite armored shield arcs
        ctx.beginPath();
        ctx.arc(0, 0, t.radius + 8, -0.66, 0.66);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, t.radius + 8, Math.PI - 0.66, Math.PI + 0.66);
        ctx.stroke();
        ctx.restore();
      } else if (t.type === 'bonus' || t.type === 'golden') {
        const pts = t.type === 'golden' ? '+500' : '+250';
        ctx.fillStyle = t.type === 'golden' ? '#ffd43b' : '#ffb84d';
        ctx.font = '800 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pts, 0, -t.radius - 8);

        if (t.type === 'golden') {
          for (let s = 0; s < 4; s++) {
            const ang = nowSec * 2.8 + (s * Math.PI) / 2;
            const sx = Math.cos(ang) * (t.radius + 9);
            const sy = Math.sin(ang) * (t.radius + 9);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(sx, sy, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.restore();
    }

    // Popped target hit flashes
    for (const g of game.ghostDiscs) {
      const t = 1 - g.life / g.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.translate(g.x, g.y);
      ctx.scale(1 + t * 0.45, 1 + t * 0.45);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, g.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function renderAimAndThrower() {
    const ready = canPrepareThrow();

    // Aim Line, Direction Arrow & Power Meter
    if (ready && game.state === 'PLAYING') {
      const speed = PHYSICS.minSpeed + (PHYSICS.maxSpeed - PHYSICS.minSpeed) * game.power;
      let px = PLAYER_X + Math.sin(game.aimAngle) * 28;
      let py = PLAYER_Y - Math.cos(game.aimAngle) * 28;
      let vx = Math.sin(game.aimAngle) * speed;
      let vy = -Math.cos(game.aimAngle) * speed;

      const simDt = 0.032;
      const previewSteps = 12;
      const dots = [];

      for (let i = 0; i < previewSteps; i++) {
        const drag = Math.exp(-PHYSICS.airDrag * simDt);
        vx = (vx + game.wind * 0.35 * simDt) * drag; // Partial wind hint so player still predicts full curve
        vy = (vy + PHYSICS.gravity * simDt) * drag;
        px += vx * simDt;
        py += vy * simDt;
        dots.push({ x: px, y: py });
      }

      // Dotted trajectory line
      for (let i = 0; i < dots.length; i++) {
        const alpha = 0.78 * (1 - i / (dots.length + 1));
        ctx.fillStyle = `rgba(0, 240, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(dots[i].x, dots[i].y, 3.6 - i * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Direction Arrowhead
      const tipX = PLAYER_X + Math.sin(game.aimAngle) * 108;
      const tipY = PLAYER_Y - Math.cos(game.aimAngle) * 108;
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(game.aimAngle);
      ctx.fillStyle = '#00f0ff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(7, 5);
      ctx.lineTo(0, 1);
      ctx.lineTo(-7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Power Meter Arc around Thrower + Linear Gauge
      ctx.save();
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.arc(PLAYER_X, PLAYER_Y, 54, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();

      const pwrColor =
        game.power > 0.8 ? '#ff5e3a' : game.power > 0.5 ? '#ffd43b' : '#39ff14';
      const pwrEnd = Math.PI * 1.1 + Math.PI * 0.8 * game.power;
      ctx.strokeStyle = pwrColor;
      ctx.shadowColor = pwrColor;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(PLAYER_X, PLAYER_Y, 54, Math.PI * 1.1, pwrEnd);
      ctx.stroke();

      // Power bar pill right of thrower
      const barX = PLAYER_X + 76;
      const barY = PLAYER_Y - 46;
      const barW = 14;
      const barH = 74;
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(10, 18, 44, 0.84)';
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      drawRoundedRect(ctx, barX, barY, barW, barH, 7);
      ctx.fill();
      ctx.stroke();

      const fillH = (barH - 4) * game.power;
      ctx.fillStyle = pwrColor;
      ctx.beginPath();
      drawRoundedRect(ctx, barX + 2, barY + barH - 2 - fillH, barW - 4, fillH, 5);
      ctx.fill();

      ctx.fillStyle = '#e6f2ff';
      ctx.font = '800 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`PWR ${Math.round(game.power * 100)}%`, barX + 20, barY + 41);

      // Slingshot pull-line when dragging below the thrower
      if (game.isCharging && game.slingshotMode && game.slingshotPos) {
        ctx.strokeStyle = pwrColor;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(PLAYER_X, PLAYER_Y);
        ctx.lineTo(game.slingshotPos.x, game.slingshotPos.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = pwrColor;
        ctx.beginPath();
        ctx.arc(game.slingshotPos.x, game.slingshotPos.y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (game.state === 'PLAYING' && game.reloadTimer > 0 && !game.activeFrisbee && game.throwsRemaining > 0) {
      const pct = clamp(1 - game.reloadTimer / 0.2, 0, 1);
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(PLAYER_X, PLAYER_Y, 44, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
      ctx.stroke();
      ctx.restore();
    }

    // Stylized Athlete / Thrower
    ctx.save();
    ctx.translate(PLAYER_X, PLAYER_Y);

    // Shadow on turf
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 28, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const lean = game.aimAngle * 0.35 + (game.throwAnimTimer > 0 ? 0.25 : 0);
    ctx.rotate(lean);

    // Torso / Jersey
    const jerseyGrad = ctx.createLinearGradient(-16, -24, 16, 18);
    jerseyGrad.addColorStop(0, '#00c6ff');
    jerseyGrad.addColorStop(1, '#0052cc');
    ctx.fillStyle = jerseyGrad;
    ctx.beginPath();
    drawRoundedRect(ctx, -14, -18, 28, 34, 9);
    ctx.fill();

    // Jersey number stripe
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('07', 0, 4);

    // Head & Visor
    ctx.fillStyle = '#18244d';
    ctx.beginPath();
    ctx.arc(0, -29, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(-7, -32, 14, 4);

    // Throwing arm holding frisbee when ready
    ctx.strokeStyle = '#89d4ff';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (game.throwAnimTimer > 0) {
      ctx.moveTo(10, -10);
      ctx.lineTo(4, -34);
    } else {
      ctx.moveTo(11, -10);
      ctx.lineTo(20, -22);
    }
    ctx.stroke();

    ctx.restore();

    // Draw ready frisbee in hand
    if (ready && game.state === 'PLAYING') {
      const handX = PLAYER_X + Math.sin(game.aimAngle) * 24;
      const handY = PLAYER_Y - Math.cos(game.aimAngle) * 24;
      drawFrisbeeDisc(handX, handY, PHYSICS.frisbeeRadius * 0.85, game.aimAngle);
    }
  }

  function drawFrisbeeDisc(x, y, r, spinAngle, showShadow = false, tiltAngle = 0) {
    ctx.save();

    if (showShadow) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x + 8, y + 16, r * 0.9, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(x, y);
    if (tiltAngle !== 0) {
      ctx.rotate(tiltAngle);
      ctx.scale(1, 0.88);
    }
    ctx.rotate(spinAngle);

    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 16;

    // Outer glowing rim
    const rimGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.15, 0, 0, r);
    rimGrad.addColorStop(0, '#ffffff');
    rimGrad.addColorStop(0.55, '#00e5ff');
    rimGrad.addColorStop(1, '#0066ff');

    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner flight ring
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    // Spin indicator arcs so rotation is visibly crisp
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, Math.PI, Math.PI + 0.9);
    ctx.stroke();

    // Specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.28, r * 0.28, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function renderActiveFrisbee() {
    const f = game.activeFrisbee;
    if (!f) return;

    // Motion trail (gold tint after wall/barrier rebound)
    if (saveData.settings.particles && f.trail.length > 1) {
      const trailRgb = f.bounces > 0 ? '255, 212, 59' : '0, 240, 255';
      for (let i = 0; i < f.trail.length; i++) {
        const pt = f.trail[i];
        const ratio = (i + 1) / f.trail.length;
        ctx.fillStyle = `rgba(${trailRgb}, ${ratio * 0.34})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, f.radius * ratio * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tiltAngle = clamp(f.vx / 1400, -0.35, 0.35);
    drawFrisbeeDisc(f.x, f.y, f.radius, f.spin, true, tiltAngle);
  }

  function renderParticlesAndPopups() {
    // Shockwaves
    for (const sw of game.shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of game.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Confetti (Level complete / Win)
    for (const c of game.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }

    // Floating score / feedback popups
    for (const ft of game.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `900 ${ft.size}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(5, 10, 26, 0.9)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function renderFrame(nowSec) {
    ctx.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
    ctx.save();
    if (game.shakeTimer > 0 && game.shakeIntensity > 0) {
      const mag = game.shakeIntensity * (game.shakeTimer / Math.max(0.01, game.shakeDuration));
      const sx = (Math.random() * 2 - 1) * mag;
      const sy = (Math.random() * 2 - 1) * mag;
      ctx.translate(sx, sy);
    }

    renderArenaBackground(nowSec);

    if (
      game.state === 'PLAYING' ||
      game.state === 'PAUSED' ||
      game.state === 'TUTORIAL_INTRO' ||
      game.state === 'LEVEL_COMPLETE' ||
      game.state === 'GAME_OVER'
    ) {
      renderObstacles(nowSec);
      renderTargets(nowSec);
      renderAimAndThrower();
      renderActiveFrisbee();
    }

    renderParticlesAndPopups();
    ctx.restore();
  }

  // ------------------------------------------------------------------------
  // 15. INITIALIZATION & ANIMATION LOOP
  // ------------------------------------------------------------------------
  let lastTimestamp = 0;

  function gameLoop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
    lastTimestamp = timestamp;

    updateSimulation(dt, timestamp / 1000);
    renderFrame(timestamp / 1000);

    requestAnimationFrame(gameLoop);
  }

  function runLoadingSequence() {
    setGameState('LOADING');
    let progress = 0;
    const loaderInterval = setInterval(() => {
      progress = Math.min(100, progress + 7);
      dom.loadingBarFill.style.width = `${progress}%`;
      if (progress >= 100) {
        clearInterval(loaderInterval);
        setTimeout(() => {
          if (game.state === 'LOADING') {
            setGameState('MENU');
          }
        }, 160);
      }
    }, 65);
  }

  function init() {
    syncCanvasResolution();
    window.addEventListener('resize', syncCanvasResolution);
    bindUIEvents();
    syncSettingsUI();
    refreshMenuCareerStats();
    runLoadingSequence();
    requestAnimationFrame(gameLoop);
  }

  init();
})();
