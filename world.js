import * as T from './assets/three.js';

const loader = new T.TextureLoader();
const light = new T.Texture();
const sea=new T.Texture(),reefPhoto=new T.Texture(),wreckPhoto=new T.Texture();
for(const map of [sea,reefPhoto,wreckPhoto])map.colorSpace=T.SRGBColorSpace;
function loadInto(texture,file){
  return loader.loadAsync('assets/'+file).then(source=>{
    texture.image=source.image;texture.needsUpdate=true;
  });
}
let oceanReady;
export function loadOcean(){
  return oceanReady??=Promise.all([loadInto(light,'light.webp'),loadInto(sea,'sea.webp')]);
}
light.wrapS = light.wrapT = T.RepeatWrapping;
const clock = { value: 0 };
const plain = color => new T.MeshPhongMaterial({color, specular:0x223447, shininess:38});
const sphere = new T.SphereGeometry(1,24,16);
function part(root,geo,mat,x=0,y=0,z=0) {
  const mesh = new T.Mesh(geo,mat);
  mesh.position.set(x,y,z);
  root.add(mesh);
  return mesh;
}
function oval(root,mat,x,y,z,w,h,d) {
  const mesh = part(root,sphere,mat,x,y,z);
  mesh.scale.set(w,h,d);
  return mesh;
}

// Smooth elliptical sections along the animal's spine (or a flipper's leading edge).
function loft(root,mat,rows,axis='x',steps=48) {
  const pts=[],tri=[],n=24;
  const curves=[0,1,2,3,4].map(k=>new T.SplineCurve(rows.map((p,i)=>new T.Vector2(i,p[k]||0))));
  for(let i=0;i<=steps;i++){
    const [x,y,h,w,z]=curves.map(c=>c.getPoint(i/steps).y);
    for(let j=0;j<n;j++){
      const a=j*Math.PI*2/n, v=y+Math.cos(a)*h, u=z+Math.sin(a)*w;
      if(axis==='x')pts.push(x,v,u);
      if(axis==='z')pts.push(v,u,x);
      if(axis==='y')pts.push(v,x,-u);
      if(i){
        const k=i*n+j,m=i*n+(j+1)%n;
        tri.push(k-n,m-n,k,m-n,m,k);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.setIndex(tri); g.computeVertexNormals();
  return part(root,g,mat);
}
function dolphinSkin(color) {
  const m=plain(color);
  m.onBeforeCompile=s=>{
    s.uniforms.sun={value:light}; s.uniforms.seconds=clock;
    s.vertexShader='uniform float seconds; varying vec3 pos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pos=position;
      transformed.y+=.16*pow(max(position.x-.3,0.),2.)*sin(seconds*2.3-position.x*1.6);`);
    s.fragmentShader='uniform sampler2D sun; uniform float seconds; varying vec3 pos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float top=smoothstep(-.22,.27,pos.y);
      diffuseColor.rgb=mix(vec3(1.,.84,.82),diffuseColor.rgb,smoothstep(-.23,.025,pos.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.53,.60),top*.72);
      vec2 uv=pos.xz*.57+vec2(pos.y*.23,pos.y*.41)+seconds*vec2(.025,.034);
      float glint=texture2D(sun,uv).r;
      diffuseColor.rgb+=vec3(.54,.82,.88)*glint*top;
      `);
  };
  return m;
}
const eyeMat=plain(0x091321),spark=new T.MeshBasicMaterial({color:0xffffff});
function eyes(root,x,y,z,size){
  for(const k of [-1,1]){
    oval(root,eyeMat,x,y,k*z,size,size*.86,size*.65);
    oval(root,spark,x-size*.3,y+size*.35,k*(z+size*.5),size*.22,size*.22,size*.22);
  }
}
export function dolphin(){
  const root=new T.Group(), m=dolphinSkin(0xffc2c3);
  loft(root,m,[[-1.61,-.015,.003,.003],[-1.58,-.019,.047,.056],[-1.46,-.02,.066,.077],
    [-1.29,-.012,.078,.109],[-1.23,.021,.121,.138],[-1.16,.062,.181,.166],[-1.04,.076,.224,.206],
    [-.85,.061,.265,.25],[-.56,.045,.304,.289],[-.24,.04,.316,.294],[.14,.045,.287,.261],
    [.44,.028,.235,.20],[.77,-.042,.174,.125],[1.09,-.143,.121,.071],[1.35,-.189,.069,.056],[1.54,-.17,.011,.01]],'x',86);
  loft(root,m,[[.24,.16,.32,.073],[.34,.21,.227,.057],[.44,.26,.137,.04],[.53,.32,.081,.025],[.59,.391,.025,.013],[.6,.415,0,0]],'y',28);
  eyes(root,-.963,-.005,.215,.036);
  for(const k of [-1,1]){
    const fin=loft(root,m,[[.17,-.61,.13,.074,-.098],[.32,-.55,.137,.063,-.149],[.49,-.433,.112,.043,-.208],[.63,-.297,.07,.026,-.253],[.7,-.185,.005,.004,-.244]],'z',26);
    const tail=loft(root,m,[[0,1.41,.102,.05,-.17],[.09,1.45,.147,.044,-.16],[.24,1.513,.118,.034,-.116],[.39,1.608,.064,.019,-.052],[.49,1.724,.002,.002,.016]],'z',26);
    fin.scale.z=tail.scale.z=k;
  }
  const mouth=[[-1.607,-.012,0],[-1.578,-.024,.056],[-1.46,-.038,.075],[-1.29,-.04,.103],[-1.23,-.039,.122],[-1.16,-.034,.143],[-1.095,-.021,.166],[-1.052,-.017,.184]];
  const line=new T.CatmullRomCurve3([...mouth.slice(1).reverse().map(([x,y,z])=>new T.Vector3(x,y,-z)),...mouth.map(p=>new T.Vector3(...p))]);
  part(root,new T.TubeGeometry(line,48,.0055,6),plain(0x754053));
  return root;
}

export const animals=['鯨鯊','石斑魚','海龜','魟魚','鯊魚'];
// Net-free skins and their matching depth profiles are shared across every shot.
const species=[
  ['whaleshark',2.58,-1,.025],['grouper',2.20,-1,-.03],
  ['hawksbill',2.12,-1,.33],['stingray',2.50,1,-.09],['reefshark',2.55,-1,-.015]
];
const bodies=species.map((_,i)=>{
  const map=new T.Texture();map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map,alphaTest:.44,fog:false});
  material.onBeforeCompile=shader=>{
    shader.uniforms.seconds=clock;
    shader.uniforms.kind={value:i};
    shader.uniforms.sun={value:light};
    shader.vertexShader='uniform float seconds,kind; varying vec3 surface;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(kind==2.){
        float stroke=sin(seconds*1.85-uv.x*1.4);
        float flipper=(1.-smoothstep(.02,.50,uv.y))*(1.-smoothstep(.70,.84,uv.x));
        transformed.y+=flipper*.12*stroke;
        transformed.x-=flipper*.07*stroke;
        transformed.z+=flipper*.18*cos(seconds*1.85-uv.x*1.4);
      }else if(kind==3.){
        float wing=smoothstep(.16,.50,abs(uv.y-.5));
        float wave=sin(2.6*seconds+5.*uv.x);
        transformed.z+=.21*wing*wave;
        transformed.y+=.065*wing*wave+.06*(1.-smoothstep(.0,.48,uv.x))*sin(2.1*seconds+7.*uv.x);
      }else{
        float tail=smoothstep(.32,1.,uv.x);
        float phase=seconds*(kind==1.?3.65:2.65)-uv.x*4.2;
        transformed.z+=tail*.23*sin(phase);
        transformed.x-=tail*.045*sin(phase)*sin(phase);
        transformed.y+=tail*.028*cos(phase);
      }
      surface=transformed;`);
    shader.fragmentShader='uniform float seconds; uniform sampler2D sun; varying vec3 surface;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float glow=texture2D(sun,surface.xy*vec2(.33,.22)+surface.z*.17+seconds*vec2(.021,.014)).r;
      float top=smoothstep(-.48,.36,surface.y);
      diffuseColor.rgb*=vec3(.73,.93,1.)*(.82+.22*top+.38*glow*top);
      diffuseColor.rgb+=vec3(.001,.011,.017);`);
  };
  const geometry=new T.PlaneGeometry(1,1,96,48),back=geometry.clone();
  // Reverse the far flank's winding, not its transform: both flanks must
  // follow the same stroke in the vertex shader.
  back.index.array.reverse();
  return {map,material,geometry,back};
});
async function loadBodies(){
  const profiles=new Image();profiles.src='assets/profiles.png';
  await Promise.all([profiles.decode(),...bodies.map(({map},i)=>loadInto(map,species[i][0]+'.webp'))]);
  const canvas=document.createElement('canvas');
  canvas.width=97;canvas.height=49;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  bodies.forEach(({geometry,back,map},i)=>{
    ctx.drawImage(profiles,0,-49*i);
    const depths=ctx.getImageData(0,0,97,49).data;
    const {position,uv}=geometry.attributes,w=species[i][1],h=w*map.image.height/map.image.width;
    for(let j=0;j<position.count;j++){
      const x=(uv.getX(j)-.5)*w,y=(uv.getY(j)-.5)*h;
      const z=Math.max(0,depths[j*4]-10)*w/1020;
      position.setXYZ(j,x,y,z);
      back.attributes.position.setXYZ(j,x,y,-z);
    }
    position.needsUpdate=back.attributes.position.needsUpdate=true;
    geometry.computeBoundingSphere();back.computeBoundingSphere();
  });
}
export function loadDiveWorld(){
  return Promise.all([loadInto(reefPhoto,'reef.webp'),loadInto(wreckPhoto,'wreck.webp'),loadBodies()]);
}
export function animal(i){
  const g=new T.Group(),{geometry,back,material}=bodies[i];
  part(g,geometry,material);part(g,back,material);
  g.userData.heading=new T.Vector3(species[i][2],species[i][3],.08).normalize();
  return g;
}

export function ocean(scene){
  const sky=part(scene,new T.SphereGeometry(75,64,40),new T.MeshBasicMaterial({map:sea,side:T.BackSide,fog:false,depthWrite:false}));
  sky.renderOrder=-10;
  const backdrop=new T.ShaderMaterial({
    uniforms:{reef:{value:reefPhoto},wreck:{value:wreckPhoto},ocean:{value:sea},angle:{value:0},close:{value:0}},
    depthWrite:false,side:T.BackSide,
    vertexShader:`varying vec3 direction;varying vec2 coords;
      void main(){direction=position;coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 direction;varying vec2 coords;uniform sampler2D reef,wreck,ocean;uniform float angle,close;
      void main(){
        vec3 d=normalize(direction);
        float a=atan(d.x,-d.z);
        float slope=d.y/max(.001,length(d.xz));
        float az=asin(clamp(sin(a),-1.,1.));
        az=sign(az)*min(.78,abs(az));
        vec2 uv=vec2(.5+tan(az)*.5,.5+slope*.96/cos(az));
        vec3 surround=texture2D(ocean,coords).rgb;
        float horizon=1.-smoothstep(.63,.78,abs(az));
        vec3 color=mix(surround,texture2D(reef,clamp(uv,0.,1.)).rgb,horizon);
        float b=atan(sin(a+angle),cos(a+angle));
        vec2 detail=vec2(.5+tan(b)*.5,.5+slope*.96/max(.3,cos(b)));
        vec3 rocks=texture2D(wreck,clamp(detail,0.,1.)).rgb;
        float blend=close*(1.-smoothstep(.65,.78,abs(b)));
        color=mix(color,rocks,blend);
        float vertical=mix(cos(az),max(.7,cos(b)),blend);
        color=mix(color,surround,smoothstep(.44,.52,abs(slope)/vertical));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  });
  const underwater=part(scene,sky.geometry,backdrop);
  underwater.renderOrder=-9;
  scene.fog=new T.FogExp2(0x07405e,.078);
  scene.add(new T.HemisphereLight(0xeaffff,0x65bbdb,1.72));
  const sun=new T.DirectionalLight(0xfff5ed,2.15);
  sun.position.set(-3,8,4); scene.add(sun);
  const rim=new T.DirectionalLight(0xaaffff,2.7);
  rim.position.set(1,3,-4);scene.add(rim);
  let seed=717;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647), temp=new T.Object3D();
  const reef=new T.Group(); scene.add(reef);reef.position.y=-2.1;
  const reefMat=new T.MeshLambertMaterial({color:0xb5d2dd});
  reefMat.onBeforeCompile=s=>{
    s.uniforms.sun={value:light};
    s.vertexShader='varying vec3 seabed;\n'+s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nseabed=(instanceMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 seabed;uniform sampler2D sun;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=seabed.xz+seabed.y*.64;
      float moss=texture2D(sun,p*.79).r+texture2D(sun,p*2.8).r;
      diffuseColor.rgb*=(.33+moss*1.45)*smoothstep(-3.23,-1.1,seabed.y);`);
  };
  const stones=new T.InstancedMesh(new T.DodecahedronGeometry(1,1),reefMat,380);
  const coral=new T.InstancedMesh(new T.CylinderGeometry(.025,.047,1,4,1,true),reefMat,3600);
  reef.add(stones,coral);
  let count=0;
  function branch(x,y,z,angle,len,color,n){
    const dx=Math.sin(angle)*len,dy=Math.cos(angle)*len;
    temp.position.set(x+dx/2,y+dy/2,z);
    temp.scale.set(.6+n*.21,len*1.1,.6+n*.21);
    temp.rotation.set(0,0,-angle);temp.updateMatrix();
    coral.setMatrixAt(count,temp.matrix);coral.setColorAt(count++,color);
    if(n)for(const k of [-1,1])branch(x+dx,y+dy,z,angle*.77+k*(.18+rnd()*.76),len*.72,color,n-1);
  }
  for(let i=0;i<380;i++){
    const a=rnd()*6.28,r=7+12*rnd(),h=.32+rnd()*1.1;
    temp.position.set(Math.sin(a)*r,-3.16,Math.cos(a)*r);
    temp.scale.set(h*1.4,h*(r>11?1.55:1),h);
    temp.rotation.set(rnd(),rnd(),rnd());temp.updateMatrix();
    stones.setMatrixAt(i,temp.matrix);stones.setColorAt(i,new T.Color().setHSL(.47+rnd()*.09,.52,.045+rnd()*.12));
    if(i<112)branch(temp.position.x,-2.7,temp.position.z,rnd()-.5,.28+rnd()*.5,new T.Color([0xe55c58,0xffa045,0x187a71,0x236659][i%4]),4);
  }
  coral.count=count;
  const sand=light.clone();sand.repeat.set(24,24);
  const bed=part(reef,new T.PlaneGeometry(80,80),new T.MeshBasicMaterial({map:sand,color:0x316d79,transparent:true,depthWrite:false}),0,-2.66,0);
  bed.material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      diffuseColor.a*=1.-smoothstep(11.,26.,vFogDepth);
      #include <opaque_fragment>`);
  };
  bed.renderOrder=-4;
  bed.rotation.x=-Math.PI/2;
  const dust=new T.BufferGeometry();
  dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:5500},()=>[(rnd()-.5)*27,(rnd()-.5)*14,(rnd()-.5)*27]).flat(),3));
  const particles=new T.Points(dust,new T.PointsMaterial({color:0xb7fcff,size:.021,opacity:.48,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  scene.add(particles);
  const school=new T.Group();scene.add(school);
  const shoalMat=new T.MeshBasicMaterial({color:0x032f46});
  const fish=new T.InstancedMesh(new T.SphereGeometry(1,8,6),shoalMat,96),tails=new T.InstancedMesh(new T.ConeGeometry(.087,.17,3),shoalMat,96);
  school.add(fish,tails);
  for(let i=0;i<96;i++){
    const s=.33+rnd()*.54;
    temp.position.set((i<64?6:-6)+(rnd()-.5)*8,(i<64?-1.65:1.8)+(rnd()-.5)*1.55,-8-rnd()*6);
    temp.rotation.set(0,0,(rnd()-.5)*.45);temp.scale.set(.18*s,.056*s,.05*s);
    temp.updateMatrix();fish.setMatrixAt(i,temp.matrix);
    temp.translateX(.202*s);temp.rotation.z+=Math.PI/2;temp.scale.set(s,s,s*.23);
    temp.updateMatrix();tails.setMatrixAt(i,temp.matrix);
  }
  return (t,position,state,yaw)=>{
    clock.value=t;
    underwater.visible=state.mode==='dive'||state.mode==='escape';
    sky.visible=reef.visible=school.visible=particles.visible=!underwater.visible;
    underwater.position.copy(position);
    backdrop.uniforms.angle.value=yaw;
    backdrop.uniforms.close.value=state.choice<0?0:(1-state.travel/3.2)*Math.max(0,1-state.escape*3);
    sky.position.copy(position);particles.position.y=Math.sin(t*.28)*.55;
    school.position.x=1.9*Math.sin(.115*t);
    sand.offset.x=t*.031;
  };
}
