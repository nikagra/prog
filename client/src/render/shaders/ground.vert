layout(location = 0) in vec2 a_polar; // kąt, promień
out vec3 v_world;
void main() {
  v_world = vec3(cos(a_polar.x) * a_polar.y, groundAt(a_polar.y), sin(a_polar.x) * a_polar.y);
  gl_Position = u_vp * vec4(v_world, 1.0);
}
