'use strict';
(() => {
  const { $, audio, clamp } = Explorey;
  const tau = 2 * Math.PI;
  const hints = [
    ['Can the golden seed spin?', 'Trace a half circle around the seed. Either way works.'],
    ['The sprout looks thirsty.', 'Pull the little cloud down towards the sprout to make it rain.'],
    ['The petals are waiting for a breeze.', 'Brush sideways across the pink bud. A few little strokes work too.']
  ];
  // A layer's first fraction follows the finger. Its remaining movement is the reward.
  const travel = [.69, .56, .47];
  const ease = (value, start, end) => {
    const t = clamp((value - start) / (end - start));
    return t * t * (3 - 2 * t);
  };

  function gradient(c, x1, y1, x2, y2, ...colours) {
    const fill = c.createLinearGradient(x1, y1, x2, y2);
    colours.forEach((colour, i) => fill.addColorStop(i / (colours.length - 1), colour));
    return fill;
  }
  function paint(c, fill, stroke, width = 1.5) {
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function oval(c, x, y, rx, ry, fill, stroke, width) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, tau);
    paint(c, fill, stroke, width);
  }
  function glow(c, x, y, radius, colour) {
    const halo = c.createRadialGradient(x, y, 0, x, y, radius);
    halo.addColorStop(0, colour);
    halo.addColorStop(1, colour.slice(0, 7) + '00');
    oval(c, x, y, radius, radius, halo);
  }
  function star(c, x, y, r, colour = '#fff0b6') {
    c.beginPath();
    c.moveTo(x, y - r * 1.3);
    c.quadraticCurveTo(x + r * .09, y - r * .11, x + r, y);
    c.quadraticCurveTo(x + r * .09, y + r * .11, x, y + r * 1.3);
    c.quadraticCurveTo(x - r * .09, y + r * .11, x - r, y);
    c.quadraticCurveTo(x - r * .09, y - r * .11, x, y - r * 1.3);
    paint(c, colour);
  }
  function leaf(c, x, y, angle, size) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size, size);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-23, -35, -79, -73, 0, -144);
    c.bezierCurveTo(11, -99, 74, -80, 0, 0);
    paint(c, gradient(c, 0, 0, -20, -135, '#154663', '#19857a', '#5bce95', '#efff9a'), '#ffe394', 2);
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(12, -56, -3, -126);
    for (let i = 0; i < 3; i++) {
      const h = -29 - i * 23;
      c.moveTo(4, h);
      c.quadraticCurveTo(-19, h - 16, -26, h - 29);
      c.moveTo(4, h - 8);
      c.quadraticCurveTo(18, h - 22, 21, h - 32);
    }
    paint(c, null, '#fff8aaac', 1.8);
    c.restore();
  }

  function pot(c) {
    const gold = gradient(c, -129, 0, 129, 0, '#994e34', '#ffd67f', '#ffffca', '#e19843', '#fff8ba', '#c6773f');
    c.save();
    c.translate(0, 102);
    oval(c, 0, 129, 77, 12, gold, '#733f47', 3);
    c.beginPath();
    c.moveTo(-116, 0);
    c.bezierCurveTo(-115, 77, -93, 131, 0, 131);
    c.bezierCurveTo(93, 131, 115, 77, 116, 0);
    c.closePath();
    paint(c, gradient(c, -109, -10, 98, 93, '#172139', '#177477', '#50c1a4', '#248785', '#11456b', '#162843'), gold, 5);
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      c.beginPath();
      c.moveTo(12, 107);
      c.bezierCurveTo(51, 109, 84, 71, 84, 43);
      c.moveTo(26, 109);
      c.quadraticCurveTo(56, 111, 85, 79);
      paint(c, null, '#ffd991', 1.6);
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(46 + i * 10, 93 - i * 12);
        c.rotate(.38 - i * .31);
        oval(c, -5, -5, 4, 11, gold);
        c.restore();
      }
      star(c, 42, 59, 5);
      c.restore();
    }
    oval(c, 0, 80, 22, 29, gold, '#fff4b1');
    oval(c, 0, 80, 17, 23, gradient(c, -8, 59, 8, 100, '#31275c', '#b56298', '#ffa379'), '#7d4638', 2);
    star(c, 0, 80, 13);
    oval(c, 0, 10, 130, 34, gradient(c, 0, -8, 0, 42, '#de9754', '#81503f', '#f4b761', '#fff5bc'), '#d29357', 3);
    oval(c, 0, 0, 130, 33, gold, '#ffefbd', 2);
    oval(c, 0, 0, 117, 24, gradient(c, 0, -21, 0, 21, '#291c38', '#774147', '#bd7553'), '#6c4245', 2);
    for (let i = 0; i < 32; i++) {
      const x = 104 * Math.sin(i * 9);
      const y = Math.sin(i * 2) * 15 * Math.sqrt(1 - (x / 108) ** 2);
      oval(c, x, y, 1 + i % 5, 1 + i % 3, i % 2 ? '#502743' : '#efa966');
    }
    c.restore();
  }

  function seed(c, phase, direction, time, kick) {
    const turn = clamp(phase / travel[0]);
    const drop = ease(phase, travel[0], .94);
    const r = 133 - 54 * turn;
    const spin = direction * turn * Math.PI;
    c.save();
    c.translate(0, -66 + turn * 74 + drop * 95 + 5 * Math.sin(time * 1.8));
    c.scale(1 - drop, 1 - drop);
    glow(c, 0, 0, 176, '#ffa53180');
    c.save();
    c.scale(direction, 1);
    c.rotate(-Math.PI / 2);
    for (let i = 0; i < 40; i++) {
      const a = i * tau / 40;
      const x = r * Math.cos(a), y = r * Math.sin(a);
      if (i % 10 === 0) star(c, x, y, 8);
      else oval(c, x, y, 2.1, 2.1, '#ffdb8da1');
    }
    c.beginPath();
    c.arc(0, 0, r, 0, turn * tau);
    paint(c, null, '#ffdb76', 3);
    const guide = turn ? turn * tau : time * .8;
    const x = r * Math.cos(guide), y = r * Math.sin(guide);
    glow(c, x, y, 31, '#ffb341');
    star(c, x, y, 13);
    c.restore();
    c.rotate(spin + kick * .25);
    c.scale(1 - .45 * turn, 1 - .45 * turn);
    c.beginPath();
    c.moveTo(0, -93);
    c.bezierCurveTo(40, -54, 72, -12, 66, 27);
    c.bezierCurveTo(54, 111, -54, 111, -66, 27);
    c.bezierCurveTo(-72, -12, -40, -54, 0, -93);
    const gold = gradient(c, -45, -68, 46, 69, '#fffcc3', '#b55c3e', '#fff2a2', '#eaa44d');
    paint(c, gradient(c, -55, -44, 44, 77, '#fffecb', '#ffcb5f', '#ff9653', '#b54d6f', '#ffbf79'), gold, 7);
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      c.beginPath();
      c.moveTo(0, -80);
      c.bezierCurveTo(5, -33, 43, -1, 41, 28);
      c.quadraticCurveTo(39, 63, 0, 76);
      c.bezierCurveTo(32, 44, 2, 12, 24, -6);
      paint(c, null, '#ffefa1', 2.8);
      c.beginPath();
      c.moveTo(0, 77);
      c.quadraticCurveTo(61, 54, 55, 0);
      paint(c, null, '#fff2ac', 2.2);
      c.restore();
    }
    glow(c, 0, 9, 49, '#ffed75');
    star(c, 0, 9, 26, '#fffde6');
    star(c, -40, -17, 7, '#ffffff');
    star(c, 30, 41, 5, '#ffffff');
    c.restore();
  }

  function cloud(c, phase, time, kick) {
    const fade = ease(phase, .71, 1) * (1 - ease(phase, 1.63, 1.94));
    const pull = ease(phase, 1, 1.56);
    const y = -153 + pull * 73 + 5 * Math.sin(time * 2) + 12 * kick;
    c.save();
    c.globalAlpha = fade;
    const rain = ease(phase, 1, 1.27);
    for (let i = 0; i < 15; i++) {
      const fraction = (time * 1.9 + i * .39) % 1;
      const x = Math.sin(i * 4.94) * 83;
      const height = 95 - y - 43;
      const dy = rain ? fraction * height : 18 + (i % 3) * 8 + 4 * Math.sin(time * 2 + i);
      if (!rain && i > 4) break;
      c.save();
      c.translate(x, y + 43 + dy);
      c.scale(1 - rain * .4, 1 - rain * .35);
      c.beginPath();
      c.moveTo(0, -13);
      c.bezierCurveTo(-25, 16, 25, 16, 0, -13);
      paint(c, '#78dafa', '#e6fffd', 1.9);
      oval(c, -2, -2, 1.8, 3.5, 'white');
      c.restore();
    }
    c.translate(0, y);
    c.scale(.8 + .2 * fade, .8 + .2 * fade - .1 * pull);
    glow(c, 0, -12, 160, '#ffeba76b');
    c.beginPath();
    c.moveTo(-93, 42);
    c.bezierCurveTo(-167, 38, -152, -49, -88, -41);
    c.bezierCurveTo(-77, -83, -39, -75, -35, -66);
    c.bezierCurveTo(-1, -117, 78, -100, 83, -42);
    c.bezierCurveTo(148, -55, 177, 37, 101, 42);
    c.closePath();
    paint(c, gradient(c, 0, -93, 0, 42, '#fff9de', '#fff2ec', '#e4d1ff', '#9682d7'), '#ffebc2', 3);
    glow(c, 23, -46, 57, '#fffef4');
    glow(c, -84, -12, 34, '#fff7f1');
    for (const sign of [-1, 1]) {
      const x = 39 * sign;
      oval(c, x * 1.45, 12, 14, 7, '#f586a895');
      oval(c, x, -4, 6, 9 - 6 * pull, '#3c2e60');
      oval(c, x - 2, -6, 2, 2, 'white');
    }
    c.beginPath();
    c.moveTo(-11, 6);
    c.quadraticCurveTo(0, 21 + 8 * pull, 11, 6);
    paint(c, null, '#583f79', 4);
    star(c, 91, -22, 10, 'white');
    c.restore();
  }

  function petals(c, count, radius, spread, offset, palette) {
    const fill = gradient(c, 0, -radius, 0, 0, ...palette);
    const width = radius * (.3 + spread * .09);
    for (let i = 0; i < count; i++) {
      c.save();
      c.rotate(((i / count - .5) * tau + offset) * spread);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-.16 * width, -.12 * radius, -1.62 * width, -.74 * radius, 0, -radius);
      c.bezierCurveTo(1.62 * width, -.74 * radius, .16 * width, -.12 * radius, 0, 0);
      paint(c, fill, '#ffe4a9', 1.6);
      c.beginPath();
      c.moveTo(0, -.46 * radius);
      c.quadraticCurveTo(-.35 * width, -.71 * radius, 0, -.92 * radius);
      c.quadraticCurveTo(-.18 * width, -.67 * radius, 0, -.46 * radius);
      paint(c, '#fff5bb5e');
      if (i % 2 === 0 && spread > .6) {
        oval(c, width * .2, -.84 * radius, 2.2, 2.2, '#ffffc9');
        oval(c, width * .31, -.78 * radius, 1.5, 1.5, '#fffcc7');
      }
      c.restore();
    }
  }
  function butterfly(c, time, open) {
    c.save();
    c.translate(154 + 25 * Math.sin(time * 1.1), -175 + 28 * Math.sin(time * 2.19));
    c.rotate(-.96 + .25 * Math.sin(time));
    c.scale(open, open);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side * (.68 + .31 * Math.cos(12.8 * time)), 1);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(21, -51, 70, -47, 27, -3);
      c.bezierCurveTo(43, 20, 12, 42, 0, 0);
      paint(c, gradient(c, 0, -33, 30, 13, '#fffec0', '#64f7e4', '#1852ad'), '#ffdfa1', 2);
      oval(c, 27, -20, 5, 5, '#e9ffff');
      oval(c, 19, 8, 3, 4, '#fffca4');
      c.beginPath();
      c.moveTo(0, -7);
      c.quadraticCurveTo(2, -17, 9, -25);
      paint(c, null, '#ffedb7', 1.7);
      c.restore();
    }
    oval(c, 0, 0, 3.6, 16, '#ffdb79', '#a34a39');
    c.restore();
  }
  function bloom(c, phase, time, kick) {
    const amount = ease(phase, 1.72, 2);
    if (!amount) return;
    const spread = ease(phase, 2, 2.82);
    const wave = Math.sin(time * 1.2) * .045;
    c.save();
    c.translate(0, -67 - spread * 16);
    c.rotate(wave + kick * .12);
    c.scale(amount, amount);
    glow(c, 0, -39, 200, '#ff919144');
    petals(c, 12, 125 + spread * 19, .115 + spread * .885, 0, ['#ffd89d', '#ff7d95', '#ce386d', '#97365f']);
    petals(c, 9, 112, .125 + spread * .875, .35, ['#fff4b9', '#ffa679', '#fa5e82', '#be395e']);
    petals(c, 7, 76, .135 + spread * .865, -.25, ['#fff5c4', '#ffcd62', '#fd804b']);
    if (spread < .4) {
      c.save();
      c.globalAlpha = 1 - ease(spread, 0, .4);
      c.beginPath();
      c.moveTo(0, -137);
      c.bezierCurveTo(17, -91, 92, -116, 0, -2);
      c.bezierCurveTo(-46, -42, -55, -87, 0, -137);
      paint(c, gradient(c, -28, -98, 20, -45, '#ffdf92', '#ff91a2', '#e94d65'), '#fff4bc', 2);
      c.beginPath();
      c.moveTo(0, -137);
      c.bezierCurveTo(-1, -79, 33, -76, 0, -2);
      c.bezierCurveTo(-19, -60, -62, -26, -53, -93);
      c.quadraticCurveTo(-32, -99, 0, -137);
      paint(c, gradient(c, -30, -116, 13, -12, '#fff2ab', '#ff9a85', '#c9426c'), '#ffefc2', 2);
      star(c, -21, -90, 8);
      c.restore();
    }
    const core = 34 * spread;
    if (core) {
      oval(c, 0, 0, core, core, gradient(c, -16, -22, 15, 31, '#fffac8', '#ffc357', '#d35654'), '#fff4be', 3);
      for (let i = 0; i < 16; i++) {
        const angle = i * tau / 16;
        oval(c, Math.cos(angle) * core * .81, Math.sin(angle) * core * .81, 2, 2, '#fffbac');
      }
      star(c, 0, 0, core * .6, '#ffffce');
    }
    if (spread < .9) {
      const size = .51 * (1 - ease(spread, .5, .9));
      leaf(c, 0, 12, -.8, size);
      leaf(c, 0, 12, .8, size);
    }
    c.restore();
    if (phase >= 2 && phase < 2.46) {
      const x = Math.sin(time * 1.9) * 117;
      glow(c, x, -113, 36, '#ffdd83bf');
      star(c, x, -113, 15);
    }
  }
  function plant(c, phase, time, kick) {
    const sprout = ease(phase, .83, 1);
    const height = ease(phase, 1.18, 1.92);
    const heightY = 105 - (14 + height * 187) * sprout;
    c.beginPath();
    c.moveTo(0, 105);
    c.bezierCurveTo(40 * height, 72, -46 * height, heightY + 40 * height, 0, heightY);
    paint(c, null, '#185863', 16);
    paint(c, null, gradient(c, -17, 0, 17, 0, '#4eaf8a', '#bbec80', '#448276'), 11);
    leaf(c, 11 * height, 88 - height * 13, 1.13 + .03 * Math.sin(time * 2), sprout * (.58 + height * .6));
    leaf(c, 10 * height, 88 - height * 31, -1.15 + .03 * Math.sin(time * 2 + .9), sprout * (.7 + height * .52));
    bloom(c, phase, time, kick);
  }

  function draw(c, phase, direction, time, kick, sparkle) {
    c.clearRect(-300, -300, 600, 600);
    glow(c, 0, 51, 249, '#ffbe611d');
    const open = ease(phase, 2.45, 3);
    for (let i = 0; i < 24; i++) {
      const alpha = .6 + .4 * Math.sin(time * 2 + i * 11);
      const angle = i * 2.4 + .055 * time;
      const distance = 157 + (i * 7 % 10) * 9;
      const x = distance * Math.cos(angle), y = distance * Math.sin(angle) - 18;
      const r = alpha * (2 + i % 4 + open * 4);
      glow(c, x, y, r * 3.7, '#ffc75765');
      star(c, x, y, r);
    }
    pot(c);
    if (phase < .94) seed(c, phase, direction, time, kick);
    if (phase > .83) plant(c, phase, time, kick);
    if (phase > .71 && phase < 1.94) cloud(c, phase, time, kick);
    if (open > 0) butterfly(c, time, open);
    if (sparkle && !Explorey.calm) {
      const {x, y, age} = sparkle;
      c.save();
      c.globalAlpha = 1 - age;
      for (let i = 0; i < 26; i++) {
        const radius = age * (64 + i % 11 * 8) * (1 + open * .6);
        const a = i * 2.4 + age * .31;
        star(c, x + radius * Math.cos(a), y + radius * Math.sin(a) + age * age * 24, 2 + i % 6);
      }
      c.restore();
    }
  }

  function context(board) {
    const c = board.getContext('2d');
    c.setTransform(board.width / 600, 0, 0, board.height / 600, board.width / 2, board.height / 2);
    c.lineCap = 'round';
    return c;
  }
  function preview(board) {
    draw(context(board), 3, 1, 0, 0);
  }

  function mount({ changed, save }) {
    const board = $('board');
    board.width = board.height = 1200;
    const c = context(board);
    const listeners = new AbortController();
    let stage = 0, progress = 0, direction = 1;
    let drag, animation, sparkle;

    function phaseAt(now) {
      if (animation) {
        const ratio = clamp((now - animation.start) / animation.duration);
        if (!Explorey.calm && ratio < 1) return animation.from + (stage - animation.from) * ratio;
        animation = null;
      }
      return stage + (travel[stage] || 0) * progress;
    }
    function cancel() {
      drag = null;
    }
    function place(data) {
      cancel();
      animation = sparkle = null;
      stage = clamp(Math.trunc(Number(data?.stage) || 0), 0, 3);
      progress = stage < 3 ? clamp(Number(data?.progress) || 0, 0, .99) : 0;
      direction = data?.direction < 0 ? -1 : 1;
    }
    function scrub(n) {
      const start = performance.now();
      const from = phaseAt(start);
      place({stage:n});
      animation = {from, start, duration:300};
    }
    function advance() {
      const now = performance.now();
      const from = phaseAt(now);
      const duration = [730, 940, 1130][stage];
      audio.play(['seed', 'rain', 'bloom'][stage]);
      place({stage:stage + 1, direction});
      animation = {from, start:now, duration};
      sparkle = {x:0, y:stage === 3 ? -90 : 84, start:now};
      changed(true);
    }
    function point(e) {
      const box = board.getBoundingClientRect();
      return {x:600 * (e.clientX - box.left) / box.width - 300, y:600 * (e.clientY - box.top) / box.height - 300};
    }
    function down(e) {
      if (drag || e.button !== 0) return;
      const p = point(e);
      board.setPointerCapture(e.pointerId);
      const active = [
        Math.hypot(p.x, p.y + 66 - 74 * progress) < 210,
        Math.abs(p.x) < 195 && p.y < -9,
        Math.abs(p.x) < 223 && p.y > -247 && p.y < 43
      ][stage];
      drag = {id:e.pointerId, active, last:p, initialProgress:progress};
      sparkle = {...p, start:performance.now()};
    }
    function move(e) {
      if (!drag?.active || drag.id !== e.pointerId) return;
      const p = point(e);
      const last = drag.last;
      let delta = 0;
      if (stage === 0) {
        const y = -66 + 74 * progress;
        const a = Math.atan2(last.y - y, last.x);
        const b = Math.atan2(p.y - y, p.x);
        const rotation = Math.atan2(Math.sin(b - a), Math.cos(b - a));
        if (Math.hypot(last.x, last.y - y) > 20 && Math.hypot(p.x, p.y - y) > 20 && Math.abs(rotation) < 2) {
          if (!progress) direction = Math.sign(rotation) || 1;
          delta = rotation * direction / 2.52;
        }
      } else if (stage === 1) {
        delta = (p.y - last.y) / 94;
      } else if (stage === 2) {
        delta = Math.abs(p.x - last.x) / 144;
      }
      drag.last = p;
      if (!delta) return;
      animation = null;
      const previous = progress;
      progress = clamp(progress + delta);
      if (progress === 1) return advance();
      if (Math.floor(previous * 5) !== Math.floor(progress * 5)) audio.play('tick');
    }
    function up(e) {
      if (!drag || drag.id !== e.pointerId) return;
      if (e.type === 'pointerup') {
        move(e);
        if (drag && stage < 3 && progress <= drag.initialProgress) audio.play('softTouch');
      }
      cancel();
      save();
    }
    function key(k) {
      if (stage >= 3) return;
      animation = null;
      if (stage === 0 && k === 'ArrowLeft') direction = -1;
      advance();
    }
    for (const [name, handler] of Object.entries({pointerdown:down, pointermove:move, pointerup:up, pointercancel:up, lostpointercapture:up})) {
      board.addEventListener(name, handler, {signal:listeners.signal});
    }
    return {
      place, cancel, key, scrub,
      hint:index => hints[stage]?.[index],
      layer:() => stage,
      checkpoint:n => ({stage:n}),
      snapshot:() => ({stage, progress, direction}),
      draw(now) {
        let kick = 0;
        if (sparkle) {
          sparkle.age = clamp((now - sparkle.start) / 830);
          if (sparkle.age >= 1) sparkle = null;
          else if (!Explorey.calm) kick = Math.sin(sparkle.age * 11) * (1 - sparkle.age) ** 2;
        }
        draw(c, phaseAt(now), direction, Explorey.calm ? 0 : now / 1000, kick, sparkle);
      },
      destroy() {listeners.abort();}
    };
  }
  Explorey.modules.set('garden', {count:3, title:'Pocket Garden', glyph:'flower', finishedStage:3, mount, preview});
})();
