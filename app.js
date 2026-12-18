'use strict';
Explorey.app=(()=>{
  const { $,button,element,icon,settings,notify,projects,modules,reader,audio,sky }=Explorey;
  const dialog=$('panel');
  const content=$('content');
  const board=$('board');
  let project,game,preview=false,pending=-1,secret=false,hintStep=0,pageTimer,install;
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();
    install=event;
  });
  window.addEventListener('appinstalled',()=>{install=null;});
  const progressKey=()=> 'progress:'+project.id;
  const count=()=>project.pages.length;
  function save() {
    if (preview) return;
    settings.set(progressKey(),{...game.snapshot(),pending});
  }
  function showLayer() {
    const book=project.kind==='book';
    const n=game.layer();
    const finished=n===count();
    $('name').textContent=project.title;
    $('name').classList.toggle('long',project.title.length>25);
    const layerName=modules.get(project.kind).names?.[n];
    const label=(book?'Page ':'Layer ')+(n+1)+' of '+count();
    $('layer').textContent=finished ? (book?'The end':'Complete') : label+(layerName?' · '+layerName:'');
    board.setAttribute('aria-label',project.title+' · '+$('layer').textContent);
    $('scene').classList.toggle('bound',finished && project.kind==='heart');
    const steps=$('steps');
    steps.replaceChildren();
    steps.classList.toggle('extended',count()>5);
    if (!finished && !book) for (let i=0;i<count();i++) {
      if (i>0) steps.append(element('b'));
      steps.append(element('i',i===n?'current lit':i<n?'lit':''));
    }
    steps.hidden=finished || book;
    $('replay').hidden=!finished;
    $('watch').hidden=!finished || !game.replayEnding || Explorey.calm;
    $('help').hidden=book || finished;
    board.hidden=book;
    board.tabIndex=finished?-1:0;
    board.style.cursor=finished?'default':'';
    $('feedback').textContent=$('layer').textContent;
    document.title='Explorey · '+project.title;
  }
  function playPage() {
    if (project.kind==='book') {
      if (game.layer()<count()) reader.show(project.pages[game.layer()],()=>game.next());
      return;
    }
    if (pending>=0 && project.pages[pending]) {
      const page=project.pages[pending];
      if ((project.textEnabled && page.text) || page.audio) {
        const caption='Layer '+(pending+1)+' of '+count();
        reader.show({...page,caption,text:project.textEnabled?page.text:''},()=>{
          pending=-1;
          save();
        });
      } else pending=-1;
    }
  }
  function closeHint() {
    hintStep=0;
    $('hint').hidden=true;
    $('help').setAttribute('aria-expanded','false');
  }
  function revealEnding() {
    if (!game.replayEnding || Explorey.calm) return;
    const caption=$('caption');
    caption.animate([{opacity:0,offset:0},{opacity:0,offset:.77},{opacity:1}],{duration:4880});
    $('replay').disabled=true;
    $('watch').disabled=true;
    const showing=game;
    setTimeout(()=>{
      if (showing===game) $('watch').disabled=$('replay').disabled=false;
    },4400);
  }
  function changed(newLayer) {
    const wasOpen=!$('hint').hidden;
    closeHint();
    if (newLayer && project.kind!=='book') pending=game.layer()-1;
    showLayer();
    if (newLayer) {
      if (pending>=0 && game.layer()===count() && !Explorey.calm) {
        revealEnding();
        pageTimer=setTimeout(playPage,modules.get(project.kind).endingDuration || 2300);
      } else playPage();
      if (!Explorey.calm) $('name').animate([{opacity:.15,transform:'translateY(8px)'},{opacity:1}],{duration:630});
    } else if (wasOpen) hint();
    save();
  }
  function open(item,options={}) {
    clearTimeout(pageTimer);
    $('caption').getAnimations?.().forEach(animation=>animation.cancel());
    $('replay').disabled=$('watch').disabled=false;
    game?.destroy();
    closeHint();
    reader.hide();
    project=item;
    audio.theme(item.kind);
    preview=!!options.preview;
    $('scene').dataset.kind=item.kind;
    $('menu').hidden=preview;
    $('browse').hidden=preview;
    $('preview').hidden=!preview || !!options.scrub;
    game=modules.get(project.kind).mount({changed,save,project});
    const data=options.checkpoint!==undefined ? game.checkpoint(options.checkpoint) : settings.get(progressKey(),{});
    game.place(data);
    pending=Number.isInteger(data?.pending) ? data.pending : -1;
    showLayer();
    if (!options.scrub) playPage();
    if (options.reset) save();
    if (!Explorey.calm && !options.scrub) {
      board.animate([{opacity:.18,scale:'.94'},{opacity:1,scale:'1'}],{duration:620,easing:'ease-out'});
    }
    game.draw(performance.now());
  }
  function scrub(n) {
    if (!preview) return;
    if (game.scrub) game.scrub(n);
    else game.place(game.checkpoint(n));
    showLayer();
    game.draw(performance.now());
  }
  function hint(step=0) {
    if (reader.visible() || !game.hint || game.layer()===count()) return;
    hintStep=step;
    $('hint').hidden=false;
    $('help').setAttribute('aria-expanded','true');
    $('clue').textContent=game.hint(step);
    $('more').textContent=step?'Got it':'Show me how';
  }
  function panel(title,kind='',...nodes) {
    closeHint();
    audio.stop();
    game?.cancel();
    dialog.className=kind;
    $('heading').textContent=title;
    content.replaceChildren(...nodes);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
  }
  function close() {
    if (dialog.classList.contains('studio')) return Explorey.studio.exit();
    dialog.close();
  }
  function select(item,reset=false) {
    dialog.close();
    open(item,reset?{checkpoint:0,reset:true}:{});
    audio.play('open');
  }
  function choose() {
    if(preview) return;
    const shelf=element('div','cards');
    for (const item of projects.items.values()) {
      const book=item.kind==='book';
      const module=modules.get(item.kind);
      const done=settings.get('progress:'+item.id,{});
      const finished=book ? done.page===item.pages.length : done.stage===module.finishedStage;
      const card=button('',()=>select(item,finished),null,'card');
      card.dataset.kind=item.kind;
      const image=book ? icon('book') : element('canvas');
      if (book && item.pages[0].image) {
        card.style.backgroundImage='url("'+item.pages[0].image+'")';
      } else if (!book) {
        image.width=image.height=480;
        module.preview(image);
      }
      const total=item.pages.length;
      const info=book ? 'Storybook' : total+' layers';
      const resumable=book ? done.page>0 : done.stage>0 || done.progress>0;
      const progress=finished?'Play again':resumable?'Resume':info;
      card.append(image,element('span','eyebrow',progress),element('h3','',item.title));
      card.style.animationDelay=Math.min(.4,shelf.childElementCount*.065)+'s';
      shelf.append(card);
    }
    const options=element('div','row shelf-actions');
    options.append(button('Create your own',newWork,'add','solid'),
      button('Import exploration',()=> $('loadProject').click(),'import','outline'));
    panel('Explorations','shelf',shelf,options);
    audio.play('open');
  }
  function newWork() {
    const options=[];
    for (const [kind,module] of modules) {
      options.push(button(module.title || 'Illustrated storybook',()=>Explorey.studio.start(projects.create(kind)),module.glyph || 'book'));
    }
    panel('Create your own','',...options,button('Back to explorations',choose,null,'link'));
  }
  function menu() {
    if(preview) return;
    const calm=element('input');
    calm.type='checkbox';
    calm.checked=Explorey.calm;
    calm.onchange=()=>{
      Explorey.calm=calm.checked;
      document.body.classList.toggle('calm',Explorey.calm);
      settings.set('calm',Explorey.calm);
      sky.resize();
      $('watch').hidden=!game.replayEnding || game.layer()!==count() || Explorey.calm;
    };
    const label=element('label','between','Reduce motion');
    label.append(calm);
    const rows=[button('Explorations',choose,'grid'),button('Start again',()=>{
      panel('Start again?','',element('p','','Restart this exploration from the beginning.'),
        button('Restart',()=>{dialog.close(); open(project,{preview,checkpoint:0,reset:true});},'again','solid'),button('Keep playing',close,null,'outline'));
    },'again')];
    if (secret || project.kind==='book' || !projects.bundled.has(project.id)) {
      rows.push(button('Open studio',()=>Explorey.studio.start(project),'edit'));
    }
    rows.push(...exportOptions(()=>project),element('hr'),label);
    if (install) rows.push(button('Install Explorey',async()=>{
      dialog.close();
      const prompt=install;
      install=null;
      await prompt?.prompt();
    },'import'));
    panel('Menu','',...rows);
  }
  function exportOptions(current) {
    const message=element('p','small error');
    message.hidden=true;
    function exporter(label,fn) {
      return button(label,async event=>{
        const el=event.currentTarget;
        el.disabled=true;
        message.hidden=true;
        try {await fn(current());}
        catch(error){message.textContent=error.message;message.hidden=false;}
        finally {el.disabled=false;}
      },'export');
    }
    return [exporter('Export project',projects.exportData),exporter('Save standalone HTML',projects.standalone),message];
  }
  $('loadProject').onchange=async e=>{
    const file=e.target.files[0];
    if (!file) return;
    e.target.value='';
    try {
      const item=await projects.importFile(file);
      select(item,true);
      notify(projects.persistent()?'Imported as a new exploration.':'Imported for this session.');
    } catch (error) {
      panel('Import failed','',element('p','',error.message),button('Try again',choose,null,'outline'));
    }
  };
  dialog.querySelector('.close').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  dialog.onclick=e=>{
    const box=dialog.getBoundingClientRect();
    if (e.target===dialog && (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom)) close();
  };
  $('watch').onclick=()=>{game.replayEnding();revealEnding();};
  $('replay').onclick=()=>open(project,{checkpoint:0,reset:true,preview});
  $('browse').onclick=choose;
  $('menu').onclick=menu;
  $('help').onclick=()=> $('hint').hidden?hint():closeHint();
  $('more').onclick=()=>hintStep?closeHint():hint(1);
  $('hint').querySelector('.close').onclick=closeHint;
  $('backStudio').onclick=()=>Explorey.studio.resume();
  window.addEventListener('keydown',e=>{
    if (dialog.open || !game || e.metaKey || e.altKey || e.ctrlKey) return;
    if (e.key==='Escape') {
      if (!$('hint').hidden) closeHint();
      else if (preview) Explorey.studio.resume();
      else menu();
      return;
    }
    if (e.key.toLowerCase()==='h') {hint();return;}
    if (e.target.closest('button,input,textarea,select')) return;
    if (['Enter',' ','ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)) {
      e.preventDefault();
      if (reader.visible()) reader.brush();
      else if (!e.repeat || game.layer()===0) game.key(e.key);
    }
  });
  // The corners are clear of the normal controls, even on narrow screens.
  let sequence='',lastCorner=0;
  window.addEventListener('pointerdown',e=>{
    if (dialog.open || preview || !game || !e.isPrimary || e.target.closest('button')) return;
    const top=e.clientY<68, left=e.clientX<68;
    const corner=top && e.clientX>innerWidth-68?'R':left && e.clientY>innerHeight-68?'B':top && left?'L':'';
    const now=performance.now();
    if (!corner || now-lastCorner>2600) sequence='';
    lastCorner=now;
    sequence=(sequence+corner).slice(-7);
    if (sequence==='RRBBLLL') {
      sequence='';
      secret=true;
      Explorey.studio.start(project);
    }
  },true);
  let lastDraw=-100;
  function animate(now) {
    sky.draw(now);
    if (!reader.visible() && now-lastDraw>=(Explorey.calm?32:15)) {
      game?.draw(now);
      lastDraw=now;
    }
    requestAnimationFrame(animate);
  }
  document.body.classList.toggle('calm',Explorey.calm);
  open(projects.builtIn);
  requestAnimationFrame(animate);
  projects.init().then(()=>{
    const loaded=projects.items.get(projects.builtIn.id);
    if (loaded!==project && project===projects.builtIn && !preview) open(loaded);
  });
  return {panel,open,scrub,exportOptions,current:()=>project,game:()=>game,isPreview:()=>preview};
})();
