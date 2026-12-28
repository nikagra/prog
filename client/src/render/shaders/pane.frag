in vec2 v_uv;
flat in vec2 v_info;
out vec4 o_color;
void main() {
  float v = v_info.x;
  // Gdy kruszy się drugi słup, światło traci oparcie po jego stronie.
  float broken = 1.0 - smoothstep(0.0, 0.34, v);
  float top = 1.0 - broken * (0.25 + 0.65 * v_uv.x);
  float edge = 1.0 - smoothstep(top - 0.12 * broken - 0.001, top, v_uv.y);
  vec3 warm = mix(vec3(1.0, 0.86, 0.56), vec3(0.93, 0.55, 0.33), v_uv.y);
  float strength = v * mix(1.0, 0.62, v_uv.y) * edge * v_info.y;
  o_color = vec4(warm * strength, strength * 0.75);
}
