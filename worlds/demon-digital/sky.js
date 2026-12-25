/* The evening sky, the fog and the outdoor lights. */
import { scene, camera } from '../../engine/core.js';

scene.background = new THREE.Color(0x0c0a14);
scene.fog = new THREE.Fog(0x4a2c4a, 170, 720);

const skyMat = new THREE.ShaderMaterial({
  uniforms:{ uTime:{value:0} }, side:THREE.BackSide, depthWrite:false, fog:false,
  vertexShader:`varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader:`
    varying vec3 vDir; uniform float uTime;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
    void main(){
      vec3 d=normalize(vDir); float h=d.y;
      vec3 top=vec3(0.06,0.09,0.27), mid=vec3(0.24,0.17,0.43), low=vec3(0.95,0.50,0.26), under=vec3(0.03,0.02,0.03);
      vec3 col=mix(low,mid,smoothstep(0.0,0.22,h)); col=mix(col,top,smoothstep(0.22,0.75,h));
      col=mix(under,col,smoothstep(-0.04,0.01,h));
      if(h>0.0){
        vec2 uv=d.xz/(h+0.10)*0.55;
        vec2 drift=vec2(uTime*0.020,uTime*0.006);
        float n=fbm(uv*1.4+drift)*0.75+fbm(uv*3.1-drift*1.7)*0.25;
        float c=smoothstep(0.46,0.78,n)*smoothstep(0.015,0.16,h);
        vec3 lit=mix(vec3(1.0,0.48,0.32),vec3(0.62,0.30,0.55),smoothstep(0.04,0.45,h));
        vec3 shade=mix(vec3(0.30,0.14,0.28),vec3(0.12,0.10,0.26),smoothstep(0.04,0.6,h));
        col=mix(col,mix(shade,lit,smoothstep(0.5,0.85,n)),c*0.9);
      }
      gl_FragColor=vec4(col,1.0);
    }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200,48,24), skyMat); sky.renderOrder=-1; scene.add(sky);

const hemi = new THREE.HemisphereLight(0x8090e0, 0x2a1a14, 0.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffa066, 1.35); sun.position.set(55,35,75); scene.add(sun);
const fill = new THREE.DirectionalLight(0x7090ff, 0.35); fill.position.set(-70,50,50); scene.add(fill);
const amb = new THREE.AmbientLight(0x3a3046, 0); scene.add(amb);
/* the sky dome travels with the camera; the clouds drift with time */
function skyTick(secs){ skyMat.uniforms.uTime.value=secs; sky.position.copy(camera.position); }

export { hemi, sun, fill, amb, sky, skyTick };
