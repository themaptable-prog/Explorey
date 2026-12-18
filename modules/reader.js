'use strict';
Explorey.reader = (() => {
  const { $,audio,clamp,element }=Explorey;
  const panel=$('reading');
  const passage=$('passage');
  const speak=$('speak');
  const turn=$('turn');
  const segmenter=window.Intl?.Segmenter && new Intl.Segmenter(undefined,{granularity:'grapheme'});
  let next,sheet,drag,timer,resizeTimer,active=false;
  let chars=[],letters=[],start=0,end=0,printed='';
  const mist=element('div','letter-mist');
  const folio=element('span','eyebrow folio');
  mist.setAttribute('aria-hidden','true');
  passage.setAttribute('role','group');
  passage.setAttribute('aria-live','polite');
  speak.title='Replay narration';
  speak.setAttribute('aria-label',speak.title);

  function hide() {
    clearTimeout(timer);
    clearTimeout(resizeTimer);
    drag=next=sheet=null;
    active=false;
    audio.stop();
    panel.hidden=true;
    speak.hidden=true;
    $('landscape').style.backgroundImage='';
    document.body.classList.remove('reading');
    passage.replaceChildren();
    passage.style.transform='';
    mist.replaceChildren();
    letters=[];
    chars=[];
  }
  function paint(count) {
    end=start+count;
    printed=chars.slice(start,end).join('').trimEnd();
    const words=[];
    letters=[];
    let word;
    for (let i=start;i<end;i++) {
      const character=chars[i];
      if (!character.trim()) {
        words.push(character);
        word=null;
        continue;
      }
      if (!word) {
        word=element('i');
        word.setAttribute('aria-hidden','true');
        words.push(word);
      }
      const glyph=element('span','',character);
      letters.push(glyph);
      word.append(glyph);
    }
    passage.replaceChildren(...words);
    return !(passage.scrollHeight>passage.clientHeight+2);
  }

  // Measure the actual glyphs so line breaks, portrait screens and long words
  // all fit. Keep the first unread character fixed when the viewport changes.
  function fit(animate=false) {
    if (panel.hidden) return;
    const limit=Math.min(chars.length-start,320);
    let count=limit;
    if (limit && !paint(limit)) {
      let low=1,high=limit;
      while (low<high) {
        const mid=Math.ceil((low+high)/2);
        if (paint(mid)) low=mid;
        else high=mid-1;
      }
      count=low;
    }
    if (start+count<chars.length) {
      const floor=Math.floor(count*.7);
      for (let i=count;i>floor;i--) {
        if (/\s/u.test(chars[start+i])) {
          count=i;
          break;
        }
      }
    }
    paint(count);
    passage.setAttribute('aria-label',printed);
    folio.textContent=sheet.caption || $('layer').textContent;
    turn.lastChild.textContent=printed?'Brush away':'Continue';
    if (animate && !Explorey.calm) {
      letters.forEach((el,i)=>el.animate([
        {opacity:0,transform:'translateY(12px)',filter:'blur(5px)'},
        {opacity:1,transform:'translateY(0)',filter:'blur(0px)'}
      ],{duration:680,delay:i*Math.min(19,1200/letters.length),fill:'backwards'}));
    }
  }
  function narrate() {
    if (!sheet || speak.hidden) return;
    audio.narrate(sheet.audio?sheet:{...sheet,text:printed});
  }
  function reveal() {
    mist.replaceChildren();
    passage.style.transform='';
    fit(true);
    active=true;
    // One recording spans the authored page. A synthetic voice follows the
    // current screenful so the listener can brush onward at their own pace.
    if (!sheet.audio || start===0) narrate();
  }
  function show(page,done) {
    hide();
    sheet=page;
    next=done;
    panel.hidden=false;
    document.body.classList.add('reading');
    if (page.image) $('landscape').style.backgroundImage='url("'+page.image+'")';
    panel.prepend(folio);
    panel.append(mist);
    const text=page.text.trim();
    chars=segmenter ? Array.from(segmenter.segment(text),part=>part.segment) : Array.from(text);
    start=0;
    speak.hidden=!(page.audio || (page.speak && text));
    reveal();
  }

  function scatter(dx,dy,origin) {
    const distance=Math.hypot(dx,dy) || 1;
    const ux=dx/distance,uy=dy/distance;
    const box=passage.getBoundingClientRect();
    const span=Math.max(1,box.width*Math.abs(ux)+box.height*Math.abs(uy));
    const middleX=box.left+box.width/2,middleY=box.top+box.height/2;
    const x0=origin?.clientX ?? middleX;
    const y0=origin?.clientY ?? middleY;
    // Read every position before creating particles to avoid a layout pass
    // per letter. The wavefront follows the direction of the player's stroke.
    const positions=letters.map(el=>el.getBoundingClientRect());
    letters.forEach((glyph,i)=>{
      const rect=positions[i];
      const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
      const along=(x-middleX)*ux+(y-middleY)*uy;
      const across=(x-x0)*uy-(y-y0)*ux;
      const offset=clamp(.5+along/span);
      const delay=offset*270+Math.min(Math.abs(across)*.3,85);
      const reach=110+Math.random()*95;
      const bend=36*Math.sin(offset*8+i*.36)+clamp(across*.22,-70,70);
      const tx=reach*ux+bend*uy;
      const ty=reach*uy-bend*ux-26;
      glyph.animate([
        {opacity:1,transform:'translate(0,0)'},
        {opacity:.63,transform:'translate('+tx*.34+'px,'+ty*.28+'px)',filter:'blur(2px)'},
        {opacity:0,transform:'translate('+tx+'px,'+ty+'px) scale(1.65)',filter:'blur(10px)'}
      ],{duration:570,delay,fill:'forwards'});
      if (i%Math.ceil(letters.length/48)===0) {
        const particle=element('i');
        particle.style.left=x+'px';
        particle.style.top=y+'px';
        mist.append(particle);
        particle.animate([
          {opacity:0},
          {opacity:.9,transform:'translate('+tx*.33+'px,'+ty*.34+'px)'},
          {opacity:0,transform:'translate('+tx*1.4+'px,'+(ty*1.25-25)+'px) scale(2.5)'}
        ],{duration:610,delay,fill:'both'});
      }
    });
  }
  function brush(dx=165,dy=-46,origin) {
    if (!active) return;
    active=false;
    drag=null;
    passage.style.transform='';
    clearTimeout(resizeTimer);
    audio.play('page');
    if (!sheet.audio) audio.stop();
    const animated=!Explorey.calm && letters.length>0;
    if (animated) scatter(dx,dy,origin);
    timer=setTimeout(()=>{
      start=end;
      while (start<chars.length && !chars[start].trim()) start++;
      if (start<chars.length) return reveal();
      const finish=next;
      hide();
      finish?.();
    },animated?960:90);
  }
  turn.onclick=()=>brush();
  speak.onclick=narrate;
  panel.onpointerdown=e=>{
    if (!active || e.isPrimary===false || e.target.closest('button')) return;
    drag=e;
    panel.setPointerCapture(e.pointerId);
  };
  panel.onpointermove=e=>{
    if (!drag || drag.pointerId!==e.pointerId) return;
    const x=e.clientX-drag.clientX,y=e.clientY-drag.clientY;
    if (Math.hypot(x,y)>42) return brush(x,y,drag);
    if (!Explorey.calm) passage.style.transform='translate('+x*.14+'px,'+y*.14+'px)';
  };
  panel.onpointerup=panel.onpointercancel=e=>{
    if (!drag || drag.pointerId!==e.pointerId) return;
    if (e.type==='pointerup') {
      panel.onpointermove(e);
      if (drag) audio.play('softTouch');
    }
    drag=null;
    passage.style.transform='';
  };
  function reflow() {
    clearTimeout(resizeTimer);
    if (active) resizeTimer=setTimeout(()=>{
      if (!active) return;
      const prior=printed;
      fit();
      if (prior!==printed && sheet.speak && !sheet.audio) narrate();
    },110);
  }
  window.addEventListener('resize',reflow);
  document.fonts?.addEventListener('loadingdone',reflow);
  return {hide,show,brush,visible:()=>!panel.hidden};
})();
Explorey.modules.set('book',{
  mount({changed,project}) {
    let page=0;
    return {
      layer:()=>page,checkpoint:n=>({page:n}),
      snapshot:()=>({page}),place(data){page=Explorey.clamp(Math.trunc(data?.page||0),0,project.pages.length);},
      next(){page++;changed(true);},
      destroy(){},cancel(){},draw(){},key(){}
    };
  }
});
