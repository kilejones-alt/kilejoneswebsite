import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const browser = await chromium.launch({
  args: ['--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
    '--use-gl=angle', '--use-angle=swiftshader']
});
try {
  const page = await browser.newPage({viewport: {width: 980, height: 700}});
  await page.setContent('<section class="hero"><canvas id="hero-canvas"></canvas></section>');
  await page.addScriptTag({path: resolve('hero-ink.js')});
  const result = await page.evaluate(() => {
    const source = document.querySelector('#hero-canvas');
    const mask = document.createElement('canvas');
    mask.width = 980;
    mask.height = 700;
    const ctx = mask.getContext('2d');
    ctx.font = '900 160px Arial';
    ctx.fillText('KILE', 100, 320);
    const renderer = window.KBJInkRenderer.create(source);
    if (!renderer) return {created: false};
    renderer.resize(mask);
    const base = {width: 980, height: 700, pointerX: .4, pointerY: -.2,
      impulseX: .2, impulseY: 0, energy: .8, active: true, time: 1, dt: 1/60};
    const gl = document.querySelector('.hero-ink-layer').getContext('webgl2');
    // Sample open paper away from the lettering, in bottom-up GL coordinates.
    const sample = (x, y) => {
      const pixel = new Uint8Array(4);
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return pixel[0];
    };
    const first = renderer.render({...base, x: 0, y: 0});
    const painted = sample(686, 420) < 30;
    const shifted = renderer.render({...base, x: 12, y: 8, time: 1.1});
    for (let i = 1; i <= 50; i++) {
      renderer.render({...base, time: 1.1 + i*.05, dt: .05});
    }
    const cleared = sample(686, 420) > 245;
    renderer.render({...base, active: false, time: 3.7,
      sweep: {x: .1, y: .8, strength: .8, light: 0}});
    return {
      created: true,
      first, shifted, painted, cleared,
      sweep: sample(98, 140) < 30
    };
  });
  assert.deepEqual(result, {created: true, first: true, shifted: true, painted: true, cleared: true, sweep: true});
  console.log('WebGL parallax, ink deposition, clearing and guided sweep passed.');
} finally {
  await browser.close();
}
