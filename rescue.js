import * as T from './assets/three.js';
import {animal,animals} from './world.js';
import {panel} from './panels.js';
import {frameCard,selectionOrder} from './instrument.js';

const tau=Math.PI*2;
const knotShape=new T.TorusKnotGeometry(.068,.013,80,7,2,3);
const twine=new T.MeshPhongMaterial({color:0xffb561,emissive:0xff6d14,emissiveIntensity:.84,shininess:45});
const ropeMat=new T.MeshPhongMaterial({vertexColors:true,shininess:10,specular:0x1e2a25,transparent:true,opacity:.57});
const invisible=new T.MeshBasicMaterial({visible:false});
const sphere=new T.SphereGeometry(1,14,10);

function texture(draw){
  const c=document.createElement('canvas');
  c.width=c.height=128;draw(c.getContext('2d'));
  return new T.CanvasTexture(c);
}
const shine=texture(c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#ffffe0');g.addColorStop(.28,'#ffc545b0');g.addColorStop(.56,'#ff7b003d');g.addColorStop(1,'#ee630000');
  c.fillStyle=g;c.fillRect(0,0,128,128);
});
const halo=new T.SpriteMaterial({map:shine,opacity:.73,blending:T.AdditiveBlending,depthWrite:false,transparent:true});

// Merge each half of the net into one draw call; strands run behind and in front
// of the animal and the two halves can come apart independently.
function weave(side,width,height,depth){
  const vertices=[],normals=[],colors=[],indices=[];
  function strand(path,radius,color){
    const spline=new T.CatmullRomCurve3(path);
    const tube=new T.TubeGeometry(spline,path.length*2,radius,5);
    const base=vertices.length/3;
    vertices.push(...tube.attributes.position.array);normals.push(...tube.attributes.normal.array);
    const tint=new T.Color(color);
    for(let i=0;i<tube.attributes.position.count;i++){
      const l=.76+.24*Math.cos(i*1.26-Math.floor(i/6)*1.9);
      colors.push(tint.r*l,tint.g*l,tint.b*l);
    }
    for(const id of tube.index.array)indices.push(base+id);
    tube.dispose();
  }
  function point(u,a,r=1){
    const shape=Math.sqrt(1-.987*u*u)*r;
    const x=width*u*side;
    const wobble=.024*Math.sin(a*3+u*17)+.013*Math.cos(a*4-u*23);
    return new T.Vector3(x+wobble,Math.sin(a)*height*shape-.06*u+wobble,Math.cos(a)*depth*shape+wobble);
  }
  for(const slope of [-1,1])for(let j=0;j<12;j++){
    const points=[];
    for(let k=0;k<=16;k++){
      const u=k/16;
      points.push(point(u,j*tau/12+slope*u*2.18,1+slope*.009));
    }
    strand(points,.007,j%3===0?0x716e50:0x30483f);
  }
  for(const u of [.54,.965]){
    const points=[];
    for(let j=0;j<=40;j++)points.push(point(u+.017*Math.sin(j*tau/10),j*tau/40,1.013));
    strand(points,.018,0x91815b);
  }
  for(const a of [-.77,.77]){
    const points=[];
    for(let j=0;j<=16;j++)points.push(point(j/16,a+.065*Math.sin(j*.46),1.02));
    strand(points,.016,0x7e6b45);
  }
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  for(const [name,array] of Object.entries({position:vertices,normal:normals,color:colors}))
    g.setAttribute(name,new T.Float32BufferAttribute(array,3));
  return new T.Mesh(g,ropeMat);
}

function makeNet(scene,i){
  const group=new T.Group(), creature=animal(i);
  const vrYaw=[Math.PI,.184,.504,-.176,-.504][i];
  const radius=9;
  const w=[1.48,1.18,1.3,1.55,1.5][i],h=[.68,.72,.77,.75,.69][i],d=[.78,.73,1.01,1.04,.8][i];
  const sides=[weave(-1,w,h,d),weave(1,w,h,d)];
  const target=new T.Mesh(sphere,invisible);
  target.scale.set(1.30,1.28,d);
  target.position.y=.37;
  const card=panel(group,400,440);
  card.renderOrder=6;
  card.scale.set(3,3.3,1);card.position.y=.53;
  card.pick=()=>`aim${i}`;
  let lit,compact=false;
  function place(slot){
    if(slot){
      group.rotation.y=0;
      group.position.set(slot.x,slot.y,-radius);
    }else{
      group.rotation.y=vrYaw;
      group.position.set(-Math.sin(vrYaw)*radius,i===3?-.96:-.54,-Math.cos(vrYaw)*radius);
    }
    compact=!!slot&&slot.width<170;
    group.scale.setScalar(slot?.scale??1);
    lit=null;
    group.updateMatrixWorld(true);
  }
  const knots=[];
  for(const x of [-1,1])for(const y of [1,-1]){
    const node=new T.Mesh(sphere,invisible);
    node.position.set(x*w*.48,y*h*.68-.032,d*.63+.048);
    node.scale.setScalar(.19);
    const tied=new T.Mesh(knotShape,twine);
    tied.scale.setScalar(1/.19);tied.rotation.set(.35*y,.31*x,.83*x*y);
    const light=new T.Sprite(halo);
    light.position.z=.51;light.renderOrder=3;
    node.add(tied,light);
    node.pick=()=>node.userData.index;
    node.userData.index=knots.length;node.userData.light=light;
    knots.push(node);
  }
  group.add(...sides,creature,target,...knots);
  scene.add(group);group.visible=false;
  function reset(){
    for(const side of sides){side.position.set(0,0,0);side.rotation.z=0;}
    knots.forEach(n=>n.visible=false);
    creature.position.set(0,0,0);group.visible=card.visible=true;
    lit=null;
  }
  function animate(t,s){
    if(s.choice>=0&&s.choice!==i){group.visible=false;return;}
    if(!group.visible)return;
    const escape=s.escape,selected=s.choice===i;
    card.visible=!selected;
    if(!selected&&lit!==(s.focus===i)){
      lit=s.focus===i;frameCard(card,i,lit,s.vr,compact);
    }
    const f=selected?1-s.travel/3.2:0;
    for(const n of knots)n.visible=selected&&!s.found.includes(n.userData.index);
    creature.scale.setScalar((i===2 ? .96 : 1)-f*.23);
    creature.position.set(0,.029*Math.sin(t*1.65+i),.04);
    creature.rotation.set(.025*Math.sin(t*1.7+i),.085*Math.sin(t*1.25+i),.026*Math.cos(t*1.65+i));
    const released=s.mode==='escape';
    sides.forEach(side=>side.visible=!released||escape<.35);
    if(released){
      // Drop both halves behind the animal immediately, before it starts swimming.
      const drop=Math.min(1,escape/.35);
      sides.forEach((side,k)=>{
        const dir=k?1:-1;
        side.position.set(dir*(.93+drop),-.28-3*drop*drop,-1.45);side.rotation.z=-dir*drop*.7;
      });
      const f=Math.max(0,(escape-.35)/1.55);
      creature.position.addScaledVector(creature.userData.heading,6*f*(.25+.75*f));
    }
    for(const node of knots)
      node.userData.light.scale.setScalar(2.65+.4*Math.sin(t*4+node.userData.index));
  }
  return {group,creature,sides,get yaw(){return group.rotation.y;},radius,knots,target,card,reset,animate,place};
}

function bubbles(scene){
  const map=texture(c=>{
    const g=c.createRadialGradient(64,64,0,64,64,60);
    g.addColorStop(0,'#80e8ff00');g.addColorStop(.85,'#80e8ff30');g.addColorStop(.94,'#b6f7ffd9');g.addColorStop(1,'#f2ffff00');
    c.fillStyle=g;c.fillRect(0,0,128,128);
    c.beginPath();c.ellipse(43,24,14,6,-.45,0,tau);c.fillStyle='#eeffff';c.fill();
  });
  const geometry=new T.BufferGeometry(),count=360;
  const coords=new T.BufferAttribute(new Float32Array(count*3),3);
  geometry.setAttribute('position',coords);
  const plume=new T.Points(geometry,new T.PointsMaterial({map,size:.061,opacity:.68,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  plume.frustumCulled=false;scene.add(plume);
  return (t,nets)=>{
    plume.visible=nets.some(n=>n.group.visible);
    if(!plume.visible)return;
    for(let i=0;i<count;i++){
      const {group,yaw}=nets[i%5];
      const age=(t*(.12+.04*Math.cos(i))+i*.736)%1;
      const x=(i%2?1:-1)*(1.17+.22*Math.cos(i*17))+.16*Math.sin(t*3+i);
      const z=.58*Math.sin(i*13)+age;
      coords.setXYZ(i,group.position.x+x*Math.cos(yaw)+z*Math.sin(yaw),age*5.2-1.65,group.position.z+z*Math.cos(yaw)-x*Math.sin(yaw));
    }
    coords.needsUpdate=true;
  };
}
function meter(parent){
  const root=new T.Group();parent.add(root);
  const disc=new T.Mesh(new T.RingGeometry(.039,.046,80,1,Math.PI/2),
    new T.MeshBasicMaterial({color:0x57fff1,depthTest:false,depthWrite:false,transparent:true}));
  const cross=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false,depthWrite:false,map:texture(c=>{
    c.shadowColor='#002036';c.shadowBlur=6;c.lineWidth=4;c.strokeStyle='#fff';
    c.beginPath();c.arc(64,64,53,0,tau);c.stroke();
    c.beginPath();c.moveTo(44,64);c.lineTo(84,64);c.moveTo(64,44);c.lineTo(64,84);c.stroke();
  })}));
  cross.scale.setScalar(.1);cross.renderOrder=14;disc.renderOrder=15;
  root.add(cross,disc);root.visible=false;
  return (obj,ratio,size)=>{
    root.visible=!!obj;
    if(!obj)return;
    obj.getWorldPosition(root.position);obj.getWorldQuaternion(root.quaternion);
    root.scale.setScalar(size);
    disc.geometry.setDrawRange(0,6*Math.floor(Math.min(1,ratio)*80));
    cross.visible=!obj.isMesh;
  };
}

export function rescue(scene,head){
  const nets=animals.map((_,i)=>makeNet(scene,i));
  function arrange(s,camera){
    if(s.vr){
      for(const net of nets)net.place(null);
      return;
    }
    // Fit cards in the available strip between the status bar and shortcuts.
    // Project into world space so the visible animals and click targets stay together.
    const {w,h}=s.view;
    const rows=w/h>=1.48?[5]:w/h<.8?[2,2,1]:[3,2];
    const top=(h<420?54:70)+(s.practice?48:0);
    const rowHeight=(h-101-top)/rows.length;
    const step=Math.min((w-20)/rows[0],rowHeight/1.12,h*.42);
    const width=step*.92;
    const unit=2*nets[0].radius*Math.tan(T.MathUtils.degToRad(camera.fov/2))/h;
    let index=0;
    rows.forEach((count,row)=>{
      for(let col=0;col<count;col++){
        const net=nets[selectionOrder[index++]];
        net.place({
          x:(col-(count-1)/2)*step*unit,
          y:(h/2-top-(row+.5)*rowHeight)*unit-net.card.position.y*width*unit/net.card.scale.x,
          width,scale:width*unit/net.card.scale.x
        });
      }
    });
  }
  const targets=nets.map(n=>n.target);
  const aim=new T.Object3D();aim.position.z=-2;head.add(aim);
  const gauge=meter(scene),rise=bubbles(scene);
  const ray=new T.Raycaster(),direction=new T.Vector3();
  function gaze(){
    head.updateWorldMatrix(true,false);
    head.getWorldDirection(direction).negate();
    head.getWorldPosition(ray.ray.origin);
    ray.ray.direction.copy(direction);
    return targets.indexOf(ray.intersectObjects(targets,false)[0]?.object);
  }
  function draw(s,t,holding){
    for(const n of nets)n.animate(t,s);
    rise(t,nets);
    if(s.vr&&s.mode==='dive'&&s.choice<0)gauge(aim,s.gaze/3,s.focus>=0?3.65:1.4);
    else if(holding)gauge(nets[s.choice].knots[holding.id],s.progress,4.35);
    else gauge(null);
  }
  return {nets,gaze,draw,arrange};
}
