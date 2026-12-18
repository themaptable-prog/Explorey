'use strict';
Explorey.reader = (() => {
  const { $,audio,clamp }=Explorey;
  const panel=$('reading');
  const passage=$('passage');
  let next,active,drag,timer,letters=[],sheet,segments,index;
  function hide() {
    clearTimeout(timer);
    drag=next=sheet=active=null;
    audio.stop();
    panel.hidden=true;
    $('speak').hidden=true;
    $('landscape').style.backgroundImage='';
    document.body.classList.remove('reading');
    passage.replaceChildren();
    letters=[];
  }
  function fit() {
    if (panel.hidden) return;
    passage.style.fontSize='';
    let size=parseFloat(getComputedStyle(passage).fontSize);
    while (passage.scrollHeight>passage.clientHeight+2 && size>17) {
      size=Math.max(17,size-1);
      passage.style.fontSize=size+'px';
    }
  }
  function paint() {
    letters=[];
    passage.replaceChildren();
    const text=segments[index];
    passage.setAttribute('aria-label',text);
    const split=window.Intl?.Segmenter ? new Intl.Segmenter(undefined,{granularity:'grapheme'}) : null;
    for(const part of text.split(/(\s+)/)) {
      if (!part.trim()) {
        passage.append(part);
        continue;
      }
      const word=document.createElement('i');
      word.setAttribute('aria-hidden','true');
      const chars=split ? [...split.segment(part)].map(item=>item.segment) : Array.from(part);
      for (const char of chars) {
        const glyph=document.createElement('span');
        glyph.textContent=char;
        letters.push(glyph);
        word.append(glyph);
      }
      passage.append(word);
    }
    fit();
    if (!Explorey.calm) letters.forEach((el,i)=>el.animate([
      {opacity:0,transform:'translateY(12px)',filter:'blur(5px)'},
      {opacity:1,transform:'translateY(0)',filter:'blur(0px)'}
    ],{duration:730,delay:Math.min(1400,i*19),fill:'backwards'}));
    $('turn').lastChild.textContent = text ? 'Brush away' : 'Continue';
    active=true;
  }
  function show(page,done) {
    hide();
    sheet=page;
    next=done;
    panel.hidden=false;
    document.body.classList.add('reading');
    if (page.image) $('landscape').style.backgroundImage='url("'+page.image+'")';
    segments=[];
    let text=page.text.trim();
    const limit=window.innerHeight<520 ? 100 : 220;
    while(text.length>limit) {
      const split=text.lastIndexOf(' ',limit);
      const end=split>limit/2 ? split : limit;
      segments.push(text.slice(0,end));
      text=text.slice(end).trimStart();
    }
    segments.push(text);
    index=0;
    paint();
    $('speak').hidden=!(page.audio || (page.speak && page.text));
    if (!$('speak').hidden) audio.narrate(page);
  }
  function brush(dx=165,dy=-46) {
    if (!active) return;
    active=false;
    audio.play('page');
    const duration=Explorey.calm?100:850;
    const sign=dx<0?-1:1;
    if (!Explorey.calm) letters.forEach((el,i)=>{
      const p=(sign<0?letters.length-i:i)/letters.length;
      const x=sign*(80+Math.random()*115);
      const y=clamp(dy,-100,100)+Math.random()*75-52;
      el.animate([
        {opacity:1,transform:'translate(0,0)'},
        {opacity:.65,transform:'translate('+x*.28+'px,'+(y*.25+Math.sin(i)*11)+'px)',filter:'blur(2px)'},
        {opacity:0,transform:'translate('+x+'px,'+y+'px) scale(1.5)',filter:'blur(11px)'}
      ],{duration:540,delay:p*300,fill:'forwards'});
    });
    timer=setTimeout(()=>{
      if (++index<segments.length) return paint();
      const finish=next;
      hide();
      finish?.();
    },duration);
  }
  $('turn').onclick=()=>brush();
  $('speak').onclick=()=>audio.narrate(sheet);
  panel.onpointerdown=e=>{
    if (!active || e.target.closest('button')) return;
    drag=e;
    panel.setPointerCapture(e.pointerId);
  };
  panel.onpointermove=e=>{
    if (!drag || drag.pointerId!==e.pointerId) return;
    const x=e.clientX-drag.clientX,y=e.clientY-drag.clientY;
    if (Math.hypot(x,y)>44) {
      drag=null;
      brush(x,y);
    }
  };
  panel.onpointerup=panel.onpointercancel=()=>drag=null;
  window.addEventListener('resize',fit);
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
