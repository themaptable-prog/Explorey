'use strict';
// All drawing and interaction geometry uses the same 600-unit dial.
Explorey.orrery = (() => {
  const {clamp} = Explorey;
  const moon = new Image();
  moon.src = 'art/crescent.webp';
  const tau = Math.PI*2;
  const pivot = {x:-143,y:-46};
  const crown = {x:0,y:-171};
  const catchPoint = {x:143,y:-46};
  function arm(swing) {
    const angle = (swing-1)*.61;
    return {x:pivot.x+286*Math.cos(angle),y:pivot.y+286*Math.sin(angle)};
  }
  function eye(lift) {
    return {x:143+lift*95,y:-46-lift*73};
  }
  function bead(c,x,y,r,color) {
    c.beginPath();
    c.arc(x,y,r,0,tau);
    c.fillStyle=color;
    c.fill();
  }
  function glow(c,x,y,r,color) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,'rgba(255,171,75,0)');
    bead(c,x,y,r,g);
  }
  function arc(c,r,color,w=1,start=0,end=tau) {
    c.beginPath();
    c.arc(0,0,r,start,end);
    c.lineWidth=w;
    c.strokeStyle=color;
    c.stroke();
  }
  function path(c,color,w,...points) {
    c.beginPath();
    c.moveTo(points[0],points[1]);
    for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    c.lineWidth=w;
    c.strokeStyle=color;
    c.stroke();
  }
  function gilt(c,size) {
    const g = c.createLinearGradient(-size,-size,size,size);
    ['#bc794a','#fff3b9','#e69954','#ffeeaa','#bc7135','#fff5c0','#dc9047'].forEach((color,i)=>g.addColorStop(i/6,color));
    return g;
  }
  function star(c,x,y,r,color='#fff4c4',stretch=1.18) {
    c.save();
    c.translate(x,y);
    c.scale(r,r*stretch);
    c.fillStyle=color;
    c.beginPath();
    c.moveTo(0,-1);
    c.quadraticCurveTo(.085,-.085,1,0);
    c.quadraticCurveTo(.085,.085,0,1);
    c.quadraticCurveTo(-.085,.085,-1,0);
    c.quadraticCurveTo(-.085,-.085,0,-1);
    c.fill();
    c.restore();
  }
  function jewel(c,x,y,r,lit=false) {
    c.save();
    c.translate(x,y);
    const gold=gilt(c,r);
    if (lit) glow(c,0,0,r*3,'#ffc46bc9');
    bead(c,0,0,r+1.6,'#4c2831');
    bead(c,0,0,r,gold);
    bead(c,0,0,r*.7,lit?'#eda954':'#372340');
    arc(c,r*.58,'#f7c876',1);
    star(c,0,0,r*.62,lit?'#fffde2':'#fbd584');
    c.restore();
  }
  function dial(c) {
    const gold=gilt(c,229);
    const shade=c.createRadialGradient(0,0,60,0,0,233);
    shade.addColorStop(0,'#18143121');
    shade.addColorStop(.88,'#26194240');
    shade.addColorStop(1,'#21162d9e');
    bead(c,0,0,231,shade);
    arc(c,239,'#f1c78299',1);
    arc(c,230,'#5a3542',4);
    arc(c,230,gold,2.35);
    arc(c,211,'#ffe1a780',1.05);
    arc(c,203,'#edbd8390',.8);
    c.save();
    for (let i=0;i<144;i++) {
      if(i%18===0) {
        path(c,gold,1.1,0,-225,0,-192);
      } else if (i%6===0) {
        path(c,'#ffeab8',1.5,0,-226,0,-213);
      } else if(i%3===0) {
        path(c,'#ffd589cf',1.15,0,-225,0,-216);
      } else {
        bead(c,0,-222,1.15,'#f5d28dcb');
      }
      c.rotate(tau/144);
    }
    for (let i=0;i<8;i++) {
      const main=i%2===0;
      const r=main ? 12 : 7;
      arc(c,249,'#ebc988bb',.95,-1.48,-.875);
      bead(c,23,-248,2.25,'#ffdf9d');
      bead(c,159,-191.5,2.25,'#ffdf9d');
      path(c,'#ffd588bd',1,0,-257,0,-193);
      c.save();
      c.translate(0,-232);
      if(main) {
        path(c,gold,1,-21,1,-9,-12,0,-30,9,-12,21,1,9,12,0,26,-9,12,-21,1);
        star(c,0,0,16,gold,1.62);
        bead(c,0,-33,2.3,'#ffe3a4');
        bead(c,0,34,2,'#ffe3a4');
      }
      c.beginPath();
      c.moveTo(0,-r*1.6);
      c.lineTo(r,0);
      c.lineTo(0,r*1.6);
      c.lineTo(-r,0);
      c.closePath();
      c.fillStyle='#472537';
      c.fill();
      c.lineWidth=1.65;
      c.strokeStyle=gold;
      c.stroke();
      star(c,0,0,r*.83,'#ffe2a1',1.56);
      c.restore();
      c.rotate(tau/8);
    }
    c.restore();
  }
  // The fine metalwork is stationary except for the final binding turn.
  let etched;
  function plate(c) {
    if (!etched) {
      etched=document.createElement('canvas');
      etched.width=etched.height=1440;
      const metal=etched.getContext('2d');
      metal.setTransform(2.4,0,0,2.4,720,720);
      dial(metal);
    }
    c.drawImage(etched,-300,-300,600,600);
  }
  function sparks(c,t) {
    const stars=[[70,-102,6],[37,41,5],[98,14,9],[1,-24,4],[103,-61,4],[63,73,3],[-8,8,3],[143,-40,2],[19,-89,3]];
    for (const [x,y,r] of stars) {
      const size=r*(.88+.23*Math.sin(x+t*1.5));
      glow(c,x,y,size*3.4,'#ffbf796e');
      star(c,x,y,size);
    }
    const r=34+Math.sin(t*1.7)*2;
    glow(c,57,-30,73,'#ff9f369c');
    c.save();
    c.translate(57,-30);
    c.rotate(Math.PI/4);
    star(c,0,0,r*.63,'#ffc673',1);
    c.rotate(-Math.PI/4);
    star(c,0,0,r,gilt(c,r),1.34);
    star(c,0,0,r*.76,'#fff6ca',1.38);
    bead(c,0,0,4,'white');
    c.restore();
  }
  function ringProgress(c,percent,sign,t) {
    const angle=tau*percent;
    c.save();
    c.scale(sign,1);
    c.rotate(-Math.PI/2);
    if (angle>0) {
      c.shadowColor='#ffb541';
      c.shadowBlur=11;
      arc(c,230,'#ffd365',5,0,angle);
      arc(c,230,'#fffee3',2.4,0,angle);
      c.shadowBlur=0;
    }
    c.rotate(angle || t*.42);
    glow(c,230,0,30,'#ffc055bc');
    star(c,230,0,11);
    c.restore();
  }
  function hinge(c,m,t) {
    const swing=m.stage===1 ? 1-m.lift : m.swing;
    const end=arm(swing);
    c.save();
    c.translate(pivot.x,pivot.y);
    c.rotate((swing-1)*.61);
    const gold=gilt(c,180);
    c.fillStyle=gold;
    c.beginPath();
    c.moveTo(0,0);
    c.quadraticCurveTo(80,-14,143,-5);
    c.quadraticCurveTo(201,-15,286,0);
    c.quadraticCurveTo(201,15,143,5);
    c.quadraticCurveTo(80,14,0,0);
    c.fill();
    path(c,'#7d4035',3,0,0,286,0);
    for (let i=1;i<12;i++) bead(c,23.8*i,-.6,1.6,'#fff3ad');
    c.restore();
    jewel(c,pivot.x,pivot.y,17,true);
    if (m.stage<=2) {
      jewel(c,143,-46,17,false);
      glow(c,end.x,end.y,49,'#ffb856aa');
      jewel(c,end.x,end.y,23,true);
      if (m.stage===2) guide(c,end,catchPoint,t);
    } else {
      jewel(c,143,-46,14,true);
    }
  }
  function guide(c,a,b,t) {
    if (Explorey.calm) return;
    let p=(t*.44)%1;
    c.save();
    c.globalAlpha*=Math.pow(Math.sin(Math.PI*p),2);
    const x=a.x+(b.x-a.x)*p, y=a.y+(b.y-a.y)*p;
    glow(c,x,y,16,'#ffbc5f99');
    star(c,x,y,6);
    c.restore();
  }
  function thread(c,m,t) {
    const last=eye(m.lift);
    const source=m.stage===3 ? pivot : crown;
    if (m.lift>0) {
      path(c,'#e8b472',2.8,143,-46,last.x,last.y);
      path(c,'#fff1c7',.95,143,-47,last.x,last.y-1);
    }
    c.save();
    c.shadowColor='#ffb443';
    c.shadowBlur=9;
    if (m.stage>=4) {
      path(c,'#fff4b1',3,pivot.x,pivot.y,crown.x,crown.y);
    }
    if (m.stage===6) path(c,'#fff4b1',3,crown.x,crown.y,143,-46);
    if (m.thread) {
      c.beginPath();
      c.moveTo(source.x,source.y);
      c.quadraticCurveTo((source.x+m.thread.x)*.5,(source.y+m.thread.y)*.5+17,m.thread.x,m.thread.y);
      c.strokeStyle='#fffbd3';
      c.lineWidth=3.2;
      c.stroke();
    }
    c.restore();
    jewel(c,crown.x,crown.y,17,m.stage>=4);
    jewel(c,last.x,last.y,17,m.stage===6);
    if (m.stage!==6) {
      const end=m.thread || source;
      glow(c,end.x,end.y,42,'#ffbe59bf');
      star(c,end.x,end.y,22);
      if (!m.thread && m.stage!==4) guide(c,source,m.stage===3?crown:last,t);
    }
  }
  function lock(c,m,t) {
    const y=153+m.lift*56;
    const dir=m.stage===1 ? 1 : -1;
    const pulse=1+.11*Math.sin(t*3);
    glow(c,0,y,56*pulse,'#ffc76ad9');
    path(c,'#f6d38d',3,0,y-21,0,y+21);
    jewel(c,0,y,18*pulse,true);
    guide(c,{x:0,y},{x:0,y:y+dir*65},t);
  }
  function burst(c,ms,duration,amount) {
    const u=ms/duration;
    if (u<0 || u>1 || Explorey.calm) return;
    c.save();
    c.globalAlpha=Math.sin(Math.PI*u);
    for (let i=0;i<amount;i++) {
      const a=i*2.4+u*.13;
      const r=72+(i%9)*11+u*(76+i%11*9);
      star(c,r*Math.cos(a),r*Math.sin(a),1+(i%5)*1.25);
    }
    c.restore();
  }
  function draw(c,m,now) {
    const t=Explorey.calm ? 0 : now/1000;
    c.save();
    c.clearRect(0,0,600,600);
    c.translate(300,300);
    const bind=m.stage===6 ? clamp((now-m.solved)/1500) : 0;
    const drift=m.stage===0 && !Explorey.calm ? Math.sin(t*1.12)*3 : 0;
    glow(c,0,0,250,'#ffc78a21');
    c.save();
    c.rotate(bind*tau/8);
    plate(c);
    c.restore();
    ringProgress(c,m.stage===0?m.progress:1,m.direction,t);
    const elapsed=now-m.touch;
    const decay=Explorey.calm ? 0 : Math.exp(-elapsed/290);
    const force=decay*Math.sin(elapsed*.018);
    if (m.stage===0) {
      c.save();
      c.globalAlpha=1-clamp((m.progress-.7)/.29);
      sparks(c,t);
      c.restore();
    }
    c.save();
    c.translate(m.offset.x,m.offset.y+drift+56*m.lift);
    c.rotate((m.angle+m.kick*force)*Math.PI/180);
    const zoom=m.zoom+force*.042+bind*.04;
    c.scale(zoom,zoom);
    if (moon.naturalWidth) {
      c.shadowColor='#fb9d4270';
      c.shadowBlur=26;
      c.drawImage(moon,-163,-162,308,329);
      c.shadowBlur=0;
    }
    c.restore();
    if (m.stage>=1) {
      c.save();
      c.globalAlpha=m.stage===1 ? .7+.3*m.lift : 1;
      hinge(c,m,t);
      c.restore();
    }
    if (m.stage===1 || m.stage===4) lock(c,m,t);
    if (m.stage>=3) thread(c,m,t);
    if (m.stage===6) {
      c.globalAlpha=bind;
      const gold=gilt(c,205);
      for (const sign of [-1,1]) {
        path(c,gold,2.2,143*sign,-46,0,142,0,-171);
        path(c,'#ffda97',1.2,143*sign,-46,0,48,-143*sign,-46);
      }
      glow(c,0,41,90,'#ffd58a95');
      star(c,0,41,34,gold,1.42);
      star(c,0,41,25);
      c.globalAlpha=1;
      burst(c,now-m.solved,2700,97);
    }
    if (elapsed<800 && !Explorey.calm) {
      c.globalAlpha=1-elapsed/800;
      arc(c,68+elapsed*.2,'#fff6bead',1.6);
      if (m.double) arc(c,48+elapsed*.19,'#fffedd',1.4);
      c.globalAlpha=1;
    }
    burst(c,now-m.snap,820,43);
    c.restore();
  }
  return {draw,pivot,crown,catchPoint,arm,eye,moon,plate,gilt,star,glow,jewel,path,bead,arc,burst,sparks};
})();
