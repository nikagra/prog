in vec3 v_normal;
in vec3 v_local;
in float v_side;
flat in vec4 v_info;
in float v_radius;
out vec4 o_color;

void main() {
  vec3 n = normalize(v_normal);
  float vividness = v_info.x, height = v_info.y, seed = v_info.z, ruin = v_info.w;
  float age = ruin > 0.5 ? 1.0 : 1.0 - vividness;

  // Kurz osiada od dołu i z czasem przykrywa cały kamień.
  float up = clamp(v_local.y / height, 0.0, 1.0);
  float dust = smoothstep(0.0, 0.45, age * 1.5 - up * 0.55 - 0.18 + (noise(v_local.xy * 5.0 + seed * 40.0) - 0.5) * 0.25);
  vec3 stone = mix(vec3(0.80, 0.72, 0.62), ruin > 0.5 ? vec3(0.42, 0.42, 0.50) : vec3(0.52, 0.54, 0.66), dust) * (0.86 + 0.28 * seed);

  // Chłodne niebo z góry i różowa resztka dnia: dzięki nim zgaszona brama zachowuje krawędź.
  vec3 light = mix(vec3(0.16, 0.17, 0.26), vec3(0.52, 0.56, 0.74), n.y * 0.5 + 0.5);
  light += vec3(0.30, 0.19, 0.18) * max(0.0, dot(n, normalize(vec3(-0.5, 0.25, -0.8))));
  // Własne światło progu.
  float glow = ruin > 0.5 ? 0.0 : vividness * vividness;
  light += vec3(1.25, 0.82, 0.42) * glow * (0.22 + 0.95 * max(0.0, v_side)) * mix(1.1, 0.6, up);

  float mist = smoothstep(u_inner, u_outer * 1.25, v_radius) * 0.34;
  vec3 color = mix(stone * light, dusk(gl_FragCoord.y / u_res.y), mist);
  o_color = vec4(color + dither(gl_FragCoord.xy), 1.0);
}
