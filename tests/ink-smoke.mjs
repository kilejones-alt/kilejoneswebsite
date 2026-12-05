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
    return {
      created: true,
      first: renderer.render({...base, x: 0, y: 0}),
      shifted: renderer.render({...base, x: 12, y: 8, time: 1.1}),
      layer: !!document.querySelector('.hero-ink-layer')
    };
  });
  assert.deepEqual(result, {created: true, first: true, shifted: true, layer: true});
  console.log('Live WebGL ink renderer accepted cursor depth.');
} finally {
  await browser.close();
}
