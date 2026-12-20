'use strict';
Explorey.studio=(()=>{
  const { $,element,button,projects,reader,notify,clamp,audio }=Explorey;
  const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;
  const limit=32*1024**2;
  let draft,original,baseline,index,position,timer;
  let form,fields,slider,readout,previous,next,notice,workbench;
  let saving=false,task,clip,voiceMenu;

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
  function player(source) {
    const control=element('audio');
    control.src=source;
    control.controls=true;
    control.preload='metadata';
    control.setAttribute('aria-label','Preview narration');
    control.onerror=()=>{
      const message='This device could not play the clip. Try an MP3 or WAV file.';
      if (task) task.status.textContent=message;
      else error(message);
    };
    return control;
  }
  function stopPlayback() {
    if (clip) {
      clip.onerror=null;
      clip.pause();
      clip=null;
    }
    audio.stop();
  }

  // Keep the selected page fixed during capture. A permission response can
  // arrive after cancellation, so callbacks check the active task by identity.
  function begin(message) {
    stopPlayback();
    const status=element('p','',message);
    status.setAttribute('role','status');
    const action={status,scroll:$('panel').scrollTop};
    task=action;
    action.cancel=button('Cancel',()=>finish(action),null,'link');
    form.hidden=true;
    workbench.hidden=false;
    workbench.replaceChildren(status,action.cancel);
    $('panel').scrollTop=0;
    action.cancel.focus();
    return action;
  }
  function finish(action,message='') {
    if (action!==task) return;
    task=null;
    action.dispose?.();
    workbench.replaceChildren();
    workbench.hidden=true;
    form.hidden=false;
    $('panel').scrollTop=action.scroll;
    renderFields();
    if (message) error(message);
  }
  async function useFile(file,key,action) {
    if (file.size>limit) return finish(action,'Choose a file under 32 MB.');
    action.status.textContent='Preparing '+key+'…';
    try {
      const data=await projects.dataUrl(file);
      if (action!==task) return;
      const pages=draft.pages.slice();
      pages[index]={...pages[index],[key]:data};
      projects.validate({...draft,pages,title:'Media check'});
      draft.pages=pages;
      finish(action);
    } catch (reason) { finish(action,reason.message); }
  }
  function attachment(key,page) {
    const isAudio=key==='audio';
    const input=element('input');
    input.type='file';
    input.hidden=true;
    input.accept=isAudio?'audio/*':'image/png,image/jpeg,image/webp,image/gif,image/avif';
    input.onchange=()=>{
      if (!input.files.length || page!==draft.pages[index] || task) return;
      useFile(input.files[0],key,begin('Opening file…'));
    };
    const row=element('div','media-actions');
    row.append(button((page[key]?'Replace ':'Attach ')+key,()=>input.click(),isAudio?'voice':'add','outline'),input);
    if (isAudio && window.navigator?.mediaDevices?.getUserMedia && window.MediaRecorder) {
      row.append(button('Record',record,null,'outline microphone'));
    }
    if (page[key]) {
      row.append(button('Remove '+key,()=>{
        page[key]='';
        renderFields();
      },null,'link'));
    }
    return row;
  }

  async function record() {
    const action=begin('Waiting for microphone access…');
    let stream;
    try {
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
    } catch {
      return finish(action,'Microphone access is unavailable. You can attach an audio file.');
    }
    const release=()=>stream.getTracks().forEach(track=>track.stop());
    if (action!==task) return release();
    if (document.hidden) {
      release();
      return finish(action,'Return to this tab and start recording again.');
    }
    let recorder,clock;
    const parts=[];
    let size=0;
    function disconnect() {
      clearInterval(clock);
      release();
    }
    action.dispose=()=>{
      if (recorder?.state==='recording') recorder.stop();
      disconnect();
    };
    try {
      const format=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus']
        .find(type=>MediaRecorder.isTypeSupported?.(type));
      recorder=new MediaRecorder(stream,format?{mimeType:format}:undefined);
      recorder.ondataavailable=e=>{
        if (action!==task || !e.data.size) return;
        size+=e.data.size;
        if (size>limit) return finish(action,'This clip reached 32 MB. Record a shorter clip.');
        parts.push(e.data);
      };
      recorder.onerror=()=>finish(action,'Recording stopped unexpectedly. Try again or attach audio.');
      recorder.onstop=()=>{
        disconnect();
        if (action!==task) return;
        if (!size) return finish(action,'The microphone captured no sound. Try recording again.');
        const type=(recorder.mimeType || parts[0].type || 'audio/webm').split(';')[0];
        const file=new Blob(parts,{type});
        const url=URL.createObjectURL(file);
        const test=player(url);
        action.dispose=()=>{
          test.onerror=null;
          test.pause();
          URL.revokeObjectURL(url);
        };
        action.stop=null;
        const accept=button('Use recording',()=>{
          accept.disabled=true;
          useFile(file,'audio',action);
        },null,'solid');
        action.status.textContent='Review your recording';
        action.cancel.textContent='Discard recording';
        workbench.replaceChildren(action.status,test,accept,action.cancel);
        accept.focus();
      };
      recorder.start(1000);
    } catch {
      return finish(action,'Recording is unavailable on this device. Attach an audio file instead.');
    }
    const start=performance.now();
    const time=element('span','eyebrow');
    action.status.textContent='Recording';
    const update=()=>{
      const elapsed=Math.floor((performance.now()-start)/1000);
      time.textContent=Math.floor(elapsed/60)+'m '+String(elapsed%60).padStart(2,'0')+'s';
    };
    action.stop=()=>{
      if (recorder.state!=='recording') return;
      recorder.stop();
      disconnect();
    };
    const stop=button('Stop recording',action.stop,null,'solid');
    update();
    clock=setInterval(update,1000);
    workbench.replaceChildren(action.status,time,stop,action.cancel);
    stop.focus();
  }

  function dictate(page,input) {
    const action=begin('Listening…');
    try {
      const recognition=new Recognition();
      recognition.lang=navigator.language || 'en';
      recognition.continuous=false;
      recognition.interimResults=false;
      let result='';
      const from=input.selectionStart,to=input.selectionEnd;
      action.dispose=()=>recognition.abort();
      action.stop=()=>recognition.stop();
      recognition.onresult=event=>{
        if (action!==task) return;
        result=Array.from(event.results,item=>item[0].transcript).join(' ').trim();
        if (result) action.status.textContent=result;
      };
      recognition.onerror=event=>finish(action,event.error==='no-speech'
        ?'I couldn’t hear any words. Try speaking again.'
        :'Dictation is unavailable. You can type or paste the words.');
      recognition.onend=()=>{
        if (action!==task) return;
        action.dispose=null;
        if (!result) return finish(action,'No words came through. Try again.');
        const before=page.text.slice(0,from),after=page.text.slice(to);
        const nextText=before+(/\S$/.test(before)?' ':'')+result+(/^\S/.test(after)?' ':'')+after;
        if (nextText.length>4000) return finish(action,'This would exceed 4,000 characters. Try a shorter passage.');
        page.text=nextText;
        finish(action);
        const updated=fields.querySelector('textarea');
        updated.focus();
        updated.selectionStart=updated.selectionEnd=nextText.length-after.length;
      };
      recognition.start();
      const stop=button('Finish dictation',action.stop,null,'solid');
      workbench.replaceChildren(action.status,stop,action.cancel);
      stop.focus();
    } catch { finish(action,'Your browser could not start dictation. Type or paste the words.'); }
  }
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden) return;
    task?.stop?.();
    clip?.pause();
    workbench?.querySelector('audio')?.pause();
  });
  window.addEventListener('pagehide',()=>{
    if (task) finish(task);
    stopPlayback();
  });

  function fillVoices() {
    if (!voiceMenu) return;
    const page=draft.pages[index];
    const voices=window.speechSynthesis.getVoices();
    const system=element('option','','Device default');
    system.value='';
    voiceMenu.replaceChildren(system);
    const known=new Set();
    for (const voice of voices) {
      if (known.has(voice.name)) continue;
      known.add(voice.name);
      const option=element('option','',voice.name+' · '+voice.lang);
      option.value=voice.name;
      voiceMenu.append(option);
    }
    voiceMenu.value=known.has(page.voice)?page.voice:'';
  }
  window.speechSynthesis?.addEventListener?.('voiceschanged',fillVoices);
  function narration(page) {
    fields.append(attachment('audio',page));
    if (page.audio) {
      clip=player(page.audio);
      fields.append(clip);
    } else if (window.speechSynthesis) {
      voiceMenu=element('select','field');
      voiceMenu.onchange=()=>page.voice=voiceMenu.value;
      fillVoices();
      const select=labelled('Reading voice',voiceMenu);
      select.hidden=!page.speak;
      fields.append(check('Read aloud with device voice',page.speak,value=>{
        page.speak=value;
        select.hidden=!value;
      }),select);
    }
  }
  function preview(passage=false) {
    if (!valid()) return;
    leave();
    Explorey.app.open(draft,{preview:true,checkpoint:index});
    if (passage && draft.kind!=='book') reader.show(draft.pages[index],resume);
  }
  function show(n) {
    Explorey.app.open(draft,{checkpoint:n,preview:true,scrub:true});
    if (draft.kind==='book' && draft.pages[n]?.image) {
      $('landscape').style.backgroundImage='url("'+draft.pages[n].image+'")';
    }
  }
  function step() {
    timer=null;
    if (position===index) return;
    position+=Math.sign(index-position);
    Explorey.app.scrub(position);
    if (!task) audio.play('tick');
    timer=setTimeout(step,320);
  }
  function move(n) {
    index=clamp(n,0,draft.pages.length);
    if (draft.kind==='book' || Explorey.calm) {
      clearTimeout(timer);
      timer=null;
      position=index;
      show(index);
    } else if (!timer) step();
    renderFields();
  }

  function bookControls(page) {
    const row=element('div','row');
    const add=button('Add page',()=>{
      draft.pages.splice(index+1,0,projects.blank());
      move(Math.min(index+1,draft.pages.length-1));
    },'add','outline');
    add.disabled=draft.pages.length>=64;
    row.append(add);
    if (page && draft.pages.length>1) {
      const remove=button('Remove page',()=>{
        const confirm=button('Remove this page',()=>{
          draft.pages.splice(index,1);
          move(Math.min(index,draft.pages.length-1));
        },null,'outline');
        row.replaceChildren(confirm,button('Keep page',renderFields,null,'link'));
      },null,'link');
      row.append(remove);
    }
    fields.append(row);
  }
  function renderFields() {
    stopPlayback();
    voiceMenu=null;
    const book=draft.kind==='book',count=draft.pages.length;
    const page=draft.pages[index];
    slider.max=count;
    slider.value=index;
    previous.disabled=index===0;
    next.disabled=index===count;
    readout.textContent=page?(book?'Page ':'Layer ')+(index+1)+' of '+count:'Final scene';
    slider.setAttribute('aria-valuetext',readout.textContent);
    fields.replaceChildren();
    error('');
    if (book) bookControls(page);
    if (page) {
      const text=element('textarea','field');
      text.maxLength=4000;
      text.value=page.text;
      text.placeholder=book?'Write this page…':'Optional words after this layer…';
      text.oninput=()=>{page.text=text.value;};
      fields.append(labelled(book?'Page text':'Story text',text));
      if (Recognition) {
        const row=element('div','dictation');
        row.append(button('Dictate',()=>dictate(page,text),'voice','link'),
          element('span','small','Your browser may send speech to its recognition service.'));
        fields.append(row);
      }
      if (book) {
        $('landscape').style.backgroundImage=page.image?'url("'+page.image+'")':'';
        fields.append(attachment('image',page));
      }
      narration(page);
    }
    const tests=element('div','row');
    if (!book && page) tests.append(button('Preview text',()=>preview(true),null,'outline'));
    tests.append(button(page?'Play from here':'Preview ending',()=>preview(),null,'outline'));
    fields.append(tests);
  }
  function start(item) {
    if (!Explorey.app.isPreview()) original=Explorey.app.current();
    baseline=item;
    draft={...item,pages:item.pages.map(page=>({...page}))};
    index=item.id===original.id?Explorey.app.game().layer():0;
    resume();
  }
  function resume() {
    clearTimeout(timer);
    timer=null;
    position=index;
    show(index);
    const app=Explorey.app;
    document.body.classList.add('editing');
    form=element('div','stack author');
    workbench=element('div','stack capture');
    workbench.hidden=true;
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
    readout.setAttribute('aria-live','polite');
    previous=button('Previous',()=>move(index-1),null,'link');
    next=button('Next',()=>move(index+1),null,'link');
    const nav=element('div','between scrubber');
    nav.append(previous,readout,next);
    fields=element('div','stack');
    notice=element('p','error');
    notice.setAttribute('role','alert');
    form.append(labelled('Title',title));
    if (draft.kind!=='book') form.append(check('Show story text',draft.textEnabled,value=>draft.textEnabled=value));
    const saveLabel=projects.items.has(draft.id)?'Save changes':'Save and play';
    form.append(nav,slider,fields,notice,button(saveLabel,save,null,'solid'),
      element('hr'),...app.exportOptions(()=>draft));
    renderFields();
    app.panel('Explorey studio','studio',form,workbench);
  }

  function valid() {
    try {projects.validate(draft);return true;}
    catch (reason) {error(reason.message);return false;}
  }
  async function save() {
    if (saving || task || !valid()) return;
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
    stopPlayback();
    voiceMenu=null;
    $('panel').close();
    document.body.classList.remove('editing');
  }
  function hasEdits() {
    return draft.title!==baseline.title || draft.textEnabled!==baseline.textEnabled ||
      draft.pages.length!==baseline.pages.length || draft.pages.some((page,i)=>
        Object.keys(page).some(key=>page[key]!==baseline.pages[i][key]));
  }
  function exit() {
    if (saving) return;
    if (task) return finish(task);
    const dirty=hasEdits();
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
