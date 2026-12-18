'use strict';
Explorey.audio = (() => {
  const { $,settings,icon,notify } = Explorey;
  let enabled = settings.get('sound',true);
  let context, output, recording, utterance;

  function unlock() {
    if (!enabled || !window.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.gain.value = .6;
      output.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume().catch(()=>{});
  }
  function tone(frequency, delay=0, volume=.085, length=1.45) {
    if (!enabled || !context) return;
    const t = context.currentTime + delay;
    for (const harmonic of [1,2.008,3.01]) {
      const wave = context.createOscillator();
      wave.frequency.value = frequency * harmonic;
      const level = context.createGain();
      level.gain.setValueAtTime(.0001,t);
      level.gain.exponentialRampToValueAtTime(volume/(harmonic*harmonic),t+.012);
      level.gain.exponentialRampToValueAtTime(.0001,t+length/harmonic);
      wave.connect(level).connect(output);
      wave.start(t);
      wave.stop(t+length+.02);
    }
  }
  const scores = {
    glass:[523,784], click:[1175], latch:[392,587,784], chime:[523,659,784,1046],
    bind:[261.6,392,523,659,784,988,1046,1568], page:[440,659,880], open:[587,880]
  };
  function play(name) {
    if (name === 'tick') return tone(1046,0,.028,.18);
    const notes = scores[name] || scores.glass;
    notes.forEach((f,i)=>tone(f,i*(name==='bind' ? .15 : .085),name==='click' ? .04 : .087,name==='bind' ? 3.6 : 1.4));
  }
  function stop() {
    if (recording) recording.pause();
    if (utterance) window.speechSynthesis?.cancel();
    recording = utterance = null;
  }
  function narrate(page) {
    stop();
    if (!enabled) return notify('Turn on sound to play the narration.');
    if (page.audio) {
      const clip = recording = new Audio(page.audio);
      clip.play().catch(() => {
        if (clip === recording) notify('Tap the sound wave to retry this recording.');
      });
    } else if (page.speak && page.text) {
      if (!window.speechSynthesis) return notify('This browser has no reading voice.');
      utterance = new SpeechSynthesisUtterance(page.text);
      utterance.rate = .92;
      speechSynthesis.speak(utterance);
    }
  }
  function reflect() {
    $('sound').replaceChildren(icon(enabled?'sound':'mute'));
    $('sound').title = enabled ? 'Mute sound' : 'Enable sound';
    $('sound').setAttribute('aria-label',$('sound').title);
  }
  $('sound').onclick = () => {
    enabled = !enabled;
    settings.set('sound',enabled);
    reflect();
    if (output) output.gain.value = enabled ? .6 : 0;
    if (!enabled) return stop();
    unlock();
    play('glass');
  };
  window.addEventListener('pointerdown',unlock,{capture:true});
  window.addEventListener('keydown',unlock);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) stop(); });
  reflect();
  return { play,stop,narrate };
})();
