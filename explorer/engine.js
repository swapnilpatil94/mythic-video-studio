// 360 engine: one fragment shader that stands inside an equirectangular picture and its depth,
// so the camera can really move. It also drifts the clouds, sways the leaves, moves the water,
// breathes the lamps, rolls mist, throws sun shafts and dissolves between two worlds.
const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision highp float;
varying vec2 v;uniform sampler2D a,b,da,db;uniform float mixv,aspect,fov,time,still,flash;uniform vec2 look;uniform vec3 cam;
// for each world: water, sun (direction, strength), mist (colour, amount), and lamp, sky speed, sway, depth on/off
uniform vec4 waterA,waterB,sunA,sunB,mistA,mistB,lifeA,lifeB;
const float PI=3.14159265;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 at(vec3 d){return vec2(atan(d.x,-d.z)/(2.*PI)+.5,acos(clamp(d.y/length(d),-1.,1.))/PI);}
float near(sampler2D m,vec2 uv){return texture2D(m,vec2(uv.x,clamp(uv.y*.5,.001,.498))).r;}
float reach(float k){return 1./mix(.05,1.,k);}
vec3 world(sampler2D t,sampler2D m,vec3 d,vec4 w,vec4 sun,vec4 mist,vec4 life){
  vec2 uv=at(d);float k=0.,live=1.-still;
  if(life.w>.5){
    k=near(m,uv);
    if(dot(cam,cam)>1e-6){
      // walk along the sight line from near to far and stop at the first thing in the way, so people hide what is behind them
      float s1=3.,fwd=dot(cam,d);vec2 o=at(cam+s1*d)-uv;o.x=fract(o.x+.5)-.5;o*=s1;
      float hi=1.,lo=0.,q=1.;
      for(int i=0;i<14;i++){q=1.-float(i+1)/14.;float s=max(.3,reach(q)-fwd);if(near(m,vec2(fract(uv.x+o.x/s),uv.y+o.y/s))>=q){lo=q;break;}hi=q;}
      for(int i=0;i<4;i++){q=.5*(hi+lo);float s=max(.3,reach(q)-fwd);if(near(m,vec2(fract(uv.x+o.x/s),uv.y+o.y/s))>=q)lo=q;else hi=q;}
      float s=max(.3,reach(.5*(hi+lo))-fwd);uv=at(cam+s*d);k=near(m,uv);
    }
  }
  float lon=(uv.x-.5)*360.,lat=(.5-uv.y)*180.,sky=0.;
  if(life.w>.5){
    vec2 low=vec2(clamp(uv.x*.5,.001,.499),clamp(.5+uv.y*.5,.502,.999));
    sky=texture2D(m,low).r;float leaf=texture2D(m,low+vec2(.5,0.)).r*life.z*live;
    if(leaf>.02){float g=.35+n(vec2(lon*.03-time*.35,lat*.03))*1.3;uv+=leaf*g*(.4+k)*.0011*vec2(sin(time*1.9+lon*.55+n(uv*90.)*5.),.6*sin(time*2.7+lat*.9+n(uv*70.+9.)*5.));}
  }
  if(w.y>0.&&still<.5){
    float dx=abs(mod(lon-w.x+540.,360.)-180.);
    float q0=smoothstep(w.y,w.y*.72,dx)*smoothstep(w.z,w.z-2.5,lat)*smoothstep(w.w,w.w+7.,lat);
    float depth=clamp((w.z-lat)/40.,.04,1.);vec2 q=vec2(lon*.35,1.6/depth);
    uv.y+=q0*depth*.0042*(n(q*vec2(1.,3.)+vec2(time*.25,-time*1.1))-.5+.5*sin(q.y*9.-time*1.7+lon*.2)*.5);
    uv.x+=q0*depth*.0022*(n(q*vec2(2.,4.)+vec2(-time*.3,-time*.8))-.5);
  }
  vec3 c;float fl=sky*life.y*live;
  // clouds: two copies slide and take turns, so the sky drifts for ever without tearing
  if(fl>.01){float ph=fract(time/26.),p2=fract(ph+.5);vec2 f=vec2(.02,.002*sin(lon*.05))*fl;c=mix(texture2D(t,uv-f*(ph-.5)).rgb,texture2D(t,uv-f*(p2-.5)).rgb,abs(ph*2.-1.));}
  else c=texture2D(t,uv).rgb;
  if(life.x>0.&&still<.5){
    float warm=smoothstep(.45,.95,c.r)*smoothstep(.02,.35,c.r-c.b)*smoothstep(.35,.75,c.g);
    float f=sin(time*7.3+4.*sin(uv.x*6.2832*7.)+3.*cos(uv.y*21.))*.55+sin(time*12.1+5.*sin(uv.x*6.2832*5.+1.7)+uv.y*17.)*.45;
    c*=1.+life.x*(warm*f*.5+f*.05);
  }
  if(mist.w>0.){
    vec2 q=vec2(lon*.045+time*.05,lat*.12);float roll=n(q)*.6+n(q*2.3+vec2(-time*.07,3.))*.4;roll=mix(roll,.5,smoothstep(165.,180.,abs(lon)));
    c=mix(c,mist.rgb,mist.w*smoothstep(.25,.85,roll)*(1.-smoothstep(.0,.62,k))*smoothstep(26.,2.,lat)*smoothstep(-50.,-8.,lat));
  }
  if(sun.z>0.){
    float sy=sun.x*PI/180.,sp=sun.y*PI/180.;vec3 s=vec3(cos(sp)*sin(sy),sin(sp),-cos(sp)*cos(sy)),r=normalize(vec3(cos(sy),0.,sin(sy))),u=cross(r,-s);
    float g=dot(d,s);if(g>0.){vec2 q=vec2(dot(d,r),dot(d,u))/g;float an=atan(q.y,q.x),l=length(q);
      float ray=n(vec2(an*5.+10.,time*.12))*.6+n(vec2(an*13.+40.,time*.2))*.4;ray=mix(ray,.5,smoothstep(PI-.3,PI,abs(an)));
      c+=sun.z*vec3(1.,.8,.5)*(smoothstep(.3,.85,ray)*exp(-l*1.5)*.5*(1.-.75*k)+exp(-l*7.)*.28)*smoothstep(0.,.3,g)*(.9+.1*sin(time*.7)*live);}
  }
  if(flash>0.)c+=flash*(sky*.85+.1)*vec3(.72,.8,1.)*(.35+c);
  // soften the two poles, where any flat image of a sphere pinches
  c*=mix(.35,1.,smoothstep(-88.,-62.,lat));
  return c;
}
void main(){
  float t=tan(fov*.5);vec3 d=normalize(vec3(v.x*t*aspect,v.y*t,-1.));
  float cp=cos(look.y),sp=sin(look.y),cy=cos(look.x),sy=sin(look.x);
  d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);
  d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);
  vec3 c=world(a,da,d,waterA,sunA,mistA,lifeA);
  if(mixv>0.){
    float e=smoothstep(0.,1.,mixv*1.5-.5*n(at(d)*vec2(14.,7.)+3.));
    c=mix(c,world(b,db,d,waterB,sunB,mistB,lifeB),e)*(1.+.35*sin(mixv*PI)*vec3(1.,.72,.4));
  }
  float vg=dot(v,v);c*=1.-.17*vg;
  c+=(h(gl_FragCoord.xy*.731+fract(time)*91.)-.5)*.022*(1.-still);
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
    this.u = {}; for (const k of ["a", "b", "mixv", "aspect", "fov", "time", "still", "look", "waterA", "waterB", "sunA", "sunB", "mistA", "mistB", "lifeA", "lifeB", "cam", "flash", "da", "db"]) this.u[k] = gl.getUniformLocation(pr, k);
    gl.uniform1i(this.u.a, 0); gl.uniform1i(this.u.b, 1); gl.uniform1i(this.u.da, 3); gl.uniform1i(this.u.db, 4);
    this.max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.cur = this.texture(); this.next = null; this.mix = 0;
    this.yaw = 0; this.pitch = 0; this.fov = 75; this.cam = [0, 0, 0]; this.flash = 0;
  }
  texture() {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([12, 8, 6]));
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return { t, fx: {} };
  }
  // the depth picture, kept on the graphics card for the view and as numbers for labels and birds
  depth(slot, img) {
    slot.d = this.texture().t; this.fill({ t: slot.d }, img);
    const c = document.createElement("canvas"); c.width = 256; c.height = 256; const x = c.getContext("2d"); x.drawImage(img, 0, 0, 256, 256); slot.near = x.getImageData(0, 0, 256, 128).data;
  }
  drop(slot) { this.gl.deleteTexture(slot.t); if (slot.d) this.gl.deleteTexture(slot.d); }
  reach(yaw, pitch) { const m = this.cur.near; if (!m) return 6; const u = Math.min(255, (wrap(yaw) / 360 + .5) * 256 | 0), v = Math.max(0, Math.min(127, (.5 - pitch / 180) * 128 | 0)); return 1 / (.05 + .95 * m[(v * 256 + u) * 4] / 255); }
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
    gl.uniform3f(u.cam, ...(still ? [0, 0, 0] : this.cam)); gl.uniform1f(u.flash, still ? 0 : this.flash);
    for (const [s, w, unit] of [["A", this.cur, 3], ["B", n || this.cur, 4]]) {
      const x = w.fx; f("water" + s, x.water); f("sun" + s, x.sun && [...x.sun, 0]); f("mist" + s, x.mist); f("life" + s, [x.lamp || 0, x.sky ?? 1, x.sway ?? 1, w.d ? 1 : 0]);
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, w.d || w.t);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // where a direction on the sphere lands on screen, or null when it is behind you
  project(yaw, pitch, far = this.reach(yaw, pitch)) {
    const Y = rad(yaw), p = rad(pitch), q = rad(this.pitch), c = this.cam; let X = Math.cos(p) * Math.sin(Y) * far - c[0], y = Math.sin(p) * far - c[1], Z = -Math.cos(p) * Math.cos(Y) * far - c[2];
    const l = Math.hypot(X, y, Z), cy = Math.cos(rad(this.yaw)), sy = Math.sin(rad(this.yaw)); y /= l; const x = (X * cy + Z * sy) / l, z = (Z * cy - X * sy) / l;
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
// birds cross the sky in loose flocks; arrows arc over a battle
function flock() { const way = Math.random() < .5 ? -1 : 1, yaw = R(-180, 180), pitch = R(12, 34), v = R(3, 6) * way; return Array.from({ length: R(5, 12) | 0 }, (_, i) => ({ bird: 1, yaw: yaw - way * i * R(1.2, 2.2), pitch: pitch + R(-3, 3), v, s: R(0, 6), r: R(4, 7), far: R(7, 12) })); }
const shot = () => { const way = Math.random() < .5 ? -1 : 1; return { arrow: 1, yaw: R(-180, 180), v: R(38, 60) * way, t: -R(0, 5), top: R(14, 30), base: R(-2, 6), life: R(1.1, 1.7), far: R(3, 9) }; };
export class Air {
  constructor(canvas, pano) { this.c = canvas; this.x = canvas.getContext("2d"); this.p = pano; this.list = []; this.alpha = 0; }
  set(kinds = []) {
    this.alpha = 0;
    this.list = kinds.flatMap(k => { if (k === "birds") return [...flock(), ...flock(), ...flock()]; if (k === "arrows") return Array.from({ length: 16 }, shot); const K = KINDS[k]; return Array.from({ length: K.n }, () => ({ K, yaw: R(-180, 180), pitch: K.low ? R(-22, 12) : R(-45, 60), r: R(...K.r), vy: R(...K.vy), s: R(0, 9), c: K.c[Math.random() * K.c.length | 0], z: R(.5, 1.5) })); });
  }
  draw(time, dt) {
    const { c, x } = this, d = Math.min(devicePixelRatio || 1, 1.5), W = c.clientWidth, H = c.clientHeight;
    if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); this.alpha = Math.min(1, this.alpha + dt * .5);
    for (const o of this.list) {
      if (o.bird) {
        o.yaw += o.v * dt; const q = this.p.project(o.yaw, o.pitch + Math.sin(time * .4 + o.s), o.far); if (!q || this.p.reach(o.yaw, o.pitch) < 7) continue; const f = Math.sin(time * 7 + o.s * 2) * (Math.sin(time * .5 + o.s) > -.3 ? 1 : .15), r = o.r, D = Math.sign(o.v);
        x.strokeStyle = `rgba(38,28,24,${this.alpha * .75})`; x.lineWidth = 1.6; x.lineCap = "round"; x.beginPath(); x.moveTo(q[0] - r, q[1] - r * .55 * f); x.quadraticCurveTo(q[0] - r * .35, q[1] - r * .3, q[0], q[1]); x.quadraticCurveTo(q[0] + r * .35, q[1] - r * .3, q[0] + r, q[1] - r * .55 * f); x.moveTo(q[0] - D * 2, q[1]); x.lineTo(q[0] + D * 3, q[1] + .5); x.stroke(); continue;
      }
      if (o.arrow) {
        o.t += dt; if (o.t < 0) continue; if (o.t > o.life) { Object.assign(o, shot()); continue; }
        const p = (t => { const u = t / o.life; return this.p.project(o.yaw + o.v * u, o.base + o.top * 4 * u * (1 - u), o.far); }), a = p(o.t), b = p(Math.max(0, o.t - .07)); if (!a || !b || this.p.reach(o.yaw + o.v * o.t / o.life, o.base + o.top * 4 * o.t / o.life * (1 - o.t / o.life)) < o.far * .8) continue;
        x.strokeStyle = `rgba(30,20,16,${this.alpha * .85})`; x.lineWidth = Math.max(1, 5 / o.far); x.beginPath(); x.moveTo(b[0], b[1]); x.lineTo(a[0], a[1]); x.stroke(); continue;
      }
      const K = o.K; o.pitch += o.vy * dt * o.z * .5; o.yaw += Math.sin(time * .6 + o.s) * K.sway * dt * .3;
      if (o.pitch > 62) o.pitch = -45; if (o.pitch < -46) o.pitch = 60;
      const q = this.p.project(o.yaw, o.pitch, 2.4 / o.z); if (!q || q[0] < -200 || q[0] > W + 200 || q[1] < -200 || q[1] > H + 200) continue;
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
