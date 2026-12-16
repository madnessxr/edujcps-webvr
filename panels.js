import * as T from './assets/three.js';
import {animals} from './world.js';

const map=new Image(), labels=new Image();
map.src='assets/lantau.jpg'; labels.src='assets/labels.png';
export const ready=Promise.all([map.decode(),labels.decode()]);
const mint='#68f8dc', white='#f5ffff', dark='#04273b', yellow='#ffda69';
const tau=2*Math.PI;
export function panel(parent,w,h,overlay=true){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:tex,transparent:true,depthWrite:false,depthTest:!overlay,fog:false
  }));
  parent.add(mesh);mesh.renderOrder=overlay?10:1;
  const ctx=canvas.getContext('2d');
  mesh.zones=[];
  mesh.paint=()=>{
    mesh.zones=[];ctx.clearRect(0,0,w,h);tex.needsUpdate=true;
    return ctx;
  };
  mesh.pick=uv=>{
    const x=uv.x*w,y=(1-uv.y)*h;
    return mesh.zones.find(({cx,cy,a,b})=>b?Math.abs(x-cx)<a/2&&Math.abs(y-cy)<b/2:Math.hypot(x-cx,y-cy)<a)?.id;
  };
  mesh.place=(width,y=0,x=0,d=2.2)=>{
    mesh.position.set(x*d,y*d,-d);
    mesh.scale.set(width*d,width*h/w*d,1);
  };
  return mesh;
}
function box(c,x,y,w,h,fill=dark,r=24){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
}
function text(c,str,x,y,size=32,color=white,align='center',weight=700){
  c.fillStyle=color;c.font=`${weight} ${size}px "Microsoft JhengHei","PingFang TC",sans-serif`;
  c.textBaseline='middle';c.textAlign=align;c.fillText(str,x,y);
}
function disc(c,x,y,r,fill,line,lw=3){
  c.beginPath();c.arc(x,y,r,0,tau);
  if(fill){c.fillStyle=fill;c.fill();}
  if(line){c.strokeStyle=line;c.lineWidth=lw;c.stroke();}
}
function button(p,c,id,cx,cy,a,b,label,main=true){
  box(c,cx-a/2,cy-b/2,a,b,main?mint:'#1b5168',b/2);
  text(c,label,cx,cy,Math.min(36,b*.45),main?dark:white);
  p.zones.push({id,cx,cy,a,b});
}
export function menuPanel(p,m){
  const c=p.paint();
  box(c,0,0,1080,644,'#022338f2',48);
  text(c,m.chapter,540,72,34,mint);
  text(c,m.title.join(''),540,165,68);
  m.lines.forEach((line,i)=>text(c,line,540,274+i*56,36,white,'center',500));
  button(p,c,'primary',345,492,428,92,m.primary);
  button(p,c,'secondary',774,492,330,92,m.secondary,false);
  text(c,'用控制器光線瞄準，按扳機鍵選擇',540,586,30,'#a8dce5');
}

// Coordinates in the 1024 × 768 reference map, north up.
const areas=[[303,75],[231,164],[382,218],[238,278],[427,315],[562,312],[690,264],[204,418],[113,535],[77,671]];
function boat(c,x,y,angle){
  c.save();c.translate(x,y);c.rotate(angle);
  c.strokeStyle='#d5ffff85';c.lineWidth=2;
  for(const k of [-1,1]){
    c.beginPath();c.moveTo(-2,6*k);c.lineTo(-48,13*k);c.stroke();
  }
  box(c,-15,-7,32,14,'#fcfff8',[2,9,9,2]);box(c,-10,-5,14,10,'#f28046',1);
  box(c,5,-4,3,8,'#137d87',1);c.restore();
}
export function chart(p,s,t){
  const c=p.paint(),watch=s.flash>0;
  box(c,0,0,1280,1000,'#042339f7',36);
  text(c,s.practice?'通報練習':`第 ${s.round+1} / 3 輪`,50,61,38,mint,'left');
  text(c,watch?`記住 ${s.targets.length} 處亮燈水域  ·  ${Math.ceil(s.flash)} 秒`:
    `${s.miss>=0?'再想想！':'點選出沒水域'}   ${s.found.length} / ${s.targets.length}`,610,61,38,watch?yellow:white);
  text(c,`${Math.ceil(s.time)} 秒`,1214,61,43,s.time<=5?'#ff9980':white,'right');
  box(c,42,103,1196,6,'#15445c',3);box(c,42,103,1196*s.time/30,6,mint,3);
  c.save();c.translate(40,130);c.scale(1200/1024,1200/1024);
  c.beginPath();c.roundRect(0,0,1024,724,19);c.clip();
  c.drawImage(map,0,0,1024,768);
  boat(c,120+Math.sin(t*.14)*36,226,.08);
  boat(c,303,422-(t*4)%100,-1.58);
  boat(c,659+(t*4)%81,221,0);
  for(const [name,x,y] of [['龍鼓洲與爛角咀之間',502,68],['沙洲及龍鼓洲一帶',119,344],['大小磨刀洲附近',804,366],['大澳對出',260,628]]){
    const w=name.length*24+22;
    box(c,x-w/2,y-22,w,44,'#032840da',11);text(c,name,x,y,23);
  }
  c.shadowBlur=6;c.shadowColor='#05253d';
  text(c,'大　嶼　山',544,588,38);
  text(c,'赤鱲角',446,425,23);text(c,'屯 門',731,129,28);
  text(c,'N',966,40,21);text(c,'▲',966,70,26,mint);
  c.shadowBlur=0;
  areas.forEach(([x,y],i)=>{
    const lit=watch&&s.targets.includes(i),ok=s.found.includes(i),bad=s.miss===i;
    const color=lit?yellow:ok?mint:bad?'#ff877b':white;
    if(lit||ok)disc(c,x,y,43+3*Math.sin(t*5),color+'43',color+'cc',2);
    disc(c,x,y,34,lit||ok||bad?color:'#073454c7',color,3);
    text(c,ok?'✓':bad?'×':`${i+1}`,x,y+1,31,lit||ok||bad?dark:white);
    p.zones.push({id:i,cx:40+x*1200/1024,cy:130+y*1200/1024,a:52});
  });
  c.restore();
  if(s.practice)button(p,c,'ready',1075,907,260,78,'結束練習');
  else text(c,'大嶼山海域  ·  教學示意圖',1194,939,23,white,'right');
}
const knots=[[93,151],[507,151],[93,486],[507,486]];
export function net(p,index,close,done,held,progress){
  const c=p.paint();
  const x=300;
  box(c,146,6,308,82,'#03253ce6',28);
  text(c,animals[index],x,49,43);
  c.save();
  c.beginPath();c.roundRect(60,116,480,406,28);c.clip();
  c.fillStyle='#07221f26';c.fillRect(60,116,480,406);
  for(const side of [-1,1])for(let i=-12;i<14;i++){
    c.beginPath();
    const a=i*62;
    c.moveTo(a,110);
    c.quadraticCurveTo(a+side*151,372,a+side*310,524);
    c.lineWidth=6;c.strokeStyle='#102729cf';c.stroke();
    c.lineWidth=2.8;c.strokeStyle='#bac4a5';c.stroke();
  }
  c.restore();
  c.beginPath();c.roundRect(60,116,480,406,28);
  c.lineWidth=12;c.strokeStyle='#5e502d';c.stroke();
  c.lineWidth=6;c.strokeStyle='#dbb273';c.stroke();
  for(let j=0;j<5;j++)box(c,145+j*70,102,28,28,'#f58c51',10);
  if(!close)p.zones.push({id:'swim'+index,cx:300,cy:300,a:590,b:590});
  knots.forEach(([cx,cy],i)=>{
    const ok=done.includes(i);
    disc(c,cx,cy,43,ok?mint:yellow,dark,6);
    text(c,ok?'✓':String(i+1),cx,cy+2,43,dark);
    if(close&&!ok)p.zones.push({id:i,cx,cy,a:68});
    if(held===i){
      c.beginPath();c.arc(cx,cy,53,-tau/4,tau*(progress-.25));
      c.lineWidth=12;c.strokeStyle=mint;c.stroke();
    }
  });
}
export function diveHud(p,s){
  const c=p.paint();
  box(c,0,0,1280,124,'#022338e8',45);
  text(c,s.practice?'練習':'救援',42,59,39,mint,'left');
  text(c,s.travel?'正在游近…':s.choice<0?'選一張鬼網，游到網前':`逐一按住節點  ·  ${s.found.length} / 4`,549,59,41);
  text(c,`${Math.ceil(s.time)} 秒`,967,59,45,s.time<=5?'#ff9980':white);
  if(s.practice)button(p,c,'ready',1168,60,155,70,'結束');
  box(c,40,111,1200*s.time/30,5,mint,2);
}
export const script=[
  [[0,'通報成功！聽聽海豚的心聲。'],[2.3,'現實生活中，沒有人能像鳥兒一樣看到我們的踪影。'],
   [7.35,'如果你們坐船或者在海邊，見到我的同伴們，'],
   [12.4,'請你記得致電 1823 政府熱線'],[16.05,'或透過 1823 手機應用程式通報。'],[19.86,'謝謝你們！']],
  [[0,'救援成功！鬼網已經解開。'],[2.28,'多謝你的幫助，'],[3.88,'但每年約有64萬噸「幽靈漁具」流入海洋，'],
   [8.35,'相等於超過5萬輛雙層巴士的重量；'],[12.05,'各式各樣的漁網、漁籠、魚絲、魚鈎，'],
   [16.24,'連同包裝盒、膠帶、浮標等漁業廢棄物，'],[20.45,'都會成為我啲朋友嘅死亡陷阱。'],
   [23.24,'希望大家多啲支持永續海鮮同漁業。']]
];
export function subtitle(p,chapter,index,ended){
  const c=p.paint();
  box(c,0,0,1360,206,'#021c31f2',36);
  const line=script[chapter][index][1];
  text(c,line,680,58,Math.min(52,1280/line.length));
  if(ended){
    button(p,c,'replay',400,146,335,78,'再聽一次',false);
    button(p,c,'next',914,146,445,78,chapter?'完成任務':'下一個任務');
  }else{
    text(c,chapter?'真實海域切勿自行潛水拆網，請交由專業人員處理。':'遇到擱淺鯨豚請致電 1823，正常觀賞時請保持距離。',565,145,32,mint);
    button(p,c,'skip',1216,144,184,71,'跳過',false);
  }
}
export function badges(p){
  const c=p.paint();
  box(c,0,0,900,750,'white',30);c.drawImage(labels,0,0,900,750);
}
