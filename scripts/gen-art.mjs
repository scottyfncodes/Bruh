/**
 * Renders the pictures the menus use, from the game itself.
 *
 * The title's still, tall and wide, is the title scene at rest; the three
 * mode pictures are the three walls. All of them come out of the real
 * renderer, so a menu can never show a wall the game does not have. Run it
 * after changing how anything looks, and commit what it writes:
 *
 *   npm run gen:art
 *
 * Starts its own Vite server and drives Playwright's Chromium, so it is not
 * part of the build. CHROMIUM points it at another browser binary.
 */
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
mkdirSync(`${root}public/art`, { recursive: true });
const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? undefined,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

/** name -> CSS size, scale, webp quality, and what to draw. */
const JOBS = {
  'title-tall': { w: 430, h: 932, scale: 1.8, q: 0.74, draw: 'title' },
  'title-wide': { w: 1440, h: 900, scale: 1, q: 0.76, draw: 'title' },
  'mode-boulder': { w: 180, h: 120, scale: 2, q: 0.8, draw: 'wall', route: 'the-cave', y: 1.75, frame: 2.5, orbit: 0.42 },
  'mode-highball': { w: 180, h: 120, scale: 2, q: 0.8, draw: 'wall', route: 'hb-summit-fever', y: 5.2, frame: 6.4, orbit: -0.4 },
  'mode-tread': { w: 180, h: 120, scale: 2, q: 0.8, draw: 'tread', y: 1.55, frame: 4.1, orbit: 0.45 },
};

try {
  await Promise.all(Object.entries(JOBS).map(async ([name, job]) => {
    const page = await browser.newPage({ viewport: { width: job.w, height: job.h }, deviceScaleFactor: job.scale });
    page.on('pageerror', (e) => { throw e; });
    await page.goto(url);
    const data = await page.evaluate(async (job) => {
      document.body.innerHTML = '<canvas id="c" style="width:100vw;height:100vh;display:block"></canvas>';
      const canvas = document.getElementById('c');
      if (job.draw === 'title') {
        const { TitleScene } = await import('/src/render/titleScene.ts');
        const s = new TitleScene(canvas);
        s.resize();
        s.render(0);
        return canvas.toDataURL('image/webp', job.q);
      }
      const { WallScene } = await import('/src/render/scene.ts');
      const { profileOf } = await import('/src/game/profile.ts');
      const { limbsFor } = await import('/src/render/animator.ts');
      const { initialState } = await import('/src/game/move.ts');
      const { GRADE_COLOR } = await import('/src/render/palette.ts');
      const s = new WallScene(canvas);
      let route;
      if (job.draw === 'tread') {
        const { startTread, treadRouteOf, programById } = await import('/src/game/tread.ts');
        const session = startTread(programById('classic'), 7);
        route = treadRouteOf(session);
        s.setTread(true);
        s.setRoute({ ...route, holds: [] });
        s.setWall(profileOf(route));
        s.syncHolds(session.holds, () => GRADE_COLOR.V5);
      } else {
        const { routeById } = await import('/src/content/routes.ts');
        route = routeById(job.route);
        s.setRoute(route);
        s.setWall(profileOf(route));
      }
      const st = initialState(route.holds, route.start, profileOf(route).base);
      // Partway up a tall one, where the air is.
      const up = job.route?.startsWith('hb-') ? 4 : 0;
      const lift = (p) => ({ x: p.x, y: p.y + up });
      const limbs = limbsFor(st.contacts, st.pose, 0);
      s.setClimber(
        { ...st.pose, hip: lift(st.pose.hip), shoulder: lift(st.pose.shoulder), head: lift(st.pose.head) },
        Object.fromEntries(Object.entries(limbs).map(([k, v]) => [k, lift(v)])), 'keen',
      );
      s.resize();
      s.setCamera({ focusY: job.y, focusX: 0, frame: job.frame, orbit: job.orbit });
      s.render();
      return canvas.toDataURL('image/webp', job.q);
    }, job);
    const bytes = Buffer.from(data.split(',')[1], 'base64');
    writeFileSync(`${root}public/art/${name}.webp`, bytes);
    console.log(`${name}.webp ${Math.round(bytes.length / 1024)} kB`);
    await page.close();
  }));
} finally {
  await browser.close();
  await server.close();
}
