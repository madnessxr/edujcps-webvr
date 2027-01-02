import * as T from './assets/three.js';
import {ocean,dolphin,animal,animals,loadOcean,loadDiveWorld} from './world.js';
import {panel,menuPanel,script,subtitle,badges} from './panels.js';
import {chart,spots,diveHud,equipment,imagesReady,loadEquipment} from './instrument.js';
import {rescue} from './rescue.js';
import {soundscape} from './audio.js';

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
let water,dive,nets=[],rescued=[];
const stage=new T.Group(),head=new T.Group();
rig.add(stage,head);
const hero=dolphin(), calf=dolphin(), turtle=animal(2);
stage.add(hero,calf,turtle);
const menu=panel(stage,1080,644),board=panel(stage,1536,864),hud=panel(head,1536,864);
const prompt=panel(head,1536,864),caption=panel(stage,1360,206),logos=panel(stage,900,750);
hud.renderOrder=12;
const s={chapter:0,mode:'loading',choice:-1};
const inVR=()=>renderer.xr.isPresenting;
const menuModes=['intro','ready','failed','finish'];
const screens={
  intro:[
    [[$('main h1').firstChild.textContent,$('main h1 span').textContent],$('#copy').innerHTML.split('<br>')],
    [['潛水員','清理鬼網'],['凝視同一張鬼網 3 秒，便會自動游近。','逐一按住 4 個發光網結，30 秒內救出一隻。']]
  ],
  ready:[
    [['準備好','通報了嗎？'],['三輪共用 30 秒，海豚浮現時暫停倒數。','留意海面下的黑影，等海豚下潛才點選。']],
    [['準備好','下潛了嗎？'],['準星對準鬼網 3 秒，再逐一按住 4 個網結。','計時包括游近的時間，救出一隻就過關。']]
  ],
  failed:[
    [['時間到了','再試一次'],['用島嶼位置幫助記憶，海豚下潛後再通報。','每輪浮現 3 秒，不扣作答時間。']],
    [['時間到了','再試一次'],['凝視一張鬼網 3 秒，游近後按住發光網結。','等網結解開後，便可移到下一個。']]
  ],
  finish:[null,[['任務完成','海洋守護員'],['你完成了 9 次通報，亦救出了受困的海洋生物。','保持觀賞距離，選購永續海鮮，一起守護海洋。']]]
};
const buttons={intro:['開始練習','直接挑戰'],ready:['開始挑戰','再練習'],failed:['重新挑戰','返回練習'],finish:['重新開始','重溫標誌']};
let targets=[],activeMenu,holding=null,hover=null,t=0,muted=false;
let context,volume,voice,voiceStart,ended=false,spoken=-1,fallback=0,audio;
const buffers=[];
function loadVoice(chapter){
  const key=chapter?'rescue':'report';
  return buffers[chapter]??=fetch(`assets/${key}.mp3`).then(r=>r.arrayBuffer())
    .then(data=>context.decodeAudioData(data)).catch(()=>null);
}
function prepareOcean(){
  water??=ocean(scene);
  loadOcean().catch(()=>{}); // The 3D scene also works without its sky texture.
}
let diveLoading,diveReady=false;
function prepareDive(){
  if(diveLoading)return diveLoading;
  if(!dive){
    dive=rescue(scene,head);nets=dive.nets;
    rescued=animals.map((_,i)=>{
      const a=animal(i);stage.add(a);a.visible=false;return a;
    });
    layout();
  }
  audio.preload(1);loadVoice(1);
  diveLoading=Promise.all([loadDiveWorld(),loadEquipment(),badges(logos)])
    .then(()=>diveReady=true)
    .catch(()=>{diveLoading=null;return false;});
  return diveLoading;
}
function unlock(){
  if(!context){
    context=new AudioContext();volume=context.createGain();volume.connect(context.destination);
    audio=soundscape(context,volume);
    volume.gain.value=+!muted;
    loadVoice(0);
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
  s.muted=muted;repaint=0;
  $('#sound').ariaLabel=$('#sound').title=muted?'開啟聲音':'靜音';
  $('#waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14');
};

function layout(){
  const width=innerWidth/innerHeight;
  if(!Number.isFinite(width)||!width)return;
  if(!inVR()){
    const ratio=Math.min(devicePixelRatio,1.6);
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth,innerHeight,false);
    camera.aspect=width;camera.updateProjectionMatrix();
  }
  const w=inVR()?1.52:width;
  menu.place(1.21,-.05);
  s.vr=inVR();
  const unit=Math.min(innerWidth/340,innerHeight/338,Math.max(1,Math.min(innerWidth,innerHeight)/560));
  s.view=s.vr?null:{w:innerWidth/unit,h:innerHeight/unit};
  const height=2*Math.tan(27*Math.PI/180);
  for(const p of [board,hud,prompt]){
    if(s.vr)p.resize(1536,864);
    else {
      const pixels=Math.min(1.7,1680/Math.max(s.view.w,s.view.h));
      p.resize(Math.round(s.view.w*pixels),Math.round(s.view.h*pixels));
    }
    p.place(inVR()?1.46:width*height);
    p.scale.y=2.2*(inVR() ? .94 : height);
  }
  caption.compact=!s.vr&&width<1.08;
  caption.resize(...(caption.compact?[800,352]:[1360,206]));
  caption.place(Math.min(1.45,w*.94));
  caption.position.y=-2.2*.48+caption.scale.y/2;
  const top=caption.position.y/2.2+caption.scale.y/4.4;
  logos.place(Math.min(.73,w*.85,1.12*(.46-top)),(.46+top)/2);
  for(const a of rescued)a.scale.setScalar(Math.min(.95,w*1.29));
  if(s.mode==='voice')speak(spoken);
  if(s.mode==='map')chart(board,s,t);
  if(s.mode==='dive'||s.mode==='escape'){
    dive.arrange(s,camera);
    if(s.choice>=0){
      s.approachScale=nets[s.choice].group.scale.x;
      approach();
    }else if(!s.vr){
      camera.rotation.y=0;head.quaternion.copy(camera.quaternion);
      interrupt();
    }
    equipment(prompt,s.choice<0,s);diveHud(hud,s);
    rig.updateMatrixWorld(true);
  }
  repaint=0;
}
window.addEventListener('resize',layout);
function clear(){
  holding=null;hover=null;targets=[];
  audio?.stop();drag=null;turn=0;
  if(inVR()){
    const dir=new T.Vector3(0,0,-1).applyQuaternion(head.quaternion);
    stage.rotation.y=Math.atan2(-dir.x,-dir.z);
  }else{
    stage.rotation.y=0;camera.rotation.set(0,0,0);head.quaternion.identity();
  }
  document.body.classList.remove('menu');
  document.body.classList.remove('diving');
  for(const q of ['main','aside','footer','#choose','#change'])$(q).hidden=true;
  for(const o of [menu,board,hud,prompt,caption,logos,hero,calf,turtle,...rescued])o.visible=false;
  for(const {group} of nets)group.visible=false;
  rig.position.set(0,0,0);
  if(voice){voice.stop();voice=null;}
}
function chooseMode(choosing){
  $('#choose').hidden=!choosing;
  $('#modeStatus').textContent='';
  $('main').hidden=$('footer').hidden=$('#change').hidden=choosing||inVR();
}
$('#change').onclick=()=>chooseMode(true);
$('#screen').onclick=()=>{unlock();chooseMode(false);};
function show(mode){
  clear();s.mode=mode;
  const [title,lines]=screens[mode][s.chapter];
  const [primary,secondary]=buttons[mode];
  const chapter=mode==='finish'?'全數通過':`任務 0${s.chapter+1} / 02`;
  activeMenu={chapter,title,lines,primary:primary+(mode==='intro'?'  ·  30 秒':''),secondary};
  menuPanel(menu,activeMenu);menu.visible=inVR();targets=[menu];
  document.body.classList.add('menu');
  document.body.classList.toggle('surface',!s.chapter);
  chooseMode(false);
  $('#chapter').textContent=chapter;
  $('main h1').innerHTML=`${title[0]}<br><span>${title[1]}</span>`;
  const help=s.chapter&&mode!=='finish'?['點選五隻生物中的一隻或下方名稱，便會自動游近。','30 秒內逐一按住 4 個發光網結，每個約 1 秒。']:lines;
  $('#copy').innerHTML=help.join('<br>');
  $('#primary').innerHTML=primary+(mode==='intro'?'<small>30 秒</small>':'');
  $('#secondary').textContent=secondary;
  $('#route').innerHTML=`01<i class="${s.chapter?'':'on'}"></i><i class="${s.chapter?'on':''}"></i>02`;
  $('aside').hidden=mode!=='intro';
  $('aside b').textContent=s.chapter?'玳瑁':'中華白海豚';
  $('aside em').textContent=s.chapter?'Eretmochelys imbricata':'Sousa chinensis';
  hero.visible=calf.visible=!s.chapter;turtle.visible=!!s.chapter;
}
function round(){
  s.targets=spots(s.round+2);
  s.flash=3;s.miss=-1;s.found=[];
  chart(board,s,t);
}
function approach(){
  const u=1-s.travel/3.2, k=u*u*(3-2*u);
  const focus=nets[s.choice];
  focus.group.scale.setScalar(T.MathUtils.lerp(s.approachScale,1,k));
  const distance=inVR()?3.4:Math.max(3.65,3.34/camera.aspect);
  rig.position.set(0,0,distance).applyQuaternion(focus.group.quaternion).add(focus.group.position).multiplyScalar(k);
  if(!inVR()){
    const diff=focus.yaw-s.startYaw;
    camera.rotation.y=s.startYaw+k*Math.atan2(Math.sin(diff),Math.cos(diff));
  }
}
function start(practice){
  if(s.chapter&&!diveReady){
    const button=practice?'練習':'挑戰';
    const status=lines=>{
      $('#copy').textContent=lines[0];
      menuPanel(menu,{...activeMenu,lines});
    };
    status(['正在準備海底場景…','準備好才開始計時。']);
    $('#primary').disabled=$('#secondary').disabled=true;
    targets=[];
    prepareDive().then(ok=>{
      $('#primary').disabled=$('#secondary').disabled=false;
      if(ok)start(practice);
      else{
        targets=[menu];
        status([`未能載入海底場景，請再按一次${button}。`]);
      }
    });
    return;
  }
  if(!s.chapter){
    prepareOcean();
    prepareDive();
  }
  clear();last=0;tone(430);
  audio.begin(s.chapter);
  Object.assign(s,{mode:s.chapter?'dive':'map',practice,time:30,round:0,found:[],choice:-1,
    focus:-1,gaze:0,travel:0,progress:0,escape:0});
  if(!s.chapter){
    board.visible=true;targets=[board];round();
  }else{
    document.body.classList.add('diving');
    hud.visible=prompt.visible=true;targets=[hud,...nets.map(n=>n.card)];
    nets.forEach(n=>n.reset());
    dive.arrange(s,camera);
    diveHud(hud,s);equipment(prompt,true,s);
  }
  rig.updateMatrixWorld(true);
}
function selectArea(id){
  if(s.flash>0||s.found.includes(id))return;
  if(!s.targets.includes(id)){
    s.miss=id;s.reset=t+.55;audio.wrong();repaint=0;return;
  }
  s.miss=-1;s.found.push(id);tone(540+s.found.length*96);
  if(s.found.length===s.targets.length){
    if(s.practice){
      if(s.time>4){s.round=(s.round+1)%3;round();}
      else show('ready');
    }else if(++s.round===3){audio.result(true);narrate();}
    else round();
  }
}
function swim(i){
  tap=null;drag=null;turn=0;s.startYaw=camera.rotation.y;
  s.approachScale=nets[i].group.scale.x;
  equipment(prompt,false,s);repaint=0;
  s.choice=i;s.travel=3.2;targets=[hud];tone(360);
}
function release(){
  holding=null;
  s.progress=0;
}
function act(id,source){
  if(id==null)return;
  unlock();
  if(id==='audio')return $('#sound').click();
  if(id==='vr'){
    if(inVR())renderer.xr.getSession().end();
    return;
  }
  if(menuModes.includes(s.mode)){
    const primary=id==='primary';
    if(s.mode==='finish'){
      if(primary){s.chapter=0;show('intro');}
      else narrate(true);
    }else start(s.mode==='intro'?primary:!primary);
  }else if(id==='ready')show('ready');
  else if(s.mode==='map')selectArea(id);
  else if(s.mode==='dive'){
    if(searching()&&typeof id==='string'&&id.startsWith('aim')){
      swim(Number(id.slice(3)));
      return;
    }
    if(s.choice>=0&&!s.travel&&!holding&&Number.isInteger(id)&&!s.found.includes(id)){
      holding={source,id};s.progress=0;
    }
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
    const a=rescued[s.choice];a.visible=true;
    a.position.set(0,.067,-3.65);
  }else hero.visible=true;
  speak(0);
  if(review){finishVoice();return;}
  const buffer=await loadVoice(s.chapter);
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
    const a=rescued[s.choice];
    a.position.y=.30+.09*Math.sin(t*2);
    a.visible=!logos.visible;
  }
}

// The controller interacts with physical knots. Only the headset controls gaze.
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
let drag=null,turn=0,tap;
const searching=()=>s.mode==='dive'&&s.choice<0&&!inVR();
function aim(e){
  if(drag!==null&&searching()){
    if(tap&&Math.hypot(e.clientX-tap.start,e.clientY-tap.y)>7)tap=null;
    camera.rotation.y+=(e.clientX-drag)*2.4/innerWidth;drag=e.clientX;
  }
  pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
}
window.addEventListener('keydown',e=>{
  if(searching()&&['ArrowLeft','ArrowRight'].includes(e.key))turn=e.key==='ArrowLeft'?1:-1;
});
window.addEventListener('keyup',()=>turn=0);
canvas.onpointermove=aim;
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||inVR())return;
  canvas.setPointerCapture(e.pointerId);aim(e);
  const id=pick(null);
  if(searching()&&(id==null||id.startsWith('aim'))){
    drag=e.clientX;tap={start:e.clientX,y:e.clientY,id};return;
  }
  act(id,null);
};
canvas.onpointerup=canvas.onpointercancel=e=>{
  if(!e.isPrimary)return;
  if(e.type==='pointerup'&&tap&&searching())act(tap.id,null);
  tap=null;drag=null;release();
};
function interrupt(){
  tap=null;drag=null;turn=0;release();s.gaze=0;s.focus=-1;
}
window.addEventListener('blur',interrupt);
// Check support ahead of the click so requestSession retains the user gesture.
let vrSupported;
function checkVR(){
  vrSupported=undefined;
  navigator.xr?.isSessionSupported('immersive-vr').then(ok=>vrSupported=ok).catch(()=>{});
}
checkVR();
navigator.xr?.addEventListener('devicechange',checkVR);
$('#vr').onclick=async()=>{
  unlock();
  const status=$('#modeStatus');
  if(!isSecureContext){status.textContent='VR 需要 HTTPS 網址，亦可選擇螢幕模式。';return;}
  if(!navigator.xr||vrSupported===false){status.textContent='未偵測到支援 WebXR 的頭戴裝置，請選擇螢幕模式。';return;}
  $('#screen').disabled=$('#vr').disabled=true;
  status.textContent='請在頭戴裝置中確認進入 VR。';
  let session;
  try{
    session=await navigator.xr.requestSession('immersive-vr');
    session.addEventListener('visibilitychange',syncPause);
    await renderer.xr.setSession(session);
  }catch(e){
    if(session)await session.end().catch(()=>{});
    status.textContent='未能啟動 VR，請檢查頭戴裝置及權限，或選擇螢幕模式。';
  }finally{$('#screen').disabled=$('#vr').disabled=false;}
};
for(const event of ['sessionstart','sessionend'])renderer.xr.addEventListener(event,()=>{
  if(event==='sessionend'){
    camera.position.set(0,0,0);camera.quaternion.identity();camera.fov=54;
    stage.rotation.y=0;head.position.set(0,0,0);
    s.startYaw=0;
    for(const hand of controllers)hand.visible=false;
  }
  menu.visible=inVR()&&menuModes.includes(s.mode);
  if(inVR())prepareOcean();
  if(menuModes.includes(s.mode))chooseMode(!inVR());
  interrupt();layout();syncPause();
});
let paused=false,last=0;
function syncPause(){
  paused=inVR()?renderer.xr.getSession()?.visibilityState!=='visible':document.hidden;
  if(paused){interrupt();context?.suspend();}
  else context?.resume();
  last=0;
}
document.addEventListener('visibilitychange',syncPause);
let repaint=0;
function tick(dt){
  if(s.mode==='escape'){
    s.escape+=dt;
    if(s.escape>=1.9){if(s.practice)show('ready');else narrate();}
    return;
  }
  if(s.mode==='map'||s.mode==='dive'){
    if(s.mode==='map'){
      if(s.miss>=0&&t>s.reset)s.miss=-1;
      const was=s.flash;s.flash=Math.max(0,s.flash-dt);
      if(was&&s.flash===0){tone(705);repaint=0;}
      if(!s.practice)dt=Math.max(0,dt-was);
    }
    const previous=Math.ceil(s.time);
    s.time=Math.max(0,s.time-dt);
    if(!s.time){
      if(!s.practice)audio.result(false);
      show(s.practice?'ready':'failed');return;
    }
    if(s.mode==='dive'){
      const left=Math.ceil(s.time);
      if(left<=10&&left<previous)audio.countdown(left);
      if(s.choice<0&&s.vr){
        const focus=dive.gaze();
        if(focus!==s.focus||focus<0)s.gaze=0;
        else s.gaze+=dt;
        s.focus=focus;
        if(s.gaze>=3)swim(focus);
      }else if(s.travel){
        s.travel=Math.max(0,s.travel-dt);
        approach();
        if(!s.travel){
          targets=[hud,...nets[s.choice].knots];prompt.visible=true;tone(610);
        }
      }
      if(holding){
        if(pick(holding.source)!==holding.id)release();
        else{
          s.progress+=dt/.9;
          if(s.progress>=1){
            nets[s.choice].knots[holding.id].visible=false;
            s.found.push(holding.id);audio.untie(s.found.length);release();
            if(s.found.length===4){
              s.mode='escape';targets=[];hud.visible=prompt.visible=false;
              audio.stop();audio.escape();return;
            }
          }
        }
      }
    }
    if(t>=repaint){
      repaint=t+(s.mode==='map' ? .05 : .085);
      if(s.mode==='map')chart(board,s,t);
      else {
        const live=[Math.ceil(s.time),s.focus,s.gaze.toFixed(1),s.travel.toFixed(1),s.found.length,s.muted,s.vr,s.practice].join('/');
        if(live!==hud.userData.rendered){
          diveHud(hud,s);hud.userData.rendered=live;
        }
      }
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
function updateHead(frame,dt){
  if(frame){
    const viewer=frame.getViewerPose(renderer.xr.getReferenceSpace());
    if(!viewer){interrupt();return;}
    const {position,orientation:q}=viewer.transform;
    head.position.copy(position);
    head.quaternion.set(q.x,q.y,q.z,q.w);
  }else{
    if(searching())camera.rotation.y+=turn*dt*1.2;
    head.quaternion.copy(camera.quaternion);
  }
}
try{
  await imagesReady;
  const choosing=!$('#choose').hidden;
  layout();show('intro');chooseMode(choosing);
  document.body.classList.remove('booting');
  $('#vr').disabled=$('#primary').disabled=$('#secondary').disabled=false;
  message.textContent='';
  renderer.setAnimationLoop((now,frame)=>{
    if(!inVR()&&menuModes.includes(s.mode)){last=0;return;}
    const dt=last?Math.max(0,(now-last)/1000):0;last=now;
    if(!paused){
      t+=dt;
      updateHead(frame,dt);
      rig.updateMatrixWorld(true);
      if(inVR()){
        for(const hand of controllers)if(hand.visible){
          const on=pick(hand)!=null;
          hand.userData.dot.material.color.set(on?0xffe282:0xffffff);
        }
      }else{
        hover=pick(null);canvas.style.cursor=hover!=null?'pointer':searching()?(drag===null?'grab':'grabbing'):'default';
      }
      tick(dt);pose();dive?.draw(s,t,holding);water?.(t,rig.position,s,nets[s.choice]?.yaw||0);
    }
    renderer.render(scene,camera);
  });
}catch(e){message.textContent='未能載入海域，請重新整理。';console.error(e);}
