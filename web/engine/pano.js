/* 360° panorama viewer: a pre-rendered image wrapped around the camera, with hotspots that jump to other rooms.
   This is how photoreal interiors are shown on the web: the render is made offline, the browser only looks around it.
   A panorama is a 2:1 equirectangular JPG or WebP (8192 x 4096 is a good size), listed in PANOS in data/altaira.ts. */
import * as THREE from 'three';

export function makePano(ctx) {
  const { addLabel, clearLabels, walk } = ctx;
  const scene = new THREE.Scene();
  const mat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(60, 64, 40), mat); sphere.scale.x = -1; sphere.userData.noAO = true; scene.add(sphere);
  const loader = new THREE.TextureLoader(), cache = new Map();
  let set = null, current = null;
  const tex = src => { if (!cache.has(src)) cache.set(src, loader.loadAsync(src).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })); return cache.get(src); };
  /* yaw is degrees clockwise from the image centre, pitch is degrees up. */
  const dir = (yaw, pitch = 0) => { const a = THREE.MathUtils.degToRad(yaw), p = THREE.MathUtils.degToRad(pitch); return [Math.sin(a) * Math.cos(p) * 40, Math.sin(p) * 40, -Math.cos(a) * Math.cos(p) * 40]; };
  async function show(roomId, onChange) {
    const room = set[roomId]; if (!room) return;
    const t = await tex(room.src); current = roomId; mat.map = t; mat.needsUpdate = true;
    walk.yaw = -THREE.MathUtils.degToRad(room.yaw || 0); walk.pitch = 0;
    clearLabels('pano');
    (room.links || []).forEach(l => { if (set[l.to]) addLabel('pano', set[l.to].name, 'amen', dir(l.yaw, l.pitch), () => show(l.to, onChange)); });
    if (onChange) onChange(room.name);
  }
  return { scene, open(panoSet, onChange) { set = panoSet; const first = current && set[current] ? current : Object.keys(set)[0]; return show(first, onChange); }, close() { clearLabels('pano'); current = null; } };
}
