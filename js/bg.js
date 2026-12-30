// Liquid glass background, raw WebGL. Real refraction: every droplet bends the light behind it,
// splits it into colour at the rim, and melts into its neighbours when they touch.
const FRAG = `precision highp float;uniform vec2 r;uniform float t,e,d;uniform vec3 m;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 back(vec2 u){float a=n(u*.75+vec2(t*.045,-t*.03)),b=n(u*1.1+a*1.4-vec2(t*.03,t*.05)+7.);
vec3 c=mix(vec3(.86,.01,.08),vec3(1.,.10,.13),smoothstep(.2,.75,a));c=mix(c,vec3(1.,.34,.10),smoothstep(.4,.9,b)*.72);
c=mix(c,vec3(1.,.40,.36),smoothstep(.45,1.,(1.-a)*b*2.2)*.42);
float s=sin((u.x*1.1+u.y*1.7+b*2.2)*3.2+t*.18)*.5+.5;c+=vec3(1.,.55,.42)*pow(s,5.)*.10;
float an=atan(u.y+.1,u.x);c+=vec3(1.,.72,.42)*(.5+.5*sin(an*16.+t*.25))*.17*e*smoothstep(1.3,.1,length(u));
c=mix(c,c*vec3(.60,.22,.34),d);return c;}
float blob(vec2 u,vec2 a){float o=0.;for(int i=0;i<8;i++){float f=float(i),q=f*2.399;
vec2 c=vec2(cos(q+t*(.05+.012*f)+f),sin(q*1.3+t*(.063+.009*f)))*(a*(.84+.13*sin(t*.11+f*1.7)));
c+=vec2(sin(t*.23+f*4.),cos(t*.19+f*3.))*.07;o+=exp(-24.*(length(c-u)-(.07+.055*fract(f*.618+.2))));}
o+=exp(-24.*(length(u-m.xy)-m.z));return -log(o+1e-9)/24.;}
void main(){vec2 u=(gl_FragCoord.xy-.5*r)/min(r.x,r.y),a=.5*r/min(r.x,r.y);
float g=blob(u,a);vec3 c;
float px=1.1/min(r.x,r.y);if(g<px){vec2 z=vec2(.004,0.);vec2 nn=normalize(vec2(blob(u+z.xy,a)-g,blob(u+z.yx,a)-g)+1e-5);
float th=.085,x=clamp(-g/th,0.,1.),b=1.-x;float bend=b*b*b*.30+.018;vec2 o=-nn*bend;
c=vec3(back(u+o*.86).r,back(u+o).g,back(u+o*1.16).b);
vec3 ir=.5+.5*cos(6.283*(u.x*.55+u.y*.4+b*.45+t*.02)+vec3(0.,1.9,3.7));c=mix(c,vec3(1.,.90,.86),.20+.10*b);c=mix(c,mix(vec3(1.,.86,.62),ir*vec3(.75,.75,1.)+vec3(.3,.28,.25),.62),b*b*.62);float L=dot(nn,normalize(vec2(-.55,.83)));
c+=vec3(1.,.97,.94)*pow(b,7.)*(.20+.75*max(L,0.)*max(L,0.)+.42*pow(max(-L,0.),3.));
c+=vec3(1.)*smoothstep(.72,.98,L)*smoothstep(.30,.48,b)*smoothstep(.80,.60,b)*.42;
c*=mix(1.,.72,d);vec3 k0=back(u)*.86+vec3(1.,.6,.4)*.09;c=mix(k0,c,smoothstep(-px,px,-g));}
else{c=back(u);c*=1.-.20*exp(-max(blob(u+vec2(-.012,.03),a),0.)*26.);c+=vec3(1.,.6,.4)*.09*exp(-g*30.);}
c*=1.-.20*smoothstep(.5,1.3,length(u));c+=(h(gl_FragCoord.xy+fract(t))-.5)*.012;gl_FragColor=vec4(c,1.);}`;
export function background(canvas, scale = 0.6) {
  const api = { energy: 0, dark: 0, frame() {}, poke() {} };
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { canvas.style.display = 'none'; return api; }
  const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { canvas.style.display = 'none'; return api; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['r', 't', 'e', 'd', 'm'].map((k) => [k, gl.getUniformLocation(pr, k)]));
  let q = scale; const size = () => { canvas.width = Math.max(2, innerWidth * q | 0); canvas.height = Math.max(2, innerHeight * q | 0); gl.viewport(0, 0, canvas.width, canvas.height); }; addEventListener('resize', size); size();
  // one droplet trails the pointer on a soft spring
  const P = { x: 0, y: -2, vx: 0, vy: 0, tx: 0, ty: -2, s: 0 }; const move = (x, y) => { const k = Math.min(innerWidth, innerHeight); P.tx = (x - innerWidth / 2) / k; P.ty = (innerHeight / 2 - y) / k; P.s = 1; };
  addEventListener('pointermove', (e) => move(e.clientX, e.clientY)); addEventListener('pointerdown', (e) => move(e.clientX, e.clientY)); api.poke = move;
  let e = 0, d = 0, last = 0, slow = 0, seen = 0;
  api.frame = (time) => {
    const dt = Math.min(50, time - (last || time)); last = time; const f = dt / 16.7;
    if (++seen > 60) { slow += dt > 24 ? 1 : -0.5; if (slow > 25) { slow = 0; if (q > 0.45) { q *= 0.75; size(); } else if (seen > 500) document.body.classList.add('lite'); } if (slow < 0) slow = 0; } // step down on weak GPUs
    e += (api.energy - e) * 0.05 * f; d += (api.dark - d) * 0.05 * f; P.s *= 0.992 ** f;
    P.vx = (P.vx + (P.tx - P.x) * 0.018 * f) * 0.86 ** f; P.vy = (P.vy + (P.ty - P.y) * 0.018 * f) * 0.86 ** f; P.x += P.vx * f; P.y += P.vy * f;
    gl.uniform2f(U.r, canvas.width, canvas.height); gl.uniform1f(U.t, (time / 1000 + 40) % 6000); gl.uniform1f(U.e, e); gl.uniform1f(U.d, d); gl.uniform3f(U.m, P.x, P.y, 0.085 * Math.min(1, P.s * 1.5) - 0.02); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return api;
}
