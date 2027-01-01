// 360 engine: one fragment shader that looks around an equirectangular image,
// dissolves between two worlds, moves the water and breathes the lamplight.
const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision highp float;
varying vec2 v;uniform sampler2D a,b;uniform float mixv,aspect,fov,time,still;uniform vec2 look;uniform vec4 waterA,waterB;uniform vec2 lampA,lampB;
const float PI=3.14159265;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 world(sampler2D t,vec2 uv,vec4 w,vec2 lamp){
  float lon=(uv.x-.5)*360.,lat=(.5-uv.y)*180.;
  if(w.y>0.&&still<.5){
    float dx=abs(mod(lon-w.x+540.,360.)-180.);
    float m=smoothstep(w.y,w.y*.72,dx)*smoothstep(w.z,w.z-2.5,lat)*smoothstep(w.w,w.w+7.,lat);
    float depth=clamp((w.z-lat)/40.,.04,1.);
    vec2 q=vec2(lon*.35,1.6/depth);
    uv.y+=m*depth*.0042*(n(q*vec2(1.,3.)+vec2(time*.25,-time*1.1))-.5+.5*sin(q.y*9.-time*1.7+lon*.2)*.5);
    uv.x+=m*depth*.0022*(n(q*vec2(2.,4.)+vec2(-time*.3,-time*.8))-.5);
  }
  vec3 c=texture2D(t,uv).rgb;
  if(lamp.x>0.&&still<.5){
    float warm=smoothstep(.45,.95,c.r)*smoothstep(.02,.35,c.r-c.b)*smoothstep(.35,.75,c.g);
    float fl=sin(time*7.3+4.*sin(uv.x*6.2832*7.)+3.*cos(uv.y*21.))*.55+sin(time*12.1+5.*sin(uv.x*6.2832*5.+1.7)+uv.y*17.)*.45;
    c*=1.+lamp.x*(warm*fl*.5+fl*.05);
  }
  // soften the two poles, where any flat image of a sphere pinches
  c*=mix(.35,1.,smoothstep(-88.,-62.,lat));
  return c;
}
void main(){
  float t=tan(fov*.5);vec3 d=normalize(vec3(v.x*t*aspect,v.y*t,-1.));
  float cp=cos(look.y),sp=sin(look.y),cy=cos(look.x),sy=sin(look.x);
  d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);
  d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);
  vec2 uv=vec2(atan(d.x,-d.z)/(2.*PI)+.5,acos(clamp(d.y,-1.,1.))/PI);
  vec3 c=world(a,uv,waterA,lampA);
  if(mixv>0.){
    float e=smoothstep(0.,1.,mixv*1.5-.5*n(uv*vec2(14.,7.)+3.));
    c=mix(c,world(b,uv,waterB,lampB),e)*(1.+.35*sin(mixv*PI)*vec3(1.,.72,.4));
  }
  float vg=dot(v,v);c*=1.-.16*vg;
  gl_FragColor=vec4(c,1.);
}`;
export const rad = d => d * Math.PI / 180;
export const wrap = d => ((d + 180) % 360 + 360) % 360 - 180;

export class Panorama {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("webgl");
    this.canvas = canvas;
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(pr, s);
    }
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; for (const k of ["a", "b", "mixv", "aspect", "fov", "time", "still", "look", "waterA", "waterB", "lampA", "lampB"]) this.u[k] = gl.getUniformLocation(pr, k);
    gl.uniform1i(this.u.a, 0); gl.uniform1i(this.u.b, 1);
    this.max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.cur = this.texture(); this.next = null; this.mix = 0;
    this.yaw = 0; this.pitch = 0; this.fov = 75;
  }
  texture() {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([12, 8, 6]));
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return { t, fx: {} };
  }
  fill(slot, img) { const gl = this.gl; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, slot.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); }
  resize(quality = 2) {
    const c = this.canvas, d = Math.min(devicePixelRatio || 1, quality), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.gl.viewport(0, 0, w, h); }
  }
  // fov is the angle across the longer comfortable side, so phones are not zoomed in too far
  vfov() { const a = this.canvas.clientWidth / this.canvas.clientHeight; return a >= 1 ? 2 * Math.atan(Math.tan(rad(this.fov) / 2) / Math.max(1, a * .82)) : rad(this.fov); }
  draw(time, still) {
    const gl = this.gl, u = this.u, f = (k, x) => gl.uniform4f(u[k], ...(x || [0, 0, 0, 0])), n = this.next;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.cur.t);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (n || this.cur).t);
    gl.uniform1f(u.mixv, n ? this.mix : 0); gl.uniform1f(u.aspect, this.canvas.width / this.canvas.height); gl.uniform1f(u.fov, this.vfov());
    gl.uniform1f(u.time, time % 1000); gl.uniform1f(u.still, still ? 1 : 0); gl.uniform2f(u.look, rad(this.yaw), rad(this.pitch));
    f("waterA", this.cur.fx.water); gl.uniform2f(u.lampA, this.cur.fx.lamp || 0, 0);
    f("waterB", (n || this.cur).fx.water); gl.uniform2f(u.lampB, (n || this.cur).fx.lamp || 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // where a direction on the sphere lands on screen, or null when it is behind you
  project(yaw, pitch) {
    const a = rad(wrap(yaw - this.yaw)), p = rad(pitch), q = rad(this.pitch);
    const x = Math.cos(p) * Math.sin(a), y = Math.sin(p), z = -Math.cos(p) * Math.cos(a);
    const y2 = y * Math.cos(q) + z * Math.sin(q), z2 = -y * Math.sin(q) + z * Math.cos(q);
    if (z2 > -.12) return null;
    const t = Math.tan(this.vfov() / 2), W = this.canvas.clientWidth, H = this.canvas.clientHeight;
    return [W / 2 * (1 + x / -z2 / t / (W / H)), H / 2 * (1 - y2 / -z2 / t), -z2];
  }
}

// Things that float in the air, placed on the sphere so they stay in the world as you turn.
const KINDS = {
  embers: { n: 70, c: ["255,150,60", "255,190,90", "255,110,40"], r: [.6, 2], vy: [3, 9], sway: 5, glow: 1 },
  fireflies: { n: 46, c: ["214,255,140", "255,240,150"], r: [1, 2.2], vy: [-.6, .6], sway: 9, glow: 1, blink: 1, low: 1 },
  petals: { n: 46, c: ["236,150,40", "220,80,60", "250,205,120"], r: [2, 4.4], vy: [-7, -3], sway: 14, flat: 1 },
  leaves: { n: 30, c: ["150,160,70", "190,140,60"], r: [2, 4.4], vy: [-6, -3], sway: 18, flat: 1 },
  pollen: { n: 80, c: ["255,236,180"], r: [.5, 1.5], vy: [-.8, 1], sway: 5 },
  dust: { n: 80, c: ["235,205,160"], r: [.5, 1.8], vy: [-.4, .8], sway: 10 },
  feathers: { n: 20, c: ["70,54,44", "120,96,76"], r: [4, 8], vy: [-6, -2.5], sway: 20, flat: 1 },
  spray: { n: 80, c: ["255,255,255"], r: [.5, 1.7], vy: [-3, 4], sway: 8, low: 1 },
  mist: { n: 12, c: ["225,225,230"], r: [90, 190], vy: [-.1, .1], sway: 7, fog: 1, low: 1 }
};
const R = (a, b) => a + Math.random() * (b - a);
export class Air {
  constructor(canvas, pano) { this.c = canvas; this.x = canvas.getContext("2d"); this.p = pano; this.list = []; this.alpha = 0; }
  set(kinds = []) {
    this.alpha = 0;
    this.list = kinds.flatMap(k => { const K = KINDS[k]; return Array.from({ length: K.n }, () => ({ K, yaw: R(-180, 180), pitch: K.low ? R(-22, 12) : R(-45, 60), r: R(...K.r), vy: R(...K.vy), s: R(0, 9), c: K.c[Math.random() * K.c.length | 0], z: R(.5, 1.5) })); });
  }
  draw(time, dt) {
    const { c, x } = this, d = Math.min(devicePixelRatio || 1, 1.5), W = c.clientWidth, H = c.clientHeight;
    if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); this.alpha = Math.min(1, this.alpha + dt * .5);
    for (const o of this.list) {
      const K = o.K; o.pitch += o.vy * dt * o.z * .5; o.yaw += Math.sin(time * .6 + o.s) * K.sway * dt * .3;
      if (o.pitch > 62) o.pitch = -45; if (o.pitch < -46) o.pitch = 60;
      const q = this.p.project(o.yaw, o.pitch); if (!q || q[0] < -200 || q[0] > W + 200 || q[1] < -200 || q[1] > H + 200) continue;
      let a = this.alpha * (K.fog ? .055 : K.blink ? Math.max(0, Math.sin(time * 1.4 + o.s * 3)) : .35 + .45 * Math.abs(Math.sin(time * .7 + o.s)));
      const r = o.r * o.z;
      if (K.fog) { const g = x.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); g.addColorStop(0, `rgba(${o.c},${a * 2})`); g.addColorStop(1, `rgba(${o.c},0)`); x.fillStyle = g; x.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); continue; }
      x.fillStyle = `rgba(${o.c},${a})`; x.beginPath();
      if (K.flat) x.ellipse(q[0], q[1], r, Math.max(.6, r * .45 * Math.abs(Math.sin(time * 1.3 + o.s))), time * .5 + o.s, 0, 7); else x.arc(q[0], q[1], r, 0, 7);
      x.fill();
      if (K.glow) { x.fillStyle = `rgba(${o.c},${a * .16})`; x.beginPath(); x.arc(q[0], q[1], r * 4.5, 0, 7); x.fill(); }
    }
  }
}
