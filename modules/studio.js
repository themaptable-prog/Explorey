'use strict';
Explorey.studio=(()=>{
  const { $,element,button,projects,reader,notify,clamp,audio }=Explorey;
  let draft,original,index,position,form,fields,slider,readout,notice,timer,saving=false;
  function labelled(label,child,inline=false) {
    const item=element('label',inline?'between':'',label);
    item.append(child);
    return item;
  }
  function check(label,value,onChange) {
    const input=element('input');
    input.type='checkbox';
    input.checked=value;
    input.onchange=()=>onChange(input.checked);
    return labelled(label,input,true);
  }
  function error(message) {
    notice.textContent=message;
    notice.hidden=!message;
    if (message) notice.scrollIntoView({block:'nearest'});
  }
  function attach(key,page) {
    const isClip=key==='audio';
    const name=isClip?'audio':'image';
    const row=element('div','row');
    const input=element('input');
    input.type='file';
    input.hidden=true;
    input.accept=isClip?'audio/*':'image/png,image/jpeg,image/webp,image/gif,image/avif';
    input.onchange=async()=>{
      if (!input.files.length) return;
      const file=input.files[0];
      if (file.size>32*1024**2) return error('Choose a file under 32 MB.');
      const old=page[key];
      try {
        page[key]=await projects.dataUrl(file);
        projects.validate({...draft,title:'Media check'});
        if (page===draft.pages[index]) renderFields();
      } catch (reason) {
        page[key]=old;
        error(reason.message);
      }
    };
    row.append(button((page[key]?'Replace ':'Attach ')+name,()=>input.click(),isClip?'voice':'add','outline'),input);
    if (page[key]) row.append(button('Remove '+name,()=>{page[key]='';renderFields();},null,'link'));
    return row;
  }
  function valid() {
    try {projects.validate(draft);return true;}
    catch (reason) {error(reason.message);return false;}
  }
  function preview(passage=false) {
    if (!valid()) return;
    clearTimeout(timer);
    $('panel').close();
    document.body.classList.remove('editing');
    Explorey.app.open(draft,{preview:true,checkpoint:index});
    if (passage && draft.kind!=='book') reader.show(draft.pages[index],resume);
  }
  function show(position) {
    Explorey.app.open(draft,{checkpoint:position,preview:true,scrub:true});
    if (draft.kind==='book' && draft.pages[position]?.image) {
      $('landscape').style.backgroundImage='url("'+draft.pages[position].image+'")';
    }
  }
  function step() {
    if (position===index) return;
    const dir=Math.sign(index-position);
    if (Explorey.calm || draft.kind==='book') position=index;
    else {
      position+=dir;
      $('board').animate([
        {opacity:.12,transform:'translate(-50%,-50%) rotate('+(-dir*25)+'deg) scale(.85)'},
        {opacity:1,transform:'translate(-50%,-50%) rotate(0deg) scale(1)'}
      ],{duration:230,easing:'ease-out'});
      audio.play('tick');
    }
    show(position);
    if (position!==index) timer=setTimeout(step,230);
  }
  function move(n) {
    clearTimeout(timer);
    index=clamp(n,0,draft.pages.length);
    step();
    renderFields();
  }
  function renderFields() {
    const book=draft.kind==='book',count=draft.pages.length;
    const page=draft.pages[index];
    slider.max=count;
    slider.value=index;
    readout.textContent=page?(book?'Page ':'Layer ')+(index+1)+' of '+count:'Final scene';
    slider.setAttribute('aria-valuetext',readout.textContent);
    fields.replaceChildren();
    error('');
    if (book) {
      const add=button('Add page',()=>{
        draft.pages.splice(index+1,0,projects.blank());
        move(Math.min(index+1,draft.pages.length-1));
      },'add','outline');
      add.disabled=count>=64;
      const row=element('div','row');
      row.append(add);
      if (page && count>1) {
        const remove=button('Remove page',()=>{
          draft.pages.splice(index,1);
          move(Math.min(index,draft.pages.length-1));
          show(index);
        },null,'link');
        row.append(remove);
      }
      fields.append(row);
    }
    if (page) {
      const text=element('textarea','field');
      text.maxLength=4000;
      text.value=page.text;
      text.placeholder=book?'Write this page…':'Optional words after this layer…';
      text.oninput=()=>{page.text=text.value;};
      fields.append(labelled(book?'Page text':'Story text',text));
      if (book) fields.append(attach('image',page));
      fields.append(attach('audio',page));
      if (!page.audio) fields.append(check('Read aloud with device voice',page.speak,value=>page.speak=value));
    }
    const tests=element('div','row');
    if (!book && page) tests.append(button('Preview text',()=>preview(true),null,'outline'));
    tests.append(button(page?'Play from here':'Preview ending',()=>preview(),null,'outline'));
    fields.append(tests);
  }
  function start(item) {
    if (!Explorey.app.isPreview()) original=Explorey.app.current();
    draft=structuredClone(item);
    index=item.id===original.id?Explorey.app.game().layer():0;
    resume();
  }
  function resume() {
    clearTimeout(timer);
    position=index;
    show(index);
    const app=Explorey.app;
    document.body.classList.add('editing');
    form=element('div','stack');
    const title=element('input','field');
    title.value=draft.title;
    title.maxLength=70;
    title.oninput=()=>{draft.title=title.value; $('name').textContent=draft.title;};
    slider=element('input');
    slider.type='range';
    slider.min=0;
    slider.step=1;
    slider.setAttribute('aria-label',draft.kind==='book'?'Page preview':'Layer preview');
    slider.oninput=()=>move(Number(slider.value));
    readout=element('span','eyebrow');
    fields=element('div','stack');
    notice=element('p','error');
    form.append(labelled('Title',title));
    if (draft.kind!=='book') form.append(check('Show story text',draft.textEnabled,value=>draft.textEnabled=value));
    const saveLabel=projects.items.has(draft.id)?'Save changes':'Save and play';
    form.append(readout,slider,fields,notice,button(saveLabel,save,null,'solid'),
      element('hr'),...app.exportOptions(()=>draft));
    renderFields();
    app.panel('Explorey studio','studio',form);
  }
  async function save() {
    if (saving || !valid()) return;
    saving=true;
    form.inert=true;
    try {
      const existing=projects.items.has(draft.id);
      const item=await projects.put(draft);
      leave();
      Explorey.app.open(item,existing?{}:{checkpoint:0,reset:true});
      if (!projects.persistent()) notify('Saved for this session. Export to keep a copy.');
    } catch (reason) {error(reason.message);}
    finally {saving=false;form.inert=false;}
  }
  function leave() {
    clearTimeout(timer);
    $('panel').close();
    document.body.classList.remove('editing');
  }
  function exit() {
    if (saving) return;
    const saved=projects.items.get(draft.id);
    const dirty=JSON.stringify(draft)!==JSON.stringify(saved || {...projects.create(draft.kind),id:draft.id});
    if (dirty && !form.querySelector('.discard')) {
      const discard=button('Discard edits',()=>{leave();Explorey.app.open(original);},null,'outline discard');
      const keep=button('Keep editing',()=>{discard.remove();keep.remove();},null,'link');
      form.prepend(discard,keep);
      $('panel').scrollTop=0;
      return;
    }
    if (dirty) return;
    leave();
    Explorey.app.open(original);
  }
  return {start,resume,exit};
})();
