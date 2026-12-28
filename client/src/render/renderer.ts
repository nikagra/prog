import type { Camera } from '../camera';
import { GATE_POST, GATE_WIDTH, groundAt, type Layout } from '../layout';
import type { Threshold } from '../world';
import { cube, grid, ground, MARK_FLOATS, marks, STONE_FLOATS, stones } from './geometry';
import common from './shaders/common.glsl?raw';
import stateChunk from './shaders/state.glsl?raw';
import skyVert from './shaders/sky.vert?raw';
import skyFrag from './shaders/sky.frag?raw';
import groundVert from './shaders/ground.vert?raw';
import groundFrag from './shaders/ground.frag?raw';
import stoneVert from './shaders/stone.vert?raw';
import stoneFrag from './shaders/stone.frag?raw';
import paneVert from './shaders/pane.vert?raw';
import paneFrag from './shaders/pane.frag?raw';
import decalVert from './shaders/decal.vert?raw';
import decalFrag from './shaders/decal.frag?raw';

/** To, co widać z jednego progu. Wartości są płynne, bo między dniami trwa krótkie przejście. */
export interface Look { vividness: number; gate: number; ruin: number; taken: number }

type Attribute = [location: number, size: number];
interface Pass { program: WebGLProgram; vao: WebGLVertexArrayObject; vertices: number; instances: number }

export class Renderer {
  private gl: WebGL2RenderingContext;
  private passes: Record<'sky' | 'ground' | 'stone' | 'decal' | 'pane', Pass>;
  private state: Float32Array;
  private count: number;

  constructor(private canvas: HTMLCanvasElement, thresholds: Threshold[], private layout: Layout) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl) throw new Error('Brak WebGL2');
    this.gl = gl;
    this.count = thresholds.length;

    this.state = new Float32Array(this.count * 8);
    layout.places.forEach((p, i) => this.state.set([p.angle, p.height, p.ruinAngle, p.ruinRadius], (this.count + i) * 4));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, this.count, 2);

    const gates = Float32Array.from({ length: this.count }, (_, i) => i);
    this.passes = {
      sky: this.pass(skyVert, skyFrag, new Float32Array(3), [], 1),
      ground: this.pass(groundVert, groundFrag, ground(layout), [[0, 2]], 2),
      stone: this.pass(stateChunk + stoneVert, stoneFrag, cube(), [[0, 3], [1, 3]], 6,
        stones(thresholds, layout), [[2, 4], [3, 4], [4, 4], [5, 4], [6, 4]], STONE_FLOATS),
      decal: this.pass(stateChunk + decalVert, decalFrag, grid(6, 6, (u, v) => [u * 2 - 1, v * 2 - 1]), [[0, 2]], 2,
        marks(this.count), [[1, 4], [2, 2]], MARK_FLOATS),
      pane: this.pass(stateChunk + paneVert, paneFrag, grid(1, 1, (u, v) => [u - 0.5, v]), [[0, 2]], 2,
        gates, [[1, 1]], 1),
    };
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  private pass(vert: string, frag: string, vertexData: Float32Array, vertexLayout: Attribute[], vertexFloats: number,
    instanceData?: Float32Array, instanceLayout: Attribute[] = [], instanceFloats = 1): Pass {
    const { gl } = this;
    const program = gl.createProgram()!;
    const shaders = ([[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const).map(([type, source]) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, common + source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      return shader;
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error([gl.getProgramInfoLog(program), ...shaders.map((s) => gl.getShaderInfoLog(s))].join('\n'));
    }
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const feed = (data: Float32Array, layout: Attribute[], floats: number, divisor: number) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      let offset = 0;
      for (const [location, size] of layout) {
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, floats * 4, offset);
        gl.vertexAttribDivisor(location, divisor);
        offset += size * 4;
      }
    };
    feed(vertexData, vertexLayout, vertexFloats, 0);
    if (instanceData) feed(instanceData, instanceLayout, instanceFloats, 1);
    gl.bindVertexArray(null);
    return {
      program, vao,
      vertices: vertexData.length / vertexFloats,
      instances: instanceData ? instanceData.length / instanceFloats : 1,
    };
  }

  draw(looks: Look[], camera: Camera, selected: number, pixelRatio: number) {
    const { gl, canvas, layout } = this;
    const width = Math.round(camera.width * pixelRatio), height = Math.round(camera.height * pixelRatio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    looks.forEach((l, i) => this.state.set([l.vividness, l.gate, l.ruin, l.taken], i * 4));
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.count, 2, gl.RGBA, gl.FLOAT, this.state);

    const vp = camera.matrix();
    const far = layout.outer * 1.25;
    const horizon = camera.project([-Math.sin(camera.yaw) * far, groundAt(layout, far), -Math.cos(camera.yaw) * far], vp);

    const run = (name: keyof typeof this.passes) => {
      const { program, vao, vertices, instances } = this.passes[name];
      const at = (uniform: string) => gl.getUniformLocation(program, uniform);
      gl.useProgram(program);
      gl.uniformMatrix4fv(at('u_vp'), false, vp);
      gl.uniform2f(at('u_res'), width, height);
      gl.uniform1f(at('u_inner'), layout.inner);
      gl.uniform1f(at('u_outer'), layout.outer);
      gl.uniform1f(at('u_curve'), layout.curve);
      gl.uniform1f(at('u_horizon'), 1 - horizon[1] / camera.height);
      gl.uniform1f(at('u_width'), GATE_WIDTH - 2 * GATE_POST + 0.02);
      gl.uniform1f(at('u_selected'), selected);
      gl.uniform3f(at('u_right'), Math.cos(camera.yaw), 0, -Math.sin(camera.yaw));
      gl.bindVertexArray(vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, vertices, instances);
    };

    gl.disable(gl.BLEND);
    gl.depthMask(false);
    run('sky');
    gl.depthMask(true);
    run('ground');
    run('stone');
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    run('decal');
    run('pane');
    gl.depthMask(true);
  }
}
