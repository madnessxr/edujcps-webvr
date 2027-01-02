// Design coordinates follow the teacher's 1024 × 576 reference frames.
const art={};
const load=files=>Promise.all(files.map(async file=>{
  const img=new Image();img.src='assets/'+file;await img.decode();art[file.split('.')[0]]=img;
}));
export const imagesReady=load(['bay.webp','dolphin.png','ferry.png','crest.png','emblem.png']);
export const loadEquipment=()=>load(['visor.webp','glass.webp','glove.webp','torch.webp','shears.webp']);
const white='#f4fcff',ice='#8beeff',aqua='#72ffff',amber='#ffc16c',navy='#082334da';
const tau=2*Math.PI;
function begin(p,view){
  const c=p.paint();
  p.design=view||{w:1024,h:576};
  c.save();c.scale(c.canvas.width/p.design.w,c.canvas.height/p.design.h);
  return c;
}
function zone(p,id,x,y,w,h){
  const {width,height}=p.material.map.image;
  p.zones.push({id,cx:x*width/p.design.w,cy:y*height/p.design.h,a:w*width/p.design.w,b:h*height/p.design.h});
}
function label(c,str,x,y,size=16,color=white,align='center',weight=700){
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
  c.font=`${weight} ${size}px "Microsoft JhengHei","PingFang TC",sans-serif`;
  c.shadowBlur=4;c.shadowColor='#03182c';c.fillText(str,x,y);c.shadowBlur=0;
}
function plate(c,x,y,w,h,r=10,border='#86dbf588',fill=navy){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  c.lineWidth=1.1;c.strokeStyle=border;c.stroke();
}
function line(c,x,y,xx,yy,col=ice,width=1.5){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.lineWidth=width;c.strokeStyle=col;c.stroke();
}
function arc(c,x,y,r,col,width=1.5,a=0,b=tau){
  c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=width;c.stroke();
}
function icon(c,type,x,y,col=ice){
  c.save();c.translate(x,y);
  if(type==='time'){
    arc(c,0,1,7,col);line(c,0,1,0,-4,col);line(c,-3,-9,3,-9,col,2);
  }else if(type==='target'){
    for(const r of [3,7])arc(c,0,0,r,col,1.6,-.7,5.1);
    line(c,0,0,8,-8,col);
  }else if(type==='vr'){
    plate(c,-9,-5,18,11,4,col,col);
    for(const k of [-1,1])arc(c,k*4,0,1.6,navy,3);
  }else{
    c.fillStyle=col;c.beginPath();c.moveTo(-9,-3);c.lineTo(-6,-3);c.lineTo(-1,-7);
    c.lineTo(-1,7);c.lineTo(-6,3);c.lineTo(-9,3);c.fill();
    for(const r of [4,7])arc(c,0,0,r,col,1.4,-1,1);
  }
  c.restore();
}
function control(c,p,id,x,y,w,text,type,rect=false){
  plate(c,x,y,w,30,rect?5:16,'#80cced73',rect?'#1c425ac9':navy);
  if(type)icon(c,type,x+18,y+15);
  label(c,text,x+w/2+(type?11:0),y+15,13);
  zone(p,id,x+w/2,y+15,w,32);
}
function school(c,compact){
  if(compact){
    c.drawImage(art.emblem,434,541,27,30);
    label(c,'香港教育大學賽馬會小學',467,556,12,white,'left');
  }else{
    c.drawImage(art.crest,59,9,29,36);
    label(c,'香港教育大學賽馬會小學',92,17,12,white,'left');
    label(c,'The Education University of Hong Kong',92,31,7.5,white,'left',500);
    label(c,'Jockey Club Primary School',92,40,7.5,white,'left',500);
  }
}
function reticle(c,x,y,r,amount){
  c.save();c.translate(x,y);c.shadowColor='#0afaff';c.shadowBlur=6;
  c.lineCap='round';
  arc(c,0,0,r,'#002e489c',r*.19);
  arc(c,0,0,r,'#c3ffff80',1.3);arc(c,0,0,r,aqua,r*.13,-Math.PI/2,tau*amount-Math.PI/2);
  if(r>30)arc(c,0,0,15,white,1.5);
  line(c,-11,0,11,0,white,2);line(c,0,-11,0,11,white,2);
  c.restore();
}

// Paths are interpolated in the same projection as the bay photograph.
const paths=[[966,506,582,143],[154,560,617,221],[940,339,661,119],[652,141,303,357]];
const foam=document.createElement('canvas');
foam.width=420;foam.height=160;
{
  const brush=foam.getContext('2d');
  for(let j=0;j<5400;j++){
    const f=Math.random(),width=8+f*33;
    const ribbon=j%3===0?0:j%2?1:-1;
    brush.fillStyle=`rgba(219,250,255,${(1-f)*(.22+Math.random()*.54)})`;
    brush.fillRect(416-f*417,65+f*f*25+width*(ribbon+Math.random()+Math.random()-1),1+Math.random()*7,.6+Math.random()*2);
  }
}
function vessels(c,t){
  paths.forEach(([x,y,x1,y1],i)=>{
    const a=(t/(19+i*3)+[.51,.37,.58,.47][i])%1;
    const size=[1,.97,.63,.78][i];
    c.save();c.translate(x+(x1-x)*a,y+(y1-y)*a);
    c.rotate(Math.atan2(y1-y,x1-x));c.scale(size,size);
    c.globalAlpha=Math.min(1,a*9,(1-a)*9);
    c.drawImage(foam,-216,-32+Math.sin(5*t+i),205,80);
    c.drawImage(foam,-174,-29+Math.cos(7*t+i),164,72);
    c.rotate(2.43);c.drawImage(art.ferry,-22,-18,44,36);c.restore();
  });
}
const areas=[[258,194],[548,192],[690,236],[386,296],[585,277],
  [692,315],[880,376],[279,411],[510,404],[694,419]];
const groups=[[],[],[],[],[]];
function collect(ids,start){
  if(ids.length>=2)groups[ids.length].push(ids);
  if(ids.length===4)return;
  for(let id=start;id<areas.length;id++){
    const [x,y]=areas[id];
    if(ids.every(i=>Math.hypot(areas[i][0]-x,areas[i][1]-y)>151))collect([...ids,id],id+1);
  }
}
collect([],0);
export function spots(n){
  const pool=groups[n];
  return pool[Math.floor(Math.random()*pool.length)];
}
function dolphin(c,id,f){
  c.save();
  c.globalAlpha=Math.min(1,f*10,(1-f)*7);
  c.scale(id%2?-1:1,1);
  c.translate((f-.5)*17,Math.sin(f*9)*2);
  for(let j=0;j<3;j++){
    const k=Math.sin(f*6+j);
    c.save();c.translate(j===0?0:j===1?-39:36,j===0?2:-19-j*2+k*4);
    c.rotate(k*.13);
    c.scale(j===0?1.04:.63,j===0?1:.68);
    c.fillStyle='#03223bd4';c.beginPath();
    c.moveTo(-18,1);c.quadraticCurveTo(-13,-6,-3,-5);c.lineTo(2,-11);
    c.lineTo(4,-5);c.lineTo(17,0);c.lineTo(22,-4);c.lineTo(21,6);c.lineTo(16,2);
    c.lineTo(2,4);c.lineTo(5,8);c.lineTo(-4,4);c.closePath();c.fill();
    c.restore();
  }
  c.globalAlpha*=Math.max(0,Math.sin((f-.1)*3.9))**.52;
  c.shadowColor='#c9fbff';c.shadowBlur=5;
  c.drawImage(art.dolphin,-24,-14,49,28);c.restore();
}
// Keep the same area IDs on rotation, with all ten targets on open water.
const verticalAreas=[[.20,.32],[.70,.345],[.86,.46],[.30,.456],[.54,.53],
  [.80,.62],[.87,.765],[.17,.65],[.39,.755],[.59,.835]];
function screenBar(c,p,s,title,count){
  const {w,h}=s.view,small=w<590,cy=h<420?24:31;
  plate(c,0,0,w,cy*2,0,'#7dd6ed99','#052338ed');
  let x=14;
  if(!small){
    c.drawImage(art.crest,17,cy-18,29,36);
    x=56;
  }
  label(c,title,x,cy,small?16:19,white,'left');
  const urgent=s.time<=10?'#ffaf86':ice;
  icon(c,'time',w-116,cy,urgent);
  label(c,`${Math.ceil(s.time)} 秒`,w-81,cy,16,urgent);
  line(c,w-49,cy-12,w-49,cy+12,'#7dd6ed80');
  icon(c,'sound',w-24,cy);
  if(s.muted)line(c,w-35,cy-11,w-13,cy+11,'#ffae85',3);
  zone(p,'audio',w-24,cy,48,cy*2);
  if(count)label(c,count,w-180,cy,small?15:17,amber);
  if(s.practice){
    const y=cy*2+9;
    plate(c,12,y,96,36,18);label(c,'結束練習',60,y+18,14);
    zone(p,'ready',60,y+18,102,44);
  }
}
function hintBar(c,w,y,hint,col=white){
  const width=Math.min(w-24,hint.length*16+48);
  plate(c,(w-width)/2,y-20,width,40,20,'#91e6f9ac');
  label(c,hint,w/2,y,Math.min(16,(width-20)/hint.length),col);
}
export function chart(p,s,t){
  const c=begin(p,s.view),watch=s.flash>0;
  const {w,h}=p.design,portrait=w/h<1.22;
  const zoom=Math.max(w/1024,h/576);
  c.save();
  c.translate((w-1024*zoom)*.64,(h-576*zoom)*.26);
  c.scale(zoom,zoom);
  c.drawImage(art.bay,0,0,1024,576);vessels(c,t);
  c.restore();
  const points=portrait?verticalAreas:areas;
  const bottom=h-(h<470?76:112);
  points.forEach(([px,py],i)=>{
    const x=portrait?px*w:px*w/1024;
    const y=portrait?py*h-Math.max(0,.835*h-bottom)*(py-.32)/.515:py*h/576;
    const lit=watch&&s.targets.includes(i),ok=s.found.includes(i),bad=s.miss===i;
    const scale=portrait?Math.min(1.1,w/440,h/585):Math.min(1,w/1024,h/576);
    const r=Math.max(17,(19+y/h*22)*scale);
    c.save();c.translate(x,y);c.rotate((x-w/2)*.00039);c.scale(1,.47+y/h*.2);
    const ring=c.createRadialGradient(0,0,3,0,0,r);
    ring.addColorStop(0,'#c1faff28');ring.addColorStop(.71,'#baf4ff4d');ring.addColorStop(1,'#ddffffab');
    c.fillStyle=ring;c.beginPath();c.arc(0,0,r,0,tau);c.fill();arc(c,0,0,r,'#e1ffffdc',1.3);
    if(lit||ok||bad){
      c.shadowColor=bad?'#ff6136':'#0ff';c.shadowBlur=10;
      for(let j=0;j<3;j++){
        const a=j*tau/3+t*.76;
        arc(c,0,0,r+8,bad?'#ff9879':aqua,3.3,a,a+1.76);
      }
    }
    c.restore();
    c.save();c.translate(x,y);
    if(lit){c.scale(scale,scale);dolphin(c,i,1-s.flash/3);}
    if(ok||bad)label(c,ok?'✓':'×',0,0,28,ok?aqua:'#ffad8c');
    c.restore();
    zone(p,i,x,y,2*r+Math.min(20,scale*20),2*r+10);
  });
  if(s.view){
    const round=s.practice?'練習':`${s.round+1}/3`;
    screenBar(c,p,s,w<590?`通報 · ${round}`:`中華白海豚通報挑戰　${round}`,
      `${w<590?'':'已通報 '}${s.found.length} / ${s.targets.length}`);
    const hint=watch?`記住海豚的位置，${Math.ceil(s.flash)} 秒後下潛`:
      s.miss>=0?'這裏沒有海豚，請再試試！':'點選海豚剛才出沒的水域';
    hintBar(c,w,h-(h<470?32:61),hint,s.miss>=0?'#ffbd9d':white);
    if(h>=470)label(c,w<520?'大嶼山海域　·　大澳、龍鼓洲、沙洲及大小磨刀洲':
      '大澳對出　·　龍鼓洲與爛角咀之間　·　沙洲及龍鼓洲一帶　·　大小磨刀洲附近',w/2,h-22,13);
    c.restore();return;
  }
  reticle(c,512,288,27,watch?1-s.flash/3:s.time/30);
  const round=s.practice?'練習':`關卡 ${s.round+1}/3`;
  label(c,`中華白海豚通報大挑戰｜${round}（尋找 ${s.targets.length} 個出沒處）`,512,24,18);
  plate(c,27,60,151,32,16,aqua);icon(c,'time',46,76);
  label(c,`剩餘時間: ${Math.ceil(s.time)} 秒`,113,76,15,ice);
  plate(c,27,102,111,31,16);icon(c,'target',46,118);
  label(c,`尋獲: ${s.found.length}/${s.targets.length}`,96,118,15);
  plate(c,780,61,218,31,16);
  label(c,'通報大嶼山海域海豚蹤跡',889,77,15);
  control(c,p,'vr',901,102,97,'離開 VR','vr');
  control(c,p,'audio',845,141,153,s.muted?'船隻航行聲關閉':'船隻航行聲開啟','sound');
  if(s.practice)control(c,p,'ready',27,142,110,'結束練習');
  const hint=watch?`提示：海豚在海面出現 3 秒後會下潛，請記住位置！`:
    s.miss>=0?'這裏沒有海豚，請再試試！':'海豚已下潛，請點選剛才出沒的水域進行通報！';
  plate(c,297,467,430,32,16,'#74f3ff');label(c,hint,512,483,14);
  label(c,'大澳對出　·　龍鼓洲與爛角咀之間　·　沙洲及龍鼓洲一帶　·　大小磨刀洲附近',512,512,11);
  school(c,true);c.restore();
}

// Shared by the physical selection targets, labels and bottom shortcuts.
export const selectionOrder=[2,1,3,4,0];
const animalNames=['鯨鯊','石斑魚','海龜','魟魚','鯊魚'];
export function frameCard(p,i,active,vr,compact){
  const c=p.paint(),col=active?'#ffcf6a':'#9ef5ff';
  const english=['Whale Shark','Grouper','Sea Turtle','Stingray','Shark'];
  const number=selectionOrder.indexOf(i)+1;
  c.save();c.scale(2,2);
  c.shadowBlur=12;c.shadowColor=col;
  for(const x of [-1,1])for(const y of [-1,1]){
    c.save();c.translate(100+89*x,145+61*y);c.scale(-x,-y);
    for(const k of [0,7]){
      c.beginPath();c.moveTo(k,32);c.lineTo(k,10+k);c.quadraticCurveTo(k,k,10+k,k);c.lineTo(32,k);
      c.lineWidth=k===0?2.2:1.35;c.strokeStyle=col;c.stroke();
    }
    c.restore();
  }
  c.shadowBlur=0;
  if(compact){
    plate(c,24,18,152,50,10,col);
    label(c,`${number}  ${animalNames[i]}`,100,43,25);
  }else{
    plate(c,17,12,166,57,6,col);
    label(c,`[ ${number} ] ${animalNames[i]} (${english[i]})`,100,28,14);
    plate(c,58,41,85,22,6,amber,'#98672cdd');
    label(c,vr?'◎  凝視拯救':'點選救援',100,52,11);
    label(c,'⊕',39,51,19,'#ff846f');label(c,'✂',161,51,19,ice);
  }
  c.restore();
}

// Static visor and hand art are separate from the live timer and aim indicator.
export function equipment(p,select,s){
  const c=begin(p,s.view);
  if(s.view){
    const {w,h}=s.view;
    const size=Math.min(w*.26,h*.39);
    if(select&&w>720){
      c.drawImage(art.glove,0,h-size*.56,size,size*.56);
      c.drawImage(art.torch,w-size,h-size*.66,size,size*.66);
    }else if(!select&&w>560)c.drawImage(art.shears,w-size,h-size*.49,size,size*.67);
    c.restore();return;
  }
  c.drawImage(select?art.visor:art.glass,0,0,1024,576);
  if(select){
    c.drawImage(art.glove,165,438,253,141);
    c.save();c.translate(618,434);c.rotate(-.71);
    const beam=c.createLinearGradient(0,0,0,-128);
    beam.addColorStop(0,'#efffffed');beam.addColorStop(1,'#93eaff00');
    c.globalCompositeOperation='screen';
    for(let j=0;j<15;j++){
      c.globalAlpha=.15*(1-j/16);c.fillStyle=beam;
      c.beginPath();c.moveTo(-7-j,2);c.lineTo(-12-3*j,-128);c.lineTo(12+3*j,-128);c.lineTo(7+j,2);c.fill();
    }
    c.restore();
    c.drawImage(art.torch,602,421,240,158);
    plate(c,312,53,400,79,16,'#a6f8ffbf','#0a2c40db');
    c.lineWidth=3;c.strokeStyle='#98f5ffac';c.beginPath();c.roundRect(306,47,412,91,19);c.stroke();
    label(c,'選擇你要解救的海洋生物',512,80,29);
    label(c,'將視線望向一隻生物，凝視 3 秒游近',512,113,16,'#c1f8ff');
    plate(c,389,134,246,30,[0,0,14,14]);label(c,'只能救一隻！請做出你的選擇',512,149,14);
  }else{
    c.drawImage(art.shears,592,403,262,176);
    plate(c,0,0,1024,54,0,'#426c83','#071d2fee');school(c,false);
    label(c,'海洋鬼網救援大挑戰｜拯救受困生物',502,27,17);
    plate(c,824,122,185,71,7);
    label(c,'ⓘ  提示',836,139,14,ice,'left');
    label(c,'按住發光網結約 1 秒',917,159,14);
    label(c,'解開全部網結即可救援！',917,178,13);
    plate(c,451,505,122,33,10);
    label(c,'水深：8.5 米',512,522,15,ice);
    plate(c,286,535,452,32,9,'#74afc1');
    label(c,'鬼網危機：棄置漁網會纏繞海洋生物，快剪開發光網結拯救牠們！',512,551,12);
  }
  c.restore();
}
export function diveHud(p,s){
  const c=begin(p,s.view),sec=Math.ceil(s.time),urgent=sec<=10;
  if(s.view){
    const {w,h}=s.view,select=s.choice<0;
    screenBar(c,p,s,select?'選擇一隻生物救援':'鬼網救援',select?'':`${w<590?'':'已解開 '}${s.found.length} / 4`);
    if(select){
      const dx=Math.min((w-20)/5,94),y=h-36;
      plate(c,w/2-dx*2.5,y-24,dx*5,48,15);
      selectionOrder.forEach((id,j)=>{
        const x=w/2+(j-2)*dx;
        if(j)line(c,x-dx/2,y-11,x-dx/2,y+11,'#86dbf580');
        label(c,animalNames[id],x,y,16,ice);
        zone(p,'aim'+id,x,y,dx,48);
      });
      label(c,'點選海洋生物或下方名稱游近',w/2,y-44,15);
    }else{
      hintBar(c,w,h-37,s.travel?'正在游近…':'逐一按住發光網結約 1 秒');
    }
    c.restore();return;
  }
  if(s.choice<0){
    plate(c,374,503,276,83,17);
    label(c,`倒數計時：00:${String(sec).padStart(2,'0')}`,512,525,20,urgent?'#ff8663':amber);
    label(c,'轉頭環顧四周，選擇一隻生物',512,553,14,ice);
    if(s.focus>=0){
      plate(c,436,333,152,53,10);
      label(c,`凝視中 ${s.gaze.toFixed(1)} 秒`,512,349,15);
      label(c,'前進救援',512,370,14,aqua);
    }
    if(s.practice)control(c,p,'ready',64,78,107,'結束練習');
  }else{
    plate(c,15,70,178,51,7,urgent?'#ff8266':'#9be3f3');
    icon(c,'time',36,95,urgent?'#ff8663':ice);
    label(c,`剩餘時間: ${sec} 秒`,117,95,16,urgent?'#ff9a6a':white);
    plate(c,15,130,178,36,6);
    label(c,s.travel?'正在游近…':`已解開: ${s.found.length} / 4`,104,148,16);
    if(urgent){plate(c,15,172,149,26,5);label(c,'⚠ 最後 10 秒倒數中！',89,185,12,'#ff9765');}
    if(s.practice)control(c,p,'ready',15,205,104,'結束練習');
    control(c,p,'vr',741,12,103,'離開 VR','vr',true);
    control(c,p,'audio',850,12,164,s.muted?'潛水音效關閉':'潛水呼吸及水下音效','sound',true);
  }
  c.restore();
}
