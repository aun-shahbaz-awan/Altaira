'use client';
import { useEffect, useRef, useState } from 'react';
import { createExperience } from '@/engine';
import type { Engine, EngineOptions, View } from '@/engine/types';
import { applyOverrides, findUnit, type Override } from '@/lib/units';
import { loadShortlist, matcher, useUI } from '@/lib/store';
import { TopBar, Rail, ModeBar, Tip } from './Chrome';
import Panel from './Panel';
import { Shortlist, Enquiry, Toast } from './Overlays';
import Loader from './Loader';

type Initial = { view: View; floor?: number; unit?: string };

const pathFor = (view: View, floor: number, unit: string | null) => view === 'tower' ? '/' : view === 'floor' ? `/level/${floor}` : `/residences/${(unit || '').toLowerCase()}`;
function parsePath(p: string): { view: View; arg?: number | string } {
  const m = p.match(/^\/(level|residences)\/([\w-]+)/);
  if (m && m[1] === 'level') return { view: 'floor', arg: Number(m[2]) };
  if (m && m[1] === 'residences') return { view: 'unit', arg: m[2] };
  return { view: 'tower' };
}
const HINTS: Record<string, string> = {
  tower: 'Drag to orbit · Scroll to zoom · Click a level on the tower', floor: 'Click a residence to step inside · Drag to orbit',
  doll: 'Drag to orbit · Scroll to zoom · Change finishes in the panel', plan: 'Floor plan from above · Scroll to zoom',
  walk: 'Drag to look · Click the floor or use W A S D to move', tour: 'Guided tour · Drag to take over', pano: '360° view · Drag to look around · Scroll to zoom'
};

export default function Experience({ initial, overrides }: { initial: Initial; overrides: Record<string, Override> }) {
  useState(() => { applyOverrides(overrides); return 0; });
  const canvas = useRef<HTMLCanvasElement>(null), labels = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [loaded, setLoaded] = useState(false);
  const view = useUI(s => s.view), mode = useUI(s => s.mode), caption = useUI(s => s.caption);

  useEffect(() => {
    loadShortlist(id => !!findUnit(id));
    const t0 = performance.now(); let hideT: ReturnType<typeof setTimeout>;
    const s = useUI.getState();
    let engine: Engine;
    try {
      engine = createExperience({
        canvas: canvas.current!, labelRoot: labels.current!, initial: { ...initial, hour: s.hour, mode: s.mode, finish: s.finish },
        cb: {
          onState(st) {
            useUI.setState({ view: st.view, floor: st.floor, unit: st.unit, mode: st.mode, rooms: st.rooms, pano: st.pano, amen: st.view === 'tower' ? useUI.getState().amen : null,
              overlay: st.view === 'unit' && st.unit === useUI.getState().unit ? useUI.getState().overlay : null });
            const path = pathFor(st.view, st.floor, st.unit);
            if (location.pathname !== path) history.pushState(null, '', path);
          },
          onHover: hover => useUI.setState({ hover }),
          onCaption: caption => useUI.setState({ caption }),
          onHour: (hour, playing) => useUI.setState({ hour, playing }),
          onAmenity: amen => useUI.setState({ amen }),
          /* Keep the loader up for at least 1.4 s so it never just flashes. */
          onReady: () => { hideT = setTimeout(() => setLoaded(true), Math.max(0, 1400 - (performance.now() - t0))); },
          onBusy: busy => useUI.setState({ busy })
        }
      } as EngineOptions) as unknown as Engine;
    } catch { setFailed(true); setLoaded(true); return; }
    engine.setFilter(matcher(s.type, s.budget));
    useUI.setState({ engine }); setReady(true);
    const pop = () => { const r = parsePath(location.pathname); engine.go(r.view, r.arg); };
    window.addEventListener('popstate', pop);
    return () => { clearTimeout(hideT); window.removeEventListener('popstate', pop); engine.dispose(); useUI.setState({ engine: null, busy: null }); };
    // The engine is created once per page load; later navigation happens inside it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { document.body.dataset.view = view; }, [view]);

  return (
    <>
      <canvas id="gl" ref={canvas} aria-label="3D view of the Altaira tower and residences" />
      <div id="labels" ref={labels} />
      <TopBar />
      {ready ? <Panel /> : (
        <aside id="panel">
          <p className="eyebrow">Creekside Residences · Concept project, sample data</p>
          <h1>Altaira</h1>
          <p className="lede">{failed
            ? 'This browser could not start WebGL, which the 3D model needs. Try a current version of Chrome, Edge, Safari or Firefox with hardware acceleration on.'
            : 'A 47-storey tower that turns as it rises, so every level finds its own angle on the water. Loading the 3D model.'}</p>
        </aside>
      )}
      {ready && <Rail />}
      {ready && <ModeBar />}
      {ready && <div id="hint">{HINTS[view === 'unit' ? mode : view]}</div>}
      <div id="caption" className={caption ? 'on' : ''}>{caption}</div>
      <Tip />
      <Shortlist />
      <Enquiry />
      <Toast />
      <Loader done={loaded} />
    </>
  );
}
