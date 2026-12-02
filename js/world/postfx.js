import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function createPostFX(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  composer.addPass(new OutputPass());

  // retro look: limited colour levels with ordered (Bayer) dithering
  const ditherPass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2() }, uLevels: { value: 32.0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uLevels; varying vec2 vUv;
      float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
      float bayer4(vec2 a){ return bayer2(0.5 * a) * 0.25 + bayer2(a); }
      void main(){
        vec4 c = texture2D(tDiffuse, vUv);
        float d = bayer4(vUv * uRes) - 0.5;
        c.rgb = floor(c.rgb * uLevels + 0.5 + d * 0.5) / uLevels;
        gl_FragColor = c;
      }`
  });
  composer.addPass(ditherPass);

  const syncDither = () => renderer.getDrawingBufferSize(ditherPass.uniforms.uRes.value);
  syncDither();

  return { composer, syncDither, renderPass, ditherPass };
}
