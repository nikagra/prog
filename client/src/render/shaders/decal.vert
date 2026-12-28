layout(location = 0) in vec2 a_corner;  // -1..1
layout(location = 1) in vec4 a_mark;    // próg, rodzaj, x, z
layout(location = 2) in vec2 a_half;    // połowa rozmiaru
// Rodzaje: 0 światło na ziemi, 1 cień, 2 ślad przy progu, 3 ślad przy ruinie, 4 poświata, 5 zaznaczenie, 6 cień ruiny
uniform vec3 u_right;
uniform float u_selected;
out vec2 v_uv;
flat out vec2 v_info; // rodzaj, siła
void main() {
  vec4 state = stateOf(a_mark.x), place = placeOf(a_mark.x);
  int kind = int(a_mark.y);
  v_uv = a_corner;
  float strength = kind == 0 || kind == 4 ? state.x * state.y
                 : kind == 1 ? state.y
                 : kind == 2 ? state.w * state.y
                 : kind == 3 ? state.w * state.z
                 : kind == 6 ? state.z
                 : (u_selected == a_mark.x ? state.y : 0.0);
  v_info = vec2(a_mark.y, strength);
  if (strength < 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

  bool ruin = kind == 3 || kind == 6;
  float angle = ruin ? place.z : place.x;
  float radius = ruin ? place.w : radiusOf(state.x);
  if (kind == 4) {
    vec3 middle = toWorld(vec3(0.0, place.y * 0.45, 0.0), angle, radius);
    vec3 p = middle + u_right * a_corner.x * a_half.x + vec3(0, 1, 0) * a_corner.y * (place.y * 0.5 + a_half.y);
    gl_Position = u_vp * vec4(p, 1.0);
    return;
  }
  vec2 flat_ = a_mark.zw + a_corner * a_half;
  vec2 outward = vec2(cos(angle), sin(angle));
  vec2 xz = outward * (radius + flat_.y) + vec2(-outward.y, outward.x) * flat_.x;
  float lift = kind == 0 ? 0.02 : 0.04;
  gl_Position = u_vp * vec4(xz.x, groundAt(length(xz)) + lift, xz.y, 1.0);
}
