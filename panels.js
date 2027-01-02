import * as T from './assets/three.js';
const mint='#8cefff', white='#f5ffff', dark='#04273b';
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
  mesh.resize=(width,height)=>{
    if(width===w&&height===h)return;
    tex.dispose();
    canvas.width=w=width;canvas.height=h=height;
    tex.needsUpdate=true;
  };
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
function button(p,c,id,cx,cy,a,b,label,main=true){
  box(c,cx-a/2,cy-b/2,a,b,main?'#995e1c':'#1b5168',16);
  c.strokeStyle=main?'#ffc96a':mint;c.lineWidth=2;c.stroke();
  text(c,label,cx,cy,Math.min(36,b*.45),white);
  p.zones.push({id,cx,cy,a,b});
}
export function menuPanel(p,m){
  const c=p.paint();
  box(c,12,12,1056,620,'#022338dc',42);
  c.strokeStyle='#99ebffad';c.lineWidth=6;c.stroke();
  c.beginPath();c.roundRect(24,24,1032,596,34);c.lineWidth=2;c.stroke();
  text(c,m.chapter,540,72,34,mint);
  text(c,m.title.join(''),540,165,68);
  m.lines.forEach((line,i)=>text(c,line,540,274+i*56,36,white,'center',500));
  button(p,c,'primary',345,492,428,92,m.primary);
  button(p,c,'secondary',774,492,330,92,m.secondary,false);
  text(c,'用控制器光線瞄準，按扳機鍵選擇',540,586,30,'#a8dce5');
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
  const line=script[chapter][index][1];
  const warning=chapter?'真實海域切勿自行潛水拆網，請交由專業人員處理。':'遇到擱淺鯨豚請致電 1823，正常觀賞時請保持距離。';
  if(p.compact){
    box(c,0,0,800,352,'#021c31f2',36);
    const split=line.length>17?Math.ceil(line.length/2):line.length;
    text(c,line.slice(0,split),400,split===line.length?77:50,42);
    if(split<line.length)text(c,line.slice(split),400,106,42);
    if(ended){
      button(p,c,'replay',208,240,328,106,'再聽一次',false);
      button(p,c,'next',586,240,348,106,chapter?'完成任務':'下一個任務');
    }else{
      const [first,second]=warning.split('，');
      text(c,first,400,170,32,mint);text(c,second,400,211,32,mint);
      button(p,c,'skip',400,287,260,96,'跳過',false);
    }
    return;
  }
  box(c,0,0,1360,206,'#021c31f2',36);
  text(c,line,680,58,Math.min(52,1280/line.length));
  if(ended){
    button(p,c,'replay',400,146,335,78,'再聽一次',false);
    button(p,c,'next',914,146,445,78,chapter?'完成任務':'下一個任務');
  }else{
    text(c,warning,565,145,32,mint);
    button(p,c,'skip',1216,144,184,71,'跳過',false);
  }
}
export async function badges(p){
  const labels=new Image();
  labels.src='assets/labels.webp';
  await labels.decode();
  const c=p.paint();
  box(c,0,0,900,750,'white',30);c.drawImage(labels,0,0,900,750);
}
