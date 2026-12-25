/* Renderer, scene and camera. One of each, shared by the engine and the world. */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- renderer / scene ---------- */
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 16/9, 0.05, 2500);

export { scene, camera, canvas, reduce, renderer };
