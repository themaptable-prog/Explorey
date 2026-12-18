'use strict';
Explorey.sky = (() => {
  const { $,surface } = Explorey;
  const canvas = $('sky');
  const stars = Array.from({length:240},()=>({
    x:Math.random(), y:Math.random()*.56, radius:.35+Math.random()**3*1.35,
    phase:Math.random()*6.28
  }));
  const flies = Array.from({length:66},()=>({
    x:Math.random(), y:.36+Math.random()*.62, phase:Math.random()*6.28
  }));
  let width,height,ctx,last;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ctx = surface(canvas,width,height);
    last = null;
    draw(0);
  }
  function draw(ms) {
    if (last !== null && (Explorey.calm || ms-last < 33)) return;
    last = ms;
    const time = ms/1000;
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle='#fff0cd';
    for (const s of stars) {
      if (width < 660 && s.phase > 3) continue;
      const x=s.x*width, y=s.y*height, r=s.radius;
      ctx.globalAlpha=.55+.4*Math.sin(time*(.5+s.phase*.12)+s.phase*10);
      ctx.beginPath();
      ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fill();
      if (r>1.52) {
        ctx.fillRect(x-.45,y-r*3,.9,r*6);
        ctx.fillRect(x-r*2,y-.45,r*4,.9);
      }
    }
    ctx.fillStyle='#ffdda1';
    for (const f of flies) {
      const beat=Math.sin(f.phase*6+time*.94);
      const x=f.x*width+Math.cos(time*.33+f.phase)*23;
      const y=f.y*height+Math.sin(time*.53+f.phase*3)*14;
      const radius=1.3+.75*beat;
      ctx.globalAlpha=.52+.43*beat;
      const halo=ctx.createRadialGradient(x,y,0,x,y,radius*7);
      halo.addColorStop(0,'#fff9c8');
      halo.addColorStop(.15,'#ffdf89');
      halo.addColorStop(.28,'#ffb44488');
      halo.addColorStop(1,'#ff922000');
      ctx.fillStyle=halo;
      ctx.fillRect(x-radius*7,y-radius*7,radius*14,radius*14);
    }
    ctx.fillStyle='#ffc59d';
    for (let i=0; i<34; i++) {
      const a=Math.sin(time*1.3+i*11);
      ctx.globalAlpha=.08+.07*a;
      ctx.fillRect(width*(.5+.106*Math.sin(i*41))+a*6,height*(.715+i*.0032),18+a*16,.85);
    }
    ctx.globalAlpha=1;
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  return {draw,resize};
})();
