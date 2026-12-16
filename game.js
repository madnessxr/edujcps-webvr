import * as T from './assets/three.js';
import {ocean,dolphin,animal,animals} from './world.js';
import {panel,ready,chart,menuPanel,net,diveHud,script,subtitle,badges} from './panels.js';

const $=q=>document.querySelector(q);
const canvas=$('#ocean'), message=$('#message');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
renderer.xr.enabled=true;
renderer.xr.setReferenceSpaceType('local');
renderer.xr.setFramebufferScaleFactor(.9);
const scene=new T.Scene(), rig=new T.Group(), camera=new T.PerspectiveCamera(54,1,.04,100);
scene.background=new T.Color(0x034865);
scene.add(rig);rig.add(camera);
const water=ocean(scene);
const hero=dolphin(), calf=dolphin(), turtle=animal(2);
rig.add(hero,calf,turtle);
const menu=panel(rig,1080,644),board=panel(rig,1280,1000),hud=panel(rig,1280,124);
const caption=panel(rig,1360,206),logos=panel(rig,900,750);
const nets=animals.map((_,i)=>{
  const mesh=panel(scene,600,600,false), creature=animal(i);
  scene.add(creature);
  return {mesh,creature};
});
const s={chapter:0,mode:'loading',choice:-1};
const inVR=()=>renderer.xr.isPresenting;
const menuModes=['intro','ready','failed','finish'];
const screens={
  intro:[
    [['中華白海豚','通報挑戰'],['記住亮燈 5 秒的水域，燈熄後點選海豚的位置。','三輪分別找出 2、3、4 處，共有 30 秒作答。']],
    [['潛水員','清理鬼網'],['點選一張鬼網游近，逐一按住 4 個黃色節點。','每個按住約 1 秒，30 秒內救出一隻生物。']]
  ],
  ready:[
    [['準備好','通報了嗎？'],['三輪共用 30 秒，亮燈期間暫停倒數。','記住位置，等燈熄滅才點選。']],
    [['準備好','下潛了嗎？'],['點選鬼網游近，再逐一按住 4 個節點。','計時包括游近的時間，救出一隻就過關。']]
  ],
  failed:[
    [['時間到了','再試一次'],['先記住亮燈的號碼，燈熄後再點選。','每輪亮燈 5 秒，不扣作答時間。']],
    [['時間到了','再試一次'],['先瞄準一張網，游近後再按住黃色節點。','綠色圓圈填滿後，便可移到下一個節點。']]
  ],
  finish:[null,[['任務完成','海洋守護員'],['你完成了 9 次通報，亦救出了受困的海洋生物。','保持觀賞距離，選購永續海鮮，一起守護海洋。']]]
};
const buttons={intro:['開始練習','直接挑戰'],ready:['開始挑戰','再練習'],failed:['重新挑戰','返回練習'],finish:['重新開始','重溫標誌']};
let targets=[],activeMenu,holding=null,hover=null,t=0,muted=false;
let context,volume,voice,voiceStart,ended=false,spoken=-1,fallback=0;
const tracks=['report','rescue'].map(key=>fetch(`assets/${key}.mp3`).then(r=>r.arrayBuffer()).catch(()=>null));
let buffers;
function unlock(){
  if(!context){
    context=new AudioContext();volume=context.createGain();volume.connect(context.destination);
    volume.gain.value=+!muted;
    buffers=tracks.map(async track=>(await track)?context.decodeAudioData(await track).catch(()=>null):null);
  }
  if(context.state==='suspended')context.resume();
}
function tone(note){
  if(!context)return;
  const a=context.createOscillator(),g=context.createGain(),now=context.currentTime;
  a.frequency.setValueAtTime(note,now);a.frequency.exponentialRampToValueAtTime(note*1.4,now+.13);
  g.gain.setValueAtTime(.065,now);g.gain.exponentialRampToValueAtTime(.0001,now+.27);
  a.connect(g);g.connect(volume);a.start();a.stop(now+.28);
}
$('#sound').onclick=()=>{
  muted=!muted;unlock();volume.gain.value=+!muted;
  $('#sound').ariaLabel=$('#sound').title=muted?'開啟聲音':'靜音';
  $('#waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14');
};

function layout(){
  const width=innerWidth/innerHeight;
  if(!inVR()){
    renderer.setSize(innerWidth,innerHeight,false);
    camera.aspect=width;camera.updateProjectionMatrix();
  }
  const w=inVR()?1.52:width;
  menu.place(1.21,-.05);
  board.place(Math.min(1.2,w*.98),-.02);
  hud.place(Math.min(1.3,w*.96),.409);
  caption.place(Math.min(1.45,w*.98),-.356);
  logos.place(Math.min(.73,w*.85),.128);
  if(s.mode==='dive')arrange();
}
window.addEventListener('resize',layout);
function clear(){
  holding=null;hover=null;targets=[];
  document.body.classList.remove('menu');
  for(const q of ['main','aside','footer'])$(q).hidden=true;
  for(const o of [menu,board,hud,caption,logos,hero,calf,turtle])o.visible=false;
  for(const {mesh,creature} of nets)mesh.visible=creature.visible=false;
  rig.position.set(0,0,0);
  if(voice){voice.stop();voice=null;}
}
function show(mode){
  clear();s.mode=mode;
  const [title,lines]=screens[mode][s.chapter];
  const [primary,secondary]=buttons[mode];
  const chapter=mode==='finish'?'全數通過':`任務 0${s.chapter+1} / 02`;
  activeMenu={chapter,title,lines,primary:primary+(mode==='intro'?'  ·  30 秒':''),secondary};
  menuPanel(menu,activeMenu);menu.visible=inVR();targets=[menu];
  document.body.classList.add('menu');
  $('main').hidden=$('footer').hidden=false;
  $('#chapter').textContent=chapter;
  $('h1').innerHTML=`${title[0]}<br><span>${title[1]}</span>`;
  $('#copy').innerHTML=lines.join('<br>');
  $('#primary').innerHTML=primary+(mode==='intro'?'<small>30 秒</small>':'');
  $('#secondary').textContent=secondary;
  $('#route').innerHTML=`01<i class="${s.chapter?'':'on'}"></i><i class="${s.chapter?'on':''}"></i>02`;
  $('aside').hidden=mode!=='intro';
  $('aside b').textContent=s.chapter?'玳瑁':'中華白海豚';
  $('aside em').textContent=s.chapter?'Eretmochelys imbricata':'Sousa chinensis';
  hero.visible=calf.visible=!s.chapter;turtle.visible=!!s.chapter;
}
function round(){
  const pool=Array.from({length:10},(_,i)=>i);
  s.targets=Array.from({length:s.round+2},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  s.flash=5;s.miss=-1;s.found=[];
  chart(board,s,t);
}
function drawNet(i){
  net(nets[i].mesh,i,s.choice===i&&!s.travel,s.found,holding?.id,s.progress);
}
function arrange(){
  const w=inVR()?1.58:camera.aspect;
  const row=w>=1.22;
  const size=row?Math.min(1,w*.54):Math.min(.74,w*1.33);
  nets.forEach(({mesh,creature},i)=>{
    const x=row?i-2:[-.52,.52,0,-.52,.52][i];
    const y=row?0:[.84,.84,-.16,-1.16,-1.16][i];
    mesh.position.set(x*2.95*size,y*2.95*size,-8);
    mesh.scale.setScalar(2.8*size);
    creature.position.copy(mesh.position);creature.position.z-=.72*size;
    creature.scale.setScalar(.79*size);
  });
  if(s.choice>=0)approach();
}
function approach(){
  const u=1-s.travel/3.2, k=u*u*(3-2*u);
  const focus=nets[s.choice].mesh;
  const distance=focus.scale.x*Math.max(1.5,inVR()?1:1.06/camera.aspect);
  rig.position.copy(focus.position);rig.position.z+=distance;rig.position.multiplyScalar(k);
  nets.forEach(({mesh,creature},i)=>{
    if(i===s.choice)return;
    mesh.material.opacity=Math.max(0,1-k*1.15);
    creature.visible=k<.85;
  });
}
function start(practice){
  clear();tone(430);
  Object.assign(s,{mode:s.chapter?'dive':'map',practice,time:30,round:0,found:[],choice:-1,travel:0,progress:0});
  if(!s.chapter){
    board.visible=true;targets=[board];round();
  }else{
    hud.visible=true;targets=[hud];arrange();
    nets.forEach(({mesh,creature},i)=>{
      mesh.material.opacity=1;
      mesh.visible=creature.visible=true;targets.push(mesh);drawNet(i);
    });
    diveHud(hud,s);
  }
}
function selectArea(id){
  if(s.flash>0||s.found.includes(id))return;
  if(!s.targets.includes(id)){
    s.miss=id;s.reset=t+.55;tone(142);return;
  }
  s.miss=-1;s.found.push(id);tone(540+s.found.length*96);
  if(s.found.length===s.targets.length){
    if(s.practice){
      if(s.time>6){s.round=(s.round+1)%3;round();}
      else show('ready');
    }else if(++s.round===3)narrate();
    else round();
  }
}
function swim(i){
  s.choice=i;s.travel=3.2;targets=[hud];tone(360);
}
function release(){
  holding=null;
  if(s.mode==='dive'&&s.choice>=0){
    s.progress=0;drawNet(s.choice);
  }
}
function act(id,source){
  if(id==null)return;
  unlock();
  if(menuModes.includes(s.mode)){
    const primary=id==='primary';
    if(s.mode==='finish'){
      if(primary){s.chapter=0;show('intro');}
      else narrate(true);
    }else start(s.mode==='intro'?primary:!primary);
  }else if(id==='ready')show('ready');
  else if(s.mode==='map')selectArea(id);
  else if(s.mode==='dive'){
    if(typeof id==='string')swim(Number(id.slice(4)));
    else if(!s.found.includes(id)){holding={source,id};s.progress=0;}
  }else if(id==='replay')narrate();
  else if(id==='skip')finishVoice();
  else if(id==='next'){
    if(s.chapter)show('finish');
    else {s.chapter=1;show('intro');}
  }
}
$('#primary').onclick=()=>act('primary');
$('#secondary').onclick=()=>act('secondary');
function speak(index){
  spoken=index;subtitle(caption,s.chapter,index,ended);
  logos.visible=!!s.chapter&&index===script[1].length-1;
}
function finishVoice(){
  ended=true;
  if(voice){voice.stop();voice=null;}
  speak(script[s.chapter].length-1);
}
let sequence=0;
async function narrate(review=false){
  const seq=++sequence;
  clear();s.mode='voice';ended=false;fallback=0;
  caption.visible=true;targets=[caption];s.voiceTime=0;
  if(s.chapter){
    const a=nets[s.choice].creature;a.visible=true;
    a.position.set(0,.067,-3.65);a.scale.setScalar(.95);
  }else hero.visible=true;
  speak(0);
  if(review){finishVoice();return;}
  const buffer=await buffers[s.chapter];
  if(seq!==sequence||s.mode!=='voice'||ended)return;
  if(!buffer||context.state!=='running'){fallback=.001;return;}
  voice=context.createBufferSource();voice.buffer=buffer;voice.connect(volume);
  voiceStart=context.currentTime;voice.start();
}
function voiceTick(dt){
  if(!ended&&(voice||fallback)){
    const pos=voice?context.currentTime-voiceStart:(fallback+=dt);
    s.voiceTime=pos;
    const i=script[s.chapter].findLastIndex(([at])=>pos>=at);
    if(i!==spoken)speak(i);
    if(pos>=(voice?voice.buffer.duration:[22.53,28.68][s.chapter]))finishVoice();
  }
  if(s.chapter){
    const a=nets[s.choice].creature;
    a.position.y=.30+.09*Math.sin(t*2);
    a.position.x=Math.sin(t*.75)*.31;
    a.visible=!logos.visible;
  }
}

// Desktop and XR dispatch the same actions from mesh UV coordinates.
const ray=new T.Raycaster(), pointer=new T.Vector2(-2,-2);
const controllers=[0,1].map(i=>{
  const hand=renderer.xr.getController(i);
  const laser=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,0,-1)]),
    new T.LineBasicMaterial({color:0xa8fff7,transparent:true,opacity:.78,depthTest:false}));
  const dot=new T.Mesh(new T.SphereGeometry(.012,10,8),new T.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true}));
  laser.renderOrder=18;dot.renderOrder=19;
  hand.add(laser,dot);rig.add(hand);
  hand.addEventListener('selectstart',()=>act(pick(hand),hand));
  for(const name of ['selectend','disconnected'])hand.addEventListener(name,()=>{if(holding?.source===hand)release();});
  hand.userData={laser,dot};
  return hand;
});
function pick(source){
  if(source)ray.setFromXRController(source);
  else ray.setFromCamera(pointer,camera);
  for(const hit of ray.intersectObjects(targets,false)){
    if(!hit.object.visible)continue;
    const id=hit.object.pick(hit.uv);
    if(id!=null){
      if(source){
        source.userData.laser.scale.z=hit.distance;
        source.userData.dot.position.z=-hit.distance;
      }
      return id;
    }
  }
  if(source){source.userData.laser.scale.z=4;source.userData.dot.position.z=-4;}
}
function aim(e){
  pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
}
canvas.onpointermove=aim;
canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||inVR())return;
  canvas.setPointerCapture(e.pointerId);aim(e);act(pick(null),null);
};
canvas.onpointerup=canvas.onpointercancel=e=>{if(e.isPrimary)release();};
window.addEventListener('blur',release);
let noticeTimer;
function notice(text){
  clearTimeout(noticeTimer);message.textContent=text;
  noticeTimer=setTimeout(()=>message.textContent='',5800);
}
$('#vr').onclick=async()=>{
  unlock();
  if(!isSecureContext)return notice('VR 需要受信任的 HTTPS 網址或 localhost。');
  if(!navigator.xr)return notice('請在支援 WebXR 的頭戴裝置瀏覽器開啟此頁。');
  try{
    const session=await navigator.xr.requestSession('immersive-vr');
    session.addEventListener('visibilitychange',syncPause);
    await renderer.xr.setSession(session);
  }catch(e){notice(`未能啟動 VR，請確認頭戴裝置與權限。${e.name}`);}
};
for(const event of ['sessionstart','sessionend'])renderer.xr.addEventListener(event,()=>{
  if(event==='sessionend'){
    camera.position.set(0,0,0);camera.quaternion.identity();camera.fov=54;
    for(const hand of controllers)hand.visible=false;
  }
  menu.visible=inVR()&&menuModes.includes(s.mode);
  release();layout();syncPause();
});
let paused=false,last=0;
function syncPause(){
  paused=inVR()?renderer.xr.getSession()?.visibilityState!=='visible':document.hidden;
  if(paused){release();context?.suspend();}
  else context?.resume();
  last=0;
}
document.addEventListener('visibilitychange',syncPause);
let repaint=0;
function tick(dt){
  if(s.mode==='map'||s.mode==='dive'){
    if(s.mode==='map'){
      if(s.miss>=0&&t>s.reset)s.miss=-1;
      const was=s.flash;s.flash=Math.max(0,s.flash-dt);
      if(was&&s.flash===0){tone(705);repaint=0;}
      if(!s.practice)dt=Math.max(0,dt-was);
    }
    s.time=Math.max(0,s.time-dt);
    if(!s.time){show(s.practice?'ready':'failed');return;}
    if(s.mode==='dive'){
      if(s.travel){
        s.travel=Math.max(0,s.travel-dt);
        approach();
        if(!s.travel){
          targets=[hud,nets[s.choice].mesh];drawNet(s.choice);tone(610);
        }
      }
      if(holding){
        if(pick(holding.source)!==holding.id)release();
        else{
          s.progress+=dt/.9;drawNet(s.choice);
          if(s.progress>=1){
            s.found.push(holding.id);tone(550+90*s.found.length);release();
            if(s.found.length===4){if(s.practice)show('ready');else narrate();return;}
          }
        }
      }
      for(const [i,n] of nets.entries())n.creature.position.y=n.mesh.position.y+.05*Math.sin(t*2+i);
    }
    if(t>=repaint){
      repaint=t+.084;
      if(s.mode==='map')chart(board,s,t);else diveHud(hud,s);
    }
  }else if(s.mode==='voice')voiceTick(dt);
}
function pose(){
  const vr=inVR(), narrow=!vr&&camera.aspect<.8, end=s.mode==='voice';
  const width=vr?1.6:camera.aspect;
  const x=end||narrow?0:width*(vr ? .51 : .212);
  const y=end ? .09 : narrow ? .215 : vr ? .07 : .055;
  const scale=end?Math.min(.29,width*.28):Math.min(.39,width*(narrow ? .297 : .172));
  const bob=Math.sin(t*1.16);
  hero.position.set(x*3.6+.045*bob,y*3.6+.056*bob,-3.6);
  hero.scale.setScalar(scale*3.6);
  hero.rotation.set(.32,.53+.035*bob,.18+.042*bob,'YXZ');
  calf.visible=hero.visible&&!end&&!narrow;
  calf.position.set((x+.153*width)*6.9,-1.22+.09*Math.sin(t),-6.9);
  calf.scale.setScalar(scale*3.05);calf.rotation.set(.26,.56,-.23,'YXZ');
  turtle.position.copy(hero.position);turtle.scale.setScalar(scale*4.4);
}
try{
  await ready;
  badges(logos);layout();show('intro');message.textContent='';
  renderer.setAnimationLoop(now=>{
    const dt=last?Math.max(0,(now-last)/1000):0;last=now;
    if(!paused){
      t+=dt;
      if(inVR()){
        for(const hand of controllers)if(hand.visible){
          const on=pick(hand)!=null;
          hand.userData.dot.material.color.set(on?0xffe282:0xffffff);
        }
      }else{
        hover=pick(null);canvas.style.cursor=hover!=null?'pointer':'default';
      }
      tick(dt);pose();water(t,rig.position);
    }
    renderer.render(scene,camera);
  });
}catch(e){message.textContent='未能載入海域，請重新整理。';console.error(e);}
