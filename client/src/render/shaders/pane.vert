layout(location = 0) in vec2 a_corner; // -0.5..0.5, 0..1
layout(location = 1) in float a_gate;
uniform float u_width;
out vec2 v_uv;
flat out vec2 v_info; // blask, obecność
void main() {
  vec4 state = stateOf(a_gate), place = placeOf(a_gate);
  v_uv = vec2(a_corner.x + 0.5, a_corner.y);
  v_info = state.xy;
  if (state.y < 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 local = vec3(a_corner.x * u_width, a_corner.y * place.y * state.y, 0.0);
  gl_Position = u_vp * vec4(toWorld(local, place.x, radiusOf(state.x)), 1.0);
}
