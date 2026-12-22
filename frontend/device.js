/* Bố cục phụ thuộc diện tích hiển thị; điều khiển phụ thuộc thiết bị nhập đang dùng. */
const RENDER_PROFILES = {
  high: { dpr: 2, pixels: 5000000, particles: 260, shells: 65, texts: 70, smoke: 100, marks: 90, fps: 60, glow: 1 },
  medium: { dpr: 1.5, pixels: 2600000, particles: 130, shells: 40, texts: 45, smoke: 50, marks: 60, fps: 60, glow: .5 },
  low: { dpr: 1, pixels: 1300000, particles: 65, shells: 24, texts: 24, smoke: 22, marks: 35, fps: 30, glow: 0 },
};
class GameDevice extends EventTarget {
  constructor() {
    super();
    this.root = document.documentElement;
    this.coarse = matchMedia('(pointer: coarse)');
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.input = this.coarse.matches ? 'touch' : 'mouse';
    this.quality = null;
    this.slowFrames = 0;
    this.frameSamples = 0;
    this.frameTotal = 0;
    this.update();
    let scheduled = false;
    const refresh = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { scheduled = false; this.update(); });
    };
    window.addEventListener('resize', refresh, { passive: true });
    window.visualViewport?.addEventListener('resize', refresh, { passive: true });
    this.coarse.addEventListener('change', () => {
      this.input = this.coarse.matches ? 'touch' : 'mouse';
      this.update();
    });
    this.reducedMotion.addEventListener('change', refresh);
    window.addEventListener('pointerdown', event => {
      const input = event.pointerType === 'touch' ? 'touch' : 'mouse';
      if (input !== this.input) { this.input = input; this.update(); }
    }, { capture: true, passive: true });
  }

  update() {
    const width = document.documentElement.clientWidth;
    const viewport = window.visualViewport;
    const height = Math.round(viewport && viewport.scale === 1 ? viewport.height : window.innerHeight);
    const touchScreen = this.coarse.matches || this.input === 'touch';
    const landscape = width > height;
    const phone = width < 600 || (touchScreen && Math.min(width, height) < 600);
    const layout = phone ? (landscape ? 'phone-landscape' : 'phone')
      : touchScreen || width < 1100 ? 'tablet'
      : width < 1600 || height < 850 ? 'laptop' : 'desktop';
    const lowPower = (navigator.deviceMemory && navigator.deviceMemory <= 4)
      || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    if (!this.quality) this.quality = lowPower ? 'low' : touchScreen ? 'medium' : 'high';
    this.state = { width, height, layout, landscape, touch: this.input === 'touch', reducedMotion: this.reducedMotion.matches };
    this.root.dataset.layout = layout;
    this.root.dataset.input = this.input;
    this.root.dataset.quality = this.quality;
    this.root.style.setProperty('--viewport-height', `${height}px`);
    this.root.style.setProperty('--viewport-width', `${width}px`);
    this.cachedField = null;
    this.dispatchEvent(new Event('change'));
  }

  get settings() {
    return RENDER_PROFILES[this.quality];
  }

  get pixelRatio() {
    const { width, height } = this.state;
    return Math.min(window.devicePixelRatio || 1, this.settings.dpr, Math.sqrt(this.settings.pixels / (width * height)));
  }

  get playfield() {
    if (this.cachedField) return this.cachedField;
    const css = getComputedStyle(this.root);
    const read = name => parseFloat(css.getPropertyValue(name)) || 0;
    const { width, height } = this.state;
    // Giữ vùng di chuyển hợp lệ khi cửa sổ bị thu nhỏ hoặc thanh trình duyệt hiện ra.
    const left = Math.min(read('--play-left') + read('--safe-left'), width * .35);
    const right = Math.max(width - read('--play-right') - read('--safe-right'), left + Math.min(80, width * .3));
    const top = Math.min(read('--play-top') + read('--safe-top'), Math.max(0, height - 144));
    const bottom = Math.max(height - read('--play-bottom') - read('--safe-bottom'), top + Math.min(80, height * .3));
    this.cachedField = { left, right, top, bottom, width: right - left, height: bottom - top };
    return this.cachedField;
  }

  observeFrame(milliseconds) {
    if (this.quality === 'low' || document.hidden) return;
    this.frameTotal += milliseconds;
    if (++this.frameSamples < 180) return;
    const average = this.frameTotal / this.frameSamples;
    this.slowFrames = average > 25 ? this.slowFrames + 1 : 0;
    this.frameSamples = 0;
    this.frameTotal = 0;
    if (this.slowFrames < 2) return;
    this.quality = this.quality === 'high' ? 'medium' : 'low';
    this.slowFrames = 0;
    this.root.dataset.quality = this.quality;
    this.dispatchEvent(new Event('change'));
  }
}

window.gameDevice = new GameDevice();
