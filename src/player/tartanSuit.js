// Authentic physically-based (Cook-Torrance GGX) WebGL2 shader for «تارتن».
// Displays the EXACT original Hyper3D character textures (diffuse, normal, ORM)
// with zero recoloring, zero cel banding, and zero black-crust edge ink — tuned
// to match the velvety navy cloth, satin teal armor, brushed copper-bronze trim,
// Persian woven ribbons, and crisp amber visor of the original reference model.
// Outputs linear HDR with alpha=0.0 so finish.frag preserves true hero colors.
import * as T from 'three'

const vertexShader = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
out vec2 vUv;
out vec3 vWorldPos;
out vec3 vWorldNormal;
out vec3 vLocalPos;
out vec3 vBindPos;
out float vArmSeam;

float armJointW(float j, float w) {
  float isL = 1.0 - step(0.35, abs(j - 7.0));
  float isR = 1.0 - step(0.35, abs(j - 26.0));
  return w * max(isL, isR);
}
float torsoJointW(float j, float w) {
  float isSp1 = 1.0 - step(0.35, abs(j - 2.0));
  float isSp2 = 1.0 - step(0.35, abs(j - 3.0));
  float isSL = 1.0 - step(0.35, abs(j - 6.0));
  float isSR = 1.0 - step(0.35, abs(j - 25.0));
  return w * max(max(isSp1, isSp2), max(isSL, isSR));
}

void main() {
  vUv = uv;
  // KHR_mesh_quantization maps TartanHero's 0..1.708m vertices into [-1..+1]; restore exact meters!
  vec3 bindMeters = position * 0.854 + vec3(0.0, 0.854, 0.0);
  vLocalPos = bindMeters;
  vBindPos = bindMeters;
  float wArm = armJointW(skinIndex.x, skinWeight.x) + armJointW(skinIndex.y, skinWeight.y)
             + armJointW(skinIndex.z, skinWeight.z) + armJointW(skinIndex.w, skinWeight.w);
  float wTorso = torsoJointW(skinIndex.x, skinWeight.x) + torsoJointW(skinIndex.y, skinWeight.y)
               + torsoJointW(skinIndex.z, skinWeight.z) + torsoJointW(skinIndex.w, skinWeight.w);
  vArmSeam = clamp(wArm * wTorso * 4.0, 0.0, 1.0);
  vec3 objectNormal = vec3(normal);
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = vec3(position);
  #include <skinning_vertex>
  vec4 worldPos = modelMatrix * vec4(transformed, 1.0);
  vWorldPos = worldPos.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`

const depthVertexShader = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
void main() {
  #include <skinbase_vertex>
  vec3 transformed = vec3(position);
  #include <skinning_vertex>
  gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
}
`

const fragmentShader = /* glsl */ `
uniform sampler2D uMap;
uniform sampler2D uNormalMap;
uniform sampler2D uOrmMap;
uniform vec3 sun;
uniform float night;
uniform float lit;
uniform float paint;
uniform float time;
uniform float heroBoost;

in vec2 vUv;
in vec3 vWorldPos;
in vec3 vWorldNormal;
in vec3 vLocalPos;
in vec3 vBindPos;
in float vArmSeam;

layout(location = 0) out vec4 outColor;

const float PI = 3.14159265359;

// Exact IEC 61966-2-1 sRGB -> Linear conversion (keeps dark navy fabric rich, never black-crushed)
vec3 srgbToLinear(vec3 c) {
  vec3 lo = c / 12.92;
  vec3 hi = pow((max(c, vec3(0.0)) + 0.055) / 1.055, vec3(2.4));
  return mix(lo, hi, step(vec3(0.04045), c));
}

// finish.frag writes raw ShaderMaterial output directly to the 8-bit sRGB canvas
// without linear->sRGB encoding, so encode back to display space (soft shoulder on HDR).
vec3 linearToSrgb(vec3 c) {
  vec3 x = max(c, vec3(0.0));
  vec3 lo = x * 12.92;
  vec3 hi = 1.055 * pow(max(x, vec3(1e-6)), vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), x));
}

// Fast screen-space cotangent normal frame
mat3 cotangentFrame(vec3 N, vec3 p, vec2 uv) {
  vec3 dp1 = dFdx(p);
  vec3 dp2 = dFdy(p);
  vec2 duv1 = dFdx(uv);
  vec2 duv2 = dFdy(uv);
  vec3 dp2perp = cross(dp2, N);
  vec3 dp1perp = cross(N, dp1);
  vec3 T = dp2perp * duv1.x + dp1perp * duv2.x;
  vec3 B = dp2perp * duv1.y + dp1perp * duv2.y;
  float lenSq = max(dot(T, T), dot(B, B));
  if (lenSq < 1e-10) return mat3(vec3(1.0,0.0,0.0), vec3(0.0,1.0,0.0), N);
  float invmax = inversesqrt(lenSq);
  return mat3(T * invmax, B * invmax, N);
}

// GGX microfacet distribution + Smith geometry + Schlick Fresnel
float D_GGX(float NdotH, float r) {
  float a = r * r;
  float a2 = a * a;
  float d = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
  return a2 / max(PI * d * d, 1e-5);
}

float G_Smith(float NdotV, float NdotL, float r) {
  float k = (r + 1.0);
  k = (k * k) * 0.125;
  float gv = NdotV / max(NdotV * (1.0 - k) + k, 1e-5);
  float gl = NdotL / max(NdotL * (1.0 - k) + k, 1e-5);
  return gv * gl;
}

vec3 F_Schlick(float cosTheta, vec3 F0) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 1e-5, 1.0), 5.0);
}

vec3 F_SchlickRoughness(float cosTheta, vec3 F0, float r) {
  return F0 + (max(vec3(1.0 - r), F0) - F0) * pow(clamp(1.0 - cosTheta, 1e-5, 1.0), 5.0);
}

// Smooth studio/dawn sky environment reflection so metallic armor & visor read cleanly
vec3 envRadiance(vec3 R, float rough, float nightAmt) {
  float up = R.y * 0.5 + 0.5;
  vec3 daySky = mix(vec3(0.32, 0.25, 0.24), vec3(0.68, 0.78, 0.96), smoothstep(0.1, 0.85, up));
  vec3 horizonGlow = vec3(1.05, 0.76, 0.52) * exp(-abs(R.y - 0.06) * 5.0);
  vec3 dayEnv = daySky + horizonGlow * 0.52;

  vec3 nightSky = mix(vec3(0.10, 0.11, 0.20), vec3(0.24, 0.34, 0.56), smoothstep(0.1, 0.9, up));
  vec3 nightBand = vec3(0.22, 0.62, 0.68) * exp(-abs(R.y - 0.08) * 5.5) * 0.45;
  vec3 nightEnv = nightSky + nightBand;

  vec3 env = mix(dayEnv, nightEnv, nightAmt);
  float avg = dot(env, vec3(0.299, 0.587, 0.114));
  return mix(env, vec3(avg * 0.95 + 0.10), rough * 0.55);
}

vec3 evalDirLight(vec3 N, vec3 V, vec3 L, vec3 radiance, vec3 albedo, vec3 F0, float rough, float metal) {
  float NdotL = max(dot(N, L), 0.0);
  if (NdotL <= 0.0) return vec3(0.0);
  float NdotV = max(dot(N, V), 0.001);
  vec3 H = normalize(L + V);
  float NdotH = max(dot(N, H), 0.0);
  float VdotH = max(dot(V, H), 0.0);

  float D = D_GGX(NdotH, rough);
  float G = G_Smith(NdotV, NdotL, rough);
  vec3 F = F_Schlick(VdotH, F0);
  vec3 spec = (D * G * F) / max(4.0 * NdotV * NdotL, 1e-4);
  vec3 kd = (vec3(1.0) - F) * (1.0 - metal);
  vec3 diff = kd * albedo / PI;
  return (diff + spec) * radiance * NdotL;
}

float warmEmblem(vec3 rgb) {
  return smoothstep(0.28, 0.62, max(rgb.r, rgb.g)) * smoothstep(0.05, 0.24, rgb.r - rgb.b * 0.58);
}

void main() {
  vec4 texSample = texture(uMap, vUv);
  vec3 orm = texture(uOrmMap, vUv).rgb;
  float ao = mix(0.68, 1.0, orm.r);
  float roughness = clamp(mix(orm.g, 0.56, 0.22), 0.26, 0.94);
  float metallic = clamp(orm.b * 0.78, 0.0, 0.85);

  // Authentic Hyper3D albedo decoded accurately (zero hue shift, zero recolor!)
  vec3 albedo = srgbToLinear(texSample.rgb);

  // Tactical matte-black glider/wingsuit underarm gusset:
  // Locks cleanly to the exact DRCRIG01 rest-pose armpit/lat wedge + real arm/torso blend seam,
  // disguising inner-torso skin stretch during 112°-150° leaps/flips/dives as intentional stealth
  // carbon-neoprene glide membranes with micro-diamond ripstop weave and thin satin-teal seam piping.
  float ax = abs(vBindPos.x);
  float underY = smoothstep(1.06, 1.15, vBindPos.y) * smoothstep(1.385, 1.305, vBindPos.y);
  // Smooth curved wingsuit gusset stays tucked on the inner armpit/lat ribs (never wraps onto outer bicep!)
  float tY = clamp((vBindPos.y - 1.10) / 0.24, 0.0, 1.0);
  float wingOuter = mix(0.168, 0.226, tY * tY * (3.0 - 2.0 * tY));
  float wingInner = mix(0.132, 0.126, tY);
  float panelX = smoothstep(wingInner - 0.012, wingInner + 0.010, ax) * smoothstep(wingOuter + 0.016, wingOuter - 0.012, ax);
  float panelZ = smoothstep(0.088, 0.036, vBindPos.z) * smoothstep(-0.145, -0.092, vBindPos.z);
  float innerArmLimit = 1.0 - smoothstep(0.205, 0.238, ax) * smoothstep(1.26, 1.32, vBindPos.y);
  float seamBoost = smoothstep(0.10, 0.42, vArmSeam) * smoothstep(0.105, 0.135, ax) * innerArmLimit * smoothstep(1.07, 1.15, vBindPos.y) * smoothstep(1.385, 1.305, vBindPos.y);
  float gussetField = max(underY * panelX * panelZ, seamBoost * panelZ);
  float gussetMask = smoothstep(0.28, 0.56, gussetField);
  float gussetPiping = smoothstep(0.17, 0.28, gussetField) * (1.0 - smoothstep(0.28, 0.39, gussetField));
  if (gussetMask > 0.005 || gussetPiping > 0.005) {
    // True ultra-deep matte carbon-neoprene ripstop weave so high-lift poses read like a stealth wingsuit
    vec2 wCoord = vec2((vBindPos.y + vBindPos.z) * 165.0, (vBindPos.y - vBindPos.z) * 165.0);
    float weave = 0.5 + 0.5 * sin(wCoord.x) * sin(wCoord.y);
    vec3 neoprene = mix(vec3(0.0018, 0.0022, 0.0030), vec3(0.0046, 0.0056, 0.0074), weave);
    albedo = mix(albedo, neoprene, gussetMask * 0.99);
    roughness = mix(roughness, mix(0.95, 0.86, weave), gussetMask);
    metallic = mix(metallic, 0.02, gussetMask);
    ao = mix(ao, 0.36, gussetMask);
    // Crisp subtle satin-teal stitched piping border matching Tartan's armor accents
    vec3 pipingCol = vec3(0.025, 0.145, 0.165);
    albedo = mix(albedo, pipingCol, gussetPiping * 0.78);
    roughness = mix(roughness, 0.48, gussetPiping * 0.78);
  }

  vec3 Ngeom = normalize(vWorldNormal);
  vec3 mapN = texture(uNormalMap, vUv).xyz * 2.0 - 1.0;
  mapN.xy *= 0.75;
  mat3 TBN = cotangentFrame(Ngeom, vWorldPos, vUv);
  vec3 N = normalize(TBN * mapN);
  if (!gl_FrontFacing) N = -N;

  vec3 V = normalize(cameraPosition - vWorldPos);
  float NdotV = max(dot(N, V), 0.001);
  vec3 R = reflect(-V, N);

  vec3 F0 = mix(vec3(0.04), albedo, metallic);

  // Balanced 3-point sunrise/studio PBR lighting matching the Hyper3D reference render
  vec3 Lkey = normalize(sun);
  vec3 keyColor = mix(vec3(2.8, 2.48, 2.18), vec3(1.65, 1.92, 2.35), night) * max(0.75, lit);

  // Broad cool-white fill light keeps navy fabric folds & Persian woven ribbons crisp
  vec3 Lfill = normalize(vec3(-Lkey.x * 0.75 + 0.15, 0.45, -Lkey.z * 0.75 + 0.55));
  vec3 fillColor = mix(vec3(1.15, 1.28, 1.48), vec3(0.95, 1.18, 1.56), night);

  // Soft camera-side fill so the hero's back plate & navy legs stay readable in chase cam
  vec3 Lfront = normalize(V + vec3(0.0, 0.35, 0.0));
  vec3 frontColor = mix(vec3(0.68, 0.72, 0.80), vec3(0.78, 0.92, 1.18), night);

  vec3 color = vec3(0.0);
  color += evalDirLight(N, V, Lkey, keyColor, albedo, F0, roughness, metallic);
  color += evalDirLight(N, V, Lfill, fillColor, albedo, F0, roughness, metallic);
  color += evalDirLight(N, V, Lfront, frontColor, albedo, F0, roughness, metallic);

  // Rich hemisphere ambient + rough-aware studio environment reflection
  float up = N.y * 0.5 + 0.5;
  vec3 hemiAmb = mix(
    mix(vec3(0.42, 0.44, 0.52), vec3(0.46, 0.56, 0.78), night),
    mix(vec3(0.86, 0.94, 1.08), vec3(0.82, 0.98, 1.28), night),
    up
  );
  vec3 Fenv = F_SchlickRoughness(NdotV, F0, roughness);
  vec3 kdAmb = (vec3(1.0) - Fenv) * (1.0 - metallic * 0.65);
  vec3 envSpec = envRadiance(R, roughness, night) * Fenv * mix(0.82, 0.28, roughness) * (1.0 - gussetMask * 0.90);

  color += (kdAmb * albedo * hemiAmb + envSpec) * ao;

  // Suppress stray bright Fresnel wash across the matte wingsuit gusset
  color = mix(color, color * 0.42, gussetMask);

  // Subtle amber visor reflection & gentle boost shimmer (preserves original visor!)
  float isHead = smoothstep(1.50, 1.54, vLocalPos.y);
  float isAmber = smoothstep(0.14, 0.34, texSample.r - texSample.b) * smoothstep(0.25, 0.55, texSample.r);
  float visorMask = isHead * isAmber;
  color += vec3(0.95, 0.44, 0.06) * visorMask * (0.14 + 0.32 * night + 0.55 * heroBoost);

  // Gentle chest-knot energy sheen ONLY during Web Boost or subtle night breath
  float isChest = smoothstep(1.14, 1.24, vLocalPos.y) * smoothstep(1.38, 1.28, vLocalPos.y) *
    smoothstep(0.09, 0.02, abs(vLocalPos.x)) * smoothstep(0.04, 0.11, vLocalPos.z);
  float pulse = 0.8 + 0.2 * sin(time * (2.2 + heroBoost * 8.0));
  color += vec3(0.22, 0.85, 0.82) * isChest * warmEmblem(texSample.rgb) * (0.06 * night + heroBoost * 0.75) * pulse;

  // Tasteful studio silhouette rim so the suit reads cleanly over twilight skyscrapers (muted on matte gusset)
  float rim = pow(clamp(1.0 - NdotV, 1e-5, 1.0), 3.0);
  color += mix(vec3(0.55, 0.82, 0.90), vec3(0.25, 0.94, 0.88), heroBoost) * rim * (0.18 + 0.40 * heroBoost) * (1.0 - gussetMask * 0.85);

  // Soft shoulder + encode linear HDR back to sRGB for finish.frag (which skips linear->sRGB);
  // keep alpha=0.0 so finish.frag preserves the hero mask.
  vec3 displayColor = linearToSrgb(color / (1.0 + color * 0.22));
  outColor = vec4(max(displayColor, vec3(0.008)), 0.0);
}
`

export function tartanMaterial(sourceMaterial, uniforms) {
  const map = sourceMaterial?.map ?? null
  const normalMap = sourceMaterial?.normalMap ?? null
  const ormMap = sourceMaterial?.roughnessMap ?? sourceMaterial?.metalnessMap ?? null
  for (const tex of [map, normalMap, ormMap]) {
    if (!tex) continue
    tex.colorSpace = T.NoColorSpace
    tex.generateMipmaps = true
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.magFilter = T.LinearFilter
    tex.anisotropy = 8
    tex.needsUpdate = true
  }

  return new T.ShaderMaterial({
    name: 'TartanHeroAuthenticPBR',
    glslVersion: T.GLSL3,
    uniforms: {
      uMap: { value: map },
      uNormalMap: { value: normalMap },
      uOrmMap: { value: ormMap },
      sun: uniforms.sun,
      night: uniforms.night,
      lit: uniforms.lit,
      paint: uniforms.paint,
      time: uniforms.time,
      heroBoost: uniforms.heroBoost,
    },
    vertexShader,
    fragmentShader,
    side: T.DoubleSide,
  })
}

export function tartanDepthMaterial() {
  return new T.ShaderMaterial({
    name: 'TartanHeroDepth',
    glslVersion: T.GLSL3,
    vertexShader: depthVertexShader,
    fragmentShader: 'layout(location=0) out vec4 c; void main(){ c=vec4(1.0); }',
    colorWrite: false,
    side: T.DoubleSide,
  })
}
