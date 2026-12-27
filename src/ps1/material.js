// The one material everything uses. It does what the PS1 did:
//  - lighting per vertex (Gouraud), or light baked into vertex colours
//  - vertices snapped to the low-res pixel grid (the wobble)
//  - affine texture mapping (the warp), blended by uAffine
//  - depth-cued fog per vertex
//  - nearest-neighbour textures, no mipmaps
import { THREE } from '../setup.js';
import { LIGHT, LOOK, RENDER } from '../config.js';

const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

export const shared = {
  uRes: { value: new THREE.Vector2(480, 270) },
  uSnap: { value: LOOK.wobble ? 1 : 0 },
  uAffine: { value: LOOK.affine },
  uFogNear: { value: RENDER.fogNear },
  uFogFar: { value: RENDER.fogFar },
  uFogColor: { value: new THREE.Color(RENDER.fogColor) },
  uSky: { value: v3(LIGHT.sky) },
  uGround: { value: v3(LIGHT.ground) },
  uMoonDir: { value: v3(LIGHT.moonDir).normalize() },
  uMoon: { value: v3(LIGHT.moon) },
  uTint: { value: new THREE.Vector3(1, 1, 1) },   // plan 24: the sunrise warms everything (baked light included)
  uBolt: { value: 0 },                            // plan 24: the lightning flash
  // (15 Dec) the see-through: world surfaces between the camera and Kai break up into a dither pattern round him,
  // so tall things may stand on the camera side without hiding him (main.js feeds these every frame)
  uSeeOn: { value: 0 },
  uSeeCam: { value: new THREE.Vector3() },
  uSeeKai: { value: new THREE.Vector3() },       // his chest
  uSeeFeet: { value: 0 },
  uSeeR: { value: 1.5 },                          // the radius of the clear tube round the line from the camera to him (m)
  // (plan 32) each area's wall and ground colours: world surfaces only (uSee), by which way they face (area-look.js)
  uWallTint: { value: new THREE.Vector3(1, 1, 1) },
  uGroundTint: { value: new THREE.Vector3(1, 1, 1) },
};

const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>

uniform vec2 uRes;
uniform float uSnap;
uniform float uFogNear;
uniform float uFogFar;
uniform float uLit;
uniform vec3 uColor;
uniform vec3 uSky;
uniform vec3 uGround;
uniform vec3 uMoonDir;
uniform vec3 uMoon;
uniform vec3 uLightPos[4];
uniform vec3 uLightCol[4];
uniform float uLightRange[4];

varying vec3 vCol;
varying vec3 vAff;
varying vec2 vUv;
varying float vFog;
varying vec3 vWorld;
varying float vUp;

void main() {
  vec3 transformed = vec3(position);
  vec3 objectNormal = vec3(normal);
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>

  vec4 worldPos = modelMatrix * vec4(transformed, 1.0);
  vec4 mvPos = viewMatrix * worldPos;
  vWorld = worldPos.xyz;
  vUp = normalize(mat3(modelMatrix) * objectNormal).y;
  vec4 clip = projectionMatrix * mvPos;

  // GTE-style snapping: no sub-pixel precision.
  if (uSnap > 0.5 && clip.w > 0.0) {
    vec2 hr = uRes * 0.5;
    clip.xy = (floor(clip.xy / clip.w * hr + 0.5) / hr) * clip.w;
  }
  gl_Position = clip;

  vec3 base = uColor;
  #ifdef USE_COLOR
    base *= color;
  #endif

  if (uLit > 0.5) {
    vec3 N = normalize(mat3(modelMatrix) * objectNormal);
    vec3 light = mix(uGround, uSky, N.y * 0.5 + 0.5);
    light += uMoon * max(dot(N, uMoonDir), 0.0);
    for (int i = 0; i < 4; i++) {
      vec3 L = uLightPos[i] - worldPos.xyz;
      float d = length(L);
      float a = clamp(1.0 - d / max(uLightRange[i], 0.001), 0.0, 1.0);
      a *= a;
      float ndl = max(dot(N, L / max(d, 0.0001)), 0.0);
      light += uLightCol[i] * a * (0.2 + 0.8 * ndl);
    }
    base *= light;
  }
  vCol = base;

  float dist = length(mvPos.xyz);
  vFog = clamp((dist - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
  vUv = uv;
  vAff = vec3(uv * clip.w, clip.w);
}
`;

const FRAG = /* glsl */`
uniform sampler2D map;
uniform float uHasMap;
uniform float uAffine;
uniform vec3 uFogColor;
uniform float uAlphaTest;
uniform float uOpacity;
uniform float uFogOn;
uniform vec3 uFlash;
uniform vec3 uTint;
uniform float uBolt;
uniform float uSee;
uniform float uSeeOn;
uniform vec3 uSeeCam;
uniform vec3 uSeeKai;
uniform float uSeeFeet;
uniform float uSeeR;

varying vec3 vCol;
varying vec3 vAff;
varying vec2 vUv;
varying float vFog;
varying vec3 vWorld;
varying float vUp;
uniform vec3 uWallTint;
uniform vec3 uGroundTint;

// ordered dither (4 x 4 Bayer), 0..1 by screen pixel: on the low-res target it reads as the PS1's own dither
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

void main() {
  if (uSee * uSeeOn > 0.5) {
    vec3 ck = uSeeKai - uSeeCam;
    float L = length(ck);
    vec3 dir = ck / max(L, 0.001);
    vec3 cp = vWorld - uSeeCam;
    float along = dot(cp, dir);
    float before = L - along;                       // metres in front of Kai, toward the camera
    if (before > 0.5 && vWorld.y > uSeeFeet + 0.25) {
      float d = length(cp - dir * along);
      float a = (1.0 - smoothstep(uSeeR * 0.5, uSeeR, d)) * smoothstep(0.5, 1.3, before);
      if (a * 0.92 > bayer4(gl_FragCoord.xy)) discard;
    }
  }
  vec2 uv = mix(vUv, vAff.xy / vAff.z, uAffine);
  vec4 t = vec4(1.0);
  if (uHasMap > 0.5) t = texture2D(map, uv);
  if (t.a < uAlphaTest) discard;
  vec3 c = t.rgb * vCol * uTint + uFlash + vec3(uBolt);
  if (uSee > 0.5) c *= mix(uWallTint, uGroundTint, smoothstep(0.5, 0.9, vUp));
  c = mix(c, uFogColor, vFog * uFogOn);
  gl_FragColor = vec4(c, t.a * uOpacity);
}
`;

// opts: map, color, baked (has vertex colours), lit (dynamic lights), transparent,
//       alphaTest, side, opacity, depthWrite, fog
export function ps1Material(opts = {}) {
  const uniforms = {
    ...shared,
    map: { value: opts.map || null },
    uHasMap: { value: opts.map ? 1 : 0 },
    uColor: { value: new THREE.Color(opts.color ?? 0xffffff) },
    uLit: { value: opts.lit ? 1 : 0 },
    uAlphaTest: { value: opts.alphaTest ?? 0 },
    uOpacity: { value: opts.opacity ?? 1 },
    uFogOn: { value: opts.fog === false ? 0 : 1 },
    uFlash: { value: new THREE.Color(0, 0, 0) },
    uLightPos: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
    uLightCol: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
    uLightRange: { value: [1, 1, 1, 1] },
    uSee: { value: opts.see ? 1 : 0 },   // (15 Dec) world surfaces take part in the see-through; characters never
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    vertexColors: !!opts.baked,
    transparent: !!opts.transparent,
    side: opts.side ?? THREE.FrontSide,
    depthWrite: opts.depthWrite ?? true,
  });
  return mat;
}

// Give a lit material the 4 lights nearest to a point.
const tmp = [];
export function setNearestLights(mat, lights, x, y, z) {
  tmp.length = 0;
  for (const l of lights) {
    const dx = l.pos.x - x, dy = l.pos.y - y, dz = l.pos.z - z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < l.range * l.range) tmp.push({ l, d2 });
  }
  tmp.sort((a, b) => a.d2 - b.d2);
  const u = mat.uniforms;
  for (let i = 0; i < 4; i++) {
    const e = tmp[i];
    if (e) {
      u.uLightPos.value[i].copy(e.l.pos);
      const pw = e.l.power * (LIGHT.lampBoost ?? 1);
      u.uLightCol.value[i].set(e.l.color[0] * pw, e.l.color[1] * pw, e.l.color[2] * pw);
      u.uLightRange.value[i] = e.l.range;
    } else {
      u.uLightCol.value[i].set(0, 0, 0);
      u.uLightRange.value[i] = 1;
    }
  }
}
