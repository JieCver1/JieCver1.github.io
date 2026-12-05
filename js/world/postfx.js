import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function createPostFX(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  // the scene's depth, so the outline pass can find the edges of every shape
  for (const rt of [composer.renderTarget1, composer.renderTarget2]) {
    rt.depthTexture = new THREE.DepthTexture();
    rt.depthTexture.type = THREE.UnsignedIntType;
  }
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // pixel-art outlines: a one-pixel dark line where a shape stands in front of something farther away,
  // and a faint light rim on the near side of creases. This is what keeps low-res 3D crisp instead of mushy.
  const outlinePass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2() },
      uNear: { value: 0.1 }, uFar: { value: 600 }, uStrength: { value: 0.8 }
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform vec2 uRes;
      uniform float uNear; uniform float uFar; uniform float uStrength; varying vec2 vUv;
      float lin(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
        return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
      void main(){
        vec4 c = texture2D(tDiffuse, vUv);
        vec2 px = 1.0 / uRes;
        float d = lin(vUv);
        float l = lin(vUv - vec2(px.x, 0.0)), r = lin(vUv + vec2(px.x, 0.0));
        float u = lin(vUv + vec2(0.0, px.y)), b = lin(vUv - vec2(0.0, px.y));
        // outline: a neighbour is clearly in front of this pixel (silhouette seen from behind)
        float nearest = min(min(l, r), min(u, b));
        float gap = (d - nearest) / d;
        float edge = smoothstep(0.025, 0.06, gap) * step(d, uFar * 0.95);
        // rim: this pixel is in front of a neighbour that falls away a little (top of a crease)
        float farthest = max(max(l, r), max(u, b));
        float rim = smoothstep(0.02, 0.05, (farthest - d) / d) * (1.0 - edge) * step(d, uFar * 0.6);
        vec3 ink = c.rgb * vec3(0.32, 0.3, 0.42);
        c.rgb = mix(c.rgb, ink, edge * uStrength);
        c.rgb += rim * 0.06 * (c.rgb + 0.05);
        gl_FragColor = c;
      }`
  });
  // read the depth that belongs to the buffer the scene was just drawn into, and the current camera
  const shaderRender = outlinePass.render.bind(outlinePass);
  outlinePass.render = (r, writeBuffer, readBuffer, dt, mask) => {
    const u = outlinePass.uniforms;
    u.tDepth.value = readBuffer.depthTexture;
    u.uNear.value = renderPass.camera.near;
    u.uFar.value = renderPass.camera.far;
    u.uRes.value.set(readBuffer.width, readBuffer.height);
    shaderRender(r, writeBuffer, readBuffer, dt, mask);
  };
  composer.addPass(outlinePass);
  composer.addPass(new OutputPass());

  // retro look: limited colour levels with ordered (Bayer) dithering, kept gentle so it reads as texture, not noise
  const ditherPass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2() }, uLevels: { value: 40.0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uLevels; varying vec2 vUv;
      float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
      float bayer4(vec2 a){ return bayer2(0.5 * a) * 0.25 + bayer2(a); }
      void main(){
        vec4 c = texture2D(tDiffuse, vUv);
        float d = bayer4(vUv * uRes) - 0.5;
        c.rgb = floor(c.rgb * uLevels + 0.5 + d * 0.4) / uLevels;
        gl_FragColor = c;
      }`
  });
  composer.addPass(ditherPass);

  const syncDither = () => renderer.getDrawingBufferSize(ditherPass.uniforms.uRes.value);
  syncDither();

  return { composer, syncDither, renderPass, ditherPass, outlinePass };
}
