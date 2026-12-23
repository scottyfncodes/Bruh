import { useEffect, useRef, useState } from 'react';
import type { Profile } from '../state/progress';
import type { TitleScene } from '../render/titleScene';
import { ROUTES } from '../content/routes';
import './title.css';

/**
 * The front door.
 *
 * The name of the game, bolted to the wall, with Bernie hanging off it, and
 * one button. The still of it is part of the first load; the live scene comes
 * in behind the same picture once the 3D code has arrived, and if it never
 * does the still is the title. The three lines underneath are the entire
 * manual, because the entire game is one gesture repeated.
 */
export function Title({
  profile, onStart, onStandings,
}: {
  profile: Profile;
  onStart: () => void;
  onStandings: () => void;
}) {
  const returning = profile.totalSends > 0 || profile.totalFalls > 0;
  const sent = ROUTES.filter((r) => profile.records[r.id]?.sent).length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onStart(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div className="title">
      <picture aria-hidden="true">
        <source media="(min-aspect-ratio: 1/1)" srcSet="./art/title-wide.webp" />
        <img className="title__still" src="./art/title-tall.webp" alt="" draggable={false} />
      </picture>
      <LiveWall />
      <div className="title__shade" aria-hidden="true" />

      <div className="title__inner">
        <h1 className="title__name">Bruh</h1>
        <p className="title__tag">Throw your limbs at the wall, one at a time. The rest of Bernie has to deal with it.</p>

        <button className="btn btn--primary title__go" onClick={onStart}>
          {returning ? 'Back to the wall' : 'Start climbing'}
        </button>

        {returning ? (
          <button className="title__stats" onClick={onStandings} aria-label="Standings">
            <span><b>{profile.topGrade ?? 'V?'}</b> top grade</span>
            <span><b>{sent}/{ROUTES.length}</b> sent</span>
            <span><b>{profile.points}</b> points</span>
          </button>
        ) : (
          <ol className="title__steps" aria-label="How it plays">
            <li><b>Press</b> a hand or a foot</li>
            <li><b>Pull</b> it back</li>
            <li><b>Let go</b></li>
          </ol>
        )}
      </div>
    </div>
  );
}

/** The scene itself, over the still. Tap him and he swings. */
function LiveWall() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    // Asked for less motion, or to save data: the still is the title.
    if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let scene: TitleScene | null = null;
    let raf = 0;
    let gone = false;
    let now = 0;
    const look = { x: 0, y: 0, tx: 0, ty: 0 };
    const start = performance.now();
    const onResize = () => scene?.resize();
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      look.tx = (e.clientX / window.innerWidth) * 2 - 1;
      look.ty = 1 - (e.clientY / window.innerHeight) * 2;
    };
    const onPoke = (e: PointerEvent) => scene?.poke(now, e.clientX < window.innerWidth / 2 ? 1 : -1);
    import('../render/titleScene').then(({ TitleScene: Scene }) => {
      if (gone) return;
      try { scene = new Scene(canvas); } catch { return; } // no WebGL: keep the still
      scene.resize();
      const loop = () => {
        now = (performance.now() - start) / 1000;
        look.x += (look.tx - look.x) * 0.05;
        look.y += (look.ty - look.y) * 0.05;
        // A hand-held drift, so the letters have sides even on a phone.
        scene?.render(now, look.x + Math.sin(now * 0.23) * 0.5, look.y + Math.sin(now * 0.31) * 0.35);
        raf = requestAnimationFrame(loop);
      };
      loop();
      setLive(true);
      window.addEventListener('resize', onResize);
      window.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerdown', onPoke);
    }, () => { /* offline: keep the still */ });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onPoke);
      scene?.dispose();
    };
  }, []);
  return <canvas ref={ref} className={`title__live${live ? ' is-live' : ''}`} aria-hidden="true" />;
}
