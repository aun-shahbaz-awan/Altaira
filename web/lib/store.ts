'use client';
import { create } from 'zustand';
import type { Engine, Finish, Hover, Mode, View } from '@/engine/types';
import type { UnitType } from '@/data/altaira';
import type { Unit } from './units';
import type { AreaUnit, Cur } from './format';

export type UI = {
  view: View; floor: number; unit: string | null; mode: Mode; rooms: { id: string; name: string }[]; pano: boolean;
  hour: number; playing: boolean; type: 'all' | UnitType; budget: number; cur: Cur; areaUnit: AreaUnit; plan: string;
  finish: Finish; furniture: boolean; labels: boolean; shortlist: string[]; amen: string | null;
  hover: Hover | null; caption: string | null; overlay: null | 'drawer' | 'dialog'; toast: string | null; busy: string | null; engine: Engine | null;
};
export const useUI = create<UI>(() => ({
  view: 'tower', floor: 18, unit: null, mode: 'doll', rooms: [], pano: false, hour: 17.4, playing: false, type: 'all', budget: 0, cur: 'AED', areaUnit: 'sqft', plan: '6040',
  finish: { palette: 'dune', floor: null, kitchen: null, accent: null }, furniture: true, labels: true, shortlist: [], amen: null,
  hover: null, caption: null, overlay: null, toast: null, busy: null, engine: null
}));
const get = useUI.getState, set = useUI.setState;
export const eng = () => get().engine;
export const matcher = (type: UI['type'], budget: number) => (u: Unit) => (type === 'all' || u.type === type) && (!budget || u.price <= budget);

const KEY = 'altaira.shortlist';
export function loadShortlist(valid: (id: string) => boolean) {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(v)) set({ shortlist: v.filter(valid) }); } catch { /* storage unavailable */ }
}
let toastT: ReturnType<typeof setTimeout>;
export const actions = {
  toast(msg: string) { set({ toast: msg }); clearTimeout(toastT); toastT = setTimeout(() => set({ toast: null }), 2400); },
  setType(type: UI['type']) { set({ type }); eng()?.setFilter(matcher(type, get().budget)); },
  setBudget(budget: number) { set({ budget }); eng()?.setFilter(matcher(get().type, budget)); },
  setFinish(finish: Finish) { set({ finish }); eng()?.setFinish(finish); },
  setFurniture(on: boolean) { set({ furniture: on }); eng()?.setFurniture(on); },
  setLabels(on: boolean) { set({ labels: on }); eng()?.setLabels(on); },
  setFloor(f: number) { set({ floor: f }); eng()?.selectFloor(f); },
  toggleShortlist(id: string) {
    const has = get().shortlist.includes(id), shortlist = has ? get().shortlist.filter(i => i !== id) : [...get().shortlist, id];
    set({ shortlist }); try { localStorage.setItem(KEY, JSON.stringify(shortlist)); } catch { /* storage unavailable */ }
    if (!has) actions.toast(`Residence ${id} added to your shortlist`);
  },
  copy(text: string, ok: string) {
    const fail = () => actions.toast('Copy was blocked. Select the text and copy it by hand.');
    try { navigator.clipboard.writeText(text).then(() => actions.toast(ok), fail); } catch { fail(); }
  }
};
