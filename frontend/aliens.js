/* Tranh sinh vật được vẽ một lần ở độ phân giải cao; chỉ phần phụ chuyển động mỗi khung. */
class AlienArtwork {
  constructor() {
    this.sprites = new Map();
    this.palettes = {
      runner: { light: '#d6ab84', mid: '#90694e', dark: '#342f2b', rim: '#e0c3a0', eye: '#ff7052' },
      shooter: { light: '#9fb1b2', mid: '#536b73', dark: '#202e39', rim: '#c0cbc1', eye: '#9de8d4' },
      tank: { light: '#c2af86', mid: '#746f50', dark: '#303a32', rim: '#ddd0a4', eye: '#ffbd63' },
      splitter: { light: '#a7c397', mid: '#517b67', dark: '#213b39', rim: '#c2d6a6', eye: '#d5f58f' },
      mini: { light: '#b8c391', mid: '#688465', dark: '#253d34', rim: '#c6d6a6', eye: '#e3ef9d' },
      gold: { light: '#f1d493', mid: '#a08041', dark: '#49412c', rim: '#f5e3b5', eye: '#fff1a3' },
      spiral: { light: '#c29d8b', mid: '#765553', dark: '#302f36', rim: '#dec4a8', eye: '#ff886e' },
      laser: { light: '#a6bbb7', mid: '#4c7078', dark: '#223741', rim: '#cad6c1', eye: '#a4f4e4' },
      void: { light: '#9caaa9', mid: '#50636e', dark: '#222939', rim: '#cad0bd', eye: '#bcd8f1' },
    };
  }

  gradient(c, p, x = -15, y = -20, x2 = 18, y2 = 22) {
    const g = c.createLinearGradient(x, y, x2, y2);
    g.addColorStop(0, p.light); g.addColorStop(.38, p.mid); g.addColorStop(1, p.dark);
    return g;
  }

  shape(c, data, fill, stroke = '#101c21', width = .9) {
    const path = new Path2D(data);
    if (fill) { c.fillStyle = fill; c.fill(path); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(path); }
    return path;
  }

  ellipse(c, x, y, rx, ry, fill, stroke, width = .8) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = fill; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }

  eye(c, x, y, rx, ry, color) {
    this.ellipse(c, x, y, rx + 1.1, ry + .8, '#101c20');
    c.save(); c.shadowBlur = 5; c.shadowColor = color;
    this.ellipse(c, x, y, rx, ry, color);
    c.restore();
    this.ellipse(c, x - rx * .3, y - ry * .28, rx * .32, ry * .35, '#fff4d9');
  }

  texture(c, path, count, span, seed = 71) {
    let n = seed;
    const rand = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
    c.save(); c.clip(path);
    for (let i = 0; i < count; i++) {
      c.fillStyle = i % 3 ? '#08151b42' : '#fff0ce32';
      const x = (rand() - .5) * span, y = (rand() - .5) * span;
      c.fillRect(x, y, .25 + rand() * .7, .3 + rand() * .55);
    }
    c.restore();
  }

  plate(c, path, p, texture = 38) {
    const outline = this.shape(c, path, this.gradient(c, p), '#111e22', 1.1);
    this.texture(c, outline, texture, 90);
    c.save(); c.clip(outline);
    c.translate(-.55, -.6);
    c.strokeStyle = p.rim; c.globalAlpha = .52; c.lineWidth = .7; c.stroke(outline);
    c.restore();
    return outline;
  }

  sprite(kind, boss = false) {
    const key = `${boss ? 'boss' : 'alien'}:${kind}`;
    if (this.sprites.has(key)) return this.sprites.get(key);
    const size = boss ? 152 : 80;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size * 3;
    const c = canvas.getContext('2d');
    c.scale(3, 3); c.translate(size / 2, size / 2);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const p = this.palettes[kind] || this.palettes.runner;
    if (boss) this.bossBody(c, kind, p);
    else if (kind === 'shooter') this.shooter(c, p);
    else if (kind === 'tank') this.tank(c, p);
    else if (kind === 'splitter') this.splitter(c, p);
    else if (kind === 'gold') this.scarab(c, p);
    else if (kind === 'mini') this.larva(c, p);
    else this.runner(c, p);
    const sprite = { canvas, size };
    this.sprites.set(key, sprite);
    return sprite;
  }

  runner(c, p) {
    // Bụng phân đốt, hai hàm và bốn chi hình lưỡi hái.
    for (const side of [-1, 1]) {
      c.save(); c.scale(1, side);
      this.plate(c, 'M-11 7 Q-20 11 -25 7 L-20 16 -10 14 0 9Z', p);
      this.plate(c, 'M1 7 Q2 15 13 21 L23 17 Q14 17 11 10 L9 5Z', p);
      this.shape(c, 'M13 21 L23 17 17 18Z', p.rim, null);
      this.plate(c, 'M10 4 Q22 4 24 11 L16 8 11 9Z', p);
      c.restore();
    }
    for (let i = 0; i < 5; i++) {
      const x = -17 + i * 3.5, ry = 3.8 + i * 1.25;
      this.ellipse(c, x, 0, 4.3, ry, this.gradient(c, p), '#1a2424');
      this.shape(c, `M${x - 1} ${-ry + 1} Q${x + 2} 0 ${x - 1} ${ry - 1}`, null, '#c4b49468', .6);
    }
    const body = this.plate(c, 'M-9-8 Q1-14 11-9 L20-3 22 0 20 3 11 9 Q1 14-9 8 L-5 0Z', p, 100);
    this.shape(c, 'M-5-7 Q4-12 14-5 L8-3-3-4Z', p.light, null);
    this.shape(c, 'M-3 5 L8 4 16 2 9 8 Q1 11-5 7Z', '#2d3730', null);
    this.shape(c, 'M-5 0 L12 0 M1-8 L5-2 M1 8 L5 2', null, '#302d27', .9);
    for (const side of [-1, 1]) {
      this.eye(c, 13, side * 3.6, 2.9, 1.35, p.eye);
      this.shape(c, `M17 ${side * 2} L22 ${side * 4} 19 ${side * 1}`, '#d4c49e', '#493f32', .5);
    }
    this.texture(c, body, 50, 45, 231);
  }

  shooter(c, p) {
    // Lính ngoài hành tinh mặc giáp và mang súng plasma.
    for (const side of [-1, 1]) {
      c.save(); c.scale(1, side);
      this.plate(c, 'M-8 3 L-17 5 -22 10 -29 9 -26 5 -19 1 -14-3Z', p);
      this.plate(c, 'M-5 6 Q-11 12-7 17 L5 16 11 12 8 8Z', p);
      this.plate(c, 'M-1 13 L8 15 17 11 16 8 6 8Z', p);
      this.ellipse(c, -2, 12, 2.5, 2.7, '#263c45', '#acbdb080');
      this.shape(c, 'M-24 7 L-19 5 M0 15 L8 13', null, '#c4d1bf', .65);
      c.restore();
    }
    this.plate(c, 'M-14-5 L-7-9 5-8 11-4 12 4 5 8-7 9-14 5Z', p, 100);
    this.shape(c, 'M-11-4 L-4-6 3-4 6 0 3 4-4 6-11 4Z', '#273e48', '#93a9a1', .6);
    for (let i = 0; i < 3; i++) this.shape(c, `M${-8 + i * 3}-3 L${-5 + i * 3} 0 ${-8 + i * 3} 3`, null, p.rim, .55);
    this.plate(c, 'M1-7 Q5-14 13-11 L20-6 21 0 19 6 12 11 Q4 13 1 7 L4 0Z', p, 80);
    this.shape(c, 'M9-8 L18-5 19 0 18 5 9 8 5 4 5-4Z', '#162c36', '#7eaaa7', .7);
    for (const side of [-1, 1]) {
      this.eye(c, 13.5, side * 3.3, 3.2, 1.45, p.eye);
      this.shape(c, `M7 ${side * 7} L16 ${side * 6}`, null, '#d0c9a8', .8);
    }
    this.shape(c, 'M16-1 L20-2 21 0 20 2 16 1Z', '#617b7d', '#11212b', .6);
    // Đặt súng lệch sang một bên để giữ rõ đầu và thân người.
    this.plate(c, 'M-1 9 L21 8 28 10 28 14 20 16-2 15Z', p);
    this.shape(c, 'M9 9 L23 9 23 14 9 14Z', '#213842', '#9cb1a3', .6);
    this.shape(c, 'M12 10 L21 10 M3 11 L6 11 M3 13 L6 13', null, p.eye, .85);
    this.ellipse(c, 27, 12, 1.4, 2.3, '#111f29', '#abcac0', .6);
  }

  tank(c, p) {
    for (const side of [-1, 1]) {
      c.save(); c.scale(1, side);
      for (let i = 0; i < 3; i++) {
        c.save(); c.translate(-12 + i * 9, 0);
        this.plate(c, 'M-4 10 L-9 20-4 24 3 16 6 10Z', p);
        this.shape(c, 'M-8 21 L-4 24-4 19Z', '#d0c49c', null); c.restore();
      }
      this.plate(c, 'M3 11 Q12 25 24 19 L27 12 20 16 14 8Z', p);
      c.restore();
    }
    this.plate(c, 'M-20-9 Q-11-20 6-16 L17-9 22 0 17 9 6 16 Q-11 20-20 9 L-23 0Z', p, 180);
    for (const side of [-1, 1]) {
      c.save(); c.scale(1, side);
      this.plate(c, 'M-19 2 L-11 3-7 15-14 15-20 9Z', p);
      this.plate(c, 'M-10 2 L-2 2 3 16-5 17-9 12Z', p);
      this.plate(c, 'M0 1 L8 2 15 10 7 15 3 11Z', p);
      this.shape(c, 'M-15 6 L-13 11 M-5 5 L-2 13 M5 4 L10 9', null, '#e1cfa47a', .8);
      c.restore();
    }
    this.plate(c, 'M-18-3 L-8-5 5-4 19-2 23 0 19 2 5 4-8 5-18 3Z', p, 55);
    this.plate(c, 'M9-7 L18-6 25-2 27 0 25 2 18 6 9 7 13 0Z', p, 50);
    for (const side of [-1, 1]) this.eye(c, 20, side * 4.1, 2.6, 1.2, p.eye);
    this.shape(c, 'M23-1 L29 0 23 1 M-13 0 L-5 0', null, '#f0dec0', 1.1);
  }

  splitter(c, p) {
    // Túi trong suốt để lộ các ấu trùng bên trong.
    for (const side of [-1, 1]) {
      c.save(); c.scale(1, side);
      this.plate(c, 'M-5 6 Q-12 12-20 10 L-26 16-17 16-6 12 2 8Z', p);
      c.restore();
    }
    const shell = this.shape(c, 'M-22 0 Q-23-15-9-17 5-17 15-9 L22 0 15 9 Q5 17-9 17-23 15-22 0Z', this.gradient(c, p), '#97ba9b', .9);
    this.texture(c, shell, 130, 55, 93);
    for (const [x, y, rx] of [[-11, -7, 5], [-12, 6, 5.7], [-2, -10, 4.4], [-1, 8, 4.8]]) {
      const sac = c.createRadialGradient(x - 2, y - 2, .2, x, y, rx);
      sac.addColorStop(0, '#c6df9c'); sac.addColorStop(.48, '#7f9c6f'); sac.addColorStop(1, '#314f45');
      this.ellipse(c, x, y, rx, rx * .92, sac, '#bdd4a094', .7);
      this.shape(c, `M${x - 2} ${y - 1} Q${x + 2} ${y - 4} ${x + 2} ${y + 2} L${x} ${y + 3}`, null, '#365a44', 1.5);
      this.ellipse(c, x - 2, y - 2, 1.1, .6, '#e5efd3ab');
    }
    this.plate(c, 'M-19-2 Q-5-7 9-5 L20-2 24 0 20 2 9 5 Q-5 7-19 2 L-12 0Z', p, 60);
    for (const side of [-1, 1]) {
      c.save(); c.scale(1, side);
      this.plate(c, 'M6 4 L16 7 22 14 22 6 15 0Z', p);
      this.eye(c, 16, 3.2, 2.3, 1.2, p.eye); c.restore();
    }
  }

  larva(c, p) {
    for (let i = 0; i < 7; i++) {
      const x = -24 + i * 5, y = Math.sin(i * .7) * 2;
      const radius = 2.5 + i * 1.15;
      this.ellipse(c, x, y, 5, radius, this.gradient(c, p), '#1a302a', .8);
      this.shape(c, `M${x - 1} ${y - radius + 1} Q${x + 2} ${y} ${x - 1} ${y + radius - 1}`, null, '#d4dfad85', .6);
    }
    for (const side of [-1, 1]) {
      c.save(); c.scale(1, side);
      this.plate(c, 'M0 6 L-4 14 4 19 2 12 7 7Z', p);
      this.plate(c, 'M10 7 Q21 17 26 7 L20 10 17 3Z', p);
      c.restore();
    }
    this.plate(c, 'M0-7 Q9-14 19-7 L24 0 19 7 Q9 14 0 7 L4 0Z', p, 70);
    for (const side of [-1, 1]) this.eye(c, 15, side * 3.4, 3, 1.5, p.eye);
    this.shape(c, 'M19-1 L24 0 19 1 M5-6 L8-2 M5 6 L8 2', null, '#dbe2b8', .8);
  }

  scarab(c, p) {
    for (const side of [-1, 1]) {
      c.save(); c.scale(1, side);
      this.plate(c, 'M-15 3 Q-16 16-7 22 L4 17 16 19 11 9 1 4Z', p);
      this.shape(c, 'M-10 10 L-5 17 4 13 10 15', null, p.rim, .7);
      c.restore();
    }
    this.plate(c, 'M-22 0 Q-18-13-5-13 L10-9 19 0 10 9-5 13 Q-18 13-22 0Z', p, 100);
    this.shape(c, 'M-18 0 Q-9-11 4-8 L-1 0 4 8 Q-9 11-18 0Z', this.gradient(c, p), '#f5dda7', .8);
    this.plate(c, 'M3-8 L14-6 24-2 27 0 24 2 14 6 3 8 8 0Z', p);
    for (const side of [-1, 1]) this.eye(c, 17, side * 3.1, 3.2, .9, p.eye);
    this.shape(c, 'M-13 0 L-5-4-1 0-5 4Z', '#f3dc94', '#655632', .6);
  }

  limb(c, data, p, width = 3) {
    const path = new Path2D(data);
    c.strokeStyle = p.dark; c.lineWidth = width + 1.4; c.stroke(path);
    c.strokeStyle = p.mid; c.lineWidth = width; c.stroke(path);
    c.save(); c.translate(-.5, -.5); c.strokeStyle = p.rim; c.lineWidth = .55; c.stroke(path); c.restore();
  }

  draw(c, unit, time) {
    const kind = this.palettes[unit.type] ? unit.type : 'runner';
    const p = this.palettes[kind], sprite = this.sprite(kind);
    const size = (unit.radius || 17) / 18;
    const phase = time * 5 + (unit.x || 0) * .025 + (unit.y || 0) * .012;
    const flex = Math.sin(phase) * 2.2;
    c.save(); c.scale(size, size); c.lineCap = 'round'; c.lineJoin = 'round';
    c.save(); c.globalAlpha *= .45;
    this.ellipse(c, -1, 3, kind === 'tank' ? 26 : 22, kind === 'tank' ? 21 : 17, '#000a'); c.restore();
    if (kind === 'splitter' || kind === 'shooter') {
      const n = kind === 'splitter' ? 3 : 1;
      for (const side of [-1, 1]) {
        for (let i = 0; i < n; i++) {
          const tail = Math.sin(phase + i * .9 + side) * 3.3;
          this.limb(c, `M-12 ${side * (4 + i * 3)} Q-24 ${side * (9 + i * 3)}-30 ${side * (4 + i * 4) + tail} Q-34 ${side * (i * 4) + tail}-31 ${side * (i * 3) + flex}`, p, 1.7 - i * .2);
        }
      }
    } else if (kind !== 'tank') {
      for (const side of [-1, 1]) {
        this.limb(c, `M-8 ${side * 7} Q-15 ${side * (15 + flex)}-24 ${side * (14 + flex)} L-28 ${side * (10 + flex)}`, p, 1.4);
      }
    }
    const breath = 1 + Math.sin(phase * .46) * .015;
    c.save(); c.scale(1, breath); c.drawImage(sprite.canvas, -sprite.size / 2, -sprite.size / 2, sprite.size, sprite.size);
    if (unit.hitFlash > 0) {
      // Tô sáng bản sao của sinh vật, tránh tác động lên nền canvas chính.
      const flash = this.flashSprite(kind);
      c.globalAlpha *= .72;
      c.drawImage(flash, -sprite.size / 2, -sprite.size / 2, sprite.size, sprite.size);
    }
    c.restore();
    if (unit.muzzleFlash > 0) {
      this.eye(c, kind === 'shooter' ? 30 : 25, kind === 'shooter' ? 12 : 0, 5, 2, p.eye);
    }
    c.restore();
  }

  flashSprite(kind, boss = false) {
    const key = `flash:${boss}:${kind}`;
    if (this.sprites.has(key)) return this.sprites.get(key);
    const sprite = this.sprite(kind, boss), canvas = document.createElement('canvas');
    canvas.width = canvas.height = sprite.canvas.width;
    const c = canvas.getContext('2d'); c.drawImage(sprite.canvas, 0, 0);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff0ce'; c.fillRect(0, 0, canvas.width, canvas.height);
    this.sprites.set(key, canvas); return canvas;
  }

  bossBody(c, kind, p) {
    if (kind === 'spiral') this.queen(c, p);
    else if (kind === 'laser') this.manta(c, p);
    else this.abyss(c, p);
  }

  queen(c, p) {
    // Mẫu chúa có giáp ngực, gai xương và hai càng nhiều khớp.
    for (const side of [-1, 1]) {
      c.save(); c.scale(side, 1);
      this.plate(c, 'M12-16 Q28-36 38-44 L35-26 42-20 27-7 16-2Z', p, 100);
      this.plate(c, 'M18 0 Q42-9 50 4 L49 27 40 39 39 18 29 12 21 20Z', p, 100);
      this.plate(c, 'M40 26 L49 19 51 38 40 52 42 39 36 32Z', p);
      this.shape(c, 'M40 52 L42 39 47 34Z', '#e9d4b3', '#56483f', .5);
      this.plate(c, 'M21-5 L34-12 35-3 24 5Z', p);
      for (let i = 0; i < 3; i++) {
        c.save(); c.translate(0, i * 9);
        this.plate(c, 'M13-25 L27-29 22-18 14-15Z', p); c.restore();
      }
      c.restore();
    }
    this.plate(c, 'M0-42 Q25-37 25-12 L21 15 13 28 0 35-13 28-21 15-25-12 Q-25-37 0-42Z', p, 360);
    for (let i = 0; i < 6; i++) {
      const y = -34 + i * 7;
      const w = 10 + Math.sin((i + 1) / 7 * Math.PI) * 9;
      for (const side of [-1, 1]) {
        c.save(); c.scale(side, 1);
        this.plate(c, `M1 ${y} Q${w * .7} ${y - 6} ${w} ${y} L${w - 1} ${y + 6} 3 ${y + 5}Z`, p, 20); c.restore();
      }
    }
    this.shape(c, 'M0-36 L3-23 1-6 4 7 0 22-4 7-1-6-3-23Z', '#e4cab0', '#584442', .8);
    this.plate(c, 'M0 9 L15 13 20 26 11 41 0 46-11 41-20 26-15 13Z', p, 150);
    this.shape(c, 'M0 17 L9 23 7 34 0 40-7 34-9 23Z', '#28262c', '#b88e77', .9);
    for (const side of [-1, 1]) {
      c.save(); c.scale(side, 1);
      this.plate(c, 'M8 18 L23 14 21 32 14 40 20 25 9 28Z', p);
      this.eye(c, 8, 27, 4.8, 2.3, p.eye);
      this.eye(c, 14, 21, 2.2, 1.6, p.eye);
      this.shape(c, 'M3 37 L6 33 8 37 11 34 9 42 3 45Z', '#ead7bb', '#76625c', .5);
      c.restore();
    }
  }

  manta(c, p) {
    // Cánh có gân nổi và hai khẩu pháo sinh học dọc thân.
    for (const side of [-1, 1]) {
      c.save(); c.scale(side, 1);
      const wing = this.plate(c, 'M5-21 Q27-30 58-39 L51-19 61-6 48 0 43 21 33 13 22 32 11 19 4 5Z', p, 250);
      this.shape(c, 'M17-17 L48-31 38-12 49-7 34 0 30 16 23 8 16 18 11 1Z', '#2b4d58', '#abc3b059', .8);
      for (let i = 0; i < 4; i++) {
        this.shape(c, `M${12 + i * 3} ${-13 + i * 6} Q${29 + i * 3} ${-14 + i * 5} ${48 - i * 6} ${-25 + i * 12}`, null, '#9bb7ac89', .8);
      }
      this.texture(c, wing, 70, 135, 91);
      this.plate(c, 'M14 4 L24 1 28 24 24 40 19 36 15 21Z', p, 70);
      this.shape(c, 'M20 12 L23 11 25 27 22 34 20 27Z', '#152e38', '#9bd6ca', .6);
      this.eye(c, 22, 28, 1.8, 5.3, p.eye);
      this.plate(c, 'M10-27 L17-43 21-34 17-16Z', p);
      c.restore();
    }
    this.plate(c, 'M0-41 Q16-26 17-7 L11 25 0 43-11 25-17-7 Q-16-26 0-41Z', p, 250);
    for (let i = 0; i < 5; i++) {
      const y = -27 + i * 8;
      this.plate(c, `M0 ${y - 4} L9 ${y} 7 ${y + 7} 0 ${y + 10}-7 ${y + 7}-9 ${y}Z`, p, 20);
    }
    this.shape(c, 'M0-32 L3-15 0 7-3-15Z', '#c5d6be', '#47636b', .65);
    this.plate(c, 'M0 11 L11 20 9 33 0 45-9 33-11 20Z', p, 65);
    for (const side of [-1, 1]) this.eye(c, side * 5.2, 24, 2.1, 4.2, p.eye);
    this.shape(c, 'M-3 35 L0 41 3 35', null, '#d8dec6', .8);
  }

  abyss(c, p) {
    // Đầu khoáng chất treo giữa các xúc tu mảnh.
    for (let i = 0; i < 10; i++) {
      c.save(); c.rotate(i * Math.PI / 5);
      this.plate(c, 'M-8-25 L-10-41-3-52 4-43 7-27 0-23Z', p, 40);
      this.shape(c, 'M-4-32 L-3-44 1-39', null, '#c0d3cd', .7); c.restore();
    }
    this.plate(c, 'M0-34 Q28-32 31-7 L25 18 14 23 9 38-9 38-14 23-25 18-31-7 Q-28-32 0-34Z', p, 320);
    this.shape(c, 'M0-28 L5-17 2-7 0 3-2-7-5-17Z', '#b3bfb0', '#394e56', .7);
    for (const side of [-1, 1]) {
      c.save(); c.scale(side, 1);
      this.plate(c, 'M5-24 Q23-27 27-9 L23 5 12 1 7-7Z', p);
      this.shape(c, 'M7-8 L23-12 21 3 12 6 7 1Z', '#0b1621', '#879fa0', .8);
      this.eye(c, 15, -1, 5.1, 3.8, p.eye);
      this.shape(c, 'M6 13 L17 10 23 15 13 19 9 29 6 24Z', '#344c59', '#acb6a6', .8);
      this.shape(c, 'M5 30 L7 21 10 22 9 33Z', '#d3d6bd', '#5b706f', .6);
      this.shape(c, 'M19-25 L14-20 19-15 M27 5 L23 9 25 13', null, '#162d3b', 1);
      c.restore();
    }
    this.shape(c, 'M0 7 L4 18 0 15-4 18Z', '#0a1925', '#8da1a1', .7);
    this.shape(c, 'M-7 29 L-4 33 0 30 4 33 7 29 8 37 0 41-8 37Z', '#1c303f', '#a5b0a1', .75);
  }

  drawBoss(c, unit, player, screenScale = 1) {
    const kind = ['spiral', 'laser', 'void'].includes(unit.kind) ? unit.kind : 'spiral';
    const p = this.palettes[kind], sprite = this.sprite(kind, true);
    const t = unit.phaseTimer || 0;
    const size = (unit.radius || 44) / 44 * screenScale;
    const targetAngle = player ? Math.atan2(player.y - unit.y, player.x - unit.x) - Math.PI / 2 : 0;
    const facing = Math.atan2(Math.sin(targetAngle), Math.cos(targetAngle));
    const tilt = Math.max(-.3, Math.min(.3, facing)) + Math.sin(t * .65) * .035;
    c.save(); c.translate(unit.x, unit.y); c.rotate(tilt); c.scale(size, size);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const glow = c.createRadialGradient(0, 0, 12, 0, 0, 78);
    glow.addColorStop(0, `${p.eye}17`); glow.addColorStop(1, `${p.eye}00`);
    this.ellipse(c, 0, 0, 78, 78, glow);
    for (const side of [-1, 1]) {
      c.save(); c.scale(side, 1);
      const count = kind === 'void' ? 5 : kind === 'spiral' ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const sway = Math.sin(t * 2.3 + i * 1.3 + side) * 5;
        this.limb(c, `M${14 + i * 3}-5 Q${37 + i * 5} ${-10 + i * 10} ${40 + i * 4} ${17 + i * 7} Q${47 + i * 5 + sway} ${43 + i * 3} ${31 + i * 5 + sway} ${56 + i * 2}`, p, kind === 'void' ? 2.5 : 3.2);
      }
      c.restore();
    }
    if (kind === 'void') {
      c.save(); c.rotate(Math.sin(t * .4) * .12);
      c.strokeStyle = '#aac0c557'; c.lineWidth = 1;
      c.beginPath(); c.ellipse(0, 0, 64, 22, -.28, Math.PI, Math.PI * 2); c.stroke(); c.restore();
    }
    const breath = 1 + Math.sin(t * 2) * .018;
    c.save(); c.scale(breath, 1);
    c.drawImage(sprite.canvas, -sprite.size / 2, -sprite.size / 2, sprite.size, sprite.size);
    if (unit.hitFlash > 0) {
      c.globalAlpha = .72;
      c.drawImage(this.flashSprite(kind, true), -sprite.size / 2, -sprite.size / 2, sprite.size, sprite.size);
    }
    c.restore();
    if (kind === 'void') {
      c.save(); c.rotate(Math.sin(t * .4) * .12);
      c.strokeStyle = '#aac0c58a'; c.lineWidth = 1.1;
      c.beginPath(); c.ellipse(0, 0, 64, 22, -.28, 0, Math.PI); c.stroke(); c.restore();
    }
    c.restore();
  }

  remains(c, unit, scale) {
    const sprite = this.sprite(unit.type || 'runner');
    const size = (unit.radius || 17) / 18 * scale;
    c.save(); c.translate(unit.x, unit.y); c.rotate(unit.angle || 0);
    c.globalAlpha = unit.alpha ?? .22; c.scale(size, size * .78);
    c.drawImage(sprite.canvas, -sprite.size / 2, -sprite.size / 2, sprite.size, sprite.size);
    c.restore();
  }
}
