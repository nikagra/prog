out vec4 o_color;
void main() {
  o_color = vec4(dusk(gl_FragCoord.y / u_res.y) + dither(gl_FragCoord.xy), 1.0);
}
