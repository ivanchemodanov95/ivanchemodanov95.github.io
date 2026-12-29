/* Mathematical, local-only animation of the portfolio's original Decision Field.
   CSS and the original SVG remain the no-JS/reduced-motion fallback. */
(() => {
  'use strict';
  const stage = document.querySelector('.field-stage');
  const canvas = stage?.querySelector('canvas');
  const button = document.querySelector('.field-motion-toggle');
  if (!stage || !canvas || !button || !window.matchMedia || !window.ResizeObserver || !window.IntersectionObserver) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:680px)');
  const TAU = Math.PI * 2, N = 100, M = 32, W = 600, H = 468;
  const sin = Math.sin, cos = Math.cos, exp = Math.exp;
  const blend = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  const colour = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const basis = Array.from({length:M}, (_, j) => [cos(j*TAU/M), sin(j*TAU/M)]);
  const slices = Array.from({length:N}, (_, i) => {
    const t = i*TAU/N, lum = .5+.5*cos(t-4.7);
    let high = blend([56,173,190], [33,132,151], (.5+.5*sin(t+1))**1.65);
    high = blend(high, [121,199,211], ((.5+.5*cos(2*t-.8))**2)*.46);
    return { t, ct:cos(t), st:sin(t), depth:0, index:i,
      fill:colour(blend([10,29,35],[2,100,113],.12+.88*Math.sqrt(lum))),
      stroke:colour(blend([24,79,89],high,.24+.74*(.5+.5*cos(t+.7))**.6)) };
  });
  const sorted = slices.slice();
  const coords = new Float32Array(N*M*2);
  const grid = new Path2D();
  for (let x=1; x<W; x+=30) for (let y=1; y<H; y+=30) {
    grid.moveTo(x+.65,y); grid.arc(x,y,.65,0,TAU);
  }

  let inView = false, paused = false, enabled = false, frame = 0;
  let elapsed = 0, lastPaint = 0, pointerX = 0, pointerY = 0, aimX = 0, aimY = 0;
  let logicalWidth = 0, logicalHeight = 0;

  function size() {
    const r = stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    if (r.width < 1 || r.height < 1) return false;
    logicalWidth = r.width; logicalHeight = r.height;
    const w = Math.max(1, Math.round(r.width*dpr)), h = Math.max(1, Math.round(r.height*dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width=w; canvas.height=h; }
    return true;
  }

  function paint(seconds) {
    // Breathing, local torsion and a phase-shifting wave alter the actual 3D
    // cross sections. A gentle camera response follows the pointer, not the card.
    const phase = .43*seconds;
    const bend = sin(phase*.78), pulse = sin(phase), twist = sin(phase*.65);
    const tilt = .83 + .105*bend + .18*pointerY;
    const roll = -.28 + .10*sin(phase*.52) + .20*pointerX;
    const ca = cos(tilt), sa = sin(tilt), cr = cos(roll), sr = sin(roll);
    for (const s of slices) {
      const t=s.t, radius=1.72+.09*cos(3*t-.4+.24*twist)+.085*pulse*sin(2*t+.4);
      const k=1+.12*sin(t+1.8)+.07*bend*cos(3*t);
      const axis=t*1.5+.6+.24*twist;
      const cb=cos(axis), sb=sin(axis);
      const wave=.52*sin(2*t-.9+.62*bend)+.17*sin(3*t+.1-.4*pulse)+.07*twist;
      const tube=.40*(1+.10*pulse);
      s.depth=radius*s.st*sa+wave*ca;
      let p=s.index*M*2;
      for (let j=0;j<M;j++) {
        const wr=.63*k*basis[j][0], h=tube*basis[j][1];
        const radial=wr*cb-h*sb, z=wr*sb+h*cb+wave;
        const x=(radius+radial)*s.ct, y=(radius+radial)*s.st*ca-z*sa;
        coords[p++]=298+(x*cr-y*sr)*115;
        coords[p++]=238+(x*sr+y*cr)*115;
      }
    }
    sorted.sort((a,b)=>a.depth-b.depth);
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    let sx=logicalWidth/W, sy=logicalHeight/H;
    if(mobile.matches) sx=sy=Math.min(sx,sy);
    const scaleX=canvas.width/logicalWidth, scaleY=canvas.height/logicalHeight;
    ctx.setTransform(sx*scaleX,0,0,sy*scaleY,(logicalWidth-W*sx)*scaleX*.5,(logicalHeight-H*sy)*scaleY*.5);
    ctx.fillStyle='rgba(168,197,200,.22)';ctx.fill(grid);
    ctx.save();ctx.translate(320,245);ctx.scale(296,217);
    const shade=ctx.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,'rgba(2,100,113,.3)');shade.addColorStop(1,'rgba(7,20,22,0)');
    ctx.fillStyle=shade;ctx.beginPath();ctx.arc(0,0,1,0,TAU);ctx.fill();ctx.restore();
    ctx.translate(41,39);ctx.scale(.86,.86);
    ctx.lineWidth=1.35;ctx.lineJoin='round';
    for(const s of sorted) {
      let p=s.index*M*2;
      ctx.beginPath();ctx.moveTo(coords[p++],coords[p++]);
      for(let j=1;j<M;j++)ctx.lineTo(coords[p++],coords[p++]);
      ctx.closePath();ctx.fillStyle=s.fill;ctx.fill();ctx.strokeStyle=s.stroke;ctx.stroke();
    }
  }

  const running = () => enabled && inView && !document.hidden && !paused && !motion.matches;
  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame=0;lastPaint=0;
  }
  function tick(now) {
    frame=0;
    if (!running()) { lastPaint=0; return; }
    // Cap actual drawing work at ~30 fps. If suspended, freeze the clock rather
    // than jumping to a new shape on resume.
    if (!lastPaint || now-lastPaint>=31) {
      const dt=lastPaint?Math.min((now-lastPaint)/1000,.08):0;
      lastPaint=now;elapsed+=dt;
      const smooth=1-exp(-dt*4.2);
      pointerX+=(aimX-pointerX)*smooth;pointerY+=(aimY-pointerY)*smooth;
      paint(elapsed);
    }
    frame=requestAnimationFrame(tick);
  }
  function update() {
    if(!running()) { stop();return; }
    if(!frame){lastPaint=0;frame=requestAnimationFrame(tick);}
  }
  function updateButton() {
    const action=paused?button.dataset.play:button.dataset.pause;
    button.dataset.state=paused?'paused':'playing';
    button.title=action;button.setAttribute('aria-label',action);
    button.querySelector('.field-toggle-text').textContent=paused?button.dataset.playShort:button.dataset.pauseShort;
  }
  function setMotion() {
    stop();
    enabled=!motion.matches;
    stage.classList.remove('field-live');
    canvas.hidden=true;button.hidden=true;
    if(enabled&&size()){
      paint(elapsed);
      stage.classList.add('field-live');
      canvas.hidden=false;button.hidden=false;updateButton();
    }
    update();
  }
  button.addEventListener('click',()=>{
    paused=!paused;updateButton();update();
  });
  stage.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||!running())return;
    const r=stage.getBoundingClientRect();
    aimX=Math.max(-1,Math.min(1,2*(event.clientX-r.left)/r.width-1));
    aimY=Math.max(-1,Math.min(1,2*(event.clientY-r.top)/r.height-1));
  },{passive:true});
  stage.addEventListener('pointerleave',()=>{aimX=aimY=0;},{passive:true});
  const observer=new IntersectionObserver(entries=>{
    inView=entries[0].isIntersecting;
    if(!inView)aimX=aimY=0;
    update();
  },{threshold:0});
  observer.observe(stage);
  const resize=new ResizeObserver(()=>{
    if(enabled&&size())paint(elapsed);
  });
  resize.observe(stage);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)aimX=aimY=0;
    update();
  });
  motion.addEventListener('change',setMotion);
  mobile.addEventListener('change',()=>{if(enabled&&size())paint(elapsed);});
  setMotion();
})();
