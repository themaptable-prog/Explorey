'use strict';
(() => {
  const { $,audio,clamp,loom,modules,orrery }=Explorey;
  const { layer,actions,cycle,stops }=loom;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const angle=(p,centre)=>Math.atan2(p.y-centre.y,p.x-centre.x);
  const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  const level=n=>clamp(Math.trunc(Number(n)||0),0,45);
  function mount({save,changed,project}) {
    const board=$('board');
    const ctx=board.getContext('2d');
    board.width=board.height=1440;
    ctx.setTransform(2.4,0,0,2.4,0,0);
    const moon=modules.get('moon');
    const clean=new AbortController();
    let first,transition,m;
    const pointers=new Map();

    function state(data) {
      const stage=level(data.stage);
      return {
        stage,caught:data.caught===1?1:-1,turn:clamp(Number(data.turn)||0),
        tints:[0,1].map(i=>clamp(Math.trunc(data.tints?.[i])||0,0,3)),
        misses:0,since:performance.now(),snap:-10000,solved:-10000,
        drag:null,shot:null,pulse:null
      };
    }
    function earlyChange(next) {
      if (first.layer()===3) {
        first.destroy();
        first=null;
        m=state({stage:6});
        m.snap=performance.now();
      }
      changed(next);
    }
    function cancel() {
      first?.cancel();
      pointers.clear();
      if (m) m.drag=null;
    }
    function place(data={}) {
      cancel();
      transition=null;
      const stage=level(data.stage);
      if (stage<6) {
        if (!first) first=moon.mount({save,changed:earlyChange,project});
        first.place(data);
        m=null;
        return;
      }
      first?.destroy();
      first=null;
      m=state(data);
    }
    function snapshot() {
      if (first) return first.snapshot();
      const {stage,caught,tints,turn}=m;
      return {stage,caught,tints:[...tints],turn};
    }
    function checkpoint(n) { return {stage:stops[n]}; }
    function transitionFromBoard(direction) {
      if (Explorey.calm) return;
      const from=document.createElement('canvas');
      from.width=from.height=board.width;
      from.getContext('2d').drawImage(board,0,0);
      return {from,direction,start:performance.now()};
    }
    function scrub(n) {
      if (first && n<3) return first.scrub(n);
      const previous=transitionFromBoard(n>(first?first.layer():layer(m.stage)) ? 1 : -1);
      place(checkpoint(n));
      transition=previous;
    }
    function flash(at,success=false) {
      m.pulse={at,time:performance.now(),success};
    }
    function finish(action) {
      const old=m.stage;
      if (old>=45) return;
      cancel();
      if (action.side && actions(m).length===2) m.caught=action.side;
      if (action.type==='tune') m.tints[action.side===1?1:0]=action.side===1?3:2;
      m.shot=null;
      m.misses=m.turn=0;
      m.since=m.snap=performance.now();
      m.stage++;
      if (m.stage===45) m.solved=m.since;
      flash(action.to || action.from,true);
      audio.play(action.sound);
      const newLayer=layer(old)!==layer(m.stage);
      if (newLayer) transition=transitionFromBoard(1);
      changed(newLayer);
    }
    function point(e) {
      const rect=board.getBoundingClientRect();
      return {x:(e.clientX-rect.left)*600/rect.width-300,y:(e.clientY-rect.top)*600/rect.height-300};
    }
    function wind(amount,a) {
      const last=m.turn;
      m.turn=clamp(last+amount/2.65);
      if (Math.floor(last*8)!==Math.floor(m.turn*8)) audio.play('tick');
      if (m.turn>=.98) finish(a);
    }
    function strike(a) {
      if (cycle(m,performance.now()).open) return finish(a);
      m.misses++;
      flash(a.from);
      audio.play('softTouch');
    }
    function tune(a,direction=1) {
      const i=a.side===1?1:0;
      m.tints[i]=(m.tints[i]+direction+4)%4;
      if (m.tints[i]===(i?3:2)) return finish(a);
      audio.play('click');
      flash(a.from,true);
      save();
    }
    function launch(a,assisted=false) {
      const start=performance.now();
      m.shot={start,action:a,success:assisted || cycle(m,start).open};
      audio.play('spring');
      cancel();
    }
    function down(e) {
      if (first || m.shot || m.stage===45 || e.button!==0) return;
      const p=point(e);
      board.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,p);
      if (pointers.size===2 && m.stage===10) {
        m.drag={action:actions(m)[0],pinch:distance(...pointers.values()),progress:0,start:p,p};
        return;
      }
      if (pointers.size!==1) return;
      const available=actions(m);
      const a=available.sort((a,b)=>distance(a.from,p)-distance(b.from,p))[0];
      const radius=a.type==='wind'?86:a.type==='aim'?81:53;
      const isMoon=a.from===loom.lever || a.from===loom.down;
      if (distance(a.from,p)>radius && !(isMoon && p.y>74 && Math.abs(p.x)<148)) {
        flash(p);
        return;
      }
      m.drag={action:a,p,start:p,progress:0,time:performance.now(),initialTurn:m.turn,direction:0};
    }
    function move(e) {
      if (first || !pointers.has(e.pointerId) || !m.drag) return;
      const drag=m.drag, a=drag.action;
      const p=point(e);
      pointers.set(e.pointerId,p);
      if (drag.pinch) {
        if (pointers.size===2) {
          drag.progress=clamp((drag.pinch-distance(...pointers.values()))/62);
          if (drag.progress>=.95) finish(a);
        }
        return;
      }
      if (e.pointerId!==pointers.keys().next().value) return;
      const last=drag.p;
      drag.p=p;
      if (a.type==='wind') {
        const d=delta(angle(p,a.from),angle(last,a.from));
        if (Math.min(distance(last,a.from),distance(p,a.from))<9 || Math.abs(d)>1.5) return;
        if (Math.abs(d)>.008 && !drag.direction) drag.direction=Math.sign(d);
        wind(d*drag.direction,a);
        return;
      }
      if (!a.to) return;
      const vx=a.to.x-a.from.x,vy=a.to.y-a.from.y;
      const length=Math.hypot(vx,vy);
      const dx=p.x-drag.start.x,dy=p.y-drag.start.y;
      drag.progress=clamp((dx*vx+dy*vy)/(length*length));
      if (a.type==='launch') return;
      if (a.type==='aim') {
        if (distance(p,a.from)>67 && Math.abs(delta(angle(p,a.from),angle(a.to,a.from)))<.23) finish(a);
        return;
      }
      if ((distance(p,a.to)<Math.min(40,.41*length) && Math.hypot(dx,dy)>15) ||
          (drag.progress>.78 && Math.abs(dx*vy-dy*vx)/length<54)) finish(a);
    }
    function release(e) {
      if (first || !pointers.has(e.pointerId)) return;
      if (e.type==='pointerup') move(e);
      // A move on release can complete the stage and clear the gesture.
      if (!pointers.has(e.pointerId)) return;
      const d=m.drag;
      cancel();
      if (!d && e.type==='pointerup') audio.play('softTouch');
      if (d && e.type==='pointerup') {
        const a=d.action;
        if (a.type==='launch' && d.progress>.56) launch(a);
        else if (a.type==='tune') tune(a,d.p.x<d.start.x-20?-1:1);
        else if (a.type==='strike') strike(a);
        else if (a.type==='hold' && performance.now()-d.time>=840) finish(a);
        else if (a.type!=='wind' || m.turn<=d.initialTurn) {
          flash(d.p);
          audio.play('softTouch');
        }
      }
      save();
    }
    const listeners={pointerdown:down,pointermove:move,pointerup:release,pointercancel:release,lostpointercapture:release};
    for (const [type,listener] of Object.entries(listeners)) {
      board.addEventListener(type,listener,{signal:clean.signal});
    }
    function key(k) {
      if (first) return first.key(k);
      if (m.shot || m.stage===45) return;
      const choices=actions(m);
      const a=choices.length===2 && k==='ArrowRight'?choices[1]:choices[0];
      if (a.type==='wind') { wind(.8,a);save(); }
      else if (a.type==='tune') tune(a,k==='ArrowLeft'?-1:1);
      else if (a.type==='launch') launch(a,true);
      else finish(a);
    }
    function draw(now) {
      if (first) first.draw(now);
      if (!first) {
        if (m.drag?.action.type==='hold') {
          m.drag.progress=clamp((now-m.drag.time)/840);
          if (m.drag.progress===1) finish(m.drag.action);
        }
        if (m.shot && (Explorey.calm || now-m.shot.start>590)) {
          if (m.shot.success) finish(m.shot.action);
          else {
            m.misses++;
            m.shot=null;
            audio.play('softTouch');
          }
        }
        Explorey.loomArt.draw(ctx,m,now);
      }
      if (transition && !Explorey.calm) {
        const p=clamp((now-transition.start)/300);
        ctx.save();
        ctx.globalAlpha=1-p;
        ctx.translate(300,300);
        const r=300-transition.direction*p*50;
        ctx.drawImage(transition.from,-r,-r,r*2,r*2);
        ctx.restore();
        if (p===1) transition=null;
      }
    }
    return {place,draw,key,snapshot,cancel,checkpoint,scrub,
      hint(index) {
        if(first) return first.hint(index);
        const a=actions(m)[0];
        return index ? a?.how : a?.clue;
      },
      layer:()=>first?first.layer():layer(m.stage),
      replayEnding() {
        if (m?.stage!==45) return;
        m.solved=performance.now();
        audio.play('heart');
      },
      destroy(){clean.abort();first?.destroy();}
    };
  }
  function preview(canvas) {
    const c=canvas.getContext('2d');
    const k=canvas.width/600;
    c.setTransform(k,0,0,k,300*k,300*k);
    orrery.plate(c);
    orrery.glow(c,0,0,207,'#f98392a0');
    c.rotate(-Math.PI/4);
    for (let i=0;i<8;i++) {
      c.rotate(Math.PI/4);
      orrery.path(c,'#ffdda1',3,0,-183,95,94,-135,85,0,-183);
      orrery.jewel(c,0,-182,13,true);
    }
    orrery.star(c,0,0,125,orrery.gilt(c,125));
    orrery.star(c,0,0,87,'#fff8e6');
  }
  modules.set('heart',{title:'The Starlit Loom',glyph:'loom',count:9,finishedStage:45,
    names:loom.names,endingDuration:5750,mount,preview});
})();
