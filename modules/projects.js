'use strict';
Explorey.projects = (() => {
  const {modules}=Explorey;
  const embedded=JSON.parse(document.getElementById('edition').textContent);
  const original=embedded ? '<!doctype html>\n'+document.documentElement.outerHTML : '';
  const newId=()=>window.crypto.randomUUID?.() || 'e-'+Date.now()+'-'+Math.random().toString(36).slice(2);
  const blank=()=>({text:'',speak:false,voice:'',audio:'',image:''});
  function create(kind) {
    return {version:1,id:newId(),kind,title:modules.get(kind).title || 'New storybook',
      textEnabled:true,pages:Array.from({length:modules.get(kind).count || 1},blank)};
  }
  const opening=Explorey.catalog.opening;
  const builtIn=embedded || {...create(opening.kind),...opening};
  const items = new Map([[builtIn.id,builtIn]]);
  if (!embedded) for (const entry of Explorey.catalog.collection) {
    items.set(entry.id,{...create(entry.kind),...entry});
  }
  const bundled = new Set(items.keys());
  function validate(input) {
    if (input?.version!==1 || !modules.has(input.kind) || !Array.isArray(input.pages)) throw Error('Choose an Explorey version 1 project.');
    const count=modules.get(input.kind).count;
    if (!input.pages.length || input.pages.length>64 || (count && input.pages.length!==count)) throw Error('Invalid page count.');
    if (typeof input.title!=='string' || !input.title.trim() || input.title.length>70) throw Error('Enter a title of up to 70 characters.');
    let mediaBytes=0;
    const pages=input.pages.map(p=>{
      if (typeof p.text!=='string' || p.text.length>4000) throw Error('Each passage can have up to 4,000 characters.');
      if (p.audio && !/^data:audio\/(mp3|mpeg|mp4|aac|x-m4a|ogg|wav|x-wav|webm|flac);base64,[a-zA-Z0-9+/=]+$/.test(p.audio)) throw Error('Unsupported audio file. Try MP3, WAV or M4A.');
      if (p.image && !/^data:image\/(jpeg|png|webp|gif|avif);base64,[a-zA-Z0-9+/=]+$/.test(p.image)) throw Error('Use a JPEG, PNG, GIF, AVIF or WebP image.');
      mediaBytes+=(p.audio?.length||0)+(p.image?.length||0);
      if (mediaBytes>150*1024**2) throw Error('Use smaller media files to keep the project portable.');
      const voice=typeof p.voice==='string'?p.voice.slice(0,256):'';
      return {text:p.text,speak:!!p.speak,voice,audio:p.audio||'',image:p.image||''};
    });
    return {version:1,id:input.id,kind:input.kind,title:input.title.trim(),pages,textEnabled:input.textEnabled!==false};
  }
  let db,ready;
  function init() {
    if (!ready) ready=loadLibrary();
    return ready;
  }
  async function loadLibrary() {
    if (!embedded) {
      for (const entry of Explorey.catalog.additions) {
        try {
          const data=validate(JSON.parse(await read(entry.file)));
          items.set(entry.id,{...data,id:entry.id});
        } catch { Explorey.notify('Could not load '+entry.file+'.'); }
      }
    }
    try {
      db=await new Promise((resolve,reject)=>{
        const request=indexedDB.open('explorey-library',1);
        request.onupgradeneeded=()=>request.result.createObjectStore('projects',{keyPath:'id'});
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>reject(request.error);
      });
      const list=await new Promise((resolve,reject)=>{
        const read=db.transaction('projects').objectStore('projects').getAll();
        read.onsuccess=()=>resolve(read.result);
        read.onerror=()=>reject(read.error);
      });
      for (const item of list) {
        if (embedded && item.id!==builtIn.id && item.edition!==builtIn.id) continue;
        if (!embedded && item.edition) continue;
        try {items.set(item.id,validate(item));} catch { /* Skip an unreadable local edition. */ }
      }
    } catch { db=null; }
  }
  async function put(input) {
    const project=validate(input);
    await init();
    if (db) {
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('projects','readwrite');
        tx.oncomplete=resolve;
        tx.onabort=()=>reject(Error('Storage is full. Export the project to keep your changes.'));
        tx.objectStore('projects').put(embedded ? {...project,edition:builtIn.id} : project);
      });
    }
    items.set(project.id,project);
    return project;
  }
  function dataUrl(blob) {
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(Error('Unable to read this file.'));
      reader.readAsDataURL(blob);
    });
  }
  function download(project,content,ext,type) {
    const link=document.createElement('a');
    const url=URL.createObjectURL(new Blob([content],{type}));
    link.href=url;
    link.download=(project.title.replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')||'Explorey')+ext;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  const projectTag=/<script type="application\/json" id="edition">([\s\S]*?)<\/script>/;
  async function importFile(file) {
    if (file.size>160*1024**2) throw Error('This project exceeds the 160 MB import limit.');
    const text=await file.text();
    const json=text.match(projectTag)?.[1] || text;
    let input;
    try {input=JSON.parse(json);} catch {throw Error('Choose an Explorey project or a standalone Explorey HTML file.');}
    return put({...validate(input),id:newId()});
  }
  async function read(path,asBlob=false) {
    const response=await fetch(path);
    if (!response.ok) throw Error('Could not load '+path+' for export.');
    return asBlob ? dataUrl(await response.blob()) : response.text();
  }
  async function standalone(input) {
    const project={...validate(input),id:newId()};
    let html=original;
    if (!html) {
      const template=await read('index.html');
      const scripts=[...template.matchAll(/<script defer src="([^"]+)"><\/script>/g)];
      const sheets=[...template.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)];
      const files=[...sheets.map(s=>s[1]),...scripts.map(s=>s[1]),'art/DM-OFL.txt','art/Cormorant-OFL.txt'];
      const code=await Promise.all(files.map(path=>read(path)));
      const styles=code.splice(0,sheets.length).join('\n');
      const licenses=code.splice(-2).join('\n');
      const bundle=code.join('\n').replace(/<\/script/gi,'<\\/script');
      html=template.replace(/<link rel="manifest".+>/,'')
        .replace(/<link rel="stylesheet".+>/g,'')
        .replace('</head>',()=>'<style>'+styles+'</style></head>')
        .replace(/<script defer src="[^"]+"><\/script>/g,'')
        .replace('</head>',()=>'<script>document.addEventListener("DOMContentLoaded",()=>{\n'+bundle+'\n});<\/script>\n<!--\n'+licenses+'\n--></head>');
      const assets=[...new Set([...html.matchAll(/["'](art\/[^"']+\.(?:woff|webp|svg))["']/g)].map(match=>match[1]))];
      const urls=await Promise.all(assets.map(path=>read(path,true)));
      assets.forEach((path,i)=>{html=html.replaceAll(path,()=>urls[i]);});
    }
    const json=JSON.stringify(project).replace(/</g,'\\u003c').replace(/>/g,'\\u003e');
    html=html.replace(projectTag,()=>'<script type="application/json" id="edition">'+json+'<\/script>');
    download(project,html,'.html','text/html');
  }
  function exportData(project) {
    const clean=validate(project);
    download(clean,JSON.stringify(clean),'.explorey','application/json');
  }
  return {create,blank,init,put,validate,items,standalone,exportData,importFile,dataUrl,
    builtIn,bundled,persistent:()=>!!db};
})();
