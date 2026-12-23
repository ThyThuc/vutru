(() => {
  'use strict';

  // ============================================================
  // 1. CẤU HÌNH & HẰNG SỐ
  // ============================================================
  const COLORS = {
    bg: '#090e15',
    cyan: '#e4b57b',
    pink: '#d87667',
    amber: '#e9c58a',
    green: '#acc49b',
    purple: '#91aaa4',
    red: '#dd725f',
    white: '#f1ead9',
  };

  const MODES = {
    survival: { name: 'Chiến tuyến Nova', label: 'CHIẾN TUYẾN NOVA' },
    timeattack: { name: 'Đột kích 90 giây', label: 'ĐỘT KÍCH 90S' },
    bossrush: { name: 'Săn chúa đàn', label: 'SĂN CHÚA ĐÀN' },
    aimarena: { name: 'Vùng nhiễu xạ', label: 'VÙNG NHIỄU XẠ' },
  };
  const SECTORS = ['NEBULA-01', 'CALYPSO-02', 'EMBER-03', 'DREADNOUGHT-04'];

  const DIFFICULTIES = {
    easy: { name: 'Tập sự', hpMult: 0.8, dmgMult: 0.75, speedMult: 0.9, spawnMult: 1.15, scoreMult: 0.9 },
    normal: { name: 'Phi công', hpMult: 1.0, dmgMult: 1.0, speedMult: 1.0, spawnMult: 1.0, scoreMult: 1.0 },
    hard: { name: 'Át chủ bài', hpMult: 1.35, dmgMult: 1.3, speedMult: 1.15, spawnMult: 0.82, scoreMult: 1.35 },
  };

  const WEAPONS = [
    {
      id: 0,
      name: 'Photon Blaster',
      color: COLORS.cyan,
      fireRate: 0.14,
      damage: 20,
      speed: 920,
      pellets: 1,
      spread: 0.04,
      recoil: 3.5,
      knockback: 120,
      pierce: 0,
      life: 1.15,
      radius: 5,
      type: 'pulse',
    },
    {
      id: 1,
      name: 'Ion Scatter',
      color: COLORS.amber,
      fireRate: 0.5,
      damage: 14,
      speed: 780,
      pellets: 6,
      spread: 0.34,
      recoil: 9.5,
      knockback: 290,
      pierce: 0,
      life: 0.45,
      radius: 4.5,
      type: 'shotgun',
    },
    {
      id: 2,
      name: 'Rail Lance',
      color: COLORS.purple,
      fireRate: 0.78,
      damage: 88,
      speed: 1400,
      pellets: 1,
      spread: 0.008,
      recoil: 11,
      knockback: 240,
      pierce: 99,
      life: 0.28,
      radius: 6,
      type: 'railgun',
    },
    {
      id: 3,
      name: 'Nova Torpedo',
      color: COLORS.pink,
      fireRate: 0.62,
      damage: 58,
      speed: 560,
      pellets: 1,
      spread: 0.03,
      recoil: 8,
      knockback: 310,
      pierce: 0,
      life: 1.35,
      radius: 10,
      blastRadius: 118,
      type: 'nova',
    },
  ];

  const MAGAZINES = [100, 20, 12, 10];
  const RELOAD_TIMES = [1.65, 2.1, 2.2, 2.5];
  const HEALTH_REGEN = { delay: 6, perSecond: 5 };

  const UPGRADE_POOL = [
    { id: 'dmg', title: 'Lõi phản ứng nóng', desc: 'Tăng +20% sát thương của mọi vũ khí.', apply: (p) => { p.dmgMult += 0.2; } },
    { id: 'firerate', title: 'Cuộn cảm tăng tốc', desc: 'Tăng +18% tốc độ khai hỏa.', apply: (p) => { p.fireRateMult *= 0.85; } },
    { id: 'pierce', title: 'Đầu đạn xuyên pha', desc: 'Tia bắn xuyên thêm +1 sinh vật.', apply: (p) => { p.bonusPierce += 1; } },
    { id: 'bounce', title: 'Tinh thể hồi quy', desc: 'Đạn bật lại thêm +1 lần khi chạm rìa.', apply: (p) => { p.bonusBounce += 1; } },
    { id: 'hp', title: 'Gel vá thân tàu', desc: '+25 thân tàu tối đa và hồi ngay 35.', apply: (p) => { p.maxHp += 25; p.hp = Math.min(p.maxHp, p.hp + 35); } },
    { id: 'shield', title: 'Mảng khiên phụ', desc: '+30 khiên tối đa và nạp đầy khiên.', apply: (p) => { p.maxShield += 30; p.shield = p.maxShield; } },
    { id: 'magnet', title: 'Tụ trường hấp dẫn', desc: 'Hút lõi năng lượng từ xa hơn (+90px).', apply: (p) => { p.magnetRadius += 90; } },
    { id: 'dash', title: 'Vòi phụt ion', desc: 'Giảm 20% hồi chiêu lướt và +10% tốc độ.', apply: (p) => { p.dashCooldown *= 0.8; p.moveSpeed *= 1.1; } },
    { id: 'crit', title: 'Ống ngắm lượng tử', desc: '+12% chí mạng (x1.9 sát thương).', apply: (p) => { p.critChance = Math.min(0.75, p.critChance + 0.12); } },
    { id: 'multishot', title: 'Bộ chia chùm tia', desc: 'Bắn thêm +1 tia phụ mỗi lần khai hỏa.', apply: (p) => { p.extraShots += 1; } },
  ];

  const LIMITS = {
    particles: 260,
    shells: 65,
    floatingTexts: 80,
  };

  // ============================================================
  // 2. HỆ THỐNG ÂM THANH WEB AUDIO API (TỔNG HỢP)
  // ============================================================
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }
    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    _tone(type, freqStart, freqEnd, duration, gainVal = 0.12, delay = 0) {
      if (!this.enabled || !this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freqStart), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + duration);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainVal, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.01);
    }
    _noise(duration, filterFreq = 800, gainVal = 0.12) {
      if (!this.enabled || !this.ctx) return;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = this.ctx.createGain();
      const t = this.ctx.currentTime;
      gain.gain.setValueAtTime(gainVal, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t);
    }
    shoot(type) {
      if (!this.enabled) return;
      if (type === 'pulse') {
        this._noise(.085, 2600, .15);
        this._tone('triangle', 150, 45, .07, .09);
      } else if (type === 'shotgun') {
        this._noise(.2, 1900, .22);
        this._tone('triangle', 110, 32, .19, .15);
      } else if (type === 'railgun') {
        this._noise(.23, 3000, .2);
        this._tone('triangle', 165, 35, .2, .12);
      } else if (type === 'nova') {
        this._noise(.16, 700, .18);
        this._tone('sine', 100, 35, .22, .15);
      }
    }
    explosion(big = false) {
      this._noise(big ? 0.42 : 0.2, big ? 600 : 950, big ? 0.25 : 0.14);
      this._tone('sine', big ? 130 : 180, 35, big ? 0.38 : 0.18, big ? 0.2 : 0.11);
    }
    hit(combo = 1) {
      const pitch = Math.min(1.9, 1 + combo * 0.05);
      this._tone('square', 280 * pitch, 140 * pitch, 0.045, 0.045);
    }
    pickup() {
      this._tone('sine', 540, 880, 0.09, 0.1);
      this._tone('triangle', 760, 1240, 0.11, 0.09, 0.06);
    }
    dash() {
      this._noise(0.16, 1800, 0.1);
      this._tone('sine', 420, 160, 0.15, 0.08);
    }
    bossWarn() {
      this._tone('sawtooth', 150, 95, 0.32, 0.14);
      this._tone('sawtooth', 150, 95, 0.32, 0.14, 0.36);
    }
    levelUp() {
      [523, 659, 784, 1046].forEach((f, i) => {
        this._tone('triangle', f, f * 1.03, 0.16, 0.09, i * 0.07);
      });
    }
    bombBad() {
      this._tone('sawtooth', 190, 55, 0.3, 0.18);
      this._noise(0.25, 450, 0.2);
    }
    comboUp(combo) {
      const base = Math.min(1000, 360 + combo * 35);
      this._tone('sine', base, base * 1.25, 0.08, 0.06);
    }
  }

  // ============================================================
  // 3. QUẢN LÝ TRẠNG THÁI & LƯU KỶ LỤC
  // ============================================================
  const sfx = new SoundFX();
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const device = window.gameDevice;
  const battlefield = new BattlefieldRenderer(ctx);

  let width = device.state.width;
  let height = device.state.height;
  let dpr = device.pixelRatio;

  let isTouchDevice = device.state.touch;
  let sceneDirty = true;
  let hudElapsed = 0;
  let displayedBuffs = '';

  const BEST_KEY = 'starfall_xeno_best_v1';
  let bestScores = { survival: 0, timeattack: 0, bossrush: 0, aimarena: 0 };
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (raw && raw.length <= 512) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
        for (const mode of Object.keys(bestScores)) {
          const value = saved[mode];
          if (Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000_000_000) {
            bestScores[mode] = value;
          }
        }
      }
    }
  } catch (_) {}

  function saveBestScores() {
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(bestScores));
    } catch (_) {}
  }

  // DOM helpers
  const $ = (id) => document.getElementById(id);
  const hudEl = $('hud');
  const menuOverlay = $('menuOverlay');
  const upgradeOverlay = $('upgradeOverlay');
  const pauseOverlay = $('pauseOverlay');
  const gameOverOverlay = $('gameOverOverlay');
  const bannerEl = $('banner');
  const bannerText = $('bannerText');

  // Trạng thái toàn cục
  let gameState = 'menu'; // 'menu' | 'playing' | 'upgrade' | 'paused' | 'gameover'
  let selectedMode = 'survival';
  let selectedDiff = 'normal';
  let shakeEnabled = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let autoFire = false;

  // Input state
  const keys = {};
  const mouse = { x: width / 2, y: height / 2, down: false, rightDown: false };
  const touchMove = { active: false, id: null, startX: 0, startY: 0, dx: 0, dy: 0 };
  const touchAim = { active: false, id: null, startX: 0, startY: 0, dx: 0, dy: 0 };

  // Camera & Juice
  const cam = { x: 0, y: 0, shake: 0 };
  let hitstop = 0;
  let crosshairSpread = 0;
  let bannerTimer = 0;

  // Thực thể game
  let player = null;
  let bullets = [];
  let enemyBullets = [];
  let enemies = [];
  let bosses = [];
  let pickups = [];
  let particles = [];
  let shells = [];
  let shockwaves = [];
  let rails = [];
  let afterimages = [];
  let floatingTexts = [];
  let targets = []; // cho Aim Arena
  let telegraphs = []; // cảnh báo đỏ

  // Thống kê trận
  let score = 0;
  let combo = 1;
  let maxCombo = 1;
  let comboTimer = 0;
  let kills = 0;
  let shotsFired = 0;
  let shotsHit = 0;
  let elapsedTime = 0;
  let modeTimer = 90;
  let wave = 1;
  let waveSpawnRemaining = 0;
  let spawnTimer = 0;
  let arenaEnemyTimer = 0;
  let timedBossSpawned = false;
  let arenaBossSpawned = false;
  let bossRushIndex = 0;
  let reactionTimes = [];
  let bestAimStreak = 0;
  let currentAimStreak = 0;
  let buffs = { rapid: 0, doubleScore: 0 };
  let lastUpgradeOptions = [];

  // ============================================================
  // 4. RESIZE & KHỞI TẠO NỀN MENU
  // ============================================================
  function resizeCanvas() {
    const previousWidth = width, previousHeight = height;
    const next = device.state;
    const rotated = (width > height) !== next.landscape;
    const inputChanged = isTouchDevice !== next.touch;
    width = next.width;
    height = next.height;
    isTouchDevice = next.touch;
    dpr = device.pixelRatio;
    const pixelWidth = Math.max(1, Math.floor(width * dpr));
    const pixelHeight = Math.max(1, Math.floor(height * dpr));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    battlefield.setQuality(device.settings);
    if (battlefield.width !== width || battlefield.height !== height) battlefield.rebuild(width, height);
    LIMITS.particles = device.settings.particles;
    LIMITS.shells = device.settings.shells;
    LIMITS.floatingTexts = device.settings.texts;
    particles.splice(0, Math.max(0, particles.length - LIMITS.particles));
    shells.splice(0, Math.max(0, shells.length - LIMITS.shells));
    const field = device.playfield;
    if (player) {
      player.x *= width / previousWidth;
      player.y *= height / previousHeight;
      player.x = clamp(player.x, field.left + player.radius, field.right - player.radius);
      player.y = clamp(player.y, field.top + player.radius, field.bottom - player.radius);
      battlefield.resolveCover(player);
    }
    for (const target of targets) {
      target.x = clamp(target.x * width / previousWidth, field.left + target.radius, field.right - target.radius);
      target.y = clamp(target.y * height / previousHeight, field.top + target.radius, field.bottom - target.radius);
    }
    for (const boss of bosses) {
      boss.radius = Math.min(boss.baseRadius, Math.max(18, field.height * .23));
      boss.x = clamp(boss.x * width / previousWidth, field.left + boss.radius, field.right - boss.radius);
      if (boss.y >= 0) boss.y = clamp(boss.y * height / previousHeight, field.top + boss.radius, field.bottom - boss.radius);
      boss.targetY = field.top + boss.radius + (field.height > 150 ? 8 : 0);
    }
    // Thanh địa chỉ hiện/ẩn không được hủy phím hoặc cần đang giữ.
    if (inputChanged || rotated) clearInput();
    if (rotated && gameState === 'playing') togglePause();
    syncTouchControls();
    sceneDirty = true;
  }
  device.addEventListener('change', resizeCanvas);
  resizeCanvas();

  function syncTouchControls() {
    const visible = isTouchDevice && gameState === 'playing';
    for (const id of ['moveJoystick', 'aimJoystick', 'touchDashBtn']) $(id).style.display = visible ? 'flex' : 'none';
    canvas.classList.toggle('playing-cursor', gameState === 'playing' && !isTouchDevice);
    $('hudReloadLabel').textContent = isTouchDevice ? 'CHẠM ĐỂ SẠC' : 'R · SẠC LÕI';
  }

  // ============================================================
  // 5. TIỆN ÍCH HIỆU ỨNG (JUICE)
  // ============================================================
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }
  function showBanner(text, color = COLORS.cyan, duration = 1.8) {
    bannerText.textContent = text;
    bannerText.style.color = color;
    bannerText.style.borderColor = color;
    bannerEl.style.opacity = '1';
    bannerTimer = duration;
  }
  function addShake(amount) {
    if (!shakeEnabled) return;
    cam.shake = Math.min(22, Math.max(cam.shake, amount));
  }
  function spawnParticles(x, y, color, count = 10, speedMin = 60, speedMax = 280, size = 3) {
    for (let i = 0; i < count; i++) {
      if (particles.length >= LIMITS.particles) particles.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.25 + Math.random() * 0.35,
        maxLife: 0.6,
        color,
        size: size * (0.6 + Math.random() * 0.9),
      });
    }
  }
  function spawnShockwave(x, y, color, maxRadius = 110, duration = 0.32) {
    shockwaves.push({ x, y, color, radius: 10, maxRadius, life: duration, maxLife: duration });
  }
  function spawnFloatingText(x, y, text, color = '#fff', size = 14) {
    if (floatingTexts.length >= LIMITS.floatingTexts) floatingTexts.shift();
    floatingTexts.push({
      x, y,
      vy: -55 - Math.random() * 25,
      text,
      color,
      size,
      life: 0.65,
      maxLife: 0.65,
    });
  }
  function spawnShell(x, y, angle, color) {
    if (shells.length >= LIMITS.shells) shells.shift();
    const eject = angle + Math.PI * 0.6 + (Math.random() - 0.5) * 0.5;
    const spd = 70 + Math.random() * 60;
    shells.push({
      x, y,
      vx: Math.cos(eject) * spd,
      vy: Math.sin(eject) * spd,
      angle: Math.random() * Math.PI,
      vAngle: (Math.random() - 0.5) * 14,
      color,
      life: 1.4,
      maxLife: 1.4,
    });
  }

  // ============================================================
  // 6. KHỞI TẠO TRẬN ĐẤU
  // ============================================================
  function createPlayer() {
    const field = device.playfield;
    return {
      x: (field.left + field.right) / 2,
      y: field.height < 160 ? field.bottom - 16 : field.top + field.height * .7,
      vx: 0,
      vy: 0,
      angle: 0,
      radius: 16,
      hp: 100,
      maxHp: 100,
      regenCooldown: 0,
      shield: 20,
      maxShield: 60,
      moveSpeed: 330,
      weaponIdx: 0,
      magazines: [...MAGAZINES],
      reloadTimer: 0,
      reloadDuration: 0,
      fireTimer: 0,
      recoilOffset: 0,
      muzzleFlash: 0,
      // Dash
      dashCooldown: 1.25,
      dashTimer: 0,
      dashActive: 0,
      dashVx: 0,
      dashVy: 0,
      invuln: 0,
      // Upgrades
      dmgMult: 1,
      fireRateMult: 1,
      bonusPierce: 0,
      bonusBounce: 0,
      magnetRadius: 115,
      critChance: 0.1,
      extraShots: 0,
    };
  }

  function startGame(mode = selectedMode) {
    sfx.init();
    selectedMode = mode;
    gameState = 'playing';
    clearInput();
    battlefield.marks = [];
    battlefield.smoke = [];
    $('bossBarWrap').classList.add('hidden');

    // Reset arrays
    bullets = [];
    enemyBullets = [];
    enemies = [];
    bosses = [];
    pickups = [];
    particles = [];
    shells = [];
    shockwaves = [];
    rails = [];
    afterimages = [];
    floatingTexts = [];
    targets = [];
    telegraphs = [];

    player = createPlayer();
    player.invuln = 1.5;
    score = 0;
    combo = 1;
    maxCombo = 1;
    comboTimer = 0;
    kills = 0;
    shotsFired = 0;
    shotsHit = 0;
    elapsedTime = 0;
    buffs = { rapid: 0, doubleScore: 0 };
    reactionTimes = [];
    bestAimStreak = 0;
    currentAimStreak = 0;
    wave = 1;
    bossRushIndex = 0;
    arenaEnemyTimer = 1.4;
    timedBossSpawned = false;
    arenaBossSpawned = false;
    battlefield.setSector({ survival: 0, timeattack: 1, bossrush: 2, aimarena: 3 }[selectedMode]);
    cam.shake = 0;
    hitstop = 0;

    // Ẩn/hiện UI
    menuOverlay.classList.add('hidden');
    upgradeOverlay.classList.add('hidden');
    upgradeOverlay.classList.remove('flex');
    pauseOverlay.classList.add('hidden');
    pauseOverlay.classList.remove('flex');
    gameOverOverlay.classList.add('hidden');
    gameOverOverlay.classList.remove('flex');
    hudEl.classList.remove('hidden');
    canvas.classList.add('playing-cursor');
    canvas.tabIndex = 0;
    canvas.focus({ preventScroll: true });
    hudEl.inert = false;

    if (isTouchDevice) {
      $('moveJoystick').style.display = 'flex';
      $('aimJoystick').style.display = 'flex';
      $('touchDashBtn').style.display = 'flex';
    }
    syncTouchControls();

    $('hudModeLabel').textContent = MODES[selectedMode].label;
    updateWeaponBarUI();
    updateAllToggleLabels();

    if (selectedMode === 'survival') {
      startWave(1);
    } else if (selectedMode === 'timeattack') {
      modeTimer = 90;
      spawnTimer = 0.2;
      showBanner('ĐỘT KÍCH / 90 GIÂY', COLORS.amber);
    } else if (selectedMode === 'bossrush') {
      spawnBossByIndex(0);
    } else if (selectedMode === 'aimarena') {
      modeTimer = 60;
      spawnTimer = 0.1;
      showBanner('VÙNG NHIỄU XẠ / 60 GIÂY', COLORS.green);
      for (let i = 0; i < 4; i++) spawnAimTarget();
    }
    updateHUD();
  }

  function startWave(w) {
    wave = w;
    waveSpawnRemaining = 6 + w * 3;
    spawnTimer = 0.4;
    const sectorIndex = Math.floor((w - 1) / 3) % 4;
    battlefield.setSector(sectorIndex);
    if (w % 3 === 0) {
      showBanner(`${SECTORS[sectorIndex]} · CHÚA ĐÀN ĐANG ĐẾN!`, COLORS.pink, 2.2);
      spawnBossByIndex(Math.floor(w / 3 - 1) % 3, sectorIndex);
    } else {
      showBanner(`${SECTORS[sectorIndex]} · ĐỢT ${w}`, COLORS.cyan, 1.5);
    }
  }

  // ============================================================
  // 7. SINH QUÁI, BOSS, BIA & VẬT PHẨM
  // ============================================================
  function getEdgeSpawn() {
    if (width < 650) {
      const pad = 40;
      const side = Math.floor(Math.random() * 4);
      if (side === 0) return { x: Math.random() * width, y: -pad };
      if (side === 1) return { x: width + pad, y: Math.random() * height };
      if (side === 2) return { x: Math.random() * width, y: height + pad };
      return { x: -pad, y: Math.random() * height };
    }
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.max(185, Math.min(470, Math.min(width, height) * .46));
    const centerX = player?.x ?? width / 2;
    const centerY = player?.y ?? height / 2;
    return {
      x: clamp(centerX + Math.cos(angle) * radius, 18, width - 18),
      y: clamp(centerY + Math.sin(angle) * radius, 18, height - 18),
    };
  }

  function spawnEnemy(forcedType = null) {
    const diff = DIFFICULTIES[selectedDiff];
    const pos = getEdgeSpawn();
    const r = Math.random();
    let type = forcedType;
    if (!type) {
      if (selectedMode === 'timeattack' && r < 0.13) type = 'gold';
      else if (r < 0.36) type = 'runner';
      else if (r < 0.6) type = 'shooter';
      else if (r < 0.8) type = 'tank';
      else type = 'splitter';
    }

    const waveScale = selectedMode === 'survival' ? (1 + (wave - 1) * 0.12) : 1;
    const base = {
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      type,
      hitFlash: 0,
      fireTimer: 1.0 + Math.random() * 1.2,
      angle: 0,
    };

    if (type === 'runner') {
      Object.assign(base, {
        hp: Math.round(36 * diff.hpMult * waveScale),
        maxHp: Math.round(36 * diff.hpMult * waveScale),
        speed: (185 + Math.random() * 35) * diff.speedMult,
        radius: 14,
        color: COLORS.pink,
        score: 30,
      });
    } else if (type === 'shooter') {
      Object.assign(base, {
        hp: Math.round(52 * diff.hpMult * waveScale),
        maxHp: Math.round(52 * diff.hpMult * waveScale),
        speed: 115 * diff.speedMult,
        radius: 17,
        color: COLORS.purple,
        score: 45,
      });
    } else if (type === 'tank') {
      Object.assign(base, {
        hp: Math.round(125 * diff.hpMult * waveScale),
        maxHp: Math.round(125 * diff.hpMult * waveScale),
        speed: 78 * diff.speedMult,
        radius: 23,
        color: COLORS.cyan,
        shield: Math.round(35 * diff.hpMult),
        score: 70,
      });
    } else if (type === 'splitter') {
      Object.assign(base, {
        hp: Math.round(64 * diff.hpMult * waveScale),
        maxHp: Math.round(64 * diff.hpMult * waveScale),
        speed: 120 * diff.speedMult,
        radius: 19,
        color: COLORS.green,
        score: 55,
      });
    } else if (type === 'mini') {
      Object.assign(base, {
        hp: Math.round(24 * diff.hpMult),
        maxHp: Math.round(24 * diff.hpMult),
        speed: 210 * diff.speedMult,
        radius: 10,
        color: COLORS.green,
        score: 20,
      });
    } else if (type === 'gold') {
      Object.assign(base, {
        hp: Math.round(45 * diff.hpMult),
        maxHp: Math.round(45 * diff.hpMult),
        speed: 175 * diff.speedMult,
        radius: 16,
        color: COLORS.amber,
        score: 180,
      });
    }
    enemies.push(base);
  }

  function spawnBossByIndex(idx, sectorIndex = idx) {
    const field = device.playfield;
    const diff = DIFFICULTIES[selectedDiff];
    const defs = [
      { name: 'MẪU CHÚA / VESPER', hp: 1150, color: COLORS.pink, kind: 'spiral', radius: 44 },
      { name: 'MANTA PHÁ HẠM / K-12', hp: 1400, color: COLORS.cyan, kind: 'laser', radius: 48 },
      { name: 'DỊ THỂ HỐ ĐEN / ABYSS', hp: 1750, color: COLORS.purple, kind: 'void', radius: 52 },
    ];
    const d = defs[idx % defs.length];
    battlefield.setSector(sectorIndex);
    const maxHp = Math.round(d.hp * diff.hpMult);
    bosses.push({
      x: width / 2,
      y: -80,
      vx: 0,
      vy: 0,
      targetY: field.top + Math.min(d.radius, Math.max(18, field.height * .23)) + (field.height > 150 ? 8 : 0),
      name: d.name,
      kind: d.kind,
      color: d.color,
      hp: maxHp,
      maxHp,
      baseRadius: d.radius,
      radius: Math.min(d.radius, Math.max(18, field.height * .23)),
      angle: 0,
      phaseTimer: 0,
      attackTimer: 1.5,
      spiralAngle: 0,
      hitFlash: 0,
      dashDir: { x: 0, y: 0 },
      dashing: 0,
    });
    sfx.bossWarn();
    showBanner(`${SECTORS[sectorIndex % SECTORS.length]} · ${d.name}`, d.color, 2.3);
  }

  function spawnAimTarget() {
    const field = device.playfield;
    const r = Math.random();
    let kind = 'normal';
    let radius = 26;
    let color = COLORS.cyan;
    let life = 3.2;
    if (r < 0.22) {
      kind = 'gold';
      radius = 17;
      color = COLORS.amber;
      life = 2.1;
    } else if (r < 0.42) {
      kind = 'bomb';
      radius = 23;
      color = COLORS.red;
      life = 2.8;
    }
    targets.push({
      x: field.left + radius + Math.random() * Math.max(1, field.width - radius * 2),
      y: field.top + radius + Math.random() * Math.max(1, field.height - radius * 2),
      vx: (Math.random() - 0.5) * (kind === 'gold' ? 140 : 65),
      vy: (Math.random() - 0.5) * (kind === 'gold' ? 140 : 65),
      radius,
      color,
      kind,
      life,
      maxLife: life,
      spawnTime: performance.now(),
    });
  }

  function maybeDropPickup(x, y, force = false) {
    if (selectedMode === 'aimarena') return;
    if (!force && Math.random() > 0.14) return;
    const pool = [
      { type: 'hp', color: '#ff7892', label: '+25 THÂN TÀU' },
      { type: 'shield', color: COLORS.cyan, label: 'KHIÊN' },
      { type: 'rapid', color: COLORS.amber, label: 'TĂNG TỐC BẮN' },
      { type: 'double', color: COLORS.green, label: 'x2 ĐIỂM' },
      { type: 'emp', color: COLORS.purple, label: 'SÓNG XUNG KÍCH' },
    ];
    const p = pool[Math.floor(Math.random() * pool.length)];
    pickups.push({ x, y, ...p, radius: 13, life: 11, pulse: 0 });
  }

  // ============================================================
  // 8. BẮN & LƯỚT
  // ============================================================
  function startReload() {
    if (!player || gameState !== 'playing' || player.reloadTimer > 0) return;
    if (player.magazines[player.weaponIdx] >= MAGAZINES[player.weaponIdx]) return;
    player.reloadDuration = RELOAD_TIMES[player.weaponIdx];
    player.reloadTimer = player.reloadDuration;
    sfx._noise(.07, 1700, .045);
  }

  function switchWeapon(index) {
    if (!player || player.weaponIdx === index) return;
    player.reloadTimer = 0;
    player.weaponIdx = index;
    player.fireTimer = Math.max(player.fireTimer, .15);
    updateWeaponBarUI();
    updateHUD();
  }

  function fireWeapon() {
    if (player.reloadTimer > 0) return;
    if (player.magazines[player.weaponIdx] <= 0) { startReload(); return; }
    player.magazines[player.weaponIdx]--;
    const w = WEAPONS[player.weaponIdx];
    const rapidMult = buffs.rapid > 0 ? 0.55 : 1;
    player.fireTimer = Math.max(0.055, w.fireRate * player.fireRateMult * rapidMult);
    player.recoilOffset = Math.min(11, w.recoil);
    player.muzzleFlash = 0.06;
    crosshairSpread = Math.min(18, crosshairSpread + w.recoil * 1.15);

    const totalPellets = w.pellets + player.extraShots;
    battlefield.puff(player.x + Math.cos(player.angle) * 36, player.y + Math.sin(player.angle) * 36, 2, .5);
    const muzzleX = player.x + Math.cos(player.angle) * (player.radius + 22);
    const muzzleY = player.y + Math.sin(player.angle) * (player.radius + 22);

    sfx.shoot(w.type);
    spawnShell(player.x, player.y, player.angle, w.color);
    if (w.type === 'railgun' || w.type === 'shotgun' || w.type === 'nova') {
      addShake(w.type === 'railgun' ? 4.5 : 3);
    }

    for (let i = 0; i < totalPellets; i++) {
      let spreadAngle = (Math.random() - 0.5) * (w.spread + crosshairSpread * .0015 + Math.hypot(player.vx, player.vy) * .00015);
      if (totalPellets > 1 && w.type === 'shotgun') {
        spreadAngle = ((i / (totalPellets - 1)) - 0.5) * w.spread * 1.15 + (Math.random() - 0.5) * 0.04;
      }
      const angle = player.angle + spreadAngle;
      const isCrit = Math.random() < player.critChance;
      const dmg = Math.round(w.damage * player.dmgMult * (isCrit ? 1.9 : 1));
      shotsFired++;

      if (w.type === 'railgun') {
        // Tia tức thời xuyên thấu
        const range = Math.max(width, height) * 1.2;
        const endX = muzzleX + Math.cos(angle) * range;
        const endY = muzzleY + Math.sin(angle) * range;
        rails.push({ x1: muzzleX, y1: muzzleY, x2: endX, y2: endY, color: w.color, life: 0.18, maxLife: 0.18 });
        checkRailHit(muzzleX, muzzleY, endX, endY, dmg, isCrit, w.knockback);
      } else {
        bullets.push({
          x: muzzleX,
          y: muzzleY,
          prevX: muzzleX,
          prevY: muzzleY,
          vx: Math.cos(angle) * w.speed,
          vy: Math.sin(angle) * w.speed,
          damage: dmg,
          isCrit,
          color: isCrit ? COLORS.amber : w.color,
          radius: w.radius,
          life: w.life,
          pierce: w.pierce + player.bonusPierce,
          bounces: player.bonusBounce,
          knockback: w.knockback,
          blastRadius: w.blastRadius || 0,
          hitIds: new Set(),
          type: w.type,
        });
      }
    }
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = clamp(t, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function checkRailHit(x1, y1, x2, y2, dmg, isCrit, kb) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    let hit = false;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (!battlefield.blocked(x1, y1, e.x, e.y) && pointToSegmentDist(e.x, e.y, x1, y1, x2, y2) <= e.radius + 9) {
        hit = true;
        damageEnemy(e, i, dmg, isCrit, Math.cos(angle) * kb, Math.sin(angle) * kb);
      }
    }
    for (let i = bosses.length - 1; i >= 0; i--) {
      const b = bosses[i];
      if (!battlefield.blocked(x1, y1, b.x, b.y) && pointToSegmentDist(b.x, b.y, x1, y1, x2, y2) <= b.radius + 9) {
        hit = true;
        damageBoss(b, i, dmg, isCrit);
      }
    }
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      if (!battlefield.blocked(x1, y1, t.x, t.y) && pointToSegmentDist(t.x, t.y, x1, y1, x2, y2) <= t.radius + 9) {
        hit = true;
        hitAimTarget(t, i);
      }
    }
    if (hit) shotsHit++;
  }

  function triggerDash() {
    if (gameState !== 'playing' || !player || player.dashTimer > 0) return;
    let dx = 0;
    let dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    if (touchMove.active) {
      dx += touchMove.dx;
      dy += touchMove.dy;
    }
    if (dx === 0 && dy === 0) {
      dx = Math.cos(player.angle);
      dy = Math.sin(player.angle);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }
    player.dashVx = dx * 960;
    player.dashVy = dy * 960;
    player.dashActive = 0.16;
    player.invuln = 0.28;
    player.dashTimer = player.dashCooldown;
    sfx.dash();
    spawnShockwave(player.x, player.y, COLORS.purple, 65, 0.22);
    spawnParticles(player.x, player.y, COLORS.cyan, 10, 40, 180, 3);
  }

  // ============================================================
  // 9. SÁT THƯƠNG, HẠ GỤC & NÂNG CẤP
  // ============================================================
  function addScore(basePoints) {
    const diff = DIFFICULTIES[selectedDiff];
    const dbl = buffs.doubleScore > 0 ? 2 : 1;
    const gained = Math.round(basePoints * combo * diff.scoreMult * dbl);
    score += gained;
    return gained;
  }

  function bumpCombo() {
    combo = Math.min(25, combo + 1);
    maxCombo = Math.max(maxCombo, combo);
    comboTimer = 3.2;
    if (combo % 5 === 0) sfx.comboUp(combo);
  }

  function damageEnemy(e, index, dmg, isCrit, kbX = 0, kbY = 0) {
    if (e.shield && e.shield > 0) {
      const absorb = Math.min(e.shield, dmg);
      e.shield -= absorb;
      dmg -= absorb;
    }
    e.hp -= dmg;
    e.hitFlash = 0.08;
    e.vx += kbX * (e.type === 'tank' ? 0.35 : 0.85);
    e.vy += kbY * (e.type === 'tank' ? 0.35 : 0.85);
    sfx.hit(combo);
    spawnFloatingText(e.x, e.y - e.radius, isCrit ? `${dmg}!` : `${dmg}`, isCrit ? COLORS.amber : '#e2e8f0', isCrit ? 19 : 13);

    if (e.hp <= 0) {
      kills++;
      battlefield.impact(e.x, e.y);
      battlefield.fallen(e);
      bumpCombo();
      const gained = addScore(e.score);
      spawnParticles(e.x, e.y, e.color, 16, 70, 300, 3.5);
      spawnShockwave(e.x, e.y, e.color, e.radius * 2.8, 0.25);
      sfx.explosion(false);
      if (e.type === 'gold') {
        modeTimer += 4;
        spawnFloatingText(e.x, e.y - 26, '+4 GIÂY!', COLORS.amber, 20);
      }
      if (e.type === 'splitter') {
        for (let s = 0; s < 2; s++) {
          enemies.push({
            x: e.x + (Math.random() - 0.5) * 18,
            y: e.y + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 180,
            vy: (Math.random() - 0.5) * 180,
            type: 'mini',
            hp: Math.round(24 * DIFFICULTIES[selectedDiff].hpMult),
            maxHp: Math.round(24 * DIFFICULTIES[selectedDiff].hpMult),
            speed: 205,
            radius: 10,
            color: COLORS.green,
            score: 20,
            hitFlash: 0,
            fireTimer: 9,
            angle: 0,
          });
        }
      }
      maybeDropPickup(e.x, e.y);
      spawnFloatingText(e.x, e.y - 10, `+${gained}`, COLORS.cyan, 12);
      enemies.splice(index, 1);
    }
  }

  function damageBoss(b, index, dmg, isCrit) {
    b.hp -= dmg;
    b.hitFlash = 0.06;
    sfx.hit(combo);
    spawnFloatingText(b.x + (Math.random() - 0.5) * 30, b.y - b.radius, isCrit ? `${dmg}!` : `${dmg}`, isCrit ? COLORS.amber : '#fff', isCrit ? 21 : 14);
    if (b.hp <= 0) {
      kills++;
      bumpCombo();
      addScore(1200);
      hitstop = 0.08;
      addShake(18);
      sfx.explosion(true);
      spawnParticles(b.x, b.y, b.color, 45, 90, 460, 5);
      spawnShockwave(b.x, b.y, b.color, 260, 0.55);
      maybeDropPickup(b.x - 24, b.y, true);
      maybeDropPickup(b.x + 24, b.y, true);
      battlefield.impact(b.x, b.y, true);
      bosses.splice(index, 1);

      if (selectedMode === 'bossrush') {
        bossRushIndex++;
        if (bossRushIndex >= 3) {
          endGame(true);
        } else {
          player.hp = Math.min(player.maxHp, player.hp + 35);
          openUpgradeModal();
        }
      }
    }
  }

  function hitAimTarget(t, index) {
    const react = Math.round(performance.now() - t.spawnTime);
    if (t.kind === 'bomb') {
      score = Math.max(0, score - 150);
      combo = 1;
      currentAimStreak = 0;
      addShake(10);
      sfx.bombBad();
      spawnShockwave(t.x, t.y, COLORS.red, 120, 0.3);
      spawnParticles(t.x, t.y, COLORS.red, 22, 80, 320, 4);
      spawnFloatingText(t.x, t.y - 16, '-150!', COLORS.red, 22);
    } else {
      kills++;
      currentAimStreak++;
      bestAimStreak = Math.max(bestAimStreak, currentAimStreak);
      reactionTimes.push(react);
      bumpCombo();
      const pts = addScore(t.kind === 'gold' ? 140 : 60);
      sfx.explosion(false);
      spawnShockwave(t.x, t.y, t.color, t.radius * 2.5, 0.22);
      spawnParticles(t.x, t.y, t.color, 16, 60, 260, 3.2);
      spawnFloatingText(t.x, t.y - 14, `+${pts} (${react}ms)`, t.color, 15);
    }
    targets.splice(index, 1);
    if (selectedMode === 'aimarena' && targets.length < 4) {
      spawnAimTarget();
    }
  }

  function damagePlayer(amount) {
    if (!player || player.invuln > 0 || gameState !== 'playing') return;
    const dmg = Math.round(amount * DIFFICULTIES[selectedDiff].dmgMult);
    if (dmg <= 0) return;
    player.regenCooldown = HEALTH_REGEN.delay;
    let rem = dmg;
    if (player.shield > 0) {
      const ab = Math.min(player.shield, rem);
      player.shield -= ab;
      rem -= ab;
    }
    player.hp -= rem;
    player.invuln = 0.45;
    combo = Math.max(1, Math.floor(combo * 0.6));
    addShake(9);
    sfx.explosion(false);
    spawnParticles(player.x, player.y, COLORS.red, 14, 70, 260, 3.5);
    spawnFloatingText(player.x, player.y - 24, `-${dmg}`, COLORS.red, 18);

    if (player.hp <= 0) {
      player.hp = 0;
      endGame(false);
    }
  }

  function applyPickup(p) {
    sfx.pickup();
    spawnShockwave(p.x, p.y, p.color, 70, 0.25);
    spawnFloatingText(p.x, p.y - 16, p.label, p.color, 15);
    if (p.type === 'hp') {
      player.hp = Math.min(player.maxHp, player.hp + 25);
    } else if (p.type === 'shield') {
      player.shield = Math.min(player.maxShield, player.shield + 30);
    } else if (p.type === 'rapid') {
      buffs.rapid = 6;
    } else if (p.type === 'double') {
      buffs.doubleScore = 8;
    } else if (p.type === 'emp') {
      enemyBullets = [];
      hitstop = 0.05;
      addShake(14);
      sfx.explosion(true);
      spawnShockwave(player.x, player.y, COLORS.purple, 320, 0.45);
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        const d = dist(player.x, player.y, e.x, e.y);
        if (d < 340) {
          const a = Math.atan2(e.y - player.y, e.x - player.x);
          damageEnemy(e, i, 75, true, Math.cos(a) * 320, Math.sin(a) * 320);
        }
      }
    }
  }

  function openUpgradeModal() {
    gameState = 'upgrade';
    clearInput();
    enemyBullets = [];
    telegraphs = [];
    bullets = [];
    rails = [];
    updateHUD();
    sfx.levelUp();
    canvas.classList.remove('playing-cursor');
    const shuffled = [...UPGRADE_POOL].sort(() => Math.random() - 0.5);
    lastUpgradeOptions = shuffled.slice(0, 3);
    const container = $('upgradeCards');
    container.replaceChildren();
    lastUpgradeOptions.forEach((u, idx) => {
      const btn = document.createElement('button');
      btn.className = 'upgrade-card';
      const top = document.createElement('span');
      top.className = 'upgrade-top';
      const id = document.createElement('span');
      id.textContent = `TRANG BỊ / ${u.id.toUpperCase()}`;
      const number = document.createElement('span');
      number.textContent = `0${idx + 1}`;
      top.append(id, number);
      const title = document.createElement('strong');
      title.textContent = u.title;
      const description = document.createElement('p');
      description.textContent = u.desc;
      btn.append(top, title, description);
      btn.addEventListener('click', () => chooseUpgrade(idx));
      container.appendChild(btn);
    });
    upgradeOverlay.classList.remove('hidden');
    upgradeOverlay.classList.add('flex');
    hudEl.inert = true;
    container.querySelector('button').focus({ preventScroll: true });
  }

  function chooseUpgrade(idx) {
    const u = lastUpgradeOptions[idx];
    if (!u || gameState !== 'upgrade') return;
    u.apply(player);
    spawnFloatingText(player.x, player.y - 30, u.title, COLORS.cyan, 18);
    upgradeOverlay.classList.add('hidden');
    upgradeOverlay.classList.remove('flex');
    gameState = 'playing';
    canvas.classList.add('playing-cursor');
    hudEl.inert = false;
    canvas.focus({ preventScroll: true });
    if (selectedMode === 'survival') {
      startWave(wave + 1);
    } else if (selectedMode === 'bossrush') {
      spawnBossByIndex(bossRushIndex);
    }
  }

  function endGame(victory = false) {
    gameState = 'gameover';
    canvas.classList.remove('playing-cursor');
    $('moveJoystick').style.display = 'none';
    $('aimJoystick').style.display = 'none';
    $('touchDashBtn').style.display = 'none';

    const isNewBest = score > (bestScores[selectedMode] || 0);
    if (isNewBest) {
      bestScores[selectedMode] = score;
      saveBestScores();
      updateBestLabels();
    }

    $('endRecordBadge').classList.toggle('hidden', !isNewBest);
    $('endTitle').textContent = victory ? 'ĐÀN SINH VẬT ĐÃ TAN RÃ' : 'TÀU NOVA-01 THẤT THỦ';
    $('endTitle').style.color = victory ? '#e4b57b' : '#dd725f';
    $('endSubtitle').textContent = `${MODES[selectedMode].name} • Độ khó: ${DIFFICULTIES[selectedDiff].name}`;
    $('endScore').textContent = score.toLocaleString('vi-VN');
    $('endBest').textContent = (bestScores[selectedMode] || 0).toLocaleString('vi-VN');

    const acc = shotsFired > 0 ? Math.round((shotsHit / shotsFired) * 100) : 0;
    const stats = [
      { label: 'Sinh vật hạ gục', val: kills },
      { label: 'Combo tối đa', val: `x${maxCombo}` },
      { label: 'Độ chính xác', val: `${acc}%` },
    ];
    if (selectedMode === 'aimarena') {
      const avgReact = reactionTimes.length > 0
        ? Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length)
        : 0;
      stats.push({ label: 'Phản xạ TB', val: `${avgReact} ms` });
    } else {
      stats.push({ label: 'Thời gian', val: `${Math.floor(elapsedTime)}s` });
    }

    const statsGrid = $('endStatsGrid');
    statsGrid.replaceChildren();
    for (const stat of stats) {
      const item = document.createElement('div');
      const label = document.createElement('small');
      label.textContent = stat.label;
      const value = document.createElement('strong');
      value.textContent = String(stat.val);
      item.append(label, value);
      statsGrid.appendChild(item);
    }

    gameOverOverlay.classList.remove('hidden');
    gameOverOverlay.classList.add('flex');
    hudEl.inert = true;
    $('btnPlayAgain').focus({ preventScroll: true });
  }

  // ============================================================
  // 10. VÒNG LẶP CẬP NHẬT (UPDATE)
  // ============================================================
  function updateHealthRegen(dt) {
    if (!player || player.hp <= 0 || gameState !== 'playing') return;
    const waiting = Math.min(dt, player.regenCooldown);
    player.regenCooldown = Math.max(0, player.regenCooldown - dt);
    if (player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + (dt - waiting) * HEALTH_REGEN.perSecond);
    }
  }

  function updatePlayerControls(dt) {
    player.invuln = Math.max(0, player.invuln - dt);
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    player.fireTimer = Math.max(0, player.fireTimer - dt);
    player.recoilOffset = Math.max(0, player.recoilOffset - dt * 45);
    player.muzzleFlash = Math.max(0, player.muzzleFlash - dt);

    if (player.dashActive > 0) {
      player.dashActive -= dt;
      player.x += player.dashVx * dt;
      player.y += player.dashVy * dt;
      afterimages.push({ x: player.x, y: player.y, angle: player.angle, life: 0.18 });
    } else {
      let ix = 0;
      let iy = 0;
      if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
      if (touchMove.active) {
        ix += touchMove.dx;
        iy += touchMove.dy;
      }
      if (ix !== 0 || iy !== 0) {
        const len = Math.hypot(ix, iy);
        ix /= Math.max(1, len);
        iy /= Math.max(1, len);
      }
      player.vx = ix * player.moveSpeed;
      player.vy = iy * player.moveSpeed;
      player.x += player.vx * dt;
      player.y += player.vy * dt;
    }

    const field = device.playfield;
    player.x = clamp(player.x, field.left + player.radius, field.right - player.radius);
    player.y = clamp(player.y, field.top + player.radius, field.bottom - player.radius);

    battlefield.resolveCover(player);

    // Aiming
    if (touchAim.active && (Math.abs(touchAim.dx) > 0.15 || Math.abs(touchAim.dy) > 0.15)) {
      player.angle = Math.atan2(touchAim.dy, touchAim.dx);
    } else if (!isTouchDevice) {
      player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    }

    // Camera parallax nhẹ
    cam.x = (player.x - width / 2) * 0.06;
    cam.y = (player.y - height / 2) * 0.06;
  }

  function updateGame(dt) {
    const field = device.playfield;
    hudElapsed += dt;
    battlefield.update(dt);
    elapsedTime += dt;
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) bannerEl.style.opacity = '0';
    }
    updatePlayerControls(dt);
    updateHealthRegen(dt);
    if (hitstop > 0) {
      hitstop -= dt;
      return;
    }
    if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt * 42);
    crosshairSpread = Math.max(0, crosshairSpread - dt * 36);

    // Buff timers
    if (buffs.rapid > 0) buffs.rapid = Math.max(0, buffs.rapid - dt);
    if (buffs.doubleScore > 0) buffs.doubleScore = Math.max(0, buffs.doubleScore - dt);

    // Combo decay
    if (combo > 1) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        combo = 1;
      }
    }

    if (player.reloadTimer > 0) {
      player.reloadTimer = Math.max(0, player.reloadTimer - dt);
      if (player.reloadTimer === 0) {
        player.magazines[player.weaponIdx] = MAGAZINES[player.weaponIdx];
        sfx._noise(.045, 2400, .05);
      }
    }

    // Shooting
    const wantFire = mouse.down || keys['Space'] || autoFire || (touchAim.active && Math.hypot(touchAim.dx, touchAim.dy) > 0.25);
    if (wantFire && player.fireTimer <= 0) {
      fireWeapon();
    }
    if (gameState !== 'playing') { updateHUD(); return; }

    // Mode logic
    if (selectedMode === 'survival') {
      if (waveSpawnRemaining > 0) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnEnemy();
          waveSpawnRemaining--;
          spawnTimer = Math.max(0.28, (1.05 - wave * 0.04) * DIFFICULTIES[selectedDiff].spawnMult);
        }
      } else if (enemies.length === 0 && bosses.length === 0) {
        openUpgradeModal();
        return;
      }
    } else if (selectedMode === 'timeattack') {
      modeTimer -= dt;
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnEnemy();
        spawnTimer = Math.max(0.25, 0.72 * DIFFICULTIES[selectedDiff].spawnMult);
      }
      if (!timedBossSpawned && elapsedTime >= 28) {
        timedBossSpawned = true;
        spawnBossByIndex(1);
      }
      if (modeTimer <= 0) {
        modeTimer = 0;
        endGame(bosses.length === 0);
        return;
      }
    } else if (selectedMode === 'aimarena') {
      modeTimer -= dt;
      spawnTimer -= dt;
      if (spawnTimer <= 0 && targets.length < 5) {
        spawnAimTarget();
        spawnTimer = 0.75;
      }
      arenaEnemyTimer -= dt;
      if (arenaEnemyTimer <= 0) {
        spawnEnemy();
        arenaEnemyTimer = Math.max(1.25, 2.15 * DIFFICULTIES[selectedDiff].spawnMult);
      }
      if (!arenaBossSpawned && elapsedTime >= 20) {
        arenaBossSpawned = true;
        spawnBossByIndex(0, 3);
      }
      if (modeTimer <= 0) {
        modeTimer = 0;
        endGame(bosses.length === 0);
        return;
      }
    }

    // Update bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      if (gameState !== 'playing') { updateHUD(); return; }
      const b = bullets[i];
      b.prevX = b.x;
      b.prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      // Bounce off walls
      if (b.bounces > 0) {
        if (b.x < 0 || b.x > width) { b.vx *= -1; b.x = clamp(b.x, 0, width); b.bounces--; }
        if (b.y < 0 || b.y > height) { b.vy *= -1; b.y = clamp(b.y, 0, height); b.bounces--; }
      }

      const coverHit = battlefield.blocked(b.prevX, b.prevY, b.x, b.y);
      if (coverHit) { battlefield.puff(b.x, b.y, 2, .35); spawnParticles(b.x, b.y, COLORS.amber, 3, 20, 75, 1); }
      let destroy = coverHit || b.life <= 0 || b.x < -30 || b.x > width + 30 || b.y < -30 || b.y > height + 30;

      if (!destroy) {
        // Check enemies
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          if (b.hitIds.has(e)) continue;
          if (pointToSegmentDist(e.x, e.y, b.prevX, b.prevY, b.x, b.y) <= b.radius + e.radius) {
            if (b.hitIds.size === 0) shotsHit++;
            b.hitIds.add(e);
            if (b.type === 'nova') {
              explodeNova(b);
              destroy = true;
              break;
            }
            const ang = Math.atan2(b.vy, b.vx);
            damageEnemy(e, j, b.damage, b.isCrit, Math.cos(ang) * b.knockback, Math.sin(ang) * b.knockback);
            if (b.pierce > 0) {
              b.pierce--;
            } else {
              destroy = true;
              break;
            }
          }
        }
      }

      if (!destroy) {
        for (let j = bosses.length - 1; j >= 0; j--) {
          const bo = bosses[j];
          if (b.hitIds.has(bo)) continue;
          if (pointToSegmentDist(bo.x, bo.y, b.prevX, b.prevY, b.x, b.y) <= b.radius + bo.radius) {
            if (b.hitIds.size === 0) shotsHit++;
            b.hitIds.add(bo);
            if (b.type === 'nova') {
              explodeNova(b);
              destroy = true;
              break;
            }
            damageBoss(bo, j, b.damage, b.isCrit);
            if (b.pierce > 0) b.pierce--;
            else { destroy = true; break; }
          }
        }
      }

      if (!destroy) {
        for (let j = targets.length - 1; j >= 0; j--) {
          const t = targets[j];
          if (pointToSegmentDist(t.x, t.y, b.prevX, b.prevY, b.x, b.y) <= b.radius + t.radius) {
            if (b.hitIds.size === 0) shotsHit++;
            hitAimTarget(t, j);
            destroy = true;
            break;
          }
        }
      }

      if (destroy) {
        if (b.type === 'nova' && b.hitIds.size === 0) explodeNova(b);
        bullets.splice(i, 1);
      }
    }

    if (gameState !== 'playing') { updateHUD(); return; }

    // Update enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.hitFlash > 0) e.hitFlash -= dt;
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.angle = Math.atan2(dy, dx);

      const moveSpd = e.type === 'shooter' && d < 240 ? -e.speed * 0.4 : e.speed;
      e.vx += ((dx / d) * moveSpd - e.vx) * Math.min(1, 5 * dt);
      e.vy += ((dy / d) * moveSpd - e.vy) * Math.min(1, 5 * dt);
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      battlefield.resolveCover(e);
      e.muzzleFlash = Math.max(0, (e.muzzleFlash || 0) - dt);

      if (e.type === 'shooter') {
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.muzzleFlash = .08;
          e.fireTimer = 1.9 + Math.random() * 0.9;
          enemyBullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(e.angle) * 280,
            vy: Math.sin(e.angle) * 280,
            radius: 6,
            color: COLORS.pink,
            life: 3.5,
          });
        }
      }

      if (d < e.radius + player.radius) {
        damagePlayer(14);
      }
    }

    // Update bosses
    for (let i = bosses.length - 1; i >= 0; i--) {
      const b = bosses[i];
      if (b.hitFlash > 0) b.hitFlash -= dt;
      b.angle += dt * 1.4;
      b.phaseTimer += dt;
      b.attackTimer -= dt;

      if (b.y < b.targetY) {
        b.y += 120 * dt;
      } else if (b.dashing > 0) {
        b.dashing -= dt;
        b.x += b.dashDir.x * 520 * dt;
        b.y += b.dashDir.y * 520 * dt;
        b.x = clamp(b.x, field.left + b.radius, field.right - b.radius);
        b.y = clamp(b.y, field.top + b.radius, field.bottom - b.radius);
      } else {
        b.x += Math.sin(b.phaseTimer * 1.1) * 100 * dt;
        b.x = clamp(b.x, field.left + b.radius, field.right - b.radius);
      }

      if (b.attackTimer <= 0) {
        if (b.kind === 'spiral') {
          b.attackTimer = 0.22;
          b.spiralAngle += 0.38;
          for (let k = 0; k < 4; k++) {
            const a = b.spiralAngle + (k * Math.PI) / 2;
            enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, radius: 6, color: COLORS.pink, life: 4 });
          }
        } else if (b.kind === 'laser') {
          b.attackTimer = 2.6;
          const a = Math.atan2(player.y - b.y, player.x - b.x);
          telegraphs.push({ type: 'line', x: b.x, y: b.y, angle: a, life: 0.7, maxLife: 0.7, onFire: () => {
            for (let k = -2; k <= 2; k++) {
              const sa = a + k * 0.08;
              enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(sa) * 440, vy: Math.sin(sa) * 440, radius: 8, color: COLORS.cyan, life: 3.2 });
            }
          }});
        } else {
          b.attackTimer = 2.2;
          const a = Math.atan2(player.y - b.y, player.x - b.x);
          telegraphs.push({ type: 'line', x: b.x, y: b.y, angle: a, life: 0.65, maxLife: 0.65, onFire: () => {
            b.dashDir = { x: Math.cos(a), y: Math.sin(a) };
            b.dashing = 0.55;
            for (let k = 0; k < 10; k++) {
              const sa = (k / 10) * Math.PI * 2;
              enemyBullets.push({ x: b.x, y: b.y, vx: Math.cos(sa) * 240, vy: Math.sin(sa) * 240, radius: 6, color: COLORS.purple, life: 3.5 });
            }
          }});
        }
      }

      if (dist(b.x, b.y, player.x, player.y) < b.radius + player.radius) {
        damagePlayer(20);
      }
    }

    // Telegraphs
    for (let i = telegraphs.length - 1; i >= 0; i--) {
      const t = telegraphs[i];
      t.life -= dt;
      if (t.life <= 0) {
        if (t.onFire) t.onFire();
        telegraphs.splice(i, 1);
      }
    }

    // Enemy bullets
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets[i];
      const prevX = b.x, prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (battlefield.blocked(prevX, prevY, b.x, b.y) || b.life <= 0 || b.x < -30 || b.x > width + 30 || b.y < -30 || b.y > height + 30) {
        enemyBullets.splice(i, 1);
        continue;
      }
      if (dist(b.x, b.y, player.x, player.y) < b.radius + player.radius - 2) {
        damagePlayer(12);
        enemyBullets.splice(i, 1);
      }
    }

    // Aim targets
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      if (t.x < field.left + t.radius || t.x > field.right - t.radius) {
        t.vx *= -1; t.x = clamp(t.x, field.left + t.radius, field.right - t.radius);
      }
      if (t.y < field.top + t.radius || t.y > field.bottom - t.radius) {
        t.vy *= -1; t.y = clamp(t.y, field.top + t.radius, field.bottom - t.radius);
      }
      t.life -= dt;
      if (t.life <= 0) targets.splice(i, 1);
    }

    // Pickups with magnet
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.life -= dt;
      p.pulse += dt * 5;
      const d = dist(player.x, player.y, p.x, p.y);
      if (d < player.magnetRadius) {
        const spd = 380;
        p.x += ((player.x - p.x) / (d || 1)) * spd * dt;
        p.y += ((player.y - p.y) / (d || 1)) * spd * dt;
      }
      if (d < player.radius + p.radius + 4) {
        applyPickup(p);
        pickups.splice(i, 1);
      } else if (p.life <= 0) {
        pickups.splice(i, 1);
      }
    }

    // Particles & FX
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.9;
      s.vy *= 0.9;
      s.angle += s.vAngle * dt;
      s.life -= dt;
      if (s.life <= 0) shells.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      const prog = 1 - sw.life / sw.maxLife;
      sw.radius = 10 + prog * sw.maxRadius;
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }
    for (let i = rails.length - 1; i >= 0; i--) {
      rails[i].life -= dt;
      if (rails[i].life <= 0) rails.splice(i, 1);
    }
    for (let i = afterimages.length - 1; i >= 0; i--) {
      afterimages[i].life -= dt;
      if (afterimages[i].life <= 0) afterimages.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    if (hudElapsed >= .08) { updateHUD(); hudElapsed = 0; }
  }

  function explodeNova(b) {
    addShake(9);
    battlefield.impact(b.x, b.y, true);
    sfx.explosion(true);
    spawnShockwave(b.x, b.y, COLORS.pink, b.blastRadius, 0.3);
    spawnParticles(b.x, b.y, COLORS.pink, 24, 60, 320, 4);
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      const d = dist(b.x, b.y, e.x, e.y);
      if (d <= b.blastRadius + e.radius) {
        const a = Math.atan2(e.y - b.y, e.x - b.x);
        damageEnemy(e, i, b.damage, b.isCrit, Math.cos(a) * b.knockback, Math.sin(a) * b.knockback);
      }
    }
    for (let i = bosses.length - 1; i >= 0; i--) {
      const bo = bosses[i];
      if (dist(b.x, b.y, bo.x, bo.y) <= b.blastRadius + bo.radius) {
        damageBoss(bo, i, b.damage, b.isCrit);
      }
    }
  }

  // ============================================================
  // 11. VẼ ĐỒ HỌA (RENDER)
  // ============================================================
  function renderMenuDemo() {
    battlefield.background(width, height);
    const time = performance.now() / 1000;
    battlefield.vehicle({ x: width * .79, y: height * .5, radius: 58, kind: 'spiral', color: COLORS.pink, phaseTimer: time }, null);
    battlefield.soldier({ x: width * .58, y: height * .62, angle: -.25, vx: 0, radius: 18, muzzleFlash: Math.sin(time * 2) > .92 ? .08 : 0 }, true, time);
    battlefield.soldier({ x: width * .66, y: height * .42, angle: Math.PI + .5, vx: 0, radius: 16, type: 'runner', color: COLORS.green, hp: 40, maxHp: 40 }, false, time);
    battlefield.soldier({ x: width * .89, y: height * .65, angle: Math.PI + .2, vx: 0, radius: 17, type: 'shooter', color: COLORS.purple, hp: 50, maxHp: 50 }, false, time);
    battlefield.atmosphere();
  }

  function renderGame() {
    const glow = device.settings.glow;
    ctx.save();
    if (cam.shake > 0) {
      ctx.translate((Math.random() - .5) * cam.shake, (Math.random() - .5) * cam.shake);
    }
    battlefield.background(width, height);
    const time = elapsedTime;
    for (const s of shells) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
      ctx.globalAlpha = s.life / s.maxLife; ctx.fillStyle = s.color; ctx.shadowColor = s.color; ctx.shadowBlur = 7 * glow; ctx.fillRect(-3, -1, 6, 2); ctx.restore();
    }
    for (const sw of shockwaves) {
      const alpha = sw.life / sw.maxLife;
      ctx.globalAlpha = alpha * .58;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3 * alpha;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, Math.max(1, sw.radius * .65), 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (const t of telegraphs) {
      ctx.save(); ctx.globalAlpha = .25 + (1 - t.life / t.maxLife) * .5;
      ctx.strokeStyle = '#ff6486'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(t.x, t.y);
      ctx.lineTo(t.x + Math.cos(t.angle) * 1600, t.y + Math.sin(t.angle) * 1600); ctx.stroke(); ctx.restore();
    }
    for (const p of pickups) {
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4); ctx.shadowColor = p.color; ctx.shadowBlur = 14 * glow;
      ctx.fillStyle = '#0a1728'; ctx.strokeStyle = p.color; ctx.lineWidth = 1.5; ctx.fillRect(-9, -9, 18, 18); ctx.strokeRect(-9, -9, 18, 18);
      ctx.shadowBlur = 0; ctx.rotate(-Math.PI / 4); ctx.fillStyle = '#f4fcff'; ctx.font = 'bold 10px Consolas';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.type === 'hp' ? '+' : p.type === 'emp' ? 'X' : p.type === 'rapid' ? '»' : p.type === 'double' ? '2' : 'K', 0, 1); ctx.restore();
    }
    targets.forEach(t => battlefield.target(t));
    enemies.forEach(e => battlefield.soldier(e, false, time));
    bosses.forEach(b => battlefield.vehicle(b, player));
    if (player) {
      ctx.save();
      if (player.invuln > 0 && Math.floor(performance.now() / 80) % 2 === 0) ctx.globalAlpha = .65;
      battlefield.soldier(player, true, time);
      ctx.restore();
    }
    for (const r of rails) {
      ctx.save(); ctx.globalAlpha = r.life / r.maxLife;
      ctx.strokeStyle = r.color; ctx.lineWidth = 2.5; ctx.shadowColor = r.color; ctx.shadowBlur = 12 * glow;
      ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke(); ctx.restore();
    }
    for (const b of bullets) {
      ctx.strokeStyle = b.color; ctx.shadowColor = b.color; ctx.shadowBlur = (b.type === 'nova' ? 13 : 7) * glow;
      ctx.lineWidth = b.type === 'nova' ? 5 : b.type === 'shotgun' ? 2.5 : 1.8;
      ctx.beginPath(); ctx.moveTo(b.prevX - b.vx * .008, b.prevY - b.vy * .008); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.shadowBlur = 0;
      if (b.type === 'nova' && Math.random() < .4) battlefield.puff(b.x, b.y, 1, .35);
    }
    for (const b of enemyBullets) {
      ctx.strokeStyle = b.color || COLORS.pink; ctx.lineWidth = 3; ctx.shadowColor = b.color || COLORS.pink; ctx.shadowBlur = 8 * glow;
      ctx.beginPath(); ctx.moveTo(b.x - b.vx * .022, b.y - b.vy * .022); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, p.size * .45), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    battlefield.atmosphere();
    for (const f of floatingTexts) {
      ctx.save(); ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = `600 ${Math.min(14, f.size)}px Consolas, monospace`;
      ctx.textAlign = 'center'; ctx.fillStyle = f.color; ctx.shadowColor = '#07101c'; ctx.shadowBlur = 5 * glow;
      ctx.fillText(f.text, f.x, f.y); ctx.restore();
    }
    ctx.restore();
    if (gameState === 'playing' && !isTouchDevice && player) {
      const gap = 5 + crosshairSpread * .45;
      ctx.save(); ctx.translate(mouse.x, mouse.y);
      ctx.strokeStyle = '#d9f8ff'; ctx.lineWidth = 1;
      ctx.shadowColor = '#07101c'; ctx.shadowBlur = 6 * glow;
      ctx.beginPath();
      ctx.moveTo(-gap - 6, 0); ctx.lineTo(-gap, 0); ctx.moveTo(gap, 0); ctx.lineTo(gap + 6, 0);
      ctx.moveTo(0, -gap - 6); ctx.lineTo(0, -gap); ctx.moveTo(0, gap); ctx.lineTo(0, gap + 6); ctx.stroke();
      ctx.fillStyle = '#a5f1ff'; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
    }
  }

  // ============================================================
  // 12. CẬP NHẬT HUD & UI
  // ============================================================
  function updateHUD() {
    if (!player) return;
    const weapon = WEAPONS[player.weaponIdx];
    $('hudWeaponName').textContent = weapon.name.toUpperCase();
    $('hudAmmo').textContent = player.magazines[player.weaponIdx];
    $('hudMagSize').textContent = MAGAZINES[player.weaponIdx];
    $('hudReloadLabel').textContent = player.reloadTimer > 0 ? 'ĐANG SẠC LÕI…' : isTouchDevice ? 'CHẠM ĐỂ SẠC' : 'R · SẠC LÕI';
    $('hudReloadBar').style.width = `${player.reloadTimer > 0 ? (1 - player.reloadTimer / player.reloadDuration) * 100 : 0}%`;
    $('hudHpText').textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
    $('hudHpBar').style.width = `${clamp((player.hp / player.maxHp) * 100, 0, 100)}%`;
    $('hudShieldText').textContent = `${Math.ceil(player.shield)} / ${player.maxShield}`;
    $('hudShieldBar').style.width = `${clamp((player.shield / player.maxShield) * 100, 0, 100)}%`;
    const dashPct = player.dashTimer <= 0 ? 100 : (1 - player.dashTimer / player.dashCooldown) * 100;
    $('hudDashBar').style.width = `${clamp(dashPct, 0, 100)}%`;

    $('hudScore').textContent = score.toLocaleString('vi-VN');
    $('hudCombo').textContent = `x${combo}`;
    const cw = $('hudComboTimerWrap');
    if (combo > 1) {
      cw.classList.remove('hidden');
      $('hudComboTimerBar').style.width = `${clamp((comboTimer / 3.2) * 100, 0, 100)}%`;
    } else {
      cw.classList.add('hidden');
    }

    if (selectedMode === 'survival') {
      $('hudProgress').textContent = `ĐỢT ${wave}`;
    } else if (selectedMode === 'timeattack' || selectedMode === 'aimarena') {
      $('hudProgress').textContent = `${Math.ceil(modeTimer)}s`;
    } else {
      $('hudProgress').textContent = `BOSS ${Math.min(3, bossRushIndex + 1)}/3`;
    }

    const bossWrap = $('bossBarWrap');
    if (bosses.length > 0) {
      const b = bosses[0];
      bossWrap.classList.remove('hidden');
      $('bossName').textContent = b.name;
      const pct = clamp((b.hp / b.maxHp) * 100, 0, 100);
      $('bossHpText').textContent = `${Math.ceil(pct)}%`;
      $('bossHpBar').style.width = `${pct}%`;
    } else {
      bossWrap.classList.add('hidden');
    }

    const labels = [];
    if (buffs.rapid > 0) labels.push(`BẮN NHANH ${Math.ceil(buffs.rapid)}s`);
    if (buffs.doubleScore > 0) labels.push(`x2 ĐIỂM ${Math.ceil(buffs.doubleScore)}s`);
    const nextBuffs = labels.join('|');
    if (displayedBuffs !== nextBuffs) {
      const nodes = labels.map(label => {
        const span = document.createElement('span');
        span.textContent = label;
        return span;
      });
      $('hudBuffs').replaceChildren(...nodes);
      displayedBuffs = nextBuffs;
    }
  }

  function updateBestLabels() {
    Object.keys(bestScores).forEach((k) => {
      const el = $(`best-${k}`);
      if (el) el.textContent = (bestScores[k] || 0).toLocaleString('vi-VN');
    });
  }

  function updateWeaponBarUI() {
    document.querySelectorAll('.weapon-slot').forEach((btn) => {
      const idx = Number(btn.dataset.weapon);
      btn.classList.toggle('active', player && player.weaponIdx === idx);
    });
  }

  function updateAllToggleLabels() {
    const sOn = sfx.enabled;
    const shOn = shakeEnabled;
    const afOn = autoFire;
    $('toggleSoundMenu').textContent = `Âm thanh: ${sOn ? 'BẬT' : 'TẮT'}`;
    $('toggleShakeMenu').textContent = `Rung máy: ${shOn ? 'BẬT' : 'TẮT'}`;
    $('toggleAutoFireMenu').textContent = `Tự bắn: ${afOn ? 'BẬT' : 'TẮT'}`;
    $('btnMuteHud').textContent = sOn ? 'ÂM' : 'IM';
    $('btnMuteHud').setAttribute('aria-pressed', String(!sOn));
    $('autoFireHudState').textContent = afOn ? 'BẬT' : 'TẮT';


    $('toggleSoundPause').lastElementChild.textContent = sOn ? 'BẬT' : 'TẮT';
    $('toggleShakePause').lastElementChild.textContent = shOn ? 'BẬT' : 'TẮT';
    $('toggleAutoFirePause').lastElementChild.textContent = afOn ? 'BẬT' : 'TẮT';
  }

  function togglePause() {
    if (gameState === 'playing') {
      gameState = 'paused';
      clearInput();
      canvas.classList.remove('playing-cursor');
      pauseOverlay.classList.remove('hidden');
      pauseOverlay.classList.add('flex');
      hudEl.inert = true;
      $('btnResume').focus({ preventScroll: true });
    } else if (gameState === 'paused') {
      gameState = 'playing';
      canvas.classList.add('playing-cursor');
      pauseOverlay.classList.add('hidden');
      pauseOverlay.classList.remove('flex');
      hudEl.inert = false;
      canvas.focus({ preventScroll: true });
    }
  }

  function goToMenu() {
    gameState = 'menu';
    clearInput();
    bannerEl.style.opacity = '0';
    canvas.classList.remove('playing-cursor');
    hudEl.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    pauseOverlay.classList.remove('flex');
    gameOverOverlay.classList.add('hidden');
    gameOverOverlay.classList.remove('flex');
    upgradeOverlay.classList.add('hidden');
    upgradeOverlay.classList.remove('flex');
    $('moveJoystick').style.display = 'none';
    $('aimJoystick').style.display = 'none';
    $('touchDashBtn').style.display = 'none';
    menuOverlay.classList.remove('hidden');
    $('btnPlay').focus({ preventScroll: true });
    updateBestLabels();
  }

  // ============================================================
  // 13. SỰ KIỆN BÀN PHÍM, CHUỘT & CẢM ỨNG
  // ============================================================
  function clearInput() {
    Object.keys(keys).forEach(key => { keys[key] = false; });
    mouse.down = false;
    for (const [state, zoneId, knobId] of [[touchMove, 'moveJoystick', 'moveKnob'], [touchAim, 'aimJoystick', 'aimKnob']]) {
      const pointerId = state.id;
      state.active = false; state.id = null; state.dx = 0; state.dy = 0;
      const zone = $(zoneId);
      if (pointerId !== null && zone.hasPointerCapture(pointerId)) zone.releasePointerCapture(pointerId);
      $(knobId).style.transform = '';
    }
    if (player) { player.vx = 0; player.vy = 0; }
  }
  window.addEventListener('blur', () => { if (gameState === 'playing') togglePause(); else clearInput(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && gameState === 'playing') togglePause(); });

  window.addEventListener('keydown', (e) => {
    const activeDialog = gameState === 'paused' ? pauseOverlay : gameState === 'upgrade' ? upgradeOverlay : gameState === 'gameover' ? gameOverOverlay : null;
    if (e.code === 'Tab' && activeDialog) {
      const buttons = [...activeDialog.querySelectorAll('button:not([disabled])')];
      const position = buttons.indexOf(document.activeElement);
      const next = (position + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
      e.preventDefault();
      buttons[next]?.focus();
      return;
    }
    keys[e.code] = true;
    if (gameState === 'playing' && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();

    if (gameState === 'upgrade') {
      if (e.code === 'Digit1') chooseUpgrade(0);
      if (e.code === 'Digit2') chooseUpgrade(1);
      if (e.code === 'Digit3') chooseUpgrade(2);
      return;
    }
    if (gameState === 'gameover') {
      if (e.code === 'KeyR' || e.code === 'Enter') startGame(selectedMode);
      return;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (gameState === 'playing' || gameState === 'paused') togglePause();
    }
    if (gameState === 'playing' && player) {
      if (e.code === 'KeyR') startReload();
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') triggerDash();
      if (e.code === 'Digit1') { switchWeapon(0); }
      if (e.code === 'Digit2') { switchWeapon(1); }
      if (e.code === 'Digit3') { switchWeapon(2); }
      if (e.code === 'Digit4') { switchWeapon(3); }
    }
  });

  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  canvas.addEventListener('mousedown', (e) => {
    sfx.init();
    if (e.button === 0) mouse.down = true;
    if (e.button === 2) triggerDash();
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });
  window.addEventListener('contextmenu', (e) => {
    if (gameState === 'playing') e.preventDefault();
  });
  window.addEventListener('wheel', (e) => {
    if (gameState !== 'playing' || !player) return;
    const dir = e.deltaY > 0 ? 1 : -1;
    switchWeapon((player.weaponIdx + dir + WEAPONS.length) % WEAPONS.length);
  }, { passive: true });

  // Nhận hướng ngay khi chạm, giữ theo dõi ngón tay kể cả khi ra ngoài cần.
  function bindJoystick(el, knob, stateObj) {
    const readPointer = (event) => {
      const rect = el.getBoundingClientRect();
      stateObj.startX = rect.left + rect.width / 2;
      stateObj.startY = rect.top + rect.height / 2;
      const maxR = Math.max(1, (el.clientWidth - knob.offsetWidth) / 2);
      const dx = event.clientX - stateObj.startX;
      const dy = event.clientY - stateObj.startY;
      const distance = Math.hypot(dx, dy);
      const amount = Math.min(1, distance / maxR);
      const strength = amount <= .06 ? 0 : Math.pow((amount - .06) / .94, .65);
      stateObj.dx = distance ? dx / distance * strength : 0;
      stateObj.dy = distance ? dy / distance * strength : 0;
      const visual = distance > maxR ? maxR / distance : 1;
      knob.style.transform = `translate(${dx * visual}px, ${dy * visual}px)`;
    };
    el.addEventListener('pointerdown', (e) => {
      if (gameState !== 'playing' || stateObj.active || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      stateObj.active = true;
      stateObj.id = e.pointerId;
      el.setPointerCapture(e.pointerId);
      readPointer(e);
      sfx.init();
    }, { passive: false });
    el.addEventListener('pointermove', (e) => {
      if (!stateObj.active || stateObj.id !== e.pointerId) return;
      e.preventDefault();
      readPointer(e);
    }, { passive: false });
    const end = (e) => {
      if (stateObj.id !== e.pointerId) return;
      stateObj.active = false;
      stateObj.id = null;
      stateObj.dx = 0;
      stateObj.dy = 0;
      knob.style.transform = 'translate(0px, 0px)';
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
  }
  bindJoystick($('moveJoystick'), $('moveKnob'), touchMove);
  bindJoystick($('aimJoystick'), $('aimKnob'), touchAim);
  $('touchDashBtn').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    triggerDash();
  }, { passive: false });

  // Menu & Button bindings
  document.querySelectorAll('.mode-card').forEach((card) => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.mode-card').forEach((c) => { c.classList.remove('active'); c.setAttribute('aria-pressed', 'false'); });
      card.classList.add('active');
      card.setAttribute('aria-pressed', 'true');
      selectedMode = card.dataset.mode;
    });
  });

  document.querySelectorAll('.diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedDiff = btn.dataset.diff;
      document.querySelectorAll('.diff-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  document.querySelectorAll('.weapon-slot').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (player) {
        switchWeapon(Number(btn.dataset.weapon));
      }
    });
  });

  const toggleSound = () => { sfx.enabled = !sfx.enabled; updateAllToggleLabels(); };
  const toggleShake = () => { shakeEnabled = !shakeEnabled; updateAllToggleLabels(); };
  const toggleAuto = () => { autoFire = !autoFire; updateAllToggleLabels(); };

  $('toggleSoundMenu').addEventListener('click', toggleSound);
  $('toggleShakeMenu').addEventListener('click', toggleShake);
  $('toggleAutoFireMenu').addEventListener('click', toggleAuto);
  $('toggleSoundPause').addEventListener('click', toggleSound);
  $('toggleShakePause').addEventListener('click', toggleShake);
  $('toggleAutoFirePause').addEventListener('click', toggleAuto);
  $('btnMuteHud').addEventListener('click', toggleSound);
  $('btnAutoFireHud').addEventListener('click', toggleAuto);
  $('btnPauseHud').addEventListener('click', togglePause);

  $('btnReload').addEventListener('click', startReload);
  $('btnPlay').addEventListener('click', () => startGame(selectedMode));
  $('btnResume').addEventListener('click', togglePause);
  $('btnRestartPause').addEventListener('click', () => startGame(selectedMode));
  $('btnMenuPause').addEventListener('click', goToMenu);
  $('btnPlayAgain').addEventListener('click', () => startGame(selectedMode));
  $('btnBackMenu').addEventListener('click', goToMenu);

  updateBestLabels();
  updateAllToggleLabels();

  // ============================================================
  // 14. MAIN LOOP (requestAnimationFrame + deltaTime <= 0.05s)
  // ============================================================
  let lastTime = performance.now();
  let previousState = gameState;
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { lastTime = now; return; }
    const interval = 1000 / device.settings.fps;
    if (now - lastTime < interval - .5) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    if (previousState !== gameState) {
      previousState = gameState;
      syncTouchControls();
      sceneDirty = true;
    }

    if (gameState === 'menu') {
      if (sceneDirty) renderMenuDemo();
    } else if (gameState === 'playing') {
      device.observeFrame(dt * 1000);
      updateGame(dt);
      renderGame();
    } else {
      if (sceneDirty) renderGame();
    }
    sceneDirty = false;
  }

  window.onload = () => {
    lastTime = performance.now();
    requestAnimationFrame(loop);
  };
})();
