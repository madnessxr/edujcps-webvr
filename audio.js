// Everything, including the short synthesized cues, runs through the existing mute bus.
export function soundscape(ctx,bus){
  const loops=[];
  async function load(key){
    try{
      const r=await fetch(`assets/${key}.mp3`);
      return await ctx.decodeAudioData(await r.arrayBuffer());
    }catch(e){console.warn('Ambient track unavailable',key,e);return null;}
  }
  function preload(chapter){
    return loops[chapter]??=load(chapter?'scuba':'motor');
  }
  preload(0);
  const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  let current,version=0;
  function stop(){
    version++;
    if(!current)return;
    const now=ctx.currentTime;
    current.level.gain.setTargetAtTime(0,now,.045);
    current.src.stop(now+.25);
    current=null;
  }
  async function begin(chapter){
    stop();
    const token=version, buffer=await preload(chapter);
    if(token!==version||!buffer)return;
    const src=ctx.createBufferSource(),level=ctx.createGain();
    src.buffer=buffer;src.loop=true;
    level.gain.value=0;level.gain.setTargetAtTime(chapter ? .68 : .27,ctx.currentTime,.13);
    src.connect(level);level.connect(bus);src.start();
    current={src,level};
  }
  function cue(hz,end,delay,length,gain,type='sine',attack=.008){
    const at=ctx.currentTime+delay, env=ctx.createGain();
    const hiss=type==='water';
    const src=hiss?ctx.createBufferSource():ctx.createOscillator();
    const filter=hiss?ctx.createBiquadFilter():src;
    if(hiss){
      src.buffer=noise;filter.type='bandpass';filter.Q.value=.74;src.connect(filter);
    }else src.type=type;
    filter.frequency.setValueAtTime(hz,at);filter.frequency.exponentialRampToValueAtTime(end,at+length);
    env.gain.setValueAtTime(.0001,at);env.gain.linearRampToValueAtTime(gain,at+attack);
    env.gain.exponentialRampToValueAtTime(.0001,at+length);
    filter.connect(env);env.connect(bus);src.start(at);src.stop(at+length);
  }
  function result(win){
    const notes=win?[524,659,784,1047]:[330,262,196];
    notes.forEach((n,i)=>cue(n,win?n:n*.78,i*.15,.84,.115,win?'sine':'triangle',.03));
  }
  return {
    begin,stop,result,preload,
    wrong(){
      // Two falling notes stay audible over the boat, even on phone speakers.
      cue(520,360,0,.24,.21,'triangle');
      cue(350,225,.15,.35,.22,'triangle');
      cue(700,450,.15,.24,.049,'sine');
    },
    countdown(seconds){
      const hz=seconds<=3?1010:680;
      cue(hz,hz*.83,0,.18,.108,'triangle');
      if(seconds<=5)cue(hz,hz*.83,.21,.14,.088,'triangle');
    },
    untie(k){
      cue(3900,950,0,.125,.32,'water',.001);
      cue(2100,360,.038,.15,.21,'water',.002);
      cue(430,95,0,.09,.14,'triangle',.001);
      cue(700+k*110,715+k*110,.045,.48,.067);
    },
    escape(){
      cue(190,1450,0,1.8,.33,'water',.49);
      cue(760,220,.28,1.52,.20,'water',.21);
      for(let i=0;i<14;i++){
        const hz=260+Math.random()*600;
        cue(hz,hz*1.7,i*.066,.13,.042);
      }
      result(true);
    }
  };
}
