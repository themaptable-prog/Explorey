'use strict';
(() => {
  const { $, audio, clamp } = Explorey;
  const tau = Math.PI * 2;
  const checkpoints = [0, 2, 4, 7, 11, 14];
  const pivot = { x: 0, y: -18 };
  const west = { x: -143, y: -134 };
  const east = { x: 143, y: -134 };
  const shells = [
    { x: -142, y: 56, colour: '#66f4df' },
    { x: 0, y: 122, colour: '#ffcf73' },
    { x: 142, y: 56, colour: '#ff9acb' }
  ];
  const sounds = ['water', 'latch', 'beam', 'focus', 'glass', 'chime', 'tide',
    'water', 'colour', 'colour', 'chime', 'focus', 'pour', 'bind'];
  const clues = [
    ['A single drop holds the tide.', 'Drag the blue drop up the right rim until the water lifts the float.'],
    ['The float fits a circle on the water.', 'Slide the gold float to the centre of the pool.'],
    ['The brightest star hangs by a thread.', 'Pull the top star down into the small diamond below it.'],
    ['The mirror sends starlight where you lead it.', 'Drag from the centre of the mirror to the star at the upper left.'],
    ['Each shell can keep a little starlight.', 'Drag from the mirror to each dark shell. Release the beam on one shell at a time.'],
    ['The markings are clearer at low tide.', 'Drag the blue drop down the right rim to reveal three engraved signs.'],
    ['An echo of each shell’s sign floats above it.', 'Tap each shell until its sign matches the one above it. A match locks in place.'],
    ['The first star has a twin across the glass.', 'Drag from the central mirror to the star at the upper right.'],
    ['Three shells have become one. Bring it to the surface.', 'Raise the blue drop on the right edge again.'],
    ['A pearl is waiting beneath the lid.', 'Drag the golden edge of the shell upwards until the shell opens.']
  ];
  const clueIndex = [0, 1, 2, 3, 4, 4, 4, 5, 6, 6, 6, 7, 8, 9];
  const layerFor = stage => checkpoints.filter(stop => stage >= stop).length - 1;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const bearing = p => Math.atan2(p.y - pivot.y, p.x - pivot.x);
  const mix = (a, b, amount) => a + (b - a) * amount;
  const smooth = t => t * t * (3 - 2 * t);
  const polar = (angle, radius) => ({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
  const dropAt = level => polar(Math.asin(level / 235), 235);
  const litCount = mask => shells.filter((_, i) => mask & (1 << i)).length;
  const matching = marks => marks.filter((mark, i) => mark === i).length;

  function restore(data) {
    const stage = clamp(Math.trunc(Number(data?.stage) || 0), 0, 14);
    const count = clamp(stage - 4, 0, 3);
    const mask = (data?.mask | 0) & 7;
    const marks = [1, 0, 1];
    for (let i = 0; i < clamp(stage - 8, 0, 3); i++) marks[i] = i;
    const saved = data?.marks;
    const valid = Array.isArray(saved) && saved.length === 3 && saved.every(n => [0, 1, 2].includes(n));
    return {
      stage,
      mask: litCount(mask) === count ? mask : (1 << count) - 1,
      marks: valid && matching(saved) === matching(marks) ? saved.slice() : marks,
      angle: Number.isFinite(data?.angle) ? data.angle : stage >= 12 ? bearing(east) : stage >= 4 ? bearing(west) : -.35
    };
  }

  // Each pose derives from the same milestones used for loading and studio scrubbing.
  function pose(state) {
    const { stage, angle } = state;
    return {
      level: stage === 0 ? 84 : stage >= 8 && stage < 13 ? 168 : pivot.y,
      floatX: stage < 2 ? -98 : 0,
      starY: stage < 3 ? -209 : stage < 12 ? -151 : -189,
      angle,
      mirror: stage >= 2 && stage < 12 ? 1 : 0,
      beam: stage >= 3 && stage < 12 ? 1 : 0,
      west: stage >= 3 ? 1 : 0,
      east: stage >= 11 ? 1 : 0,
      shells: stage >= 4 && stage < 12 ? 1 : 0,
      signs: stage >= 8 && stage < 12 ? 1 : 0,
      clam: stage >= 12 ? 1 : 0,
      open: stage === 14 ? 1 : 0
    };
  }

  function gradient(c, x, y, endX, endY, colours) {
    const g = c.createLinearGradient(x, y, endX, endY);
    colours.forEach((colour, i) => g.addColorStop(i / (colours.length - 1), colour));
    return g;
  }
  function gold(c, size) {
    return gradient(c, -size, -size, size, size,
      ['#cc8350', '#fff3b6', '#e6a35d', '#fff3c8', '#c1754d', '#ffd68a', '#f9f0af']);
  }
  function fill(c, paint) {
    c.fillStyle = paint;
    c.fill();
  }
  function stroke(c, paint, width = 1) {
    c.strokeStyle = paint;
    c.lineWidth = width;
    c.stroke();
  }
  function disk(c, x, y, r, paint) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    fill(c, paint);
  }
  function arc(c, x, y, radius, colour, width, start = 0, end = tau) {
    c.beginPath();
    c.arc(x, y, radius, start, end);
    stroke(c, colour, width);
  }
  function line(c, a, b, colour, width) {
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    stroke(c, colour, width);
  }
  function glow(c, x, y, radius, colour) {
    const halo = c.createRadialGradient(x, y, 0, x, y, radius);
    halo.addColorStop(0, colour);
    halo.addColorStop(1, colour.slice(0, 7) + '00');
    disk(c, x, y, radius, halo);
  }
  function sparkle(c, x, y, r, paint = '#fffbdf') {
    c.beginPath();
    c.moveTo(x, y - r * 1.4);
    c.quadraticCurveTo(x, y, x + r, y);
    c.quadraticCurveTo(x, y, x, y + r * 1.4);
    c.quadraticCurveTo(x, y, x - r, y);
    c.quadraticCurveTo(x, y, x, y - r * 1.4);
    fill(c, paint);
  }
  function gem(c, x, y, r, colour) {
    c.save();
    c.translate(x, y);
    disk(c, 0, 0, r + 2, '#372338');
    disk(c, 0, 0, r + 1, gold(c, r));
    const glass = c.createRadialGradient(-r * .33, -r * .48, 0, 0, 0, r);
    glass.addColorStop(0, '#fffce4');
    glass.addColorStop(.28, colour);
    glass.addColorStop(.77, '#24466e');
    glass.addColorStop(1, colour);
    disk(c, 0, 0, r * .8, glass);
    c.restore();
  }

  // Cache the finely engraved rim and enamel ground independently of the changing tide.
  let enamel;
  function makeEnamel() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1200;
    const c = canvas.getContext('2d');
    c.setTransform(2, 0, 0, 2, 600, 600);
    const metal = gold(c, 234);
    glow(c, 0, 0, 285, '#182455ce');
    disk(c, 0, 0, 228, gradient(c, -65, -221, 65, 209,
      ['#15284dfa', '#104667de', '#336b85f2', '#144468', '#16254e']));
    glow(c, -72, -102, 209, '#5ddbd73d');
    for (let n = 1; n <= 95; n++) {
      const p = polar(n * 2.4, 24 + Math.sqrt(n / 95) * 176);
      disk(c, p.x, p.y, n % 3 * .42 + .5, '#ffe6b985');
      if (n % 13 === 0) sparkle(c, p.x, p.y, 5, '#ffebbcaa');
    }
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      for (let j = 0; j < 4; j++) {
        const x = 86 + j * 6, y = 192 - j * 6;
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(123 - 17 * j, 94, 154 + 22 * j, 92, 155 + 13 * j, 9 - j * 27);
        c.bezierCurveTo(150 + 22 * j, 80, 108 - 17 * j, 96, x, y);
        fill(c, '#59c9bc55');
        stroke(c, '#9bead866', .85);
      }
      c.restore();
    }
    arc(c, 0, 0, 222, '#3d2843', 9);
    arc(c, 0, 0, 224, metal, 5);
    arc(c, 0, 0, 219, '#ffde93', 1.4);
    arc(c, 0, 0, 235, '#e0b47bb0', 1.2);
    arc(c, 0, 0, 244, '#fae9b183', .9);
    for (let n = 0; n < 72; n++) {
      c.rotate(tau / 72);
      if (n % 3 === 0) {
        c.beginPath();
        c.moveTo(-12, -230);
        c.quadraticCurveTo(0, -248, 12, -230);
        stroke(c, metal, 1.5);
        disk(c, 0, -233, 2.6, '#fce2a2');
      } else disk(c, 0, -230, 1.25, '#ffe9bd');
    }
    for (let n = 0; n < 8; n++) {
      c.rotate(tau / 8);
      c.beginPath();
      c.moveTo(0, -259);
      c.quadraticCurveTo(7, -240, 23, -236);
      c.quadraticCurveTo(7, -233, 0, -213);
      c.quadraticCurveTo(-7, -233, -23, -236);
      c.quadraticCurveTo(-7, -240, 0, -259);
      fill(c, '#21455e');
      stroke(c, metal, 1.7);
      gem(c, 0, -236, 8, '#83e4d2');
    }
    return canvas;
  }

  function water(c, level, time) {
    c.save();
    c.beginPath();
    c.arc(0, 0, 217, 0, tau);
    c.clip();
    c.beginPath();
    c.moveTo(-222, level);
    for (let x = -222; x <= 226; x += 4) {
      const wave = 2 * Math.sin(x * .047 + time * 1.7) + 1.2 * Math.sin(x * .09 - time);
      c.lineTo(x, level + wave);
    }
    c.lineTo(222, 224);
    c.lineTo(-222, 224);
    c.closePath();
    fill(c, gradient(c, 0, level, 0, 229, ['#80ffeb', '#189fbbdc', '#176b9cce', '#134678ea']));
    stroke(c, '#d6fff8', 2.4);
    c.clip();
    for (let i = 0; i < 12; i++) {
      const x = -200 + i * 36;
      c.beginPath();
      c.moveTo(x, level);
      c.lineTo(x - 104 + 19 * Math.sin(time + i), 233);
      c.lineTo(x + 24, level);
      fill(c, '#b2ffff0e');
    }
    for (let i = 0; i < 44; i++) {
      const x = Math.cos(i * 47) * 202 + Math.sin(i + time) * 6;
      const y = 223 - ((i * 37 + time * (10 + i % 11)) % 252);
      arc(c, x, y, 1 + (i % 6) * .68, '#b9fbff8d', 1);
      disk(c, x - 1, y - 1, .87, '#e1fff9');
    }
    c.restore();
    arc(c, 0, 0, 211, '#fffedc80', 3, 3.35, 4.29);
    arc(c, 0, 0, 202, '#c7fbffd0', 1.6, 3.56, 4.03);
    arc(c, 0, 0, 211, '#fffedc90', 2.5, .8, 1.45);
  }

  function guide(c, a, b, t) {
    if (Explorey.calm) return;
    const u = (t * .56) % 1;
    c.save();
    c.globalAlpha *= Math.sin(Math.PI * u);
    const x = mix(a.x, b.x, u), y = mix(a.y, b.y, u);
    glow(c, x, y, 22, '#ffda79ac');
    sparkle(c, x, y, 7);
    c.restore();
  }
  function droplet(c, level, goal, t) {
    const position = dropAt(level);
    const imprint = goal !== null;
    arc(c, 0, 0, 235, '#211c3e', 10, -.12, .81);
    arc(c, 0, 0, 235, '#ae8564', 6, -.12, .81);
    arc(c, 0, 0, 235, '#4ca4ba', 3, -.12, .81);
    if (imprint) {
      const stop = dropAt(goal);
      arc(c, stop.x, stop.y, 16, '#fff5c6', 1.8);
      arc(c, stop.x, stop.y, 12, '#ffeb9e9a', 1);
      guide(c, position, stop, t);
      glow(c, position.x, position.y, 45, '#4fffffc9');
    }
    c.save();
    c.translate(position.x, position.y);
    c.beginPath();
    c.moveTo(0, -32);
    c.bezierCurveTo(2, -22, 20, -5, 20, 3);
    c.bezierCurveTo(20, 29, -20, 29, -20, 3);
    c.bezierCurveTo(-20, -5, -2, -22, 0, -32);
    fill(c, gradient(c, -15, -25, 10, 23, ['#dffff2', '#55f7ff', '#1975a9', '#97feef']));
    stroke(c, gold(c, 22), 3);
    sparkle(c, -4, -1, 8);
    arc(c, 0, 2, 14, '#eeffff', 1.7, .31, 1.6);
    c.restore();
  }

  function compass(c, x, y, radius, lit = false) {
    c.save();
    c.translate(x, y);
    const metal = gold(c, radius);
    if (lit) glow(c, 0, 0, radius * 2, '#ffcc66ba');
    disk(c, 0, 0, radius * .73, '#173753');
    arc(c, 0, 0, radius * .72, metal, 1.8);
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const p = polar(tau * i / 16, radius * (i % 2 ? .36 : i % 4 ? .68 : 1.15));
      c.lineTo(p.x, p.y);
    }
    c.closePath();
    fill(c, lit ? metal : '#205069');
    stroke(c, '#ffe1a5', 1.7);
    sparkle(c, 0, 0, radius * .5, lit ? '#fffde5' : '#b7fffb');
    c.restore();
  }
  function ray(c, from, to, colour = '#ffdc91') {
    line(c, from, to, colour + '27', 17);
    line(c, from, to, colour + '74', 7);
    line(c, from, to, '#fffbe0', 2);
  }
  function buoy(c, p, stage, t) {
    if (stage < 2) {
      arc(c, 0, -18, 43, '#f6ddac8c', 1.4);
      arc(c, 0, -18, 36, '#f6ddac80', 1);
      sparkle(c, 0, -18, 10, '#fff6daaf');
    }
    c.save();
    c.translate(p.floatX, mix(p.level, pivot.y, p.mirror) + (1 - p.mirror) * Math.sin(t * 2) * 2);
    const metal = gold(c, 60);
    c.beginPath();
    c.moveTo(-56, -5);
    c.quadraticCurveTo(-22, 3, 0, -38);
    c.quadraticCurveTo(22, 3, 56, -5);
    c.bezierCurveTo(45, 41, -45, 41, -56, -5);
    fill(c, gradient(c, 0, -36, 0, 32, ['#9afff4', '#28b2b5', '#125376', '#df965c']));
    stroke(c, metal, 3);
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, 26);
      c.quadraticCurveTo(12 * side, 3, 43 * side, 1);
      stroke(c, metal, 1.6);
      gem(c, 53 * side, -4, 5, '#5ffce5');
    }
    if (p.mirror > 0) {
      c.save();
      c.globalAlpha *= p.mirror;
      disk(c, 0, 0, 47, '#1b3355');
      arc(c, 0, 0, 47, metal, 2.2);
      for (let i = 0; i < 36; i++) {
        const tip = polar(i * tau / 36, 41);
        disk(c, tip.x, tip.y, i % 3 ? 1 : 2, '#fdd289');
      }
      // The mirror lies along the bisector of the incoming and outgoing rays.
      c.rotate((p.angle + Math.PI / 2) / 2);
      c.beginPath();
      c.roundRect(-60, -10, 120, 20, 9);
      fill(c, gradient(c, 0, -9, 0, 10, ['#d0ffff', '#82ebff', '#5993de', '#4e547f']));
      stroke(c, metal, 2.7);
      line(c, {x:-52,y:-5}, {x:52,y:-5}, '#f7fffa', 1.8);
      gem(c, -56, 0, 7, '#fff8be');
      gem(c, 56, 0, 7, '#fff8be');
      c.restore();
    }
    gem(c, 0, 0, 20, '#ffce61');
    sparkle(c, 0, 0, 11);
    c.restore();
  }
  function symbol(c, mark, x, y, r, colour) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    c.beginPath();
    if (mark === 0) {
      c.moveTo(.6, -.8);
      c.bezierCurveTo(-1.4, -1.2, -1.4, 1.2, .6, .8);
      c.bezierCurveTo(-.37, .6, -.37, -.6, .6, -.8);
      fill(c, colour);
    } else if (mark === 1) {
      for (let i = 0; i < 10; i++) {
        const p = polar(i * tau / 10 - Math.PI / 2, i % 2 === 0 ? 1 : .48);
        c.lineTo(p.x, p.y);
      }
      fill(c, colour);
    } else {
      for (const h of [-.25, .35]) {
        c.moveTo(-.9, h);
        c.bezierCurveTo(-.23, h - 1, .23, h + 1, .9, h);
      }
      stroke(c, colour, .22);
    }
    c.restore();
  }

  // The little rune shells and the pearl's two valves share one scalloped fan.
  function fan(c, colour) {
    const metal = gold(c, 48);
    for (let i = -4; i <= 4; i++) {
      c.save();
      c.translate(0, 29);
      c.rotate(i * .305);
      const r = 72 - i * i * 1.38;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-5, -18, -r * .16, -r * .90);
      c.quadraticCurveTo(0, -r * 1.12, r * .16, -r * .90);
      c.quadraticCurveTo(5, -18, 0, 0);
      fill(c, gradient(c, -r * .16, 0, r * .16, 0,
        ['#624169', colour, '#fff6e6', colour, '#734267']));
      fill(c, gradient(c, 0, -r, 0, 0, ['#fff2c537', '#fc9f9d0c', '#452360ac']));
      stroke(c, metal, 1.35);
      c.beginPath();
      c.moveTo(-r * .1, -r * .89);
      c.quadraticCurveTo(-r * .05, -r * .97, r * .09, -r * .92);
      stroke(c, '#fff8dfa8', 2);
      c.beginPath();
      c.moveTo(-r * .08, -r * .85);
      c.quadraticCurveTo(-2, -22, 0, -8);
      stroke(c, '#fafff777', 1.5);
      c.restore();
    }
  }
  function runeShell(c, state, p, i, selected) {
    const shell = shells[i];
    const lit = !!(state.mask & (1 << i));
    const aligned = state.marks[i] === i && state.stage >= 8;
    c.save();
    c.translate(shell.x * p.shells, mix(104, shell.y, p.shells));
    c.scale(.5 + p.shells * .5, .5 + p.shells * .5);
    c.globalAlpha *= p.shells;
    if (lit || selected) glow(c, 0, 0, 78, shell.colour + 'b8');
    fan(c, lit ? shell.colour : '#5086a5');
    if (p.signs > 0) {
      c.save();
      c.globalAlpha *= p.signs;
      disk(c, 0, -67, 20, '#123353');
      arc(c, 0, -67, 20, aligned ? shell.colour : '#ffdf9f', 1.6);
      symbol(c, i, 0, -67, 13, shell.colour);
      c.restore();
    }
    disk(c, 0, -4, 24, aligned ? shell.colour : '#163654');
    arc(c, 0, -4, 24, '#ffda9c', 2.3);
    if (state.stage >= 8) {
      symbol(c, state.marks[i], 0, -4, 16, aligned ? '#123458' : '#fff2c2');
    } else if (lit) {
      gem(c, 0, -4, 17, shell.colour);
    } else {
      sparkle(c, 0, -4, 11, shell.colour);
    }
    if (selected) arc(c, 0, -3, 52, '#fff7bf', 1.8);
    c.restore();
  }

  function treasure(c, p, t) {
    const opened = p.open;
    c.save();
    c.translate(0, mix(-9, 98, (p.level + 18) / 186));
    const size = mix(1.48, .88, (p.level + 18) / 186) * p.clam;
    c.scale(size, size);
    c.globalAlpha *= p.clam;
    if (opened > 0) {
      glow(c, 0, -6, 152, '#ffdf86c7');
      c.save();
      c.globalAlpha *= opened;
      for (let i = 0; i < 24; i++) {
        const a = i * tau / 24 + t * .055;
        const tip = polar(a, 104 + 12 * Math.sin(t * 1.75 + i));
        line(c, { x:0, y:0 }, tip, '#ffecae77', 1.25);
        sparkle(c, tip.x, tip.y, 3 + (i % 3));
      }
      c.restore();
    }
    c.save();
    c.translate(0, mix(0, -15, opened));
    c.scale(1.66, mix(.92, 1.8, opened));
    fan(c, '#f99dc0');
    c.restore();
    const jewelY = mix(27, -7, opened) + opened * Math.sin(t * 1.6) * 2;
    if (opened > 0) {
      c.save();
      c.translate(0, jewelY);
      c.scale(opened, opened);
      glow(c, 0, 0, 69, '#fffcdbc9');
      const nacre = c.createRadialGradient(-13, -18, 2, 0, 0, 38);
      ['#ffffff', '#ffefdd', '#f3c6ec', '#a899de', '#75deee', '#ffeda8']
        .forEach((colour, i) => nacre.addColorStop(i / 5, colour));
      disk(c, 0, 0, 38, nacre);
      arc(c, 0, 0, 38, '#fffae2', 1.3);
      arc(c, 0, 0, 32, '#fffef8d0', 2.5, 3.48, 4.55);
      arc(c, 0, 0, 34, '#fff4c9ad', 2.5, .12, 1.63);
      sparkle(c, -21, -23, 10 + Math.sin(t * 2));
      disk(c, -9, -21, 3.6, 'white');
      c.restore();
    }
    c.save();
    c.translate(0, 8 + opened * 18);
    c.scale(1.58, -.72);
    fan(c, '#80dfda');
    c.restore();
    const lip = 9 + opened * 19;
    c.beginPath();
    c.moveTo(-77, 2);
    c.quadraticCurveTo(0, lip * 2, 77, 2);
    stroke(c, gold(c, 75), 5);
    gem(c, 0, lip, 10, '#ffdf89');
    c.restore();
  }

  function candidates(state) {
    if (state.stage === 3) return [west];
    if (state.stage === 11) return [east];
    if (state.stage >= 4 && state.stage < 7)
      return shells.filter((_, i) => !(state.mask & (1 << i)));
    return [];
  }
  function closestTarget(state, angle) {
    return candidates(state).find(target => Math.cos(bearing(target) - angle) > .966);
  }
  function tideGoal(stage) {
    if (stage === 0 || stage === 12) return pivot.y;
    if (stage === 7) return 168;
    return null;
  }

  function drawScene(c, state, p, t, selection = -1) {
    const { stage } = state;
    c.save();
    c.clearRect(0, 0, 600, 600);
    c.translate(300, 300);
    c.lineCap = c.lineJoin = 'round';
    if (!enamel) enamel = makeEnamel();
    c.drawImage(enamel, -300, -300, 600, 600);
    water(c, p.level, t);
    if (stage === 2) {
      compass(c, 0, -151, 20);
      guide(c, {x:0,y:p.starY}, {x:0,y:-151}, t);
    }
    line(c, {x:0,y:-229}, {x:0,y:p.starY}, '#f4ca81', 3);
    if (p.beam > 0) {
      c.save();
      c.globalAlpha *= p.beam * (stage >= 7 && stage < 11 ? .32 : 1);
      const source = { x: 0, y: p.starY };
      const target = closestTarget(state, p.angle);
      const end = polar(p.angle, 193);
      end.y += pivot.y;
      ray(c, source, pivot);
      ray(c, pivot, target || end, target?.colour || '#ffdc91');
      c.restore();
    }
    compass(c, 0, p.starY, stage < 2 ? 22 : 26, stage >= 2);
    c.save();
    c.globalAlpha = p.west;
    compass(c, west.x, west.y, 19, stage >= 4);
    c.globalAlpha = p.east;
    compass(c, east.x, east.y, 19, stage >= 12);
    c.restore();
    if (p.clam < 1) {
      c.save();
      c.globalAlpha *= 1 - p.clam;
      buoy(c, p, stage, t);
      c.restore();
    }
    if (p.shells > 0) {
      for (let i = 0; i < shells.length; i++) runeShell(c, state, p, i, i === selection);
    }
    if (p.clam > 0) {
      const meeting = {x:0,y:mix(-9, 98, (p.level + 18) / 186)};
      line(c, west, meeting, '#ffefa277', 1.5);
      line(c, east, meeting, '#ffefa277', 1.5);
      treasure(c, p, t);
    }
    if (stage === 1) guide(c, {x:p.floatX,y:p.level}, pivot, t);
    if (stage === 13) guide(c, {x:0,y:10}, {x:0,y:-96}, t);
    const target = candidates(state)[0];
    if (target) guide(c, pivot, target, t);
    droplet(c, p.level, tideGoal(stage), t);
    c.restore();
  }

  function mount({ changed, save }) {
    const board = $('board');
    board.width = board.height = 1200;
    const c = board.getContext('2d');
    c.setTransform(2, 0, 0, 2, 0, 0);
    let state = restore(), drag, motion, ripple, selection = -1;
    const listeners = new AbortController();
    const point = event => {
      const box = board.getBoundingClientRect();
      return {
        x: 600 * (event.clientX - box.left) / box.width - 300,
        y: 600 * (event.clientY - box.top) / box.height - 300
      };
    };
    function cancel() {
      drag = null;
    }
    function place(data) {
      state = restore(data);
      motion = drag = ripple = null;
      selection = -1;
    }
    function view(now) {
      if (drag) return drag.pose;
      const p = pose(state);
      if (!motion) return p;
      const u = clamp((now - motion.start) / motion.duration);
      if (u >= 1 || Explorey.calm) {
        motion = null;
        return p;
      }
      const from = motion.from;
      for (const name in p) p[name] = mix(from[name], p[name], smooth(u));
      return p;
    }
    function animate(from, duration) {
      motion = Explorey.calm ? null : { from, duration, start: performance.now() };
    }
    function scrub(n) {
      const old = view(performance.now());
      place({stage:checkpoints[n]});
      animate(old, 300);
    }
    function flash(position, hit) {
      ripple = {position, hit, start:performance.now()};
    }
    function advance(from, at) {
      const previous = state.stage;
      state.stage++;
      cancel();
      selection = -1;
      audio.play(sounds[previous]);
      flash(at, true);
      animate(from, previous === 13 ? 1480 : previous === 11 ? 690 : 380);
      changed(layerFor(previous) !== layerFor(state.stage));
    }
    function tune(index, from) {
      if (state.marks[index] === index) {
        flash(shells[index], true);
        audio.play('glass');
        return;
      }
      state.marks[index] = (state.marks[index] + 1) % 3;
      if (state.marks[index] === index) advance(from, shells[index]);
      else {
        audio.play('tick');
        flash(shells[index], false);
      }
      save();
    }
    function light(target, from) {
      state.angle = bearing(target);
      const i = shells.indexOf(target);
      if (i >= 0) state.mask |= 1 << i;
      advance(from, target);
    }
    function down(e) {
      if (drag || e.button !== 0 || state.stage === 14) return;
      const { stage } = state;
      const start = point(e);
      const p = pose(state);
      let mode = 'tap';
      selection = -1;
      if (tideGoal(stage) !== null && distance(start, dropAt(p.level)) < 54) mode = 'tide';
      if (stage === 1 && distance(start, {x:p.floatX,y:p.level}) < 67) mode = 'float';
      if (stage === 2 && distance(start, {x:0,y:p.starY}) < 50) mode = 'star';
      if (candidates(state).length && distance(start, pivot) < 84) mode = 'aim';
      if (stage >= 8 && stage < 11) {
        selection = shells.findIndex(s => distance(start, s) < 59);
        if (selection >= 0) mode = 'mark';
      }
      if (stage === 13 && distance(start, {x:0,y:0}) < 125) mode = 'open';
      board.setPointerCapture(e.pointerId);
      motion = null;
      drag = { mode, start, pointer:e.pointerId, pose:p, origin:{...p} };
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.pointer) return;
      const pos = point(e);
      const { mode, start, pose:p, origin } = drag;
      const dy = pos.y - start.y;
      if (mode === 'tide') p.level = clamp(origin.level + dy, pivot.y, 168);
      if (mode === 'float') p.floatX = clamp(origin.floatX + pos.x - start.x, -155, 126);
      if (mode === 'star') p.starY = clamp(origin.starY + dy, -223, -141);
      if (mode === 'aim' && distance(pos, pivot) > 30) p.angle = bearing(pos);
      if (mode === 'open') p.open = clamp(-dy / 110);
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.pointer) return;
      move(e);
      const pos = point(e);
      const { mode, pose:p } = drag;
      cancel();
      if (mode === 'mark') return tune(selection, p);
      if (mode === 'aim') {
        const target = closestTarget(state, p.angle);
        if (target && distance(pos, pivot) > 60) return light(target, p);
        state.angle = p.angle;
        save();
      }
      const seated = mode === 'float' && Math.abs(p.floatX) < 37;
      const raised = mode === 'tide' && Math.abs(p.level - tideGoal(state.stage)) < 36;
      if (raised || seated || mode === 'star' && p.starY > -171 || mode === 'open' && p.open > .65)
        return advance(p, pos);
      flash(pos, false);
      audio.play(mode === 'tide' ? 'water' : 'glass');
      animate(p, 310);
    }
    function key(key) {
      if (state.stage === 14) return;
      cancel();
      const from = pose(state);
      const direction = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
      if (state.stage >= 8 && state.stage < 11) {
        if (key.startsWith('Arrow')) {
          selection = (selection + direction + 3) % 3;
          audio.play('tick');
          return;
        }
        const first = state.marks.findIndex((mark, i) => mark !== i);
        return tune(selection < 0 ? first : selection, from);
      }
      const targets = candidates(state);
      if (targets.length) {
        if (key.startsWith('Arrow')) {
          const active = targets.indexOf(closestTarget(state, state.angle));
          const index = (active + direction + targets.length) % targets.length;
          state.angle = bearing(targets[index]);
          animate(from, 220);
          audio.play('tick');
          save();
          return;
        }
        return light(closestTarget(state, state.angle) || targets[0], from);
      }
      advance(from, pivot);
    }
    for (const [name, handler] of Object.entries({pointerdown:down, pointermove:move, pointerup:up,
      pointercancel:cancel, lostpointercapture:cancel})) {
      board.addEventListener(name, handler, {signal:listeners.signal});
    }
    function draw(now) {
      drawScene(c, state, view(now), Explorey.calm ? 0 : now / 1000, selection);
      if (!ripple || Explorey.calm) return;
      const u = clamp((now - ripple.start) / 730);
      if (u === 1) { ripple = null; return; }
      const {position, hit} = ripple;
      c.save();
      c.translate(300 + position.x, 300 + position.y);
      c.globalAlpha = 1 - u;
      arc(c, 0, 0, 15 + 55 * u, hit ? '#ffe2a3' : '#76f7ed', 2.2);
      if (hit) {
        for (let i = 0; i < 13; i++) {
          const p = polar(tau * i / 13 + u * .25, 22 + u * (36 + i % 4 * 8));
          sparkle(c, p.x, p.y, 3 + i % 4);
        }
      }
      c.restore();
    }
    return {
      place, cancel, key, draw, scrub,
      snapshot: () => ({...state, marks:state.marks.slice()}),
      checkpoint: n => ({stage:checkpoints[n]}),
      layer: () => layerFor(state.stage),
      hint: index => clues[clueIndex[state.stage]]?.[index],
      destroy() { listeners.abort(); }
    };
  }
  function preview(canvas) {
    canvas.width = canvas.height = 600;
    const end = restore({stage:14});
    drawScene(canvas.getContext('2d'), end, pose(end), 0);
  }
  Explorey.modules.set('tide', {count:5, mount, preview, title:'Tide Mirror', glyph:'wave', finishedStage:14});
})();
