in vec2 v_uv;
flat in vec2 v_info;
out vec4 o_color;
void main() {
  int kind = int(v_info.x);
  float s = v_info.y;
  float d = length(v_uv);
  if (kind == 0) {
    float fall = pow(max(0.0, 1.0 - d), 2.0);
    o_color = vec4(vec3(1.0, 0.62, 0.30) * fall * s * 0.62, 0.0);
  } else if (kind == 1 || kind == 6) {
    o_color = vec4(0.0, 0.0, 0.0, (1.0 - smoothstep(0.2, 1.0, d)) * (kind == 6 ? 0.28 : 0.45) * s);
  } else if (kind == 2 || kind == 3) {
    float a = (1.0 - smoothstep(0.75, 1.0, d)) * 0.85 * s;
    o_color = vec4(vec3(0.62, 0.84, 0.92) * a, a);
  } else if (kind == 4) {
    float fall = pow(max(0.0, 1.0 - d), 2.0);
    o_color = vec4(vec3(1.0, 0.66, 0.36) * fall * s * 0.20, 0.0);
  } else {
    float ring = 1.0 - smoothstep(0.04, 0.10, abs(d - 0.88));
    o_color = vec4(vec3(0.95, 0.93, 0.88) * ring * s, ring * s);
  }
}
