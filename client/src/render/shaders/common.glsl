#version 300 es
precision highp float;
precision highp int;

uniform mat4 u_vp;
uniform vec2 u_res;      // piksele urządzenia
uniform float u_inner;   // promień kręgu
uniform float u_outer;   // krawędź świata
uniform float u_curve;
uniform float u_horizon; // wysokość horyzontu na ekranie, 0..1

// groundAt i radiusOf muszą liczyć to samo co src/layout.ts: z niego korzystają kamera i trafianie palcem.
float groundAt(float r) {
  float d = max(0.0, r - u_inner);
  return -u_curve * d * d;
}

float radiusOf(float vividness) {
  return mix(u_outer, u_inner, vividness);
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// Zmierzch i mgła, w której znika krawędź świata. Wspólne dla wszystkich, żeby nic nie miało szwu.
vec3 dusk(float y) {
  float h = y - u_horizon;
  vec3 mist = mix(vec3(0.31, 0.27, 0.40), vec3(0.13, 0.13, 0.23), smoothstep(0.0, 0.95, -h));
  vec3 rose = vec3(0.62, 0.41, 0.44);
  vec3 night = vec3(0.09, 0.11, 0.22);
  vec3 sky = mix(rose, vec3(0.32, 0.26, 0.42), smoothstep(0.0, 0.10, h));
  sky = mix(sky, night, smoothstep(0.06, 0.34, h));
  return mix(mist, sky, smoothstep(-0.09, 0.015, h));
}

float dither(vec2 p) {
  return (hash(p) - 0.5) / 200.0;
}
