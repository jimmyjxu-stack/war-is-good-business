(function (ut) {
    "use strict";
    const et = {},
      { glsl: ct } = Octant,
      V = ct.noise;
    (et.meshVS = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aCol; layout(location=3) in vec4 aBone; layout(location=4) in vec2 aMat;
layout(location=5) in vec4 iA; layout(location=6) in vec4 iB; layout(location=7) in vec4 iC; layout(location=8) in vec4 iD;
uniform mat4 uVP; uniform float uTime; uniform float uCastle; uniform float uWind;
out vec3 vP; out vec3 vN; out vec3 vC; out vec2 vM; out vec2 vUV; flat out int vType; out float vFlash;
// A theater look compiles its own copy with LOOK and its name defined. The
// plain program never sees these blocks.
#ifdef LOOK
flat out float vPart; uniform vec4 uGroves;
#endif
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  vec3 p=aPos,n=aNor; int t=int(aBone.x+.5); vType=t;
  { float k=1.-n.y*n.y; vUV=k<.06?p.xz:vec2(dot(p.xz,normalize(vec2(n.z,-n.x))),p.y/sqrt(k)); } // where on its wall or roof: measured at rest, so stones and tiles fall with the masonry
  if(t==4){ float d=p.z-aBone.y; float w=sin(uTime*5.+iA.x-d*2.6)*.28*min(d,1.2)*(.6+.4*uWind); p.x+=w; p.y-=d*.12; n=normalize(n+vec3(0.,0.,cos(uTime*5.+iA.x-d*2.6)*.6)); }
  if(t==5){ float h=max(p.y-aBone.y,0.); float w=(sin(uTime*1.6+p.x*.35+p.z*.2)+.5*sin(uTime*3.7+p.x))*.045*h*aBone.w*uWind; p.x+=w; p.z+=w*.4; }
  if(t==7&&iD.z<.5) p=vec3(0.,.6,0.);
  if(t==8&&abs(iD.w-aBone.w)>.5) p=vec3(0.,.7,0.);
  if(t==15){ p.y-=3.25*iD.y; }
  if(uCastle>.5&&uCastle<1.5){
    if(t==16){ float g=smoothstep(.4,1.,iB.w*.7-aBone.w*.8); p=mix(vec3(aBone.y,-1.,aBone.z),p,g); }
    else if(iB.w>0.){ float d=t==4?aBone.z:mod(aBone.w,10.),k=max(iB.w-d*3.,0.),f=min(k*k*.9,1.); // whole pieces topple and sink, like masonry
      if(t==9){ float h=h2(aBone.yz+d),g=h2(aBone.zy+3.1); vec3 o=vec3(aBone.y,0.,aBone.z); p-=o; mat2 a=rot(f*(h-.5)*2.2),b=rot(f*(g-.5)*2.2); p.yz=a*p.yz; n.yz=a*n.yz; p.xy=b*p.xy; n.xy=b*n.xy; p+=o; p.y-=f*(2.6+2.4*h+6.*step(5.,aBone.w)); } // a delay of 10 or more marks a tall piece that must go all the way down
      if(t==4) p.y-=f*f*16.; } }
  if(t==29)p.y=min(aBone.z,p.y+2.4*iB[int(aBone.y+.5)]);
  if(t==17){ p.z*=iD.y;p.yz=rot(-iD.z)*p.yz; }
  if(t==19||t==20){
    if(t==20)p.z=(p.z+1.22)*iD.y-1.22;
    p.yz=rot(-iD.z)*p.yz; n.yz=rot(-iD.z)*n.yz;
  }
  // The walker rig shares one toe transform across the tread and claws.
  // iB holds the thigh angles, chassis lift and signed emitter recoil.
  if(t>=21&&t<=25){
    if(t<24){
      bool left=aBone.y<0.,paw=aBone.z!=0.;
      float a=left?iB.x:iB.y,b=left?iD.y:iD.z;
      bool reversed=aBone.w>0.?aBone.z<0.:aBone.z>0.;
      mat2 hip=rot(-(reversed?b:a)),knee=rot(-(reversed?a:b));
      bool dog=paw&&aBone.w==0.;
      vec2 joint=vec2(dog?1.04:1.58,paw?aBone.z:-.09),link=vec2(dog?-.562:-.84,0.);
      if(t==21){p.yz=hip*p.yz;n.yz=hip*n.yz;}
      else{
        joint+=hip*link;
        if(t==22){p.yz=knee*p.yz;n.yz=knee*n.yz;}
        else joint+=knee*link;
      }
      p.yz+=joint;
    }else if(t==25){
      vec2 mount=vec2(aBone.y,0.);
      if(aBone.w>0.){
        mat2 rotor=rot(iC.w<0.?0.:uTime*23.);
        p.xy=rotor*(p.xy-mount.yx)+mount.yx;n.xy=rotor*n.xy;
      }
      p.z+=iB.w;
      p.yz=rot(-iD.w)*(p.yz-mount)+mount;n.yz=rot(-iD.w)*n.yz;
    }
    if(t!=25||aBone.z==0.)p.y+=iB.z;
  }
  if(t==26){
    vec2 axle=aBone.yz;
    p.yz=rot(iB.x)*(p.yz-axle)+axle;n.yz=rot(iB.x)*n.yz;
    if(abs(aBone.w)<1.5)p.y+=(aBone.z>0.?iD.y:aBone.z<0.?iD.z:0.)+aBone.w*iB.z;
  }
  if(t==28||(t==25&&aBone.z>0.)){
    mat2 traverse=rot(-iB.y);
    p.xz=traverse*p.xz;n.xz=traverse*n.xz;
  }
  /*ROSTER*/
  if(uCastle<.5&&iB.w>0.){ p.yz=rot(-iB.w)*p.yz; n.yz=rot(-iB.w)*n.yz; }
  p*=iD.x; float c=cos(iA.w),s=sin(iA.w);
  p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iA.xyz; n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
  vP=p; vN=n; vC=mix(aCol.rgb,iC.rgb*mix(.75,1.,aCol.a)*aCol.rgb,step(.01,aCol.a)); vM=aMat; vFlash=iC.w;
  if(t>=21&&t<=28&&vFlash<0.) vM.x=0.;
  if(t==28&&aBone.y>0.&&(aBone.y>iD.y||vFlash<0.)){vM.x=0.;vC=vec3(.056,.039,.03);}
  if((t==30||t==44)&&iD.y==-5.)vType=81;
  if(t==78)vM.x*=.62+.38*sin(uTime*4.+iA.x+aBone.y*3.); // a slow magical pulse
  if(t==34&&iD.y>=11.&&aPos.z>.71){
    vC=iD.y>=14.?vec3(1.,.43,.047):iD.y==13.?vec3(.13,.91,1.):vec3(.033,.45,1.);
    vM=vec2(.65,.19);
  }
#ifdef LOOK
  vPart=uCastle<.5?1.:uCastle>2.5?.25:aCol.a>.01?0.:-1.; // unit, edge scenery, team paint, building or ground
#endif
#ifdef NIGHT
  if(uCastle<.5&&aCol.a>.01&&vFlash>=0.)vM.x=max(vM.x,.42); // recognition lights: team paint glows a little on the living
#endif
#ifdef SNOW
  float id=float(gl_VertexID); if((id>=uGroves.x&&id<uGroves.y)||(id>=uGroves.z&&id<uGroves.w))p=vec3(0.,-9.,0.); // no date palms here
#endif
#ifdef MEADOW
  float id=float(gl_VertexID); if((id>=uGroves.x&&id<uGroves.y)||(id>=uGroves.z&&id<uGroves.w))p=vec3(0.,-9.,0.); // nor here
#endif
  gl_Position=uVP*vec4(p,1.);
}`.replace(
      "mat2 rot",
      `float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
mat2 rot`,
    )),
      (et.depthFS = "flat in int vType; void main(){ if(vType==81)discard; }"),
      (et.meshFS = `
in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vM; in vec2 vUV; flat in int vType; in float vFlash; out vec4 o;
uniform vec3 uEye,uSun,uSunC,uSky,uGround,uTeamA,uTeamB,uBg; uniform mat4 uShadowVP; uniform sampler2DShadow uShadow; uniform sampler2D uScorch,uPaint;
uniform vec4 uLP[10]; uniform vec4 uLC[10]; uniform float uFront[16]; uniform float uTime,uNight,uGlow,uShadowTexel; uniform vec2 uHalf; uniform vec2 uBand; uniform float uRain,uWet; uniform vec4 uPulse;
${V}
#ifdef LOOK
flat in float vPart; uniform sampler2D uMap;
#endif
// rings spreading from raindrops: one drop at a time in each cell of a grid, landing somewhere new every time
float rings(vec2 p,float n){ p*=n; vec2 c=floor(p); float r=h21(c+.7),t=uTime*(1.+.6*r)+r*9.,k=floor(t); t-=k; vec2 o=fract(p)-.5-(vec2(h21(c+k*1.7),h21(c.yx+k*2.3+5.))-.5)*.5; return smoothstep(.07,.0,abs(length(o)-t*.27))*(1.-t); }
float shadow(vec3 p,vec3 n){
  vec4 q=uShadowVP*vec4(p+n*.068,1.); vec3 s=q.xyz/q.w*.5+.5; if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.)))) return 1.;
  // Fixed subtexel cross avoids animated speckle as vehicles move.
  vec2 d=vec2(1.12,.48)*uShadowTexel; s.z-=.00057;
  float r=texture(uShadow,s);
  r+=texture(uShadow,vec3(s.xy+d,s.z)); r+=texture(uShadow,vec3(s.xy-d,s.z));
  d=vec2(-d.y,d.x);
  r+=texture(uShadow,vec3(s.xy+d,s.z)); r+=texture(uShadow,vec3(s.xy-d,s.z));
  return r/5.;
}
void main(){
  vec3 n=normalize(vN),v=normalize(uEye-vP),alb=vC; float metal=vM.y>1.5?0.:vM.y,em=vM.x,rough=mix(.76,.4,metal),spec=.04; vec3 add=vec3(0.);
  if(vType==81){
    // Screen-door transparency keeps the terrain visible in a single
    // opaque pass. Leave a moving, faintly blue rim for the supplier.
    float rim=1.-abs(dot(n,v));
    float scan=.5+.5*sin(vP.y*16.+uTime*5.);
    if(h21(floor(gl_FragCoord.xy))>.19+.39*rim+.16*scan) discard;
    o=vec4(.4*vC+vec3(.18,.55,.83)*(.54+rim+.48*scan),1.);
    return;
  }
  if(vFlash< -1.1){
    float rust=smoothstep(.12,.86,.56*vn(vP.xz*3.2)+.44*vn((vP.zy+vP.xy)*9.));
    alb=mix(vec3(.012,.012,.012),vec3(.131,.064,.031),rust)*(.44+1.7*dot(alb,vec3(.32,.45,.23)));
    metal=.37; rough=.77; em=0.;
  }else if(vFlash<0.) alb=mix(alb,dot(alb,vec3(.3,.5,.2))*vec3(1.,.86,.68),-vFlash)*(1.+.4*vFlash); // the fallen fade to the colour of mud
  float cloud=1.;
  if(vType==18) {
    // Layers of silt, wind wear and vertical seams across the entire outcrop.
    vec2 uv=vec2(vP.x+vP.z*.71,vP.y+.09*vP.x);
    float coarse=vn(vP.xz*.38+vP.y*.12);
    float height=uv.y+coarse*.73;
    float band=vn(vec2(uv.x*.15,height*3.6)),grain=vn(uv*13.+vP.z*.89);
    float rift=vn(vP.xz*1.15+vP.y*.3+coarse);
    float strata=.71+.29*smoothstep(.11,.33,band);
    alb*=(.69+coarse*.43+grain*.21)*mix(strata,1.,n.y*n.y);
    alb*=.74+.26*smoothstep(.13,.37,rift);
    n=normalize(n+.11*vec3(grain-.5,band-.55,rift-.45));
    rough=.96;
  }else if(vM.y>3.5){
    // Sand fill seen through a welded grid. Fade subpixel wires.
    vec2 q=abs(fract(vUV*5.)-.5);
    float a=1.-smoothstep(.03,.16,length(fwidth(vUV)));
    alb*=(.76+vn(vUV*4.)*.28+vn(vUV*19.)*.16)*(1.-.48*a*smoothstep(.39,.46,max(q.x,q.y)));
  }else if(vM.y>1.5){
    bool tile=vM.y>2.5; vec2 cs=tile?vec2(.46,.44):vec2(1.05,.52); float fw=max(length(dFdx(vUV)),length(dFdy(vUV))),near=smoothstep(.2,.05,fw),mid=smoothstep(.5,.15,fw);
    vec2 q=vUV/cs; float row=floor(q.y); q.x+=mod(row,2.)*.5+(tile?0.:h21(vec2(row,3.))*.35); vec2 cl=floor(q),f=fract(q); float r=h21(cl+17.); vec2 e=min(f,1.-f)*cs;
    if(tile){ alb*=mix(1.,.8+.36*r,mid); alb*=1.-mix(.12,.45*smoothstep(.62,1.,f.y)+.22*smoothstep(.05,.01,e.x)*step(f.y,.8),mid); }
    else { alb*=mix(1.,.86+.26*r,mid); alb*=mix(vec3(1.),mix(vec3(1.),vec3(1.05,1.,.9),step(.8,h21(cl+5.))),mid); alb*=1.-.34*near*smoothstep(.06,.02,min(e.x,e.y)); alb*=1.-.1*near*vn(vUV*5.); }
  }
  if(vType==13){
    vec2 w=vP.xz,uv=w/uHalf*.5+.5;
    // A single displacement field keeps the painted tracks sharp at a distance.
    vec2 rag=vec2(vn(w*2.3),vn(w.yx*2.3+9.))-.5;
    float g=vn(w*3.1);
    float fade=smoothstep(0.,5.,length(max(abs(w)-uHalf,0.)));
    vec3 pt=texture(uPaint,clamp(uv+rag*.27/uHalf,.001,.999)).rgb;
    if(fade>0.)pt=mix(pt,vec3(.72,.59,.46)*(.9+vn(w*.18)*.2),fade);
#ifdef SNOW
    { // wind-packed snow over the same ground, cleared where the map says so
      vec4 m=texture(uMap,uv)*(1.-fade); float grit=vn(w*6.3),low=vn(w*.13+4.);
      vec2 q=vec2(w.x*.34+w.y*.2,w.y*.95-w.x*.3)+rag*.5; float drift=vn(q)-vn(q+vec2(.24,.3));
      vec2 e=vec2(.5)/uHalf; vec2 bank=vec2(texture(uMap,uv+vec2(e.x,0.)).a-m.a,texture(uMap,uv+vec2(0.,e.y)).a-m.a)*(1.-fade);
      n=normalize(n-vec3(bank.x,0.,bank.y)*.9+vec3(rag.x,0.,rag.y)*.05);
      vec3 snow=mix(vec3(.41,.485,.60),vec3(.59,.64,.70),smoothstep(.16,.8,low*.55+g*.3+m.a*.3))*(1.+.5*drift);
      float field=(1.-smoothstep(13.,20.,abs(w.y+3.)))*(1.-smoothstep(38.,46.,abs(w.x)));
      float bare=max(smoothstep(.24,.72,m.g*(.62+.75*g)+.18*grit-.1),field*smoothstep(.66,.8,vn(w*.43+19.)*.8+grit*.2)*.62);
      vec3 earth=mix(vec3(.17,.135,.108),vec3(.09,.071,.058),g)*(.75+.5*grit);
      snow=mix(snow,earth,bare*(1.-m.b));
      float slush=m.b*smoothstep(.2,.62,g*.5+grit*.25+.34*vn(w*.7)-.5*m.r);
      vec3 tar=mix(vec3(.088,.094,.108),vec3(.036,.040,.048),m.r)*(.8+.4*grit);
      alb*=mix(snow,mix(tar,vec3(.37,.42,.50),slush*.55),smoothstep(.3,.7,m.b+(grit-.5)*.34));
      rough=mix(.82,.5,m.b); pt=vec3(.5);
    }
#else
    alb*=pt*pt*(.87+.2*g);
#endif
#ifdef MEADOW
    { // a storybook lawn: clover on the magic side, mown stripes on the other, sand where the road runs
      vec4 m=texture(uMap,uv)*(1.-fade); float grit=vn(w*6.3),low=vn(w*.13+4.),side=smoothstep(-5.,5.,w.x+(low-.5)*12.);
      vec3 grass=mix(vec3(.115,.30,.05),vec3(.25,.47,.075),smoothstep(.15,.85,low*.6+g*.4));
      grass*=mix(vec3(.86,.94,1.9),vec3(1.16,1.02,.72),side)*(1.+.085*side*smoothstep(-.25,.25,sin(w.x*.8))-.04*side);
      vec2 cell=floor(w*1.15),at=fract(w*1.15)-.5-(vec2(h21(cell+2.),h21(cell.yx+6.))-.5)*.6; float seed=h21(cell+31.);
      float bloom=step(.80,seed)*(1.-smoothstep(.07,.115,length(at)))*(1.-smoothstep(.1,.3,m.g+m.b));
      grass=mix(grass,mix(seed>.9?vec3(.86,.42,.95):vec3(.95,.9,1.),seed>.9?vec3(1.,.72,.12):vec3(1.,.97,.85),side),bloom*.9);
      vec3 dirt=mix(vec3(.37,.235,.12),vec3(.52,.35,.18),g)*(.9+.2*grit),sand=mix(vec3(.66,.47,.23),vec3(.80,.60,.33),g*.6+grit*.3)*(1.-.2*m.r);
      float worn=smoothstep(.34,.8,m.g*(.62+.75*g)+.18*grit-.1);
      alb=mix(mix(grass,dirt,worn*(1.-m.b)),sand,smoothstep(.3,.7,m.b+(grit-.5)*.34));
      pt=mix(vec3(.5,.57,.45),vec3(.5),max(worn,m.b)); rough=.9;
    }
#endif
    float sc=texture(uScorch,uv).r*(1.-fade);
    float near=1.-smoothstep(.03,.13,max(length(dFdx(w)),length(dFdy(w))));
    if(near>0.){
      float gk=smoothstep(.0,.07,pt.g-pt.r);
      if(gk>.01){
        float blades=vn(vec2(w.x*8.+rag.x,w.y*3.2));
        alb*=1.+gk*near*(.46*blades-.23);
      }
      vec2 cl=floor(w*3.),f=fract(w*3.)-.5-rag*.5;
      float st=step(.8,h21(cl))*(1.-gk*.93)*near,sz=.12+.1*h21(cl+5.);
      alb*=1.-.32*st*(1.-smoothstep(sz,sz+.1,length(f-vec2(.05,.05))));
      alb=mix(alb,vec3(.31,.28,.23)*(.6+.6*g),st*(1.-smoothstep(sz-.05,sz,length(f*vec2(1.,1.25)))));
    }
    alb=mix(alb,vec3(.055,.042,.034)*(1.+g),sc*.82);
    if(uWet>.01){ // rain darkens bare earth, stands in its hollows and splashes everywhere
      float bare=1.-smoothstep(.0,.07,pt.g-pt.r),pool=smoothstep(.67,.78,vn(w*.33+11.)+.09*(g-.5))*bare*smoothstep(.25,.9,uWet); alb*=1.-uWet*(.14+.24*bare); rough=mix(rough,.5,uWet*bare);
      float rg=max(rings(w,1.1),rings(w+31.7,.8))*uRain; alb=mix(alb,vec3(.045,.045,.04),pool*.75); rough=mix(rough,.23,pool); spec=mix(spec,.1,pool); n=normalize(mix(n,vec3(rag.x*.08,1.,rag.y*.08),pool));
      add+=uSky*rg*(pool*.55+(1.-pool)*.1*near); }
    // whose land is it: a wash of colour that meets at the front line
    float f=clamp((vP.z-uBand.x)/(uBand.y-uBand.x),0.,1.)*15.; int i=int(f); float fx=mix(uFront[i],uFront[min(i+1,15)],fract(f));
    float d=vP.x-fx+(vn(vP.xz*.7)-.5)*1.6; vec3 tc=d<0.?uTeamA:uTeamB; float k=(1.-fade)*(.036+.145*exp(-abs(d)*.16))*(1.-smoothstep(12.,23.,vP.z));
    float edge=exp(-abs(d)*2.4)*smoothstep(uBand.x-7.,uBand.x,vP.z)*smoothstep(uBand.y+7.,uBand.y,vP.z);
    float lum=dot(alb,vec3(.3,.6,.1)); alb=mix(alb,tc*(lum*1.9+.02),k);
    add+=vec3(1.,.78,.5)*edge*(.21+.42*uGlow)*(.75+.25*sin(uTime*2.5+vP.z));
  } else if(vType==14){
    vec2 q=vP.xz*vec2(.035,.13); float pl=floor(vP.z/15.); q.x+=h21(vec2(pl,3.))*9.; float gr=fb(q*vec2(1.,3.)+fb(q*2.)*1.4); alb*=.62+.75*gr; alb*=.85+.3*h21(vec2(pl,1.));
    float seam=abs(fract(vP.z/15.)-.5); alb*=smoothstep(.5,.487,seam)*.75+.25; metal=.0; rough=.42; spec=.05;
    float r=length(max(abs(vP.xz)-uHalf-1.,0.)); alb*=.45+.55*smoothstep(0.,9.,r);
  } else if(vType==10){
    // The river in its own coordinates, x along the stream and y across it, so that everything on it follows the bends.
    float y=vP.z+28.5-sin(vP.x*.07)*2.6-sin(vP.x*.19+1.)*.7,d=vC.r-.5;
    vec2 w=vec2(vP.x,y);
    float w1=vn(vec2(w.x*.55-uTime*.55,w.y*1.3)),w2=vn(vec2(w.x*1.1-uTime*.9,w.y*2.2+7.));
    n=normalize(vec3((w1-.5)*.29,1.,(w2-.5)*.47));
    float deep=smoothstep(.0,.84,d+(w1-.5)*.18);
    // Suspended sediment keeps the shallows warm. Deeper water reflects the sky.
    alb=mix(vec3(.18,.21,.16),vec3(.051,.108,.125),deep)*(.88+.24*w2);
    float ed=d+(w2-.5)*.11;
    float lap=1.-smoothstep(.015,.112,ed);
    float line=(1.-smoothstep(.01,.065,abs(w1-.5)))*smoothstep(.67,.82,w2);
    alb=mix(alb,vec3(.58,.63,.59),lap*.37+line*.14); rough=.25; spec=.035;
#ifdef SNOW
    { // shore ice, with floes that ride the current
      float floe=vn(vec2(w.x*.42-uTime*.16,w.y*.9)),shelf=1.-smoothstep(.17,.24,d+(vn(w*1.3)-.5)*.26);
      float ice=max(shelf,smoothstep(.69,.72,floe)*.8); alb=mix(vec3(.035,.075,.098)*(.8+.5*w2),vec3(.50,.58,.68)*(.82+.3*vn(w*2.1)),ice);
      n=normalize(mix(n,vec3(0.,1.,0.),ice)); rough=mix(.25,.7,ice); }
#endif
    if(uRain>.01) add+=uSky*max(rings(w,.95),rings(w+17.3,.7))*uRain*.4;
  }
#ifdef SNOW
  if(vType!=13&&vType!=10){
    vec3 cap=vec3(.66,.70,.76);
    if(vType==18){ // cold stone with snow on every ledge
      float l=dot(alb,vec3(.3,.55,.15)); alb=mix(alb,l*vec3(.86,.94,1.06),.72)*.82;
      alb=mix(alb,cap,smoothstep(.44,.66,normalize(vN).y+(vn(vP.xz*1.3+vP.y)-.5)*.42));
    }else if(vType==5)alb=mix(mix(alb,vec3(dot(alb,vec3(.35,.5,.15))),.5),cap,.34); // frosted scrub
    else if(vPart>.2&&vPart<.3)alb=mix(alb*vec3(.86,1.,1.1),cap,smoothstep(.3,.85,n.y)*.5);
    else if(vPart<-.5&&abs(vP.z+3.)<16.5&&abs(vP.x)<41.&&vP.y<2.){ // old craters: thrown earth on the snow
      float l=dot(alb,vec3(.3,.55,.15)); alb=mix(vec3(.05,.045,.042),vec3(.17,.14,.12),smoothstep(.03,.14,l)); alb=mix(alb,cap*.9,smoothstep(.2,.42,l+(vn(vP.xz*4.)-.5)*.2));
    }else if(vPart<-.5)alb=mix(alb*vec3(.9,.97,1.07),cap,smoothstep(.75,.93,n.y)*smoothstep(1.,1.7,vP.y)*smoothstep(.36,.52,vn(vP.xz*.8+3.)*.8+.2*vn(vP.xz*5.)));
  }
#endif
#ifdef MEADOW
  if(vType!=13){ float side=smoothstep(-4.,4.,vP.x),l=dot(alb,vec3(.3,.55,.15));
    if(vType==18){ // violet rock on one side, biscuit on the other, and turf on every ledge
      alb=(.10+l*1.25)*mix(vec3(.62,.44,1.02),vec3(1.16,.70,.42),side);
      alb=mix(alb,mix(vec3(.20,.40,.16),vec3(.33,.50,.09),side),smoothstep(.52,.72,normalize(vN).y+(vn(vP.xz*1.3+vP.y)-.5)*.3));
    }else if(vType==5)alb=(.06+l*1.7)*mix(vec3(.82,.38,1.05),vec3(.55,1.,.25),side);
    else if(vType==10)alb=mix(alb,vec3(.07,.40,.56)*(.7+2.2*l),.8);
    else if(vPart>.2&&vPart<.3)alb=(.05+l*1.9)*mix(mix(vec3(.60,.30,1.05),vec3(1.05,.40,.80),step(.5,h21(floor(vP.xz*.2)))),vec3(.32,.86,.30),side);
    else if(vPart<-.5&&abs(vP.z+3.)<16.5&&abs(vP.x)<41.&&vP.y<2.)alb=mix(vec3(.28,.17,.09),vec3(.50,.34,.18),smoothstep(.02,.3,l));
  }
#endif
#ifdef NIGHT
  vec3 lit=alb; // lamps show the true colour that moonlight drains away
  bool ground=vPart<.5||vType==13;
  if(ground){ float l=dot(alb,vec3(.3,.55,.15)); alb=mix(alb,vType==13?l*(.19+.38*l)*vec3(.64,.94,1.16):l*vec3(.56,.68,.86),.84*uNight); }
#endif
  if(vType!=14) cloud=.72+.28*smoothstep(.24,.78,vn(vP.xz*.022+vec2(uTime*.012,uTime*.006)));
  float nl=dot(n,uSun),sh=nl>-.05?shadow(vP,n):0.; float dif=max(nl,0.)*sh*cloud; if(vType==5) dif=mix(dif,max(nl*.5+.5,0.)*mix(sh,1.,.25)*cloud,.45);
  vec3 F0=mix(vec3(spec),alb,metal),dc=alb*(1.-metal);
  vec3 amb=mix(uGround,uSky,n.y*.5+.5);
#ifdef NIGHT
  if(!ground) amb=amb*1.35+vec3(.27,.28,.30)*uNight; // eyes adjusted to the dark still find the units
#endif
  vec3 c=dc*(amb+uSunC*dif);
  vec3 h=normalize(uSun+v); float a=rough*rough,nh=max(dot(n,h),0.),dn=nh*nh*(a*a-1.)+1.; float D=min(a*a/(3.14159*dn*dn),14.);
  float grazing=1.-max(dot(n,v),0.),g2=grazing*grazing,fr=g2*g2*grazing; vec3 F=F0+(1.-F0)*fr;
  c+=uSunC*dif*D*F*.22; vec3 r=reflect(-v,n); c+=F*mix(uGround,uSky*1.31,smoothstep(-.3,.5,r.y))*(1.-rough*.74);
  vec3 warm=mix(dc,vec3(dot(dc,vec3(.35,.5,.15))),.6); // firelight on grass reads as amber, not lime
  vec3 li=vec3(0.); for(int i=0;i<10;i++){ if(uLC[i].w<=0.) continue; vec3 l=uLP[i].xyz-vP; float d2=dot(l,l),R=uLP[i].w; if(d2>=R*R) continue; float at=1.-d2/(R*R); at*=at/(1.+d2*uLC[i].w); l=normalize(l); li+=uLC[i].rgb*at*(warm*max(dot(n,l)*.8+.2,0.)+F0*pow(max(dot(n,normalize(l+v)),0.),24.)*2.); }
  c+=li/(1.+max(li.r,max(li.g,li.b))*.42); // a blast close to pale stone rolls off and stays orange, not white
  c+=dc*uSky*(g2*grazing*.33);
#ifdef NIGHT
  { // lamp pools and headlights, painted once into a map instead of one light each
    vec2 q=texture(uMap,vP.xz/uHalf*.5+.5).rg*(1.-smoothstep(4.5,11.,vP.y))*(.5+.5*max(n.y,0.));
    q*=1.-smoothstep(0.,7.,length(max(abs(vP.xz)-uHalf,0.))); // the map ends at the valley edge
    c+=lit*(vec3(1.62,1.22,.60)*q.r+vec3(4.1,3.6,2.7)*q.g)*uNight;
    if(!ground) c+=vC*uSunC*(.5*grazing*grazing*smoothstep(-.2,.6,n.y)); // moonlit edge
  }
#endif
  c+=vC*em*(1.+uNight*2.2)+add; { float k=max(vFlash,0.); c=c*(1.+2.2*k)+vec3(1.,.7,.45)*k*.22; } // a blow brightens a man without hiding whose he is
  if(uPulse.y>0.){
    // Project a front onto the actual terrain and structures at every zoom.
    float d=length(vP.xz+vec2(0.,3.))-uPulse.x;
    float edge=exp(-1.7*abs(d))+.34*exp(-.39*abs(d+2.));
    if(uPulse.z>.5)edge+=.43*exp(-1.5*abs(d+6.));
    c+=mix(vec3(4.4,1.64,.18),vec3(.093,2.5,5.),uPulse.z)*edge*uPulse.y;
  }
  if(uPulse.w>0.&&vType==13){
    float veil=1.-smoothstep(14.,21.,abs(vP.z+3.));
    float haze=smoothstep(.21,.74,fb(vP.xz*.2-vec2(uTime*.24,0.)));
    c+=vec3(.074,.153,.012)*haze*veil*uPulse.w;
  }
#ifdef MEADOW
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.2);
#endif
  float fog=smoothstep(46.,126.,length(vP.xz));c=mix(c,uBg+vec3(.26,.244,.22)*(1.-uNight),fog);
  o=vec4(c,1.);
}`),
      (et.fullVS = ct.fullVS),
      (et.partVS = `
layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c;
uniform mat4 uVP; uniform vec3 uRight,uUp; out vec2 q; out vec4 col; flat out vec4 k; out float vd;
void main(){ vec2 e=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; q=e; float s=sin(c.x),t=cos(c.x); vec2 r=vec2(e.x*t-e.y*s,e.x*s+e.y*t)*a.w;
  vec3 p=int(c.y+.5)==2? a.xyz+vec3(r.x,0.,r.y) : a.xyz+uRight*r.x+uUp*r.y; col=b;k=c; gl_Position=uVP*vec4(p,1.); vd=gl_Position.w; }`),
      // Falling snow. Positions come from the instance number and the clock, so
      // there is nothing to update or upload. Flakes wrap inside a slab of air.
      (et.flakeVS = `
uniform mat4 uVP; uniform vec3 uRight,uUp; uniform float uTime,uSize; uniform vec4 uAir; out vec2 q; out float vd,va;
float h(float n){ return fract(sin(n*12.9898)*43758.5453); }
void main(){ float i=float(gl_InstanceID)+1.; q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec3 r=vec3(h(i),h(i+.37),h(i+.71)),box=vec3(uAir.z*2.,30.,uAir.w*2.); float fall=uTime*(3.1+1.9*r.z);
  vec3 p=r*box+vec3(uTime*1.7+sin(uTime*.9+i)*.7,-fall,uTime*.6+cos(uTime*.7+i*1.7)*.6);
  p=mod(p-vec3(uAir.x-uAir.z,0.,uAir.y-uAir.w),box)+vec3(uAir.x-uAir.z,0.,uAir.y-uAir.w);
  va=smoothstep(0.,3.,p.y)*smoothstep(30.,24.,p.y); gl_Position=uVP*vec4(p+(uRight*q.x+uUp*q.y)*uSize*(.65+.7*r.x),1.); vd=gl_Position.w; }`),
      (et.flakeFS = `
in vec2 q; in float vd,va; out vec4 o; uniform sampler2D uDepth; uniform vec2 uRes,uNF; uniform vec3 uLight;
void main(){ float a=smoothstep(1.,.2,dot(q,q))*va*.85; float z=texture(uDepth,gl_FragCoord.xy/uRes).r*2.-1.;
  if(2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x))<vd) discard; o=vec4(uLight*a,a); }`),
      (et.partFS = `
in vec2 q; in vec4 col; flat in vec4 k; in float vd; out vec4 o; uniform sampler2D uDepth; uniform vec2 uRes,uNF; uniform vec3 uLight;
${V}
void main(){ float r=length(q); int t=int(k.y+.5); float a=0.; vec3 c=col.rgb; if(r>1.) discard;
  float z=texture(uDepth,gl_FragCoord.xy/uRes).r*2.-1.; float sd=2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); float soft=clamp((sd-vd)/k.w,0.,1.);
  if(t==0){ float n=fb(q*1.6+k.x*7.); a=smoothstep(1.,.15,r+(n-.5)*.9); c*=uLight*(.65+.5*(q.y*.5+.5)); }
  else if(t==1){ a=exp(-r*r*5.)-.0067; }
  else if(t==2){ a=smoothstep(.12,0.,abs(r-.85)); soft=clamp((sd-vd+.6)/.4,0.,1.); }
  else if(t==5){
    float u=abs(q.y+.21*q.x);
    a=(1.-smoothstep(.22,.42,u))*(1.-smoothstep(.68,.94,abs(q.x)));
    c*=uLight*(.5+.63*step(q.y,-q.x*.21));
  }
  else if(t==3){ a=smoothstep(1.,.9,r); c*=.7+.6*step(r,.7)+.8*pow(max(q.x*.7+q.y*.7,0.),4.); }
  else { float n=fb(q*vec2(1.6,1.1)+vec2(k.x,k.x*3.)); a=smoothstep(.9,.1,r+(n-.4)*1.1); c=mix(c*vec3(1.,.35,.1),c*vec3(1.3,1.1,.7),a); }
  a*=col.a*soft; o=vec4(c*a,a*(1.-k.z)); }`),
      (et.aoFS = ct.occlusionFS({
        taps: 12,
        radius: 1.5,
        strength: 0.24,
        term: "max(dot(d,n)-.04,0.)/(l+.12)*max(1.-l/(R*R*2.),0.)",
      })),
      (et.blurFS = ct.blur4FS),
      (et.downFS = ct.shrinkFS({
        limit: 40,
        prefilter: "float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.25,2.95,l)/(1.+l*.08);",
      })),
      (et.upFS = ct.growFS),
      (et.finalFS = `
in vec2 uv; out vec4 o; uniform sampler2D uT,uBloom,uAO,uDepth; uniform vec2 uRes,uNF; uniform float uFocus,uDof,uTime,uAOk,uFade,uNight,uRain; uniform vec3 uTint;
// one layer of falling streaks: thin slanted cells, each with its own column speed and gap
float drops(vec2 p,float n,float v){ p.x+=p.y*.12; p*=vec2(n,n*.09); float col=floor(p.x),r=fract(sin(col*127.1)*43758.5); p.y+=uTime*v*(.8+.4*r)+r*17.; float k=fract(sin(dot(vec2(col,floor(p.y)),vec2(12.99,78.23)))*43758.5); float x=abs(fract(p.x)-.5),y=fract(p.y); return step(.62,k)*smoothstep(.09,.0,x)*smoothstep(0.,.15,y)*smoothstep(.55,.2,y); }
${V}
${ct.linearDepth("lin", "uDepth", "uNF.x", "uNF.y")}
${ct.aces}
void main(){
  vec3 c=texture(uT,uv).rgb;
  // Long focus over the combat area. Only very near foreground obstructions
  // need softness, without pulling the distant background through their edges.
  if(uDof>0.){
    float d=lin(uv);
    if(d<uFocus*.64){
      float coc=(1.-smoothstep(.29,.64,d/uFocus))*uDof;
      vec2 r=vec2(.88,.42)*coc*uRes.y*.003/uRes;
      float weight=1.;
      for(int i=0;i<4;i++){
        vec2 p=uv+r;
        float k=step(lin(p),d+1.5);
        c+=min(texture(uT,p).rgb,vec3(6.))*k; weight+=k;
        r=vec2(-r.y*uRes.y/uRes.x,r.x*uRes.x/uRes.y);
      }
      c/=weight;
    }
  }
  float ao=mix(1.,texture(uAO,uv).r,uAOk);
  c*=ao;
  c+=texture(uBloom,uv).rgb*.31;
  c*=uTint;
  vec2 q=uv-.5; c*=1.-dot(q,q)*.41;
  c=aces(c*.54);
  if(uRain>.01){ vec2 q=vec2(uv.x*uRes.x/uRes.y,uv.y); c+=vec3(.55,.65,.8)*uRain*(drops(q,70.,7.)*.16+drops(q+3.1,38.,5.)*.13); }
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.01-.18*uRain); c=mix(c,vec3(l)*vec3(1.05,.98,.86),uFade);
  c=pow(max(c,0.),vec3(1./2.2)); o=vec4(c,1.); }`),
      (ut.Shaders = et);
  })((globalThis.WG = globalThis.WG || {}));
