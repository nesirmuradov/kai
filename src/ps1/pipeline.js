// Frame pipeline:
//  1. scene -> low-res target (about 240 lines, width from the window's shape)
//  2. HUD canvas laid on top, then 4x4 ordered dither + truncate to 15-bit colour (same pixel grid)
//  3. whole-number upscale to the window, with an optional composite/VCR pass
import { THREE } from '../setup.js';
import { LOOK, RENDER } from '../config.js';
import { shared } from './material.js';

const QUAD_VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// PS1 dither table, in 8-bit steps, added before dropping to 5 bits.
const DITHER_FRAG = /* glsl */`
uniform sampler2D tScene;
uniform sampler2D tHud;
uniform vec2 uSrc;
uniform float uDither;
uniform float uBits;
uniform float uHud;
uniform float uGradeOn;
uniform vec3 uLift;
uniform vec3 uGain;
uniform float uSat;
varying vec2 vUv;

float ditherAt(vec2 p) {
  int x = int(mod(p.x, 4.0));
  int y = int(mod(p.y, 4.0));
  int i = x + y * 4;
  // -4  0 -3  1 /  2 -2  3 -1 / -3  1 -4  0 /  3 -1  2 -2
  float t[16] = float[16](-4.0, 0.0, -3.0, 1.0, 2.0, -2.0, 3.0, -1.0, -3.0, 1.0, -4.0, 0.0, 3.0, -1.0, 2.0, -2.0);
  return t[i];
}

void main() {
  vec2 px = floor(gl_FragCoord.xy);
  vec3 c = texelFetch(tScene, ivec2(px), 0).rgb;
  // (plan 32) the area's colour grade: shadows lifted toward a tint, highlights tinted, saturation; the HUD isn't graded
  if (uGradeOn > 0.5) {
    c = (c + uLift * (1.0 - c)) * uGain;
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = max(mix(vec3(l), c, uSat), 0.0);
  }
  if (uHud > 0.5) {
    // HUD canvas is top-down; GL is bottom-up.
    vec4 h = texelFetch(tHud, ivec2(px.x, uSrc.y - 1.0 - px.y), 0);
    c = mix(c, h.rgb, h.a);
  }
  if (uBits < 7.5) {
    float step = pow(2.0, 8.0 - uBits);          // 8 for 5-bit
    vec3 c8 = clamp(c, 0.0, 1.0) * 255.0;
    if (uDither > 0.5) c8 += ditherAt(px) * (step / 8.0);
    c8 = clamp(c8, 0.0, 255.0);
    vec3 q = floor(c8 / step);
    float top = pow(2.0, uBits) - 1.0;
    c = q / top;
  }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;

// Final pass. Crisp whole pixels when the VCR is off; composite blur, chroma bleed,
// tracking wobble, head-switch noise and grain when it's on.
const OUT_FRAG = /* glsl */`
uniform sampler2D tSrc;
uniform vec2 uSrc;
uniform float uK;
uniform float uVcr;
uniform float uTime;
uniform float uJolt;
varying vec2 vUv;

float hash(float n) { return fract(sin(n) * 43758.5453123); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

vec3 rgb2yiq(vec3 c) {
  return vec3(dot(c, vec3(0.299, 0.587, 0.114)), dot(c, vec3(0.596, -0.274, -0.322)), dot(c, vec3(0.211, -0.523, 0.312)));
}
vec3 yiq2rgb(vec3 y) {
  return vec3(y.x + 0.956 * y.y + 0.621 * y.z, y.x - 0.272 * y.y - 0.647 * y.z, y.x - 1.106 * y.y + 1.703 * y.z);
}
vec3 S(float x, float line) {
  return texture2D(tSrc, vec2((x + 0.5) / uSrc.x, (line + 0.5) / uSrc.y)).rgb;
}

void main() {
  vec2 sp = gl_FragCoord.xy / uK;              // source pixel coordinate
  if (uVcr < 0.5) {
    gl_FragColor = vec4(texelFetch(tSrc, ivec2(floor(sp)), 0).rgb, 1.0);
    return;
  }
  float line = floor(sp.y);
  float fromTop = uSrc.y - 1.0 - line;
  // tracking wobble + rare glitch line
  float wob = sin(line * 0.09 + uTime * 1.7) * 0.18 + sin(line * 0.31 - uTime * 0.9) * 0.08;
  float glitch = step(0.9975, hash(line * 1.7 + floor(uTime * 12.0))) * (hash(line + uTime) - 0.5) * 3.0;
  // head-switching band at the bottom of the frame
  float band = smoothstep(uSrc.y * 0.03, 0.0, line);
  float jolt = uJolt * (sin(line * 0.45 + uTime * 60.0) * 1.4 + 0.8);   // plan 04: the tracking jumps on a heavy hit
  float x = sp.x - 0.5 + wob + glitch + jolt + band * (hash(line + floor(uTime * 30.0)) * 5.0 - 1.0);

  // luma: tight blur with a little ringing; chroma: wide blur, delayed to the right
  vec3 yc = rgb2yiq(S(x, line));
  float yl = rgb2yiq(S(x - 1.2, line)).x;
  float yr = rgb2yiq(S(x + 1.2, line)).x;
  float Y = yc.x * 1.24 - (yl + yr) * 0.12;
  vec2 iq = vec2(0.0);
  for (int i = -3; i <= 3; i++) {
    iq += rgb2yiq(S(x - 0.9 + float(i) * 0.75, line)).yz;
  }
  iq = iq / 7.0 * 0.92;
  vec3 c = yiq2rgb(vec3(Y, iq));

  // scanline shading inside each source line
  float f = fract(sp.y);
  c *= 0.84 + 0.16 * sin(f * 3.14159);
  // grain, lifted blacks, soft vignette
  c += (hash2(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * 0.035;
  c = c * 0.96 + 0.018;
  vec2 q = vUv - 0.5;
  c *= 1.0 - dot(q, q) * 0.55;
  c = mix(c, vec3(hash(line * 3.1 + uTime)), band * 0.35);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;

export class Pipeline {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.setPixelRatio(1);
    this.look = { ...LOOK };

    const rtOpts = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false };
    this.sceneRT = new THREE.WebGLRenderTarget(4, 4, rtOpts);
    this.ditherRT = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false });

    this.hudCanvas = document.createElement('canvas');
    this.hudCtx = this.hudCanvas.getContext('2d');
    this.hudTex = new THREE.CanvasTexture(this.hudCanvas);
    this.hudTex.minFilter = THREE.NearestFilter;
    this.hudTex.magFilter = THREE.NearestFilter;
    this.hudTex.generateMipmaps = false;
    this.hudTex.flipY = false;

    this.ditherMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tHud: { value: this.hudTex },
        uSrc: { value: new THREE.Vector2(4, 4) },
        uDither: { value: 1 },
        uBits: { value: 5 },
        uHud: { value: 1 },
        uGradeOn: { value: 0 },
        uLift: { value: new THREE.Vector3() },
        uGain: { value: new THREE.Vector3(1, 1, 1) },
        uSat: { value: 1 },
      },
      vertexShader: QUAD_VERT,
      fragmentShader: DITHER_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this.outMat = new THREE.ShaderMaterial({
      uniforms: {
        tSrc: { value: this.ditherRT.texture },
        uSrc: { value: new THREE.Vector2(4, 4) },
        uK: { value: 4 },
        uVcr: { value: 1 },
        uTime: { value: 0 },
        uJolt: { value: 0 },
      },
      vertexShader: QUAD_VERT,
      fragmentShader: OUT_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this.quadScene = new THREE.Scene();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.ditherMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.w = 4;
    this.h = 4;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  // Pick a whole-number scale so each low-res pixel is an exact k x k block.
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.max(320, Math.floor(window.innerWidth * dpr));
    const bh = Math.max(240, Math.floor(window.innerHeight * dpr));
    this.renderer.setSize(bw, bh, false);
    const lines = this.look.hd ? Math.min(bh, 720) : RENDER.lines;
    const k = Math.max(1, Math.round(bh / lines));
    this.k = k;
    this.w = Math.ceil(bw / k);
    this.h = Math.ceil(bh / k);
    this.bw = bw;
    this.bh = bh;
    this.sceneRT.setSize(this.w, this.h);
    this.ditherRT.setSize(this.w, this.h);
    this.hudCanvas.width = this.w;
    this.hudCanvas.height = this.h;
    this.hudCtx.imageSmoothingEnabled = false;
    this.hudTex.dispose();             // texture storage is fixed-size: rebuild it at the new size
    this.hudTex.needsUpdate = true;
    shared.uRes.value.set(this.w, this.h);
    this.ditherMat.uniforms.uSrc.value.set(this.w, this.h);
    this.outMat.uniforms.uSrc.value.set(this.w, this.h);
    this.outMat.uniforms.uK.value = k;
    if (this.onResize) this.onResize(this.w, this.h);
  }

  // (plan 32) the area's colour grade (area-look.js); null turns it off
  setGrade(g) {
    const u = this.ditherMat.uniforms;
    u.uGradeOn.value = g ? 1 : 0;
    if (!g) return;
    u.uLift.value.set(...g.lift); u.uGain.value.set(...g.gain); u.uSat.value = g.sat;
  }

  applyLook() {
    const L = this.look;
    shared.uSnap.value = L.wobble && !L.hd ? 1 : 0;
    shared.uAffine.value = L.hd ? 0 : L.affine;
    this.ditherMat.uniforms.uDither.value = L.dither && !L.hd ? 1 : 0;
    this.ditherMat.uniforms.uBits.value = L.hd ? 8 : L.bits;
    this.ditherMat.uniforms.uHud.value = L.hud ? 1 : 0;
    this.outMat.uniforms.uVcr.value = L.vcr && !L.hd ? 1 : 0;
  }

  render(scene, camera, time) {
    this.jolt = Math.max(0, (this.jolt || 0) - 1 / 60); this.outMat.uniforms.uJolt.value = this.jolt > 0 ? 1 : 0;   // plan 04 (bumped by a heavy hit)
    if (this.makingOf) this.outMat.uniforms.uVcr.value = 0;   // plan 01: the reveal's camcorder look
    else if (this.wasMakingOf) this.applyLook && this.applyLook();
    this.wasMakingOf = !!this.makingOf;
    const r = this.renderer;
    camera.aspect = this.w / this.h;
    camera.updateProjectionMatrix();
    r.setRenderTarget(this.sceneRT);
    r.clear();
    r.render(scene, camera);

    this.hudTex.needsUpdate = true;
    this.quad.material = this.ditherMat;
    r.setRenderTarget(this.ditherRT);
    r.render(this.quadScene, this.quadCam);

    this.outMat.uniforms.uTime.value = time;
    this.quad.material = this.outMat;
    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCam);
  }
}
