uniform highp sampler2D u_state;
// Wiersz 0: blask, obecność progu, obecność ruiny, wyniesienie. Wiersz 1: kąt, wysokość, kąt i promień ruiny.
vec4 stateOf(float gate) { return texelFetch(u_state, ivec2(int(gate), 0), 0); }
vec4 placeOf(float gate) { return texelFetch(u_state, ivec2(int(gate), 1), 0); }

// Układ lokalny: x wzdłuż kręgu, y w górę, z na zewnątrz.
vec3 toWorld(vec3 local, float angle, float radius) {
  vec2 outward = vec2(cos(angle), sin(angle));
  vec2 xz = outward * (radius + local.z) + vec2(-outward.y, outward.x) * local.x;
  return vec3(xz.x, groundAt(radius) + local.y, xz.y);
}
