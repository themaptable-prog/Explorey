'use strict';
Explorey.audio = (() => {
  const { $,settings,icon,notify } = Explorey;
  const button = $('sound');
  const themes = {
    moon:   {root:261.63, shimmer:.26, sustain:1, touch:[523, 508, .39]},
    heart:  {root:293.66, shimmer:.22, sustain:1.08, touch:[440, 415, .42]},
    tide:   {root:220,    shimmer:.15, sustain:1.2, touch:[466, 349, .46]},
    garden: {root:329.63, shimmer:.3,  sustain:.65, touch:[392, 466, .29]},
    book:   {root:196,    shimmer:.1,  sustain:.9, touch:[370, 370, .30]}
  };
  let timbre = themes.moon;
  let enabled = settings.get('sound',true);
  let context, output, noise, recording, utterance;
  const active = new Set();
  const lastPlayed = new Map();
  const cooldown = {
    softTouch:1200, tick:140, gear:65, click:60, beam:230, rain:950, pour:740, tide:950,
    wind:1100, chain:160, crack:260, heart:5500, bind:900, bloom:900
  };

  function volume() {
    if (!output) return;
    const level = !enabled || document.hidden ? 0 : recording || utterance ? .16 : .65;
    output.gain.setTargetAtTime(level,context.currentTime,.02);
  }
  function unlock() {
    if (!enabled || document.hidden) return;
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) return;
    if (!context || context.state==='closed') {
      // A denied audio session should leave the puzzle and recorded voice usable.
      try {
        context = new AudioEngine();
        output = context.createGain();
        output.gain.value = 0;
        output.connect(context.destination);
        noise = null;
        volume();
      } catch {
        context = output = null;
        return;
      }
    }
    if (context.state==='suspended' || context.state==='interrupted') context.resume().catch(()=>{});
  }
  function silence() {
    for (const source of active) source.stop();
    active.clear();
    lastPlayed.clear();
  }
  function theme(kind) {
    silence();
    timbre = themes[kind] || themes.moon;
  }

  // All timings use the audio clock. A short attack keeps taps soft even on headphones.
  function envelope(source, start, duration, level, attack, filter) {
    const amp = context.createGain();
    const peak = start+attack;
    amp.gain.setValueAtTime(0,start);
    amp.gain.linearRampToValueAtTime(level,peak);
    amp.gain.exponentialRampToValueAtTime(.00001,start+duration);
    if (filter) source.connect(filter);
    (filter || source).connect(amp).connect(output);
    active.add(source);
    source.onended = () => active.delete(source);
    source.start(start);
    source.stop(start+duration);
  }
  function tone(hz, delay, duration, level, endHz=hz) {
    const start = context.currentTime+delay;
    const wave = context.createOscillator();
    wave.frequency.setValueAtTime(hz,start);
    if (endHz!==hz) wave.frequency.exponentialRampToValueAtTime(endHz,start+duration*.65);
    envelope(wave,start,duration,level,Math.min(.012,duration*.09));
  }
  function phrase(notes, gap=.095, level=.09, sustain=1.55, delay=0) {
    notes.forEach((note,i)=>{
      const hz = timbre.root * 2**(note/12);
      const length = sustain*timbre.sustain;
      const time = delay+i*gap;
      tone(hz,time,length,level);
      // Slightly stretch the second partial for the sound of struck glass.
      tone(hz*2.012,time,length*.48,level*timbre.shimmer);
    });
  }
  function air(from, to, duration, level, attack, delay=0) {
    if (!noise) {
      noise = context.createBuffer(1,context.sampleRate*2,context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
    }
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    const start = context.currentTime+delay;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from,start);
    filter.frequency.exponentialRampToValueAtTime(to,start+duration*.75);
    envelope(source,start,duration,level,attack,filter);
  }
  function droplets(count) {
    for (let i=0; i<count; i++) {
      const hz = timbre.root*(1.5+Math.random()*1.6);
      tone(hz,i*.085+Math.random()*.04,.16,.072,hz*2.2);
    }
  }
  function finale() {
    // Repeat the opening glass interval across the two halves, then resolve together.
    air(350,1600,1.9,.13,.58);
    phrase([-12,0,7],.07,.12,3);
    phrase([12,19,21,16],.27,.11,2,.18);
    phrase([12,19,21,16],.27,.047,2,1.23);
    phrase([2,9,14],.08,.09,2.5,2.06);
    phrase([16,19,24,26],.23,.1,1.75,2.42);
    phrase([0,7,12,16,19,24],.075,.086,1.85,3.42);
  }

  const melodies = {
    glass:[12,19], latch:[7,14,19], chime:[12,16,19,24], open:[14,21],
    focus:[7,19,24], catch:[7,12,19], colour:[12,19,21,28], seal:[0,7,12,19]
  };
  function play(name) {
    if (!enabled || document.hidden || !context || context.state==='closed') return;
    const now = performance.now();
    if (now - (lastPlayed.get(name) ?? -Infinity) < (cooldown[name] ?? 105)) return;
    if (name==='heart') silence();
    // Bound the number of simultaneous voices when a pointer crosses many detents.
    if (active.size>=64) return;
    lastPlayed.set(name,now);
    const root = timbre.root;
    switch (name) {
      case 'softTouch': {
        const [hz, endHz, length] = timbre.touch;
        const start = context.currentTime;
        const wave = context.createOscillator();
        wave.frequency.setValueAtTime(hz,start);
        wave.frequency.exponentialRampToValueAtTime(endHz,start+length*.65);
        envelope(wave,start,length,.06,.038);
        return;
      }
      case 'tick': return tone(root*2,0,.15,.037);
      case 'click':
        air(2500,800,.09,.19,.003);
        return tone(root*4.5,0,.22,.075);
      case 'bind': return phrase([0,7,12,16,19,23,24,31],.15,.082,3.2);
      case 'page':
        air(900,2900,.62,.13,.13);
        return phrase([9,16,21],.07,.06,.92);
      case 'seed':
        tone(root*.6,0,.19,.13,root*.42);
        return phrase([7,12,16],.073,.09,1.1,.08);
      case 'rain':
        air(1400,3900,1.6,.1,.42);
        return droplets(12);
      case 'bloom': return phrase([0,7,12,16,19,24,28,31],.13,.093,2.95);
      case 'beam': return tone(root*1.5,0,.51,.058,root*4);
      case 'water': return droplets(2);
      case 'pour':
        air(720,2200,1.4,.18,.38);
        return droplets(9);
      case 'tide':
        air(1300,280,1.95,.23,.64);
        return phrase([0,7,14],.17,.073,1.55);
      case 'gear':
        air(1400,500,.12,.16,.005);
        return tone(root,0,.14,.1,root*.65);
      case 'spring': return tone(root*.64,0,.31,.12,root*4.2);
      case 'miss': return tone(root*2,0,.45,.076,root*.87);
      case 'wind': return air(390,1510,1.95,.22,.72);
      case 'crack':
        air(2800,780,.35,.29,.003);
        return phrase([28,24,31,19],.042,.068,.83,.03);
      case 'chain':
        air(3300,1200,.12,.16,.006);
        return phrase([19,26,24],.063,.068,.45);
      case 'heart': return finale();
      default: return phrase(melodies[name] || melodies.glass);
    }
  }

  function stop() {
    const clip = recording;
    const speech = utterance;
    recording = utterance = null;
    clip?.pause();
    if (speech) window.speechSynthesis.cancel();
    volume();
  }
  function narrate(page) {
    stop();
    if (document.hidden) return;
    if (!enabled) return notify('Turn on sound to play the narration.');
    if (page.audio) {
      const clip = recording = new Audio(page.audio);
      volume();
      const failed = () => {
        if (clip!==recording) return;
        stop();
        notify('Tap the sound wave to retry this recording.');
      };
      clip.onended = () => { if (clip===recording) stop(); };
      clip.onerror = failed;
      clip.play().catch(failed);
    } else if (page.speak && page.text) {
      const speech = window.speechSynthesis;
      if (!speech || !window.SpeechSynthesisUtterance) return notify('This browser has no reading voice.');
      const line = utterance = new SpeechSynthesisUtterance(page.text);
      const voice = page.voice && speech.getVoices().find(item=>item.name===page.voice);
      if (voice) {
        line.voice = voice;
        line.lang = voice.lang;
      }
      line.rate = .92;
      line.onend = line.onerror = event => {
        if (line!==utterance) return;
        utterance = null;
        volume();
        if (event.error) notify('This device could not read the text. Try another voice.');
      };
      volume();
      speech.speak(line);
    }
  }
  function reflect() {
    button.replaceChildren(icon(enabled?'sound':'mute'));
    button.title = enabled ? 'Mute sound' : 'Enable sound';
    button.setAttribute('aria-label',button.title);
  }
  function pause() {
    stop();
    silence();
    if (context?.state==='running') context.suspend().catch(()=>{});
  }
  button.onclick = () => {
    enabled = !enabled;
    settings.set('sound',enabled);
    reflect();
    if (!enabled) return pause();
    unlock();
    volume();
    play('glass');
  };
  window.addEventListener('pointerdown',unlock,{capture:true});
  // Touch browsers can wait until the finger lifts to grant audio activation.
  window.addEventListener('pointerup',unlock,{capture:true});
  window.addEventListener('keydown',unlock);
  window.addEventListener('pagehide',pause);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) pause(); else volume(); });
  reflect();
  return { play,stop,narrate,theme };
})();
