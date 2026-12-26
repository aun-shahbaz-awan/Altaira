/* Loads artist-made .glb models and fits them into the scene.
   Models are compressed with meshopt and WebP textures (see README, "Adding models").
   Colour variants defined in a model (KHR_materials_variants) can be switched by name. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export function makeModels() {
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const cache = new Map(), variants = new WeakMap();   // variants: geometry -> { variantName: material }

  /* Real glass needs a second render of the scene. Plain transparency is close enough here and far cheaper. */
  function tune(mat, mesh) {
    if (mat.transmission > 0) { mat.transmission = 0; mat.transparent = true; mat.opacity = .32; mat.depthWrite = false; mat.roughness = Math.min(mat.roughness, .08); if (mesh) { mesh.userData.noAO = true; mesh.castShadow = false; mesh.renderOrder = 3; } }
    mat.envMapIntensity = .9;
  }
  function load(url) {
    if (!cache.has(url)) cache.set(url, loader.loadAsync(url).then(async gltf => {
      const root = gltf.scene, names = ((gltf.parser.json.extensions || {}).KHR_materials_variants || { variants: [] }).variants.map(v => v.name), lights = [], jobs = [];
      root.traverse(o => {
        if (o.isLight) lights.push(o);
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true; o.userData.shared = true;   // shared: geometry belongs to the cache, never dispose it per scene
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => tune(m, o));
        const ext = o.userData.gltfExtensions && o.userData.gltfExtensions.KHR_materials_variants;
        if (ext) { const table = {}; variants.set(o.geometry, table);
          ext.mappings.forEach(mp => jobs.push(gltf.parser.getDependency('material', mp.material).then(mat => { tune(mat); mp.variants.forEach(i => { table[names[i]] = mat; }); }))); }
        delete o.userData.gltfExtensions;
      });
      lights.forEach(l => l.removeFromParent()); await Promise.all(jobs);
      root.updateMatrixWorld(true);
      return { root, box: new THREE.Box3().setFromObject(root), variants: names };
    }));
    return cache.get(url);
  }
  /* A copy of the model, scaled to a width or height in metres, standing on the floor.
     back: true puts its back edge on the origin (for pieces placed against a wall); otherwise it is centred. */
  function instance(entry, { width, height, maxScale = 1.6, back = false }) {
    const size = entry.box.getSize(new THREE.Vector3()), c = entry.box.getCenter(new THREE.Vector3());
    const s = Math.min(maxScale, width ? width / size.x : height / size.y);
    const g = new THREE.Group(), m = entry.root.clone(true); m.scale.multiplyScalar(s);
    m.position.set(-c.x * s, -entry.box.min.y * s, back ? -entry.box.min.z * s : -c.z * s); g.add(m); return g;
  }
  function setVariant(obj, name) { obj.traverse(o => { const t = o.isMesh && variants.get(o.geometry); if (t && t[name]) o.material = t[name]; }); }
  return { load, instance, setVariant };
}
