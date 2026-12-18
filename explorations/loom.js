'use strict';
// From left to right along the loom, with the crown above and the lantern below.
Explorey.loom = (() => {
  const {pivot:left,crown,catchPoint:right}=Explorey.orrery;
  const point=(x,y)=>({x,y});
  const pool=point(0,36), focus=point(0,-83), seal=point(0,-46);
  const low=point(143,34), high=point(143,-115);
  const lever=point(0,153), down=point(0,209);
  const sidePin=s=>s===1 ? right : left;
  const lens=s=>point(51*s,-46);
  const anchorage=s=>point(199*s,-115);
  const link=s=>point(87*s,-174);
  const sockets=[point(-39,-64),point(38,-49),point(-7,-5)];
  const stops=[0,1,3,6,11,17,23,29,36,45];
  const layer=stage=>stops.findLastIndex(start=>stage>=start);
  const names=['Glass','Hinge','Thread','Lantern','Water','Shuttle','Colour','Wind','Binding'];
  const move=(type,from,to,sound,clue,how)=>({type,from,to,sound,clue,how});
  const pull=move('drag',lever,down,'latch','The moon can change the depth of the loom.','Pull the lower jewel on the crescent down.');
  const lift=move('drag',down,lever,'latch','The low crescent is a counterweight.','Push the crescent back up by its lowest jewel.');
  const crank=(at,clue,how)=>move('wind',at,null,'gear',clue,how);
  const beam=(from,to,clue,how)=>move('aim',from,to,'beam',clue,how);
  const shoot=sign=>move('launch',pool,point(-sign*90,36),'catch','The shuttle flies away from your pull. Watch the striped gate breathe.',
    'Pull the centre star to the '+(sign===1?'left':'right')+'. Release when the opposite gate opens and turns gold.');
  const steps=[];
  steps[6]=beam(pool,left,'The silk reflects the new lantern.','Aim the floating lantern at the left end of the brass arm.');
  steps[7]=pull;
  steps[8]=beam(pool,right,'The other spindle is at the same depth now.','Drag the lantern beam across to the right spindle.');
  steps[9]=beam(pool,crown,'Two beams meet at the high thread hook.','Aim the lantern straight up at the crown.');
  steps[10]=move('focus',pool,focus,'focus','Can the lantern bring the blurred rings together?','Slide the glass light up the beam to the twin rings, or pinch inward with two fingers.');
  steps[11]=crank(crown,'A valve has opened above the light.','Turn the top wheel around its centre until water flows.');
  steps[12]=move('drag',right,low,'water','Tilt the brass arm to guide the stream.','Drag the right end of the brass arm downward to the blue cup.');
  steps[13]=move('hold',low,null,'pour','The first cup leaks through its base.','Hold the right cup closed until it fills.');
  steps[14]=move('drag',low,high,'water','The second cup is uphill.','Lift the right end of the brass arm above the left cup to reverse the flow.');
  steps[15]=move('hold',left,null,'pour','The left lens needs the same seal.','Press and hold the left cup until it fills.');
  steps[16]=lift;
  steps[17]=crank(crown,'The little teeth at the crown have caught the waterwheel.','Turn the top gear to wind the shuttle spring.');
  steps[18]=move('drag',high,right,'latch','The shuttle needs a level rail.','Lower the raised right spindle to the level of the left one.');
  steps[19]=shoot(1);
  steps[20]=pull;
  steps[21]=shoot(-1);
  steps[22]=crank(pool,'The catches have engaged both ends of the axle.','Turn the new centre gear to bring the coloured glass forward.');
  steps[27]=lift;
  steps[28]=beam(crown,pool,'The two colours need one light.','Aim the crown lamp down through both lenses at the star below.');
  steps[31]=move('drag',pool,point(0,113),'wind','The folded bellows can move air through the threads.','Press the bellows down toward the moon to start the wind.');
  steps[32]=move('pluck',point(0,-117),point(0,-51),'wind','A taut thread sings in the wind.','Flick the middle of the horizontal silk down across the glass.');
  for (let i=0;i<3;i++) {
    steps[33+i]=move('strike',sockets[i],null,i===2?'crack':'seal','The wind lifts a shield from the scored glass.',
      'Tap the bright fracture on the glass when the silk lifts and the mark glows gold.');
  }
  steps[40]=crank(crown,'Both chains feed the wheel above.','Wind the top wheel to take up the slack.');
  steps[41]=pull;
  steps[42]=move('drag',pool,down,'chain','One strand is still loose below the seal.','Draw the star at the centre down to the lowest moon jewel.');
  steps[43]=move('drag',right,crown,'seal','The first hinge is free to swing again.','Swing the right end of the brass arm all the way up to the crown.');
  steps[44]=move('drag',down,lever,'heart','Return to the very first piece.','Push up on the crescent and let the mechanism close.');

  // Pairs can be solved in either order. The first catch stays locked.
  function paired(stage,s) {
    if(stage<25) return move('drag',sidePin(s),lens(s),'colour','The coloured lenses belong on the brass rail.','Slide each coloured lens along the arm to its empty gold ring.');
    if(stage<27) return move('tune',lens(s),null,'colour','Match the colour and the etched mark to the little sample above the lens.',
      'Tap a lens to change its colour and symbol. Match both samples above the rail.');
    if(stage<31) return move('drag',sidePin(s),anchorage(s),'latch','The silk needs room to catch a breeze.','Stretch each spindle thread out to the little gold eye above it on the rim.');
    if(stage<38) return move('drag',link(s),sidePin(s),'chain','Each chain ends in a loose hook.','Drag each hanging hook down to the brass spindle on the same side.');
    return crank(sidePin(s),'Each chain winds onto its own spindle.','Turn the dial at each end of the brass arm to lift the two arcs.');
  }
  function actions(m) {
    if (m.stage>=45) return [];
    if (steps[m.stage]) return [steps[m.stage]];
    const first=[23,25,29,36,38].includes(m.stage);
    return (first ? [-1,1] : [-m.caught]).map(s=>({...paired(m.stage,s),side:s}));
  }
  function locked(m,start,s) {
    return m.stage>start+1 || (m.stage===start+1 && m.caught===s);
  }
  function cycle(m,now) {
    const angle=(now-m.since)*Math.PI/1850;
    const aperture=Explorey.calm || m.misses>=3 ? 1 : .5-.5*Math.cos(angle);
    return {aperture,open:aperture>.49-.11*m.misses};
  }
  return {left,right,crown,lever,down,focus,seal,pool,high,low,sockets,sidePin,lens,anchorage,link,stops,names,layer,actions,locked,cycle};
})();
