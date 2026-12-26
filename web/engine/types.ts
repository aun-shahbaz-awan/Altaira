import type { Unit } from '@/lib/units';

export type View = 'tower' | 'floor' | 'unit';
export type Mode = 'doll' | 'plan' | 'walk' | 'tour' | 'pano';
export type Finish = { palette: string; floor: string | null; kitchen: string | null; accent: string | null };
export type EngineState = { view: View; floor: number; unit: string | null; mode: Mode; rooms: { id: string; name: string }[]; pano: boolean };
export type Hover = { floor: number; unitId: string | null; x: number; y: number };

export interface EngineCallbacks {
  onState(s: EngineState): void;
  onHover(h: Hover | null): void;
  onCaption(text: string | null): void;
  onHour(hour: number, playing: boolean): void;
  onAmenity(id: string): void;
  /** Fired once, after the first frames are on screen. */
  onReady(): void;
  /** A short message while the engine is busy (building a residence), then null. */
  onBusy(text: string | null): void;
}
export interface Engine {
  go(view: View, arg?: number | string | null, opts?: { snap?: boolean; keepAngle?: boolean }): void;
  setMode(mode: Mode): void;
  setHour(hour: number): void;
  setPlaying(on: boolean): void;
  setFinish(f: Finish): void;
  setFurniture(on: boolean): void;
  setLabels(on: boolean): void;
  setFilter(fn: (u: Unit) => boolean): void;
  hoverFloor(f: number): void;
  hoverUnit(id: string | null): void;
  selectFloor(f: number): void;
  pickFloor(f: number): void;
  showAmenity(id: string): void;
  jumpRoom(id: string): void;
  dispose(): void;
}
export interface EngineOptions {
  canvas: HTMLCanvasElement; labelRoot: HTMLElement; cb: EngineCallbacks;
  initial: { view: View; floor?: number; unit?: string | null; hour?: number; mode?: Mode; finish?: Finish };
}
