'use strict';
(() => {
  const { $,audio,clamp,orrery } = Explorey;
  const { pivot,crown,catchPoint,arm } = orrery;
  const layerFor = stage => [0,1,1,2,2,2,3][stage];
  const checkpoints = [0,1,3,6];
  const hints = [
    ['The glint travels along a circle. Can you follow it?', 'Drag around the gold ring until it fills. You can lift and regrip, or use the left and right keys.'],
    ['The crescent has settled. Feel for the new jewel at its base.', 'Pull the crescent down until the little gold arm lifts.'],
    ['The free end of the brass arm wants to meet its twin.', 'Drag the shining end of the arm down into the dark socket on the right.'],
    ['A thread is waiting on the left spindle.', 'Drag the glowing star from the left end of the arm to the high central hook.'],
    ['The last hook is too far away. What moved the arm before?', 'Push the crescent upward to bring the distant hook back inside the ring.'],
    ['One span of silk remains.', 'Stretch the thread from the high star to the hook at the right end of the brass arm.']
  ];
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const angle = p => Math.atan2(p.y,p.x)*180/Math.PI;
  function state(stage=0) {
    return {
      stage,angle:stage ? -90 : -24,direction:1,progress:stage ? 1 : 0,
      lift:stage>=2 && stage<5 ? 1 : 0,swing:stage>=3 ? 1 : 0,
      thread:null,offset:{x:0,y:0},zoom:1,kick:0,double:false,
      touch:-5000,snap:-5000,solved:-5000
    };
  }
  function mount({save,changed,project}) {
    const board = $('board');
    const ctx=board.getContext('2d');
    board.width=board.height=1440;
    ctx.setTransform(2.4,0,0,2.4,0,0);
    let m=state(), drag, pinch, lastTap=0, tween;
    const fingers = new Map();
    const clean = new AbortController();
    function on(type,fn) { board.addEventListener(type,fn,{signal:clean.signal}); }
    function point(e) {
      const box=board.getBoundingClientRect();
      return {x:600*(e.clientX-box.left)/box.width-300,y:600*(e.clientY-box.top)/box.height-300};
    }
    function cancel() {
      drag=null;
      pinch=null;
      fingers.clear();
      m.thread=null;
      m.zoom=1;
      m.offset={x:0,y:0};
      m.lift=state(m.stage).lift;
      m.swing=state(m.stage).swing;
    }
    function place(data) {
      cancel();
      tween=null;
      const stage=clamp(Math.trunc(Number(data?.stage)||0),0,6);
      m=state(stage);
      if (!stage && data?.progress>0 && data.progress<1) {
        m.progress=data.progress;
        m.direction=data.direction===-1?-1:1;
        m.angle=turnAngle();
      }
    }
    function snapshot() {
      return {stage:m.stage,progress:m.progress,direction:m.direction};
    }
    function touch(kick=4) {
      const now=performance.now();
      m.double=now-lastTap<340;
      m.kick=m.double?12:kick;
      lastTap=m.touch=now;
      if (project?.kind==='heart') audio.play('softTouch');
      else audio.play(m.double?'chime':'glass');
    }
    function advance() {
      if (tween || m.stage===6) return;
      const old=m.stage;
      const target=state(old+1);
      const angleEnd=old ? m.angle : m.direction>0 ? 270 : -450;
      const from={angle:m.angle,lift:m.lift,swing:m.swing,progress:m.progress};
      const start=performance.now();
      const duration=Explorey.calm ? 0 : (old===0?460:245);
      cancel();
      audio.play(['chime','latch','click','latch','latch',project?.kind==='heart'?'focus':'bind'][old]);
      m.snap=start;
      tween=now=>{
        const p=duration ? clamp((now-start)/duration) : 1;
        const s=1-Math.pow(1-p,3);
        m.angle=from.angle+(angleEnd-from.angle)*s;
        m.progress=from.progress+(1-from.progress)*s;
        m.swing=from.swing+(target.swing-from.swing)*s;
        m.lift=from.lift+(target.lift-from.lift)*s;
        if (p<1) return;
        tween=null;
        m=target;
        m.snap=now;
        if (m.stage===6) m.solved=Explorey.calm ? -5000 : now;
        changed(layerFor(old)!==layerFor(m.stage));
      };
    }
    function turnAngle() {
      return -24+m.direction*m.progress*(m.direction===1?294:426);
    }
    function wind(delta) {
      if (!delta || tween) return;
      if (m.progress===0) m.direction=Math.sign(delta);
      const before=m.progress;
      const needed=m.direction===1 ? 294 : 426;
      m.progress=clamp(before+delta*m.direction/needed);
      m.angle=turnAngle();
      if (Math.floor(before*18)!==Math.floor(m.progress*18)) audio.play('tick');
      if (m.progress>=.962) advance();
    }
    function down(e) {
      if (tween || e.button!==0) return;
      const start=point(e);
      board.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId,start);
      if (fingers.size>=2) {
        pinch=Math.max(1,dist(...fingers.values()));
        drag=null;
        m.thread=null;
        return;
      }
      let mode='touch';
      if (m.stage===0) mode='turn';
      if ((m.stage===1 || m.stage===4) && start.y>5) mode='pull';
      if (m.stage===2 && (dist(start,arm(0))<63 || (start.x>0 && start.y<0))) mode='swing';
      if (m.stage===3 && dist(start,pivot)<68) mode='silk';
      if (m.stage===5 && dist(start,crown)<68) mode='silk';
      drag={mode,start,last:start,time:performance.now(),moved:false};
    }
    function move(e) {
      if (tween || !fingers.has(e.pointerId)) return;
      const p=point(e);
      fingers.set(e.pointerId,p);
      if (pinch) {
        if (fingers.size>=2) m.zoom=clamp(dist(...fingers.values())/pinch,.78,1.22);
        return;
      }
      if (!drag) return;
      const {start,last,mode}=drag;
      const dx=p.x-start.x,dy=p.y-start.y;
      if (dist(start,p)>6) drag.moved=true;
      if (mode==='turn') {
        const delta=(angle(p)-angle(last)+540)%360-180;
        if (Math.hypot(last.x,last.y)>45 && Math.hypot(p.x,p.y)>45 && Math.abs(delta)<85) wind(delta);
        const radial=Math.hypot(p.x,p.y)-Math.hypot(start.x,start.y);
        m.offset={x:clamp(radial*.15,-15,15)*Math.cos(angle(p)*Math.PI/180),
                  y:clamp(radial*.15,-15,15)*Math.sin(angle(p)*Math.PI/180)};
      }
      if (mode==='pull') {
        m.lift=clamp((m.stage===1?0:1)+dy/69);
        if (m.stage===1 ? m.lift>.84 : m.lift<.16) advance();
      }
      if (mode==='swing') {
        m.swing=clamp(1+Math.atan2(p.y-pivot.y,p.x-pivot.x)/.61);
        if (dist(p,catchPoint)<49 || (m.swing>.92 && p.x>58)) advance();
      }
      if (mode==='silk') {
        m.thread=p;
        if (dist(p,m.stage===3?crown:catchPoint)<49) advance();
      }
      if (drag) drag.last=p;
    }
    function up(e) {
      if (!fingers.has(e.pointerId)) return;
      if (drag && e.type==='pointerup') move(e);
      fingers.delete(e.pointerId);
      if (fingers.size || tween) return;
      if (drag && e.type==='pointerup') {
        const speed=dist(drag.start,drag.last)/Math.max(1,performance.now()-drag.time);
        if (!drag.moved || speed>1 || drag.mode!=='turn') touch(speed>1?19:5);
      }
      cancel();
      save();
    }
    on('pointerdown',down);
    on('pointermove',move);
    on('pointerup',up);
    on('pointercancel',up);
    on('lostpointercapture',up);
    let wheelAt=-Infinity;
    on('wheel',e=>{
      e.preventDefault();
      const now=performance.now();
      if (tween || now-wheelAt<160) return;
      wheelAt=now;
      touch(e.deltaY>0?-7:7);
    });
    function key(k) {
      if (tween || m.stage===6) return;
      if (m.stage===0) {
        wind(k==='ArrowLeft' ? -27 : k==='ArrowRight' ? 27 : m.direction*27);
        save();
      } else advance();
    }
    return {
      place,snapshot,cancel,key,
      scrub(n) {
        const from=m;
        const start=performance.now();
        place({stage:checkpoints[n]});
        if (Explorey.calm) return;
        const target={...m};
        tween=now=>{
          const p=clamp((now-start)/290);
          for(const prop of ['progress','angle','swing','lift']) {
            m[prop]=from[prop]*(1-p)+target[prop]*p;
          }
          if(p>=1) tween=null;
        };
      },
      hint:index=>hints[m.stage]?.[index],
      checkpoint:n=>({stage:checkpoints[n]}),
      layer:()=>layerFor(m.stage),
      draw(now) {
        if (tween) tween(now);
        orrery.draw(ctx,m,now);
      },
      destroy(){clean.abort();}
    };
  }
  function preview(canvas) {
    const c=canvas.getContext('2d');
    const scale=canvas.width/600;
    c.setTransform(scale,0,0,scale,0,0);
    orrery.draw(c,state(),0);
  }
  Explorey.modules.set('moon',{mount,count:3,title:'The Glass Moon',glyph:'moon',finishedStage:6,preview});
})();
