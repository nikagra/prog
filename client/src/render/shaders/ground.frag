in vec3 v_world;
out vec4 o_color;
void main() {
  float r = length(v_world.xz);
  float grain = noise(v_world.xz * 0.35) * 0.6 + noise(v_world.xz * 1.7) * 0.4;
  vec3 color = mix(vec3(0.060, 0.070, 0.130), vec3(0.105, 0.110, 0.185), grain);
  float mist = smoothstep(u_inner * 0.9, u_outer * 1.42, r);
  mist = clamp(mist + (noise(v_world.xz * 0.22 + 7.0) - 0.5) * 0.22 * mist * (1.0 - mist) * 4.0, 0.0, 1.0);
  color = mix(color, dusk(gl_FragCoord.y / u_res.y), mist);
  o_color = vec4(color + dither(gl_FragCoord.xy), 1.0);
}
