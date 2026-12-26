import { useEffect, useRef } from 'react';

// Mounts the 3D stack (three.js, loaded on demand). `tints` = [{ n, c }] colours the pieces in proportion.
export default function Stack3D({ qty, tints, label, kind }) {
  const canvas = useRef(), scene = useRef(), latest = useRef({});
  latest.current = { qty, tints, kind };
  useEffect(() => {
    let dead = false;
    import('./stackScene.js').then(({ mountStack }) => {
      if (dead) return;
      scene.current = mountStack(canvas.current, { ...latest.current, center: true, still: matchMedia('(prefers-reduced-motion: reduce)').matches });
    }).catch(() => {});
    return () => { dead = true; scene.current?.stop(); scene.current = null; };
  }, []);
  useEffect(() => { scene.current?.tint(tints); scene.current?.qty(Math.max(1, qty)); }, [qty, JSON.stringify(tints)]); // eslint-disable-line
  return <canvas ref={canvas} className="stack3d" role="img" aria-label={label} />;
}
