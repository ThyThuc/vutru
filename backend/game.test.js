const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

function loadGame(savedScores = null) {
  // Chạy mã gameplay thật; DOM, âm thanh và đồ họa được thay bằng môi trường tối thiểu.
  const elements = new Map();
  function element() {
    const children = [];
    return {
      style: {}, dataset: {}, lastElementChild: {}, classList: { add() {}, remove() {}, toggle() {} },
      width: 1280, height: 720, clientWidth: 100, offsetWidth: 42,
      addEventListener() {}, setAttribute() {}, focus() {},
      hasPointerCapture: () => false, releasePointerCapture() {},
      getContext: () => ({ setTransform() {} }),
      appendChild(child) { children.push(child); },
      append(...nodes) { children.push(...nodes); },
      replaceChildren(...nodes) { children.splice(0, children.length, ...nodes); },
      querySelector: () => children[0] || element(),
      querySelectorAll: () => children,
    };
  }
  const device = {
    state: { width: 1280, height: 720, landscape: true, touch: false },
    pixelRatio: 1,
    settings: { pixels: 5000000, particles: 260, shells: 65, texts: 70, glow: 1 },
    playfield: { left: 96, right: 1184, top: 150, bottom: 578, width: 1088, height: 428 },
    addEventListener() {},
  };
  class Renderer {
    constructor() { this.marks = []; this.smoke = []; }
    rebuild(width, height) { this.width = width; this.height = height; }
    setQuality() {}
    setSector() {}
    resolveCover() {}
    blocked() { return false; }
    puff() {}
    impact() {}
    fallen() {}
    update() {}
  }
  const math = Object.create(Math);
  math.random = () => .5;
  const sandbox = {
    Math: math, BattlefieldRenderer: Renderer, gameDevice: device,
    performance: { now: () => 0 },
    localStorage: { getItem: () => savedScores, setItem() {} },
    document: {
      hidden: false,
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, element());
        return elements.get(id);
      },
      querySelectorAll: () => [], createElement: element, addEventListener() {},
    },
    addEventListener() {}, requestAnimationFrame() {},
    matchMedia: () => ({ matches: false }),
  };
  sandbox.window = sandbox;
  const source = fs.readFileSync(path.join(__dirname, '../frontend/app.js'), 'utf8');
  // Cầu nối chỉ tồn tại trong bản mã nằm trong bộ nhớ của bài kiểm tra.
  const bridge = `
    globalThis.gameTest = {
      wave(number) {
        startGame('survival');
        player.invuln = 999;
        enemies = []; bosses = [];
        startWave(number);
      },
      mode(name) { startGame(name); player.invuln = 999; },
      step(frames) { for (let i = 0; i < frames; i++) updateGame(1 / 60); },
      snapshot() {
        return {
          state: gameState, wave, enemyBullets: enemyBullets.length,
          bestScores,
          bosses: bosses.map(b => ({ kind: b.kind, x: b.x, y: b.y, targetY: b.targetY, phase: b.phaseTimer })),
          targets: targets.map(t => ({ x: t.x, y: t.y, radius: t.radius })),
        };
      },
      clearWave() {
        enemies = []; waveSpawnRemaining = 0;
        const boss = bosses[0];
        damageBoss(boss, 0, boss.hp, false);
      },
      upgrade() { chooseUpgrade(0); },
    };
  `;
  assert.match(source, /\}\)\(\);\s*$/);
  vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, `${bridge}\n})();`), sandbox, { timeout: 1000 });
  return sandbox.gameTest;
}

for (const [wave, kind] of [[3, 'spiral'], [6, 'laser'], [9, 'void']]) {
  test(`wave ${wave}: ${kind} boss continues updating after entering the playfield`, () => {
    const game = loadGame();
    game.wave(wave);
    game.step(180);
    const entered = game.snapshot();
    assert.equal(entered.bosses[0].kind, kind);
    assert.ok(entered.bosses[0].y >= entered.bosses[0].targetY);
    assert.ok(entered.enemyBullets > 0, 'boss should attack');
    game.step(180);
    const later = game.snapshot();
    assert.equal(later.state, 'playing');
    assert.ok(later.bosses[0].phase > entered.bosses[0].phase + 2.9);
    assert.notEqual(later.bosses[0].x, entered.bosses[0].x);
    assert.ok(Number.isFinite(later.bosses[0].y));
  });
}

test('moving arena targets stay within the playfield', () => {
  const game = loadGame();
  game.mode('aimarena');
  game.step(360);
  const state = game.snapshot();
  assert.equal(state.state, 'playing');
  assert.ok(state.targets.length > 0);
  for (const target of state.targets) {
    assert.ok(target.x >= 96 + target.radius && target.x <= 1184 - target.radius);
    assert.ok(target.y >= 150 + target.radius && target.y <= 578 - target.radius);
  }
});

test('defeating the wave 3 boss allows upgrading and starting wave 4', () => {
  const game = loadGame();
  game.wave(3);
  game.step(180);
  game.clearWave();
  game.step(10);
  assert.equal(game.snapshot().state, 'upgrade');
  game.upgrade();
  game.step(60);
  const next = game.snapshot();
  assert.equal(next.state, 'playing');
  assert.equal(next.wave, 4);
  assert.equal(next.bosses.length, 0);
});

test('malformed or manipulated browser scores are ignored', () => {
  const game = loadGame('{"survival":"999999","timeattack":-5,"bossrush":42,"aimarena":9999999999999999}');
  const scores = game.snapshot().bestScores;
  assert.equal(scores.survival, 0);
  assert.equal(scores.timeattack, 0);
  assert.equal(scores.bossrush, 42);
  assert.equal(scores.aimarena, 0);
  assert.equal(loadGame('x'.repeat(513)).snapshot().bestScores.bossrush, 0);
});
