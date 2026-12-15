/* Главный экран: предметы в 3D (ray marching в шейдере, без библиотек) с печатным растром.
   Если WebGL недоступен, остаётся прежняя точечная анимация из halftone.js. */
(function () {
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

  var HEAD = [
    'precision highp float;',
    'uniform vec2 res;uniform float time,spinA,spinB,cell,tilt,morph,ringT,dark;',
    'const vec3 INK=vec3(.055,.078,.122),LIME=vec3(.643,.941,.227),PAPER=vec3(.925,.933,.945);',
    'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}',
    'float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}',
    'float cyl(vec3 p,float r,float h){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h);return min(max(d.x,d.y),0.)+length(max(d,0.))-.008;}',
    'float torus(vec3 p,float R,float r){return length(vec2(length(p.xz)-R,p.y))-r;}',
    'float cone(vec3 p,float h,float r1,float r2){vec2 q=vec2(length(p.xz),p.y);vec2 k1=vec2(r2,h),k2=vec2(r2-r1,2.*h);',
    ' vec2 ca=vec2(q.x-min(q.x,q.y<0.?r1:r2),abs(q.y)-h);vec2 cb=q-k1+k2*clamp(dot(k1-q,k2)/dot(k2,k2),0.,1.);',
    ' float s=(cb.x<0.&&ca.y<0.)?-1.:1.;return s*sqrt(min(dot(ca,ca),dot(cb,cb)));}',
    'float seg(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}',
    'vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}',
    'vec3 turn(vec3 p,float a){p.y-=sin(time*2.6)*.035;p.yz*=rot(-.08*sin(time*1.4));p.xz*=rot(a);return p;}'
  ].join('\n');

  /* материалы: 1 лайм, 2 чернила, 3 бумага, 4 лайм с плотным растром */
  var OBJ = {
    cap: { name: 'ШАПОЧКА', tilt: .36, base: .55, full: true, map: [
      'vec2 m=vec2(box(p-vec3(0.,.17,0.),vec3(.76,.05,.76),.02),1.);',
      'vec3 s=p-vec3(0.,-.17,0.);',
      'm=U(m,vec2(max(cone(s,.3,.42,.5)-.015,-cone(s+vec3(0.,.08,0.),.3,.37,.44)),2.));',
      'm=U(m,vec2(max(cone(s+vec3(0.,.24,0.),.065,.445,.465),-(length(p.xz)-.4)),2.));',
      'm=U(m,vec2(length((p-vec3(0.,.235,0.))*vec3(1.,1.6,1.))-.09,2.));',
      'vec3 e=vec3(.7,.25,.7),h=vec3(.78+sin(time*2.1)*.08,-.34,.78+cos(time*2.1)*.05);',
      'float cord=min(seg(p,vec3(0.,.25,0.),e,.03),seg(p,e,h,.03));',
      'vec3 t=p-h+vec3(0.,.2,0.);',
      'float tuft=cone(t,.2,.17,.055)-.008+.012*sin(atan(t.z,t.x)*14.);',
      'm=U(m,vec2(min(cord,tuft*.7),4.));',
      'm=U(m,vec2(length(p-h)-.075,2.));'
    ] },
    passport: { name: 'ПАСПОРТ', tilt: .22, base: -.35, swing: .75, map: [
      /* посадочный талон позади */
      'vec3 q=p-vec3(.3,.06,-.17);q.xy*=rot(.24);',
      'float tk=max(box(q,vec3(.4,.82,.02),.015),-(length(vec2(abs(q.x)-.4,q.y-.38))-.075));',
      'vec2 m=vec2(tk,3.);',
      'float bar=box(q-vec3(.22,.6,.022),vec3(.12,.07,.006),0.);',
      'bar=max(bar,sin(q.x*120.)*.01);',
      'm=U(m,vec2(min(bar,box(q-vec3(0.,.38,.022),vec3(.3,.008,.006),0.)),2.));',
      'vec3 b=p-vec3(-.12,-.04,.03);b.xy*=rot(-.08);',
      'm=U(m,vec2(box(b,vec3(.5,.7,.09),.05),1.));',
      'm=U(m,vec2(box(b-vec3(.035,0.,0.),vec3(.49,.665,.062),.01),3.));',
      'm=U(m,vec2(max(box(b,vec3(.5,.7,.092),.05),b.x+.4),2.));',
      /* эмблема: глобус и строки */
      'vec3 g=b-vec3(.05,.14,.095);',
      'float globe=torus(g.xzy,.22,.018);',
      'globe=min(globe,torus(vec3(g.x*2.2,g.z,g.y),.22,.03)*.45);',
      'globe=min(globe,seg(g,vec3(-.22,0.,0.),vec3(.22,0.,0.),.016));',
      'globe=min(globe,box(g-vec3(0.,-.4,0.),vec3(.25,.03,.012),.008));',
      'globe=min(globe,box(g-vec3(0.,-.5,0.),vec3(.16,.022,.012),.008));',
      'm=U(m,vec2(globe,2.));'
    ] },
    tea: { name: 'СТАКАН ЧАЯ', tilt: .34, base: 0, full: true, map: [
      'float y=p.y+.02;',
      'float f=y<-.3?mix(.25,.35,smoothstep(-.55,-.3,y)):(y<.08?mix(.35,.215,smoothstep(-.3,.08,y)):mix(.215,.43,smoothstep(.08,.68,y)));',
      'float rr=length(p.xz);',
      'float glass=max(max((rr-f)*.75,abs(y-.05)-.6),-max((f-.035-rr)*.75,.46-y));',
      'vec2 m=vec2(glass,y<.43?(y<-.44?3.:2.):3.);',
      'm=U(m,vec2(torus(p-vec3(0.,.63,0.),.415,.024),1.));',
      /* блюдце */
      'vec3 s=p-vec3(0.,-.66,0.);',
      'm=U(m,vec2(cone(s,.06,.45,.72)-.012,1.));',
      'm=U(m,vec2(torus(s-vec3(0.,.065,0.),.7,.028),2.));',
      /* пар */
      'vec3 v=p-vec3(0.,.92,0.);',
      'v.x+=sin(v.y*9.-time*3.)*.07;',
      'float st=min(seg(v,vec3(-.13,-.12,0.),vec3(-.13,.14,0.),.026),seg(v,vec3(.1,-.06,0.),vec3(.1,.24,0.),.026));',
      'm=U(m,vec2(st*.7,4.));'
    ] },
    books: { name: 'КНИГИ', tilt: .33, base: .55, full: true, map: [
      'vec2 m=vec2(1e3,0.);vec3 q,s;',
      /* книга: центр, полуразмеры, поворот, материал обложки */
      '#define BOOK(c,w,h,d,a,id) q=p-c;q.xz*=rot(a);s=vec3(abs(q.x),abs(q.y)-h,abs(q.z));m=U(m,vec2(box(s,vec3(w,.028,d),.012),id));m=U(m,vec2(box(q+vec3(w-.035,0.,0.),vec3(.04,h+.02,d),.03),id));m=U(m,vec2(box(q-vec3(.01,0.,0.),vec3(w-.045,h-.02,d-.04),.008),3.));',
      'BOOK(vec3(0.,-.5,0.),.78,.14,.56,.05,1.)',
      'BOOK(vec3(.05,-.2,0.),.68,.11,.5,-.16,2.)',
      'BOOK(vec3(-.03,.07,0.),.72,.115,.48,.13,4.)',
      'BOOK(vec3(.04,.32,0.),.56,.09,.42,-.3,1.)'
    ] },
    key: { name: 'КЛЮЧ ОТ ОБЩЕЖИТИЯ', tilt: .18, base: 0, swing: .7, map: [
      'vec3 q=p;q.xy*=rot(.5);',
      'vec3 h=q-vec3(-.55,.05,0.);',
      'vec2 m=vec2(torus(h.xzy,.3,.105),1.);',
      'm=U(m,vec2(seg(q,vec3(-.24,.05,0.),vec3(.78,.05,0.),.085),1.));',
      'm=U(m,vec2(box(q-vec3(-.17,.05,0.),vec3(.045,.16,.13),.025),2.));',
      'm=U(m,vec2(box(q-vec3(.5,-.13,0.),vec3(.065,.14,.06),.02),1.));',
      'm=U(m,vec2(box(q-vec3(.71,-.11,0.),vec3(.06,.11,.06),.02),1.));',
      /* брелок-бирка */
      'vec3 r=p-vec3(-.55,.12,.0);',
      'r.xy*=rot(sin(time*2.)*.09-.06);',
      'm=U(m,vec2(torus((r-vec3(0.,-.32,.1)).xzy,.14,.022),2.));',
      'vec3 t=r-vec3(0.,-.72,.12);',
      'float tag=max(box(t,vec3(.24,.31,.05),.05),-(length(t.xy-vec2(0.,.22))-.055));',
      'm=U(m,vec2(tag,2.));',
      'm=U(m,vec2(min(box(t-vec3(0.,-.04,.055),vec3(.14,.03,.012),.008),box(t-vec3(0.,-.15,.055),vec3(.09,.022,.012),.008)),1.));'
    ] },
    diploma: { name: 'ДИПЛОМ', tilt: .3, base: -.4, swing: .65, map: [
      'vec3 q=p;q.xy*=rot(.38);',
      'vec3 c=q.yxz;',
      'vec2 m=vec2(cyl(c,.24,.82),3.);',
      'vec3 e=vec3(q.y,abs(q.x)-.83,q.z);',
      'm=U(m,vec2(min(torus(e,.17,.016),torus(e,.075,.016)),2.));',
      'm=U(m,vec2(cyl(c,.258,.1),1.));',
      'vec3 t=q-vec3(0.,0.,.25);',
      'vec3 a=t-vec3(-.1,-.38,0.);a.xy*=rot(-.3);',
      'vec3 b=t-vec3(.12,-.4,0.);b.xy*=rot(.28);',
      'm=U(m,vec2(max(box(a,vec3(.075,.3,.018),.008),-(a.y+.3+.0-abs(a.x))),1.));',
      'm=U(m,vec2(max(box(b,vec3(.075,.32,.018),.008),-(b.y+.32-abs(b.x))),4.));',
      'float an=atan(t.y,t.x);',
      'm=U(m,vec2(max(length(t.xy)-.19-.015*sin(an*16.),abs(t.z-.02)-.035),1.));',
      'm=U(m,vec2(torus((t-vec3(0.,0.,.06)).xzy,.1,.016),2.));'
    ] },
    coin: { name: 'ЛИРА', tilt: .24, base: .3, swing: .8, map: [
      'vec3 o=p-vec3(.28,-.14,-.26);',
      'vec2 m=vec2(cyl(o.xzy,.6,.06),4.);',
      'm=U(m,vec2(torus(o.xzy,.56,.05),2.));',
      'vec3 q=p-vec3(-.08,.04,.04);',
      'm=U(m,vec2(cyl(q.xzy,.72,.085),1.));',
      'vec3 f=vec3(q.x,q.y,abs(q.z));',
      'm=U(m,vec2(torus(f.xzy-vec3(0.,.085,0.),.67,.045),2.));',
      /* знак лиры на обеих сторонах */
      'f.x*=sign(q.z+.0001);f-=vec3(0.,0.,.095);',
      'float l=seg(f,vec3(-.12,.4,0.),vec3(-.12,-.36,0.),.06);',
      'vec3 k=f-vec3(-.12,-.02,0.);',
      'float arc=length(vec2(length(k.xy)-.34,k.z))-.06;',
      'l=min(l,max(arc,max(-k.x,k.y)));',
      'l=min(l,seg(f,vec3(-.32,.02,0.),vec3(.12,.22,0.),.042));',
      'l=min(l,seg(f,vec3(-.32,-.16,0.),vec3(.12,.04,0.),.042));',
      'm=U(m,vec2(l,2.));'
    ] }
  };

  /* перетекание: расстояния двух предметов смешиваются, форма скручивается и оплывает в комок */
  var BLEND = [
    'float wave(){return sin(clamp(morph,0.,1.)*3.14159265);}',
    'vec2 map(vec3 p){',
    ' vec2 m;',
    ' if(morph<=0.){m=mapA(turn(p,spinA));}',
    ' else if(morph>=1.){m=mapB(turn(p,spinB));}',
    ' else{',
    '  float w=wave();vec3 q=p;',
    '  q.xz*=rot(w*q.y*2.2);q.y*=1.+w*.16;q.xz*=1.-w*.1;',
    '  vec2 a=mapA(turn(q,spinA)),b=mapB(turn(q,spinB));',
    '  float k=smoothstep(0.,1.,morph);',
    '  float d=mix(a.x,b.x,k);',
    '  d=mix(d,length(q)-.55,w*.4);',
    '  d-=w*.05;',
    '  d+=w*.045*sin(q.x*11.+time*9.)*sin(q.y*13.-time*7.)*sin(q.z*12.);',
    /* материалы перемешиваются пятнами */
    '  float spot=.5+.5*sin(q.x*7.+2.*sin(q.y*9.))*sin(q.z*8.+q.y*5.);',
    '  m=vec2(d*.8,spot<k?b.y:a.y);',
    ' }',
    ' return m;}'
  ].join('\n');

  var MAIN = [
    'vec3 normal(vec3 p){vec2 k=vec2(1.,-1.);float e=.002;return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x);}',
    /* растровая точка, сетка повёрнута на 45 градусов */
    'float dots(vec2 px,float amt){vec2 g=rot(.785398)*px/cell;float d=length(fract(g)-.5);float r=sqrt(clamp(amt,0.,1.))*.74;',
    ' return (1.-smoothstep(r-.09,r+.09,d))*step(.004,amt);}',
    'void main(){',
    ' vec2 px=gl_FragCoord.xy;vec2 uv=(px-.5*res)/min(res.x,res.y*.92);',
    /* фон и редкая разметка */
    ' vec3 bg=dark>.5?INK:PAPER;vec3 col=bg;',
    ' vec2 gm=fract(px/(cell*7.))-.5;float corner=step(.3,abs(uv.x))*step(.42,abs(uv.y));',
    ' col=mix(col,dark>.5?PAPER:INK,(1.-smoothstep(.02,.035,length(gm)))*corner*.45);',
    ' vec3 ro=vec3(0.,sin(tilt),cos(tilt))*5.;vec3 f=normalize(-ro),r=normalize(cross(f,vec3(0.,1.,0.))),u=cross(r,f);',
    ' vec3 rd=normalize(f*4.9+r*uv.x*2.7+u*uv.y*2.7);',
    ' float t=2.8,id=0.,near=1e3;',
    ' for(int i=0;i<96;i++){vec2 m=map(ro+rd*t);near=min(near,m.x/t);if(m.x<.0012){id=m.y;break;}t+=m.x*.85;if(t>7.5)break;}',
    ' if(id>0.){',
    '  vec3 p=ro+rd*t,n=normal(p);',
    '  vec3 l=normalize(vec3(-.55,.75,.5));',
    '  float dif=clamp(dot(n,l),0.,1.);',
    '  float sh=1.;float s=.03;for(int i=0;i<24;i++){float h=map(p+n*.004+l*s).x;sh=min(sh,8.*h/s);s+=clamp(h,.02,.12);if(sh<.0)break;}sh=clamp(sh,0.,1.);',
    '  float lit=(.16+.84*dif*(.35+.65*sh))*(.78+.36*smoothstep(-1.,1.,dot(p,l)));',
    '  float rim=pow(1.-clamp(dot(n,-rd),0.,1.),3.);',
    '  float shade=1.-smoothstep(.12,.95,lit);',
    /* тёмный фон: «чернильные» детали светятся растром, чтобы не сливаться с фоном */
    '  if(dark>.5){',
    '   if(id>3.5){col=mix(LIME,INK,dots(px,.3+shade*.6));}',
    '   else if(id>2.5){col=mix(PAPER,INK,dots(px,.04+shade*.85));}',
    '   else if(id>1.5){col=mix(INK*1.5,LIME,dots(px,clamp(.12+dif*sh*.4+rim*.55,0.,1.)));}',
    '   else{col=mix(LIME,INK,dots(px,shade*.95));}',
    '  }else if(id>3.5){col=mix(LIME,INK,dots(px,.22+shade*.6));}',
    '  else if(id>2.5){col=mix(PAPER*.985,INK,dots(px,.04+shade*.8));}',
    '  else if(id>1.5){col=mix(INK,LIME,dots(px,clamp(dif*sh*.55-.05+rim*.3,0.,1.)));}',
    '  else{col=mix(LIME,INK,dots(px,shade*.88));}',
    ' }else if(near<.0024){col=dark>.5?mix(INK,LIME,.45):INK;}',
    /* кольцо-волна: вылетает из центра при каждой смене и проходит поверх предмета */
    ' if(ringT>0.&&ringT<1.){',
    '  float grow=1.-(1.-ringT)*(1.-ringT);float R=.04+grow*.95;float wd=.02+grow*.035;',
    '  float ring=exp(-pow((length(uv)-R)/wd,2.));',
    '  col=mix(col,LIME,dots(px,ring*(1.-ringT*ringT)*.75));',
    ' }',
    ' gl_FragColor=vec4(col,1.);}'
  ].join('\n');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* темп: предмет держится 2 с, превращение занимает 0,5 с */
  var HOLD = 2.0, MORPH = .5, RING = .7;
  var root = document.documentElement;

  function Scene(old) {
    var keys = (old.dataset.objects || 'cap').split(',');
    var n = keys.length;
    var stage = old.closest('.stage');
    var cv = document.createElement('canvas');
    cv.className = 'ht3d';
    var gl = cv.getContext('webgl', { antialias: false });
    if (!gl) return;
    var par = gl.getExtension('KHR_parallel_shader_compile');
    var progs = {}, buf, dead = false;
    var dark = old.dataset['3d'] === 'dark';

    function shader(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      return s;
    }
    function body(name, key) { return 'vec2 ' + name + '(vec3 p){\n' + OBJ[key].map.join('\n') + '\nreturn m;}\n'; }
    /* одна программа на пару «этот предмет → следующий»; без wait только запускает сборку */
    function program(i, wait) {
      var a = keys[i], b = keys[(i + 1) % n], id = a + '>' + b;
      var P = progs[id];
      if (!P) {
        var src = HEAD + '\n' + body('mapA', a) +
          (a === b ? 'vec2 mapB(vec3 p){return mapA(p);}\n' : body('mapB', b)) + BLEND + '\n' + MAIN;
        var pr = gl.createProgram(), fs = shader(gl.FRAGMENT_SHADER, src);
        gl.attachShader(pr, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, fs); gl.linkProgram(pr);
        P = progs[id] = { pr: pr, fs: fs, U: null };
      }
      if (P.U || P.bad) return P.bad ? null : P;
      if (!wait && par && !gl.getProgramParameter(P.pr, par.COMPLETION_STATUS_KHR)) return null;
      if (!gl.getProgramParameter(P.pr, gl.LINK_STATUS)) { console.warn(id, gl.getShaderInfoLog(P.fs)); P.bad = true; return null; }
      P.U = {};
      ['res', 'time', 'spinA', 'spinB', 'cell', 'tilt', 'morph', 'ringT', 'dark'].forEach(function (u) { P.U[u] = gl.getUniformLocation(P.pr, u); });
      P.p = gl.getAttribLocation(P.pr, 'p');
      return P;
    }

    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    if (!program(0, true)) return;

    old.parentNode.insertBefore(cv, old);
    old.style.display = 'none';
    stage.classList.add('is-3d');
    if (dark) stage.classList.add('is-dark');

    var nameEl = stage.querySelector('.ht-name'), countEl = stage.querySelector('.ht-count');
    var idx = 0, phase = 0, t = 0, last = 0, drag = null, turnBy = 0, turnVel = 0, shown = -1;
    var visible = true, scale = 1.5, frames = 0, slow = 0;

    function label(i) {
      if (i === shown) return;
      shown = i;
      if (nameEl) nameEl.textContent = OBJ[keys[i]].name;
      if (countEl) countEl.textContent = (i + 1) + ' / ' + n;
    }
    function resize() {
      var r = cv.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, scale);
      cv.width = Math.max(1, Math.round(r.width * k)); cv.height = Math.max(1, Math.round(r.height * k));
      gl.viewport(0, 0, cv.width, cv.height);
    }
    /* угол предмета по его собственным часам: tau = 0 в момент, когда он собрался, до этого отрицательный */
    function angle(o, tau) {
      return o.base + turnBy + (o.full ? tau * 1.0 : Math.sin(tau * 1.65) * o.swing);
    }
    function draw() {
      var P = program(idx, true);
      if (!P) return;
      var a = OBJ[keys[idx]], b = OBJ[keys[(idx + 1) % n]];
      var x = n > 1 ? Math.min(1, Math.max(0, (phase - HOLD) / MORPH)) : 0;
      /* медленный замах, резкий рывок, мягкая посадка */
      var m = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      var sinceSwitch = x > 0 ? phase - HOLD : phase + MORPH;
      gl.useProgram(P.pr);
      gl.enableVertexAttribArray(P.p); gl.vertexAttribPointer(P.p, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(P.U.res, cv.width, cv.height);
      gl.uniform1f(P.U.time, t);
      gl.uniform1f(P.U.spinA, angle(a, phase) + m * m * 1.6);
      gl.uniform1f(P.U.spinB, angle(b, phase - HOLD - MORPH) - (1 - m) * (1 - m) * 1.6);
      gl.uniform1f(P.U.tilt, a.tilt + (b.tilt - a.tilt) * m);
      gl.uniform1f(P.U.cell, Math.max(4, Math.min(cv.width, cv.height) / 105));
      gl.uniform1f(P.U.morph, m);
      gl.uniform1f(P.U.ringT, reduce ? 0 : sinceSwitch / RING);
      gl.uniform1f(P.U.dark, dark ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      label(x > .5 ? (idx + 1) % n : idx);
    }

    cv.addEventListener('pointerdown', function (e) { drag = e.clientX; turnVel = 0; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', function (e) {
      if (drag === null) return;
      var d = (e.clientX - drag) * .011; drag = e.clientX; turnBy -= d; turnVel = -d * 40;
      if (reduce) draw();
    });
    cv.addEventListener('pointerup', function () { drag = null; });
    cv.addEventListener('pointercancel', function () { drag = null; });
    cv.addEventListener('webglcontextlost', function () {
      dead = true; cv.remove(); old.style.display = ''; stage.classList.remove('is-3d', 'is-dark');
    });

    new ResizeObserver(function () { if (!dead) { resize(); draw(); } }).observe(cv);
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(cv);
    /* без анимации показываем спокойный целый предмет */
    if (reduce) phase = 1;
    resize(); draw();
    if (reduce) return;
    if (n > 1) program(1, false);

    (function frame(ms) {
      if (dead) return;
      requestAnimationFrame(frame);
      var now = ms / 1000, dt = Math.min(.05, now - last); last = now;
      /* пока идёт интро, ждём: цикл начнётся с первого предмета */
      if (!visible || root.classList.contains('intro-on')) return;
      t += dt;
      if (drag === null) {
        turnBy += turnVel * dt; turnVel *= Math.pow(.05, dt); turnBy *= Math.pow(.6, dt);
        phase += dt;
      }
      if (n > 1 && phase >= HOLD + MORPH) {
        /* следующая пара ещё собирается: держим готовый предмет */
        if (program((idx + 1) % n, false)) { idx = (idx + 1) % n; phase = 0; program((idx + 1) % n, false); }
        else phase = HOLD + MORPH;
      }
      draw();
      /* слабое устройство: снижаем разрешение */
      if (scale > .8 && ++frames < 90) { if (dt > .033) slow++; }
      else if (frames === 90) { frames = 0; if (slow > 30) { scale = scale > 1 ? 1 : .75; resize(); } slow = 0; }
    })(0);
  }

  Array.prototype.forEach.call(document.querySelectorAll('.stage canvas[data-3d]'), Scene);
})();
