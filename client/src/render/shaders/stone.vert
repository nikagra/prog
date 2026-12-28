layout(location = 0) in vec3 a_corner;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in vec4 a_center;     // xyz, numer progu
layout(location = 3) in vec4 a_size;       // xyz, 1 dla ruiny
layout(location = 4) in vec4 a_spin;       // obrót, ziarno koloru
layout(location = 5) in vec4 a_fallCenter; // xyz, blask, przy którym kamień zaczyna spadać (0: nigdy)
layout(location = 6) in vec4 a_fallSpin;   // obrót po upadku, ile blasku trwa upadek

out vec3 v_normal;
out vec3 v_local;
out float v_side;
flat out vec4 v_info; // blask, wysokość, ziarno, ruina
out float v_radius;

mat3 turn(vec3 a) {
  vec3 s = sin(a), c = cos(a);
  return mat3(c.z, s.z, 0, -s.z, c.z, 0, 0, 0, 1)
       * mat3(c.y, 0, -s.y, 0, 1, 0, s.y, 0, c.y)
       * mat3(1, 0, 0, 0, c.x, s.x, 0, -s.x, c.x);
}

void main() {
  vec4 state = stateOf(a_center.w);
  vec4 place = placeOf(a_center.w);
  bool ruin = a_size.w > 0.5;
  float presence = ruin ? state.z : state.y;
  if (presence < 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

  float t = a_fallCenter.w > 0.0 ? clamp((a_fallCenter.w - state.x) / a_fallSpin.w, 0.0, 1.0) : 0.0;
  vec3 center = vec3(mix(a_center.x, a_fallCenter.x, t),
                     mix(a_center.y, a_fallCenter.y, t * t),
                     mix(a_center.z, a_fallCenter.z, t));
  mat3 r = turn(mix(a_spin.xyz, a_fallSpin.xyz, t));
  vec3 local = r * (a_corner * a_size.xyz) + center;
  local.y *= presence; // próg zapada się w ziemię, ruina z niej wyrasta

  float angle = ruin ? place.z : place.x;
  float radius = ruin ? place.w : radiusOf(state.x);
  vec3 n = r * a_normal;
  vec2 outward = vec2(cos(angle), sin(angle));
  v_normal = vec3(outward.x * n.z - outward.y * n.x, n.y, outward.y * n.z + outward.x * n.x);
  v_local = local;
  v_side = -sign(center.x) * n.x * (1.0 - t); // ścianka zwrócona do światła w bramie
  v_info = vec4(state.x, place.y, a_spin.w, a_size.w);
  v_radius = radius;
  gl_Position = u_vp * vec4(toWorld(local, angle, radius), 1.0);
}
