'use strict';
Explorey.loomArt=(()=>{
  const {orrery,clamp,loom}=Explorey;
  const {plate,moon,path,glow,jewel,bead,arc,star,gilt,burst}=orrery;
  const {left,right,crown,pool,seal,focus,actions,cycle,locked,lens,anchorage,link,sidePin,sockets}=loom;
  const tau=Math.PI*2;
  const mix=(a,b,u)=>a+(b-a)*u;
  const between=(a,b,u)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)});
  const smooth=v=>{const u=clamp(v);return u*u*(3-2*u);};
  const at=(c,p)=>c.translate(p.x,p.y);
  const sides=[-1,1];
  const tints=['#916ce4','#64dbc9','#ff4678','#ffb038'];
  const ruby=new Image();
  ruby.src='art/ruby.webp';

  function beam(c,a,b,color,power=1) {
    c.save();
    c.globalCompositeOperation='lighter';
    for (const [w,alpha] of [[24,.08],[10,.21],[4,.48],[1.65,.84]]) {
      c.globalAlpha=alpha*power;
      path(c,color,w,a.x,a.y,b.x,b.y);
    }
    c.restore();
  }
  function cutGlass(c,p,r,color,mark=-1) {
    c.save();
    at(c,p);
    const gold=gilt(c,r);
    bead(c,0,0,r+2,'#48233a');
    bead(c,0,0,r,gold);
    const gradient=c.createRadialGradient(-r*.25,-r*.31,0,0,0,r);
    gradient.addColorStop(0,'#fff4da');
    gradient.addColorStop(.27,color);
    gradient.addColorStop(.78,color);
    gradient.addColorStop(1,'#220b36');
    bead(c,0,0,r*.85,gradient);
    for(let i=0;i<12;i++) {
      c.rotate(tau/12);
      c.beginPath();
      c.moveTo(0,-r*.82);
      c.lineTo(r*.39,-r*.7);
      c.lineTo(0,-r*.44);
      c.closePath();
      c.fillStyle=i%2===0?'#fff7e045':'#31154f4a';
      c.fill();
    }
    arc(c,r*.68,'#ffffffcc',1.8,3.68,4.48);
    if (mark===-1) star(c,0,0,r*.52);
    else {
      c.scale(r/24,r/24);
      if(mark===0) arc(c,9,'#32143e',3.6);
      if(mark===1) path(c,'#32143e',3.3,0,10,0,-10,-8,3,8,3,0,-10);
      if(mark===2) path(c,'#32143e',3.3,0,-11,8,0,0,11,-8,0,0,-11);
      if(mark===3) {path(c,'#32143e',3.5,-10,0,10,0);path(c,'#32143e',3.5,0,-10,0,10);}
    }
    c.restore();
  }
  function gear(c,p,r,angle,lit=false) {
    c.save();
    at(c,p);
    c.rotate(angle);
    const gold=gilt(c,r);
    bead(c,0,0,r*.85,'#301d3d');
    for(let i=0;i<16;i++) {
      c.rotate(tau/16);
      c.fillStyle=gold;
      c.fillRect(-r*.078,-r,r*.156,r*.21);
      if(i%2===0) path(c,gold,r*.1,0,-r*.79,0,-r*.22);
    }
    arc(c,r*.78,gold,r*.13);
    arc(c,r*.65,'#fdda9b',1.1);
    jewel(c,0,0,r*.4,lit);
    bead(c,0,-r*.78,r*.07,'#fffbe2');
    c.restore();
  }
  function chain(c,a,b,sag=0) {
    const n=Math.max(3,Math.round(Math.hypot(a.x-b.x,a.y-b.y)/8));
    for(let i=0;i<=n;i++) {
      const u=i/n;
      const p=between(a,b,u);
      c.beginPath();
      c.ellipse(p.x,p.y+4*sag*u*(1-u),6.1,i%2===0?3.2:1.85,
        Math.atan2(b.y-a.y+4*sag*(1-2*u),b.x-a.x),0,tau);
      c.strokeStyle=i%2===0?'#ffe2a1':'#dc945b';
      c.lineWidth=2.2;
      c.stroke();
    }
  }
  function trace(c,from,to,u,weight=2) {
    path(c,'#85452e',weight+1,from.x,from.y,to.x,to.y);
    path(c,'#ffe4a3',weight,from.x,from.y,to.x,to.y);
    const p=between(from,to,u%1);
    glow(c,p.x,p.y,16,'#fff9a7a8');
    star(c,p.x,p.y,4);
  }
  function crescent(c,offset,alpha=1,scale=1) {
    if (!moon.naturalWidth) return;
    c.save();
    c.globalAlpha*=alpha;
    c.translate(0,offset);
    c.scale(scale,scale);
    c.rotate(-Math.PI/2);
    c.drawImage(moon,-163,-162,308,329);
    c.restore();
  }
  function lamp(c,m,t) {
    const s=m.stage,d=m.drag;
    const source=s===28?crown:pool;
    const target=s<=6 ? {x:-156,y:80} : s<=8 ? left : s===9 ? right : s===10 ? crown : left;
    const end=d?.action.type==='aim'?d.p:target;
    if(s>=7 && s<11) beam(c,left,crown,'#ffe597',.55);
    if(s>=9 && s<11) beam(c,right,crown,'#ffe597',.55);
    if(s===10) {
      c.save();
      at(c,focus);
      arc(c,31,'#ffd294',1.6);
      arc(c,39,'#fff3da88',1);
      c.restore();
    }
    const origin=s===10?between(pool,focus,d?.progress||0):source;
    beam(c,origin,end,'#ffbf62');
    glow(c,origin.x,origin.y,75,'#ffac44b0');
    cutGlass(c,origin,26,'#fda42f');
    star(c,origin.x,origin.y,18+Math.sin(t*3)*2);
    if(s===28) {
      sides.forEach(i=>beam(c,lens(i),pool,tints[i<0?2:3],.6));
      jewel(c,pool.x,pool.y,19,true);
    }
  }
  function water(c,p,level,t) {
    c.save();
    at(c,p);
    bead(c,0,0,29,'#241946eb');
    arc(c,29,gilt(c,30),3);
    c.beginPath();
    c.arc(0,0,26,0,tau);
    c.clip();
    const y=26-level*54;
    c.beginPath();
    c.moveTo(-28,32);
    for (let x=-28;x<=28;x++) c.lineTo(x,y+2*Math.sin(x*.18+t*3));
    c.lineTo(28,32);
    c.fillStyle='#36a9e7';
    c.fill();
    c.strokeStyle='#9ffffc';
    c.lineWidth=2.5;
    c.stroke();
    if(level>.15) {
      for(let i=0;i<8;i++) {
        const v=(i*.23+t*.46)%1;
        bead(c,17*Math.sin(i*8+t),mix(21,y,v),1.4,'#e2ffffbf');
      }
    }
    arc(c,22,'#ebffff',2,3.5,4.49);
    star(c,0,0,9);
    c.restore();
  }
  function stream(c,a,b,t) {
    path(c,'#63ddff94',5,a.x,a.y,b.x,b.y);
    for (let i=0;i<18;i++) {
      const v=(t*.82+i/18)%1;
      const p=between(a,b,v);
      bead(c,p.x+Math.sin(13*v+t)*2,p.y,1.45+Math.sin(i*33)*.8,'#dffeff');
    }
  }
  function sluice(c,m,t,end) {
    const s=m.stage;
    const fulcrum=between(left,end,.5);
    if (s>11 && s<16) {
      stream(c,crown,fulcrum,t);
      if (end.y!==left.y) stream(c,fulcrum,end.y>left.y?end:left,t);
    }
    const held=m.drag?.action.type==='hold'?m.drag.progress:0;
    water(c,left,s>15?1:s===15?held:0,t);
    water(c,end,s>13?1:s===13?held:0,t);
    if(s===16) {
      for(const p of [left,end]) beam(c,p,pool,'#54def3',.8);
      cutGlass(c,pool,18,'#8fe2fa');
    }
  }
  function launcher(c,m,t,now) {
    const s=m.stage;
    const target=s===19?1:-1;
    const firing=s===19||s===21;
    const gate=cycle(m,now);
    path(c,'#dfa35f',2,-145,35,145,35);
    for(const side of sides) {
      const engaged=side===1?s>19:s>21;
      const pos={x:side*144,y:36};
      gear(c,pos,33,engaged?t*side:0,engaged);
      if (side===target && firing) {
        const openness=m.shot?Number(m.shot.success):gate.aperture;
        const lit=m.shot?m.shot.success:gate.open;
        const gap=1+openness*29;
        const x=side*99;
        glow(c,x,36,48,lit?'#ffc353ad':'#8e85ff70');
        for(const dir of sides) {
          const y=36+dir*gap;
          path(c,'#442741',12,x,36+dir*47,x,y);
          path(c,lit?'#ffe99a':'#bda8dd',7,x,36+dir*47,x,y);
          jewel(c,x,y,8,lit);
        }
        if (lit) star(c,x,36,9);
      }
    }
    if(s===22) {
      gear(c,pool,40,m.turn*tau,true);
      return;
    }
    const pull=m.drag?.action.type==='launch' ? m.drag.progress : 0;
    let x=-90*target*pull;
    let y=36;
    if (m.shot) {
      const p=clamp((now-m.shot.start)/590);
      x=target*(m.shot.success ? mix(-90,144,1-(1-p)**2) : (p<.52?mix(-90,93,p/.52):93*(1-p)/.48));
      y-=Math.sin(p*Math.PI)*(m.shot.success?5:21);
    } else {
      for(const i of sides) path(c,'#ffe7af',2,0,36+31*i,x,y);
    }
    cutGlass(c,{x,y},19,'#fcba49');
    if(firing) star(c,x,y,22);
  }
  function coloured(c,m,t) {
    for(const i of sides) {
      const moved=locked(m,23,i);
      const dial=lens(i);
      const match=i<0?2:3;
      const aligned=locked(m,25,i);
      const frequency=aligned?match:m.tints[i===1?1:0];
      const gesture=m.drag?.action.side===i ? m.drag.progress:0;
      const p=between(sidePin(i),dial,moved?1:gesture);
      if(!moved) jewel(c,dial.x,dial.y,23);
      if(m.stage<28) {
        const sample={x:dial.x,y:-112};
        cutGlass(c,sample,17,tints[match],match);
        if(aligned) beam(c,sample,dial,tints[match],.75);
      }
      if(aligned && m.stage>=27) beam(c,dial,pool,tints[match]);
      cutGlass(c,p,30,tints[frequency],frequency);
    }
    if (m.stage===28) lamp(c,m,t);
  }
  function scarf(c,m,t,now) {
    const s=m.stage;
    const {open,aperture}=cycle(m,now);
    const y=s===32?-115:s>32?-56-85*aperture:-115;
    const energy=s>31?1:s===31?(m.drag?.progress||0):0;
    if(s<32) {
      for(const i of sides) {
        const fixed=locked(m,29,i);
        const k=fixed?1:m.drag?.action.side===i?m.drag.progress:0;
        const p=between(sidePin(i),anchorage(i),k);
        trace(c,sidePin(i),p,t*.6);
        jewel(c,p.x,p.y,12,fixed);
      }
      if(s===31) {
        for(let j=0;j<5;j++) {
          const h=100-60*energy;
          const b=33+(j%2)*11;
          path(c,j%2?'#dc9151':'#ffdd92',8,-b,123-j*h/5,b,123-j*h/5);
        }
        cutGlass(c,{x:0,y:36+77*energy},21,'#8ee7d9');
      }
    }
    if(s>31) {
      for (let i=0;i<12;i++) {
        const u=(t*.54+i*.231)%1;
        const x=103*Math.sin(i*7+u);
        const h=138-u*296;
        c.beginPath();
        c.moveTo(x,h);
        c.quadraticCurveTo(x+29,h-37,x-8,h-60);
        c.strokeStyle='rgba(193,245,255,'+(.35*Math.sin(Math.PI*u))+')';
        c.lineWidth=1.7;
        c.stroke();
      }
    }
    if(s>32) {
      glow(c,0,-42,115,'#fe578a9a');
      cutGlass(c,seal,67,'#cea2e8');
      for(let j=0;j<=s-33;j++) {
        const pos=sockets[j];
        path(c,'#632952',3,0,-46,pos.x*.46,-60+12*j,pos.x,pos.y,pos.x*1.3,pos.y+10);
        path(c,'#fffce0',1.4,0,-46,pos.x*.46,-60+12*j,pos.x,pos.y);
        if(j===s-33) jewel(c,pos.x,pos.y,15,open);
      }
    }
    if(s>=31) {
      c.beginPath();
      c.moveTo(-199,-115);
      const mid=y+(s===32?(m.drag?.progress||0)*60:0);
      c.quadraticCurveTo(0,mid*2+115,199,-115);
      c.strokeStyle='#ffedba';
      c.lineWidth=3;
      c.stroke();
      jewel(c,0,mid,10,true);
      if(s>32 && !open) {
        c.fillStyle='#291f56cc';
        c.beginPath();
        c.ellipse(0,-46,70,70,0,0,tau);
        c.fill();
        arcAt(c,seal,68,'#b5b0d5',2);
      }
    }
  }
  function arcAt(c,p,r,color,w) {
    c.save();
    at(c,p);
    arc(c,r,color,w);
    c.restore();
  }
  function brass(c,end) {
    const gold=gilt(c,155);
    path(c,'#43213c',14,left.x,left.y,end.x,end.y);
    path(c,gold,10,left.x,left.y,end.x,end.y);
    path(c,'#73343a',3,left.x,left.y,end.x,end.y);
    for(let i=1;i<11;i++) {
      const p=between(left,end,i/11);
      bead(c,p.x,p.y,1.55,'#ffeab2');
    }
    for(const p of [left,end]) jewel(c,p.x,p.y,17,true);
  }
  function silverWing(c,i,angle,progress) {
    c.save();
    c.scale(i,1);
    c.translate(111-progress*17,14-progress*40);
    c.rotate(angle);
    const shine=c.createLinearGradient(-60,0,96,0);
    shine.addColorStop(0,'#fff0bf');
    shine.addColorStop(.28,'#ffad88');
    shine.addColorStop(.51,'#e5406b');
    shine.addColorStop(.67,'#a3093e');
    shine.addColorStop(.77,'#f67290');
    shine.addColorStop(.9,'#ffe8b9');
    shine.addColorStop(1,'#983151');
    c.beginPath();
    c.moveTo(-27,-95);
    c.bezierCurveTo(91,-76,99,34,-50,109);
    c.bezierCurveTo(35,14,35,-32,-27,-95);
    c.fillStyle=shine;c.fill();
    c.lineWidth=2.8;c.strokeStyle='#ffe4a5';c.stroke();
    c.clip();
    if (ruby.naturalWidth) {
      c.globalAlpha*=.72;
      c.drawImage(ruby,-57,-108,254,249);
      c.globalAlpha/=.72;
    }
    c.beginPath();
    c.moveTo(-27,-95);
    c.bezierCurveTo(58,-72,77,20,-50,109);
    c.strokeStyle='#ffeba4';
    c.lineWidth=1.7;
    c.stroke();
    for (let j=0;j<5;j++) star(c,37-j*j*1.7,-49+j*27,4.1);
    c.restore();
  }
  function binding(c,m,t,end,offset) {
    const s=m.stage;
    for(const i of sides) {
      const pin=i===1?end:left;
      const hooking=m.drag?.action.side===i ? m.drag.progress:0;
      const k=locked(m,36,i)?1:hooking;
      const hook=between(link(i),pin,k);
      const tension=locked(m,38,i)?1:m.drag?.action.side===i?m.turn:0;
      silverWing(c,i,mix(-1.23,.51,tension),tension);
      chain(c,crown,hook,s>40?0:36);
      if(s<38) jewel(c,hook.x,hook.y,14,true);
      else gear(c,pin,32,tension*4,true);
    }
    if(s>=42) {
      const p=between(pool,{x:0,y:153+offset},s>42?1:m.drag?.progress||0);
      trace(c,pool,p,.6*t);
      cutGlass(c,p,18,'#ff5274');
    }
  }
  function cue(c,m,now,t) {
    const a=actions(m);
    for(const action of a) {
      if(m.drag && m.drag.action.side!==action.side) continue;
      const {from,to,type}=action;
      if (type==='strike' && !cycle(m,now).open) continue;
      const pulse=(1+Math.sin(3.4*t))*.5;
      const r=type==='wind'?46:32;
      if (!m.drag) {
        glow(c,from.x,from.y,52+pulse*8,'#fff6b84a');
        arcAt(c,from,r+pulse*4,'rgba(255,243,183,'+(.38+pulse*.5)+')',1.85);
      }
      if(type==='wind' || type==='hold') {
        c.save();at(c,from);
        const p=type==='wind'?m.turn:m.drag?.progress||0;
        c.rotate(-Math.PI/2);
        if(p>0) arc(c,r,'#fffed3',4,0,p*tau);
        c.rotate(p?p*tau:t*1.75);
        star(c,r,0,8);
        c.restore();
      }
      if(!to) continue;
      if(type!=='launch') arcAt(c,to,21,'#ffedb891',1.4);
      if(Explorey.calm || m.drag) continue;
      const u=t*.49%1;
      const p=between(from,to,u);
      c.save();
      c.globalAlpha=Math.sin(u*Math.PI);
      glow(c,p.x,p.y,21,'#fff8aec2');
      star(c,p.x,p.y,7);
      c.restore();
    }
  }
  function device(c,m,t,now) {
    const s=m.stage;
    const progress=m.drag?.progress||0;
    const lowered=(s>=8&&s<=16)||(s>=21&&s<=27)||(s>=42&&s<=44);
    let offset=lowered?56:0;
    if([7,20,41].includes(s)) offset=progress*56;
    if([16,27,44].includes(s)) offset=(1-progress)*56;
    const end={...right};
    if(s===12) end.y=mix(right.y,loom.low.y,progress);
    if(s===13) end.y=loom.low.y;
    if(s===14) end.y=mix(loom.low.y,loom.high.y,progress);
    if(s>=15 && s<=18) end.y=mix(loom.high.y,right.y,s===18?progress:0);
    if(s>=43) Object.assign(end,between(right,crown,s>43?1:progress));
    crescent(c,offset,.85);
    trace(c,left,crown,t*.4);
    trace(c,crown,end,t*.4);
    brass(c,end);
    if(s>=11 && s!==28) gear(c,crown,32,s>=22?t*.52+m.turn*3:m.turn*4,s===11||s===17||s===40);
    else jewel(c,crown.x,crown.y,18,true);
    if(s<11) lamp(c,m,t);
    else if(s<17) sluice(c,m,t,end);
    else if(s<23) launcher(c,m,t,now);
    else if(s<29) coloured(c,m,t);
    else if(s<36) scarf(c,m,t,now);
    else binding(c,m,t,end,offset);
    if (s<42 || s===44) jewel(c,0,153+offset,16,true);
    if(!m.shot) cue(c,m,now,t);
    if(m.pulse && now-m.pulse.time<580 && !Explorey.calm) {
      const p=clamp((now-m.pulse.time)/580);
      c.save();
      c.globalAlpha=1-p;
      arcAt(c,m.pulse.at,p*66+8,m.pulse.success?'#fff3ae':'#ccacff',2);
      c.restore();
    }
    burst(c,now-m.snap,670,s===36?78:24);
  }

  // The final turn releases the two metal crescents. Each carries half the gem.
  function finale(c,elapsed,t) {
    const rise=smooth(elapsed/1500);
    const swing=smooth((elapsed-840)/1960);
    const joining=smooth((elapsed-2310)/960);
    const frame=smooth((elapsed-2720)/1680);
    const shine=smooth((elapsed-3780)/1200);
    const gold=gilt(c,235);
    const pulse=Explorey.calm ? 0 : .5+.5*Math.sin(t*2.2);
    const flare=Math.sin(Math.PI*smooth((elapsed-2650)/1400));
    glow(c,0,-25,273,'rgba(255,66,112,'+(.22+.47*joining+.1*pulse)+')');
    c.save();
    c.rotate(-tau*rise);
    gear(c,crown,32,0,true);
    c.restore();
    crescent(c,30+frame*35,.74,1-frame*.07);
    for (const sign of sides) {
      const hinge=between(sidePin(sign),{x:188*sign,y:-75},rise);
      const pin=between(crown,{x:0,y:-209},rise);
      chain(c,pin,hinge,25*(1-rise));
      gear(c,hinge,30-17*rise,sign*rise*6,true);
      const foot=between({x:0,y:160},{x:0,y:210},rise);
      trace(c,hinge,foot,t*.8);
      c.save();
      c.globalAlpha=1-joining;
      silverWing(c,sign,.51-swing*.62,1);
      c.restore();
    }
    if(ruby.naturalWidth) {
      const size=350+4*shine*pulse;
      for(const i of sides) {
        c.save();
        c.translate(i*(151*(1-swing)+17*(1-joining)),-12+(1-swing)*(i>0?-72:63));
        c.rotate(i*(1-swing)*1.3);
        const depth=.05+.95*swing;
        c.scale(depth,depth);
        c.globalAlpha=rise;
        const half=size/2;
        const pixels=ruby.naturalWidth/2;
        c.drawImage(ruby,i>0?pixels:0,0,pixels,ruby.naturalHeight,i>0?-.3:-half,-half,half+.3,size);
        c.restore();
      }
    }
    if(frame>0) {
      c.save();
      c.globalAlpha=frame;
      for(const i of sides) {
        c.save();
        c.scale(i,1);
        arc(c,240,gold,4,-Math.PI/2,-Math.PI/2+Math.PI*frame);
        for(let n=0;n<15*frame;n++) {
          const a=Math.PI*(n+.5)/15;
          c.save();
          c.rotate(a);
          const r=218+6*Math.sin(n*2.5);
          c.beginPath();c.ellipse(0,-r,14,4.5,-.42,0,tau);
          c.strokeStyle='#ffdf99';c.lineWidth=1.2;c.stroke();
          star(c,15,-r-2,4);
          c.restore();
        }
        c.restore();
      }
      for(let n=0;n<8;n++) {
        c.rotate(tau/8);
        cutGlass(c,{x:0,y:-232},12,n%2===0?'#fb4566':'#49ddf0');
      }
      c.restore();
    }
    if (joining>0) {
      glow(c,0,-49,71+flare*106,'rgba(255,235,157,'+(.32+flare*.58)+')');
      star(c,0,-49,13+pulse*7+flare*62,'#fffee4',1.3);
    }
    burst(c,elapsed-2580,2400,90);
    burst(c,elapsed-3510,2100,52);
    if(shine>0) for(let i=0;i<26;i++) {
      const a=i*2.4+t*.035;
      const r=198+38*Math.sin(i*4);
      star(c,r*Math.cos(a),r*Math.sin(a),2.8+2.4*Math.sin(t*1.6+i));
    }
  }
  function draw(c,m,now) {
    const t=Explorey.calm ? 0:now/1000;
    c.clearRect(0,0,600,600);
    c.save();
    c.translate(300,300);
    c.lineCap='round';
    c.lineJoin='round';
    plate(c);
    bead(c,0,0,201,'#17112c72');
    if (m.stage===45) finale(c,Explorey.calm?10000:now-m.solved,t);
    else device(c,m,t,now);
    c.restore();
  }
  return {draw};
})();
