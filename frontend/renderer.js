/* Vẽ phi thuyền, sinh vật và các vùng không gian trực tiếp lên canvas. */
class BattlefieldRenderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.alienArtwork = new AlienArtwork();
    this.surface = document.createElement('canvas');
    this.width = 0;
    this.height = 0;
    this.sector = 0;
    this.cover = [];
    this.marks = [];
    this.smoke = [];
    this.stars = [];
    this.nebulaPhoto = new Image();
    this.nebulaPhoto.onload = () => { this.width = 0; };
    this.nebulaPhoto.src = './assets/orion-nebula.jpg';
    this.settings = { pixels: 5000000, smoke: 100, marks: 90 };
    this.sectors = [
      { name: 'NEBULA', sky: '#090e15', haze: '#38505c', planet: '#766d62', accent: '#dfb079', glow: '#536c72' },
      { name: 'CALYPSO', sky: '#081117', haze: '#416873', planet: '#a0a9a6', accent: '#d2d9c5', glow: '#40616a' },
      { name: 'EMBER', sky: '#130c0d', haze: '#70483e', planet: '#896756', accent: '#e0a073', glow: '#64443b' },
      { name: 'DREADNOUGHT', sky: '#0d1115', haze: '#3a4d52', planet: '#706f69', accent: '#c3aa7f', glow: '#566365' },
    ];
  }

  setQuality(settings) {
    if (this.settings.pixels === settings.pixels) return;
    this.settings = settings;
    this.width = 0;
    this.smoke.splice(0, Math.max(0, this.smoke.length - settings.smoke));
    this.marks.splice(0, Math.max(0, this.marks.length - settings.marks));
  }

  setSector(index) {
    const next = Math.abs(index | 0) % this.sectors.length;
    if (next === this.sector) return;
    this.sector = next;
    this.width = 0;
  }

  rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  rebuild(width, height) {
    this.width = width;
    this.height = height;
    const scale = Math.min(1, Math.sqrt(this.settings.pixels / (width * height)));
    this.surface.width = Math.max(1, Math.floor(width * scale));
    this.surface.height = Math.max(1, Math.floor(height * scale));
    const c = this.surface.getContext('2d');
    c.setTransform(scale, 0, 0, scale, 0, 0);
    const sector = this.sectors[this.sector];
    let seed = 9841 + this.sector * 7891;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

    this.rect(c, 0, 0, width, height, sector.sky);
    if (this.nebulaPhoto.complete && this.nebulaPhoto.naturalWidth) {
      const photo = this.nebulaPhoto;
      const imageScale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
      const imageWidth = photo.naturalWidth * imageScale;
      const imageHeight = photo.naturalHeight * imageScale;
      c.save();
      c.globalAlpha = .18;
      c.drawImage(photo, (width - imageWidth) * .5, (height - imageHeight) * .5, imageWidth, imageHeight);
      c.restore();
    }
    const nebula = (x, y, radius, color, alpha) => {
      const haze = c.createRadialGradient(x, y, 0, x, y, radius);
      haze.addColorStop(0, `${color}${alpha}`);
      haze.addColorStop(.45, `${color}28`);
      haze.addColorStop(1, `${color}00`);
      c.fillStyle = haze;
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };
    nebula(width * .7, height * .4, Math.max(width, height) * .48, sector.haze, '27');
    nebula(width * .22, height * .82, Math.max(width, height) * .35, sector.glow, '19');

    this.stars = [];
    const starCount = Math.min(720, Math.max(140, Math.floor(width * height / 3700)));
    for (let i = 0; i < starCount; i++) {
      const star = { x: rand() * width, y: rand() * height, r: rand() > .985 ? 1.8 : .35 + rand() * .45, phase: rand() * 8, alpha: .2 + rand() * .55 };
      this.stars.push(star);
      c.globalAlpha = star.alpha;
      this.rect(c, star.x, star.y, star.r, star.r, rand() > .92 ? sector.accent : '#d9e1df');
    }
    c.globalAlpha = 1;

    c.save(); c.translate(width * .5, height * .52); c.rotate(-.24);
    for (let i = 0; i < Math.min(950, width * height / 1300); i++) {
      const x = (rand() - .5) * width * 1.2;
      const y = (rand() - .5) * height * .43;
      c.globalAlpha = (1 - Math.min(1, Math.abs(y) / (height * .25))) * (.08 + rand() * .28);
      this.rect(c, x, y, rand() > .94 ? 2 : 1, 1, sector.accent);
    }
    c.restore();
    for (let i = 0; i < Math.min(120, width * height / 12000); i++) {
      const x = rand() * width, y = rand() * height;
      const r = 1 + rand() * 5;
      c.save(); c.translate(x, y); c.rotate(rand() * 6.28);
      c.fillStyle = rand() > .7 ? '#ac9c7766' : '#87958c52';
      c.beginPath(); c.moveTo(-r, 0); c.lineTo(-r * .2, -r * .7); c.lineTo(r, -r * .3); c.lineTo(r * .65, r * .6); c.closePath(); c.fill(); c.restore();
    }

    this.cover = [];
    const small = width < 520;
    const rocks = small
      ? [{ x: width * .1, y: height * .42, r: 13 }, { x: width * .89, y: height * .62, r: 16 }]
      : [{ x: width * .13, y: height * .33, r: 24 }, { x: width * .85, y: height * .67, r: 31 }, { x: width * .76, y: height * .27, r: 18 }];
    rocks.forEach((rock, idx) => {
      this.asteroid(c, rock.x, rock.y, rock.r, seed + idx * 91, sector);
      this.cover.push({ x: rock.x - rock.r * .82, y: rock.y - rock.r * .72, w: rock.r * 1.64, h: rock.r * 1.44, kind: 'asteroid' });
    });

    this.edgeShade = this.ctx.createRadialGradient(width / 2, height / 2, width * .12, width / 2, height / 2, Math.max(width, height) * .74);
    this.edgeShade.addColorStop(0, '#02040a00');
    this.edgeShade.addColorStop(1, '#02040a9c');
  }

  asteroid(c, x, y, radius, seed, sector) {
    let value = (seed % 2147483647) || 981;
    const rand = () => ((value = (value * 16807) % 2147483647) - 1) / 2147483646;
    c.save(); c.translate(x, y); c.rotate(rand() * Math.PI * 2);
    c.fillStyle = '#02060ccc'; c.beginPath(); c.ellipse(5, radius * .35, radius * 1.18, radius * .8, .2, 0, Math.PI * 2); c.fill();
    const points = 11, coords = [];
    for (let i = 0; i < points; i++) {
      const angle = i / points * Math.PI * 2;
      const r = radius * (.76 + rand() * .34);
      coords.push([Math.cos(angle) * r, Math.sin(angle) * r]);
    }
    const rock = c.createLinearGradient(-radius, -radius, radius, radius);
    rock.addColorStop(0, '#a19a86'); rock.addColorStop(.38, '#555d5b'); rock.addColorStop(1, '#252d32');
    c.fillStyle = rock; c.beginPath(); c.moveTo(coords[0][0], coords[0][1]);
    coords.slice(1).forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill();
    c.strokeStyle = `${sector.accent}5a`; c.lineWidth = 1.1; c.stroke();
    for (let i = 0; i < 3; i++) {
      const cx = (rand() - .5) * radius, cy = (rand() - .5) * radius, cr = radius * (.1 + rand() * .15);
      c.fillStyle = '#1a2426a8'; c.beginPath(); c.ellipse(cx, cy, cr * 1.25, cr * .8, rand(), 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#c8bf9b50'; c.lineWidth = .7; c.stroke();
    }
    c.restore();
  }

  background(width, height) {
    if (width !== this.width || height !== this.height) this.rebuild(width, height);
    const c = this.ctx;
    c.drawImage(this.surface, 0, 0, width, height);
    const time = performance.now() * .001;
    const accent = this.sectors[this.sector].accent;
    for (let i = 0; i < this.stars.length; i += 7) {
      const star = this.stars[i];
      c.globalAlpha = star.alpha * (.58 + Math.sin(time * 1.5 + star.phase) * .3);
      c.fillStyle = accent;
      c.fillRect(star.x, star.y, star.r + .4, star.r + .4);
    }
    c.globalAlpha = 1;
    for (const mark of this.marks) {
      if (mark.kind === 'body') this.drawWreckedAlien(c, mark);
      else {
        c.save(); c.globalAlpha = mark.alpha; c.strokeStyle = mark.color || '#8eeaff'; c.lineWidth = 1.5;
        c.beginPath(); c.ellipse(mark.x, mark.y, mark.r, mark.r * .68, mark.angle, 0, Math.PI * 2); c.stroke(); c.restore();
      }
    }
  }

  impact(x, y, explosive = false) {
    this.marks.push({ x, y, angle: Math.random() * 6, r: explosive ? 30 : 10, alpha: explosive ? .5 : .22, color: explosive ? '#ff976f' : '#8eeaff' });
    if (this.marks.length > this.settings.marks) this.marks.shift();
    this.puff(x, y, explosive ? 14 : 5, explosive ? .7 : .4);
  }

  fallen(unit) {
    // Giữ xác 5 giây, sau đó mờ dần trong 2 giây.
    this.marks.push({ kind: 'body', x: unit.x, y: unit.y, angle: unit.angle + .65, type: unit.type, radius: unit.radius, color: unit.color, life: 7, alpha: .22 });
    if (this.marks.length > this.settings.marks) this.marks.shift();
  }

  drawWreckedAlien(c, unit) {
    const scale = this.width >= 1400 ? 1.62 : this.width >= 900 ? 1.32 : 1;
    this.alienArtwork.remains(c, unit, scale);
  }

  puff(x, y, count = 3, life = .6) {
    for (let i = 0; i < count; i++) {
      if (this.smoke.length >= this.settings.smoke) this.smoke.shift();
      this.smoke.push({ x, y, vx: (Math.random() - .5) * 54, vy: (Math.random() - .5) * 54,
        life, maxLife: life, r: 2 + Math.random() * 6, color: Math.random() > .48 ? '#8beaff' : '#aa86ff' });
    }
  }

  update(dt) {
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const mark = this.marks[i];
      if (mark.kind !== 'body') continue;
      mark.life -= dt;
      mark.alpha = .22 * Math.max(0, Math.min(1, mark.life / 2));
      if (mark.life <= 0) this.marks.splice(i, 1);
    }
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const p = this.smoke[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 12;
      if (p.life <= 0) this.smoke.splice(i, 1);
    }
  }

  atmosphere() {
    const c = this.ctx;
    for (const p of this.smoke) {
      c.globalAlpha = Math.max(0, p.life / p.maxLife) * .27; c.fillStyle = p.color;
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
    if (this.edgeShade) c.fillStyle = this.edgeShade;
    if (this.edgeShade) c.fillRect(0, 0, this.width, this.height);
  }

  soldier(unit, friendly = false, time = 0, fallen = false) {
    if (fallen) return this.drawWreckedAlien(this.ctx, unit);
    const c = this.ctx;
    const size = this.width >= 1400 ? 1.62 : this.width >= 900 ? 1.32 : 1;
    c.save(); c.translate(unit.x, unit.y); c.rotate(unit.angle || 0); c.scale(size, size);
    if (friendly) this.drawShip(c, unit, time);
    else this.drawAlien(c, unit, time);
    c.restore();

    if (friendly && unit.invuln > 0) {
      c.save(); c.strokeStyle = `rgba(232,179,108,${.3 + Math.sin(time * 12) * .1})`; c.lineWidth = 1.5;
      c.beginPath(); c.ellipse(unit.x, unit.y, 27 * size, 19 * size, unit.angle || 0, 0, Math.PI * 2); c.stroke(); c.restore();
    } else if (!friendly && unit.hp < unit.maxHp) {
      this.rect(c, unit.x - 18, unit.y - unit.radius * size - 12, 36, 3, '#111717');
      this.rect(c, unit.x - 18, unit.y - unit.radius * size - 12, 36 * Math.max(0, unit.hp / unit.maxHp), 3, unit.color || '#c5ad76');
    }
  }

  drawShip(c, unit, time) {
    const r = unit.radius || 18;
    c.save(); c.scale(r / 18, r / 18);
    const flame = 8 + Math.sin(time * 24) * 2.5 + Math.min(7, Math.hypot(unit.vx || 0, unit.vy || 0) * .025);
    const glow = c.createRadialGradient(-17, 0, 1, -17, 0, flame * 2.8);
    glow.addColorStop(0, '#f1b36a9c'); glow.addColorStop(1, '#bd6c3500');
    c.fillStyle = glow; c.beginPath(); c.arc(-17, 0, flame * 2.8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f3c585'; c.beginPath(); c.moveTo(-15, -4); c.lineTo(-18 - flame, 0); c.lineTo(-15, 4); c.closePath(); c.fill();
    c.fillStyle = '#111b20'; c.strokeStyle = '#c2c3b2'; c.lineWidth = 1.15;
    c.beginPath(); c.moveTo(-21, -5); c.lineTo(-10, -7); c.lineTo(-3, -19); c.lineTo(4, -15); c.lineTo(8, -7); c.lineTo(24, -3); c.lineTo(27, 0); c.lineTo(24, 3); c.lineTo(8, 7); c.lineTo(4, 15); c.lineTo(-3, 19); c.lineTo(-10, 7); c.lineTo(-21, 5); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#53646b'; c.beginPath(); c.moveTo(-12, -5); c.lineTo(1, -15); c.lineTo(5, -7); c.lineTo(15, -3); c.lineTo(17, 0); c.lineTo(15, 3); c.lineTo(5, 7); c.lineTo(1, 15); c.lineTo(-12, 5); c.closePath(); c.fill();
    c.fillStyle = '#283b41'; c.beginPath(); c.moveTo(-5, -11); c.lineTo(-2, -18); c.lineTo(7, -9); c.lineTo(2, -5); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-5, 11); c.lineTo(-2, 18); c.lineTo(7, 9); c.lineTo(2, 5); c.closePath(); c.fill();
    c.fillStyle = '#a9b7ae'; c.beginPath(); c.moveTo(-4, -4); c.lineTo(12, -2); c.lineTo(18, 0); c.lineTo(12, 2); c.lineTo(-4, 4); c.closePath(); c.fill();
    c.fillStyle = '#253c47'; c.beginPath(); c.ellipse(3, 0, 7, 3.4, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#e4ba80'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-4, -8); c.lineTo(5, -6); c.moveTo(-4, 8); c.lineTo(5, 6); c.moveTo(18, 0); c.lineTo(25, 0); c.stroke();
    c.fillStyle = '#e8bb79'; c.fillRect(-19, -3, 5, 2); c.fillRect(-19, 1, 5, 2);
    if (unit.muzzleFlash > 0) {
      c.shadowColor = '#f4d196'; c.shadowBlur = 12; c.fillStyle = '#fff4d2';
      c.beginPath(); c.arc(29, 0, 4, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    }
    c.restore();
  }

  drawAlien(c, unit, time) {
    this.alienArtwork.draw(c, unit, time);
  }

  vehicle(b, player) {
    const scale = this.width >= 1400 ? 1.5 : this.width >= 900 ? 1.2 : 1;
    this.alienArtwork.drawBoss(this.ctx, b, player, scale);
  }

  target(t) {
    const c = this.ctx, pulse = .92 + Math.sin(performance.now() * .006 + t.x) * .08;
    c.save(); c.translate(t.x, t.y); c.scale(pulse, pulse);
    const color = t.color || '#70eaff';
    c.strokeStyle = `${color}55`; c.lineWidth = 1;
    c.beginPath(); c.arc(0, 0, t.radius + 8, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = color; c.lineWidth = 1.5;
    c.beginPath(); c.arc(0, 0, t.radius + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, t.life / t.maxLife)); c.stroke();
    c.fillStyle = t.kind === 'bomb' ? '#7e284b' : t.kind === 'gold' ? '#a77a37' : '#1b3852';
    c.beginPath(); c.arc(0, 0, t.radius * .72, 0, Math.PI * 2); c.fill();
    c.strokeStyle = color; c.lineWidth = 1.4; c.stroke();
    if (t.kind === 'bomb') {
      c.strokeStyle = '#ffe4f0'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-6, -7); c.lineTo(6, 7); c.moveTo(6, -7); c.lineTo(-6, 7); c.stroke();
    } else {
      c.fillStyle = color; c.beginPath(); c.arc(0, 0, t.kind === 'gold' ? 5 : 3.5, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2; c.beginPath(); c.moveTo(Math.cos(a) * t.radius * .72, Math.sin(a) * t.radius * .72); c.lineTo(Math.cos(a) * (t.radius + 2), Math.sin(a) * (t.radius + 2)); c.stroke();
      }
    }
    c.restore();
  }

  resolveCover(unit) {
    for (const box of this.cover) {
      const nx = Math.max(box.x, Math.min(unit.x, box.x + box.w));
      const ny = Math.max(box.y, Math.min(unit.y, box.y + box.h));
      const dx = unit.x - nx, dy = unit.y - ny;
      const d = Math.hypot(dx, dy), radius = unit.radius || 5;
      if (d >= radius) continue;
      if (d > 0) { unit.x += dx / d * (radius - d); unit.y += dy / d * (radius - d); }
      else {
        const exits = [
          { x: box.x - radius - 1, y: unit.y }, { x: box.x + box.w + radius + 1, y: unit.y },
          { x: unit.x, y: box.y - radius - 1 }, { x: unit.x, y: box.y + box.h + radius + 1 },
        ].filter(p => p.x >= radius + 8 && p.x <= this.width - radius - 8 && p.y >= radius + 8 && p.y <= this.height - radius - 8);
        exits.sort((a, b) => Math.hypot(a.x - unit.x, a.y - unit.y) - Math.hypot(b.x - unit.x, b.y - unit.y));
        if (exits[0]) { unit.x = exits[0].x; unit.y = exits[0].y; }
      }
    }
  }

  blocked(x1, y1, x2, y2) {
    return this.cover.some(box => {
      let lo = 0, hi = 1;
      const dx = x2 - x1, dy = y2 - y1;
      for (const [p, q] of [[-dx, x1 - box.x], [dx, box.x + box.w - x1], [-dy, y1 - box.y], [dy, box.y + box.h - y1]]) {
        if (p === 0) { if (q < 0) return false; }
        else if (p < 0) lo = Math.max(lo, q / p);
        else hi = Math.min(hi, q / p);
        if (lo > hi) return false;
      }
      return true;
    });
  }
}
