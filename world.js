import * as T from './assets/three.js';

const loader = new T.TextureLoader();
const light = loader.load('assets/light.jpg');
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
function skin(color,pattern=0) {
  const m=plain(color);
  m.customProgramCacheKey=()=>`skin${pattern}`;
  m.onBeforeCompile=s=>{
    s.uniforms.sun={value:light}; s.uniforms.seconds=clock;
    s.vertexShader='uniform float seconds; varying vec3 pos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pos=position;
      ${pattern===3?'':`transformed.${pattern===2?'z':'y'}+=.16*pow(max(position.x-.3,0.),2.)*sin(seconds*2.3-position.x*1.6);`}`);
    s.fragmentShader='uniform sampler2D sun; uniform float seconds; varying vec3 pos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float top=smoothstep(-.22,.27,pos.y);
      ${pattern===1?`diffuseColor.rgb=mix(vec3(1.,.84,.82),diffuseColor.rgb,smoothstep(-.23,.025,pos.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.53,.60),top*.72);` : ''}
      ${pattern===2?`vec2 cell=fract(pos.xy*12.+sin(pos.yx*12.)*.14)-.5;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.88,.84),1.-smoothstep(.08,.17,length(cell)));`:''}
      ${pattern===3?`vec2 p=pos.xz*vec2(2.9,2.35);
      vec2 spacing=vec2(1.,1.732);
      vec2 a=mod(p,spacing)-spacing*.5, b=mod(p+spacing*.5,spacing)-spacing*.5;
      vec2 tile=dot(a,a)<dot(b,b)?a:b;
      float edge=max(abs(tile.x),dot(abs(tile),vec2(.5,.866)));
      float stripe=sin(atan(tile.y,tile.x)*11.+sin(p.x*17.))*sin(p.y*31.+cos(p.x*24.));
      diffuseColor.rgb=mix(vec3(.061,.058,.021),vec3(.36,.21,.052),.31+edge+.19*stripe);
      diffuseColor.rgb*=1.-.7*smoothstep(.445,.47,edge);
      diffuseColor.rgb+=vec3(.38,.24,.11)*smoothstep(.48,.50,edge);`:''}
      vec2 uv=pos.xz*.57+vec2(pos.y*.23,pos.y*.41)+seconds*vec2(.025,.034);
      float glint=texture2D(sun,uv).r;
      diffuseColor.rgb+=vec3(.54,.82,.88)*glint*top*${pattern===3?'.36':'1.'};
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
  const root=new T.Group(), m=skin(0xffc2c3,1);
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
// Local head direction of each photo (positive Y points up). The approach
// switches the turtle to a close-up taken from the other side.
const headings=[[-1,.05],[-1,-.09],[1,.46],[1,-.34],[-1,.04],[-1,.46]];
const photoFiles=['','grouper','turtle','ray','shark','hawksbill'];
const photos=photoFiles.map(file=>{
  if(!file)return null;
  const tex=loader.load(`assets/${file}.png`);tex.colorSpace=T.SRGBColorSpace;return tex;
});
// Project the supplied photographic silhouettes onto a curved surface. The
// front of the net passes in front of the body; its back is occluded by it.
export function specimen(i,near=false){
  const index=i===2&&near?5:i;
  const heading=new T.Vector3(...headings[index],0).normalize();
  if(!i){
    const whale=animal(0);
    whale.userData.heading=new T.Vector3(-1,0,0).applyQuaternion(whale.quaternion);
    return whale;
  }
  const aspect=[1,1.89,1.49,1.92,1.95,1.6][index];
  const geometry=new T.PlaneGeometry(2.3,2.3/aspect,32,20);
  const pos=geometry.attributes.position;
  for(let j=0;j<pos.count;j++){
    const radius=pos.getX(j)**2+(pos.getY(j)*aspect)**2;
    pos.setZ(j,.31*Math.sqrt(Math.max(0,1-radius/1.4)));
  }
  const material=new T.MeshBasicMaterial({map:photos[index],alphaTest:.36,side:T.DoubleSide,fog:false});
  material.onBeforeCompile=shader=>{
    shader.uniforms.seconds=clock;
    shader.uniforms.forward={value:Math.sign(heading.x)};
    shader.vertexShader='uniform float forward;uniform float seconds;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float tail=-position.x*forward;
      transformed.z+=.12*pow(max(0.,tail),2.)*sin(seconds*3.-tail*2.);
      transformed.y+=.032*sin(seconds*2.-tail*2.8);`);
  };
  const body=new T.Mesh(geometry,material);
  body.userData.heading=heading;
  return body;
}
function turtleSkin(){
  const mat=plain(0x8b9467);
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 localPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      localPos=position;`);
    s.fragmentShader='varying vec3 localPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=localPos*7.5;
      p+=.12*sin(p.zxy*3.+p.yzx);
      float spots=length(fract(p)-.5);
      diffuseColor.rgb=mix(vec3(.064,.076,.039),vec3(.48,.48,.24),smoothstep(.38,.55,spots));
      diffuseColor.rgb*=.82+.18*sin(p.y*4.);`);
  };
  return mat;
}
export function animal(i){
  const g=new T.Group();
  if(i===2){
    const shell=skin(0x78512e,3),gold=plain(0xcfac69),hide=turtleSkin();
    oval(g,gold,0,0,0,.8,.24,.59);
    oval(g,shell,0,.07,0,.78,.3,.57);
    oval(g,hide,-.83,.025,0,.34,.165,.17);
    oval(g,gold,-1.098,-.013,0,.102,.106,.112);
    eyes(g,-.987,.073,.147,.037);
    for(const s of [-1,1]){
      const flipper=loft(g,hide,[[.28,-.5,.18,.082],[.61,-.545,.175,.066,-.098],[.91,-.427,.133,.043,-.235],[1.12,-.235,.018,.012,-.28]],'z',16);
      flipper.scale.z=s;
      flipper.onBeforeRender=()=>{flipper.rotation.x=s*.12*Math.sin(clock.value*2.4);};
      oval(g,hide,.61,-.092,s*.399,.311,.065,.132).rotation.y=-s*.6;
    }
    g.rotation.set(.49,.54,-.04);
  }else if(i===3){
    const m=skin(0x24455a);
    for(const s of [-1,1]){
      loft(g,m,[[0,0,.69,.19],[.4,-.08,.53,.137],[.88,-.03,.263,.067,.134],[1.41,.186,.01,.008,.47]],'z').scale.z=s;
      oval(g,m,-.681,0,.247*s,.24,.069,.065);
    }
    oval(g,m,1,0,0,.78,.022,.022);
    eyes(g,-.557,.063,.373,.038);
    g.rotation.set(.41,.89,-.15);
  }else{
    const wrasse=i===1, m=skin(wrasse?0x27ba9e:i===0?0x45758a:0x7d97a3,i===0?2:0);
    loft(g,m,[[-1.23,0,.01,.01],[-1.13,0,.15,.26],[-.84,.045,.29,.317],[-.38,.035,.33,.32],[.1,0,.28,.241],[.8,0,.101,.09],[1.23,0,0,0]]);
    loft(g,m,[[.13,0,.29,.08],[.38,.08,.15,.04],[.66,.24,.002,.002]],'y',12);
    for(const k of [-1,1]){
      loft(g,m,[[.17,-.51,.176,.08,-.06],[.48,-.35,.163,.04,-.13],[.75,-.09,.01,.01,-.192]],'z',16).scale.z=k;
      loft(g,m,[[0,1,.136,.08],[.22,1.105,.111,.05],[.53,1.303,.005,.003]],'y',16).scale.y=k;
    }
    if(i===4)oval(g,m,-1.108,.011,0,.166,.101,.604);
    if(wrasse){
      oval(g,m,-.83,.206,0,.254,.244,.214);
      oval(g,plain(0xf3ba6b),-1.18,-.04,0,.126,.075,.136);
      g.scale.set(.77,1.31,1);
    }
    eyes(g,-1.036,.057,i===4?.543:.286,.037);
    g.rotation.set(.19,.33,.05);
  }
  return g;
}

export function ocean(scene){
  const sea=loader.load('assets/sea.jpg'); sea.colorSpace=T.SRGBColorSpace;
  const sky=part(scene,new T.SphereGeometry(75,64,40),new T.MeshBasicMaterial({map:sea,side:T.BackSide,fog:false,depthWrite:false}));
  sky.renderOrder=-10;
  const reefPhoto=loader.load('assets/reef.jpg'), wreckPhoto=loader.load('assets/wreck.jpg');
  for(const tex of [reefPhoto,wreckPhoto])tex.colorSpace=T.SRGBColorSpace;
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
    backdrop.uniforms.close.value=state.choice<0?0:1-state.travel/3.2;
    sky.position.copy(position);particles.position.y=Math.sin(t*.28)*.55;
    school.position.x=1.9*Math.sin(.115*t);
    sand.offset.x=t*.031;
  };
}
