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
  if(t==17){ p.z*=iD.y;p.yz=rot(-iD.z)*p.yz; }
  if(t==19||t==20){
    if(t==20)p.z=(p.z+1.22)*iD.y-1.22;
    p.yz=rot(-iD.z)*p.yz; n.yz=rot(-iD.z)*n.yz;
  }
  /*ROSTER*/
  if(uCastle<.5&&iB.w>0.){ p.yz=rot(-iB.w)*p.yz; n.yz=rot(-iB.w)*n.yz; }
  p*=iD.x; float c=cos(iA.w),s=sin(iA.w);
  p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iA.xyz; n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
  vP=p; vN=n; vC=mix(aCol.rgb,iC.rgb*mix(.75,1.,aCol.a)*aCol.rgb,step(.01,aCol.a)); vM=aMat; vFlash=iC.w;
  gl_Position=uVP*vec4(p,1.);
}`.replace(
      "mat2 rot",
      `float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
mat2 rot`,
    )),
      (et.depthFS = "void main(){}"),
      (et.meshFS = `
in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vM; in vec2 vUV; flat in int vType; in float vFlash; out vec4 o;
uniform vec3 uEye,uSun,uSunC,uSky,uGround,uTeamA,uTeamB,uBg; uniform mat4 uShadowVP; uniform sampler2DShadow uShadow; uniform sampler2D uScorch,uPaint;
uniform vec4 uLP[10]; uniform vec4 uLC[10]; uniform float uFront[16]; uniform float uTime,uNight,uGlow,uShadowTexel; uniform vec2 uHalf; uniform vec2 uBand; uniform float uRain,uWet;
${V}
// rings spreading from raindrops: one drop at a time in each cell of a grid, landing somewhere new every time
float rings(vec2 p,float n){ p*=n; vec2 c=floor(p); float r=h21(c+.7),t=uTime*(1.+.6*r)+r*9.,k=floor(t); t-=k; vec2 o=fract(p)-.5-(vec2(h21(c+k*1.7),h21(c.yx+k*2.3+5.))-.5)*.5; return smoothstep(.07,.0,abs(length(o)-t*.27))*(1.-t); }
float shadow(vec3 p,vec3 n){
  vec4 q=uShadowVP*vec4(p+n*.09,1.); vec3 s=q.xyz/q.w*.5+.5; if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.)))) return 1.;
  float a=h21(gl_FragCoord.xy)*6.283; float r=0.; vec2 d=vec2(cos(a),sin(a))*uShadowTexel*1.5; s.z-=.0008;
  r+=texture(uShadow,vec3(s.xy+d,s.z)); r+=texture(uShadow,vec3(s.xy-d,s.z)); r+=texture(uShadow,vec3(s.xy+vec2(-d.y,d.x),s.z)); r+=texture(uShadow,vec3(s.xy+vec2(d.y,-d.x),s.z)); r+=texture(uShadow,s);
  return r/5.;
}
void main(){
  vec3 n=normalize(vN),v=normalize(uEye-vP),alb=vC; float metal=vM.y>1.5?0.:vM.y,em=vM.x,rough=mix(.8,.32,metal),spec=.04; vec3 add=vec3(0.);
  if(vFlash< -1.1){
    float rust=smoothstep(.12,.86,.56*vn(vP.xz*3.2)+.44*vn((vP.zy+vP.xy)*9.));
    alb=mix(vec3(.012,.012,.012),vec3(.131,.064,.031),rust)*(.44+1.7*dot(alb,vec3(.32,.45,.23)));
    metal=.37; rough=.77; em=0.;
  }else if(vFlash<0.) alb=mix(alb,dot(alb,vec3(.3,.5,.2))*vec3(1.,.86,.68),-vFlash)*(1.+.4*vFlash); // the fallen fade to the colour of mud
  float cloud=1.;
  if(vType==18) {
    // Layers of silt, wind wear and vertical seams across the entire outcrop.
    vec2 uv=vec2(vP.x+vP.z*.71,vP.y+.09*vP.x);
    float coarse=fb(vP.xz*.38+vP.y*.12);
    float height=uv.y+coarse*.76+vn(uv*.72)*.28;
    float band=vn(vec2(uv.x*.15,height*3.6)),grain=vn(uv*13.+vP.z*.89);
    float rift=vn(vP.xz*1.15+vP.y*.3+coarse);
    float strata=1.-.44*(1.-smoothstep(.11,.33,band));
    alb*=(.56+coarse*.53+grain*.38)*mix(strata,1.,n.y*n.y);
    alb*=.74+.26*smoothstep(.13,.37,rift);
    n=normalize(n+.18*vec3(grain-.5,band-.55,rift-.45));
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
    float g=vn(vP.xz*3.1); vec2 w=vP.xz,uv=w/uHalf*.5+.5; vec2 rag=vec2(vn(w*2.3),vn(w.yx*2.3+9.))+.5*vec2(vn(w*6.1+4.),vn(w.yx*6.1))-.75; // ragged edges hide how coarse the painted map is
    float fade=smoothstep(0.,5.,length(max(abs(w)-uHalf,0.)));
    vec3 pt=mix(texture(uPaint,clamp(uv+rag*.45/uHalf,.001,.999)).rgb,vec3(.76,.59,.43)*(.87+fb(w*.18)*.27),fade); alb*=pt*pt*(.9+.2*g); float sc=texture(uScorch,uv).r*(1.-fade);
    float near=smoothstep(.13,.03,max(length(dFdx(w)),length(dFdy(w)))); // blades and pebbles, only where the camera is close enough to resolve them
    if(near>0.){ float gk=smoothstep(.0,.07,pt.g-pt.r),tf=vn(w*2.7+3.),lean=(vn(w*.45)-.5)*3.,b1=vn(vec2(w.x*8.+lean,w.y*3.2)),b2=vn(vec2(w.x*15.-lean*1.5,w.y*5.5+7.)),bl=smoothstep(.25,.75,b1*.6+b2*.4);
      alb*=mix(1.,mix(.86+.28*tf,.68+.36*bl+.28*tf,gk),near); alb+=vec3(.03,.035,.0)*gk*near*smoothstep(.75,1.,bl)*tf;
      vec2 cl=floor(w*3.),f=fract(w*3.)-.5-(vec2(h21(cl+3.),h21(cl+7.))-.5)*.5; float st=step(.8,h21(cl))*(1.-gk*.93)*near,sz=.12+.1*h21(cl+5.);
      alb*=1.-.45*st*smoothstep(sz+.1,sz,length(f-vec2(.05,.05))); alb=mix(alb,vec3(.36,.33,.28)*(.6+.6*h21(cl+1.)),st*smoothstep(sz,sz-.05,length(f*vec2(1.,1.25)))); } alb=mix(alb,vec3(.055,.042,.034)*(1.+g),sc*.82);
    if(uWet>.01){ // rain darkens bare earth, stands in its hollows and splashes everywhere
      float bare=1.-smoothstep(.0,.07,pt.g-pt.r),pool=smoothstep(.565,.625,fb(w*.33+11.)+.05*(g-.5))*bare*smoothstep(.25,.9,uWet); alb*=1.-uWet*(.14+.24*bare); rough=mix(rough,.5,uWet*bare);
      float rg=max(rings(w,1.1),rings(w+31.7,.8))*uRain; alb=mix(alb,vec3(.045,.045,.04),pool*.75); rough=mix(rough,.12,pool); spec=mix(spec,.1,pool); n=normalize(mix(n,vec3((vn(w*2.+uTime*.7)-.5)*.12,1.,(vn(w.yx*2.-uTime*.7)-.5)*.12),pool));
      add+=uSky*rg*(pool*.55+(1.-pool)*.1*near); }
    // whose land is it: a wash of colour that meets at the front line
    float f=clamp((vP.z-uBand.x)/(uBand.y-uBand.x),0.,1.)*15.; int i=int(f); float fx=mix(uFront[i],uFront[min(i+1,15)],fract(f));
    float d=vP.x-fx+(vn(vP.xz*.7)-.5)*1.6; vec3 tc=d<0.?uTeamA:uTeamB; float k=(1.-fade)*(.05+.20*exp(-abs(d)*.16))*(1.-smoothstep(12.,23.,vP.z));
    float edge=exp(-abs(d)*2.4)*smoothstep(uBand.x-7.,uBand.x,vP.z)*smoothstep(uBand.y+7.,uBand.y,vP.z);
    float lum=dot(alb,vec3(.3,.6,.1)); alb=mix(alb,tc*(lum*1.9+.02),k);
    add+=vec3(1.,.72,.3)*edge*(.3+.5*uGlow)*(.75+.25*sin(uTime*2.5+vP.z));
  } else if(vType==14){
    vec2 q=vP.xz*vec2(.035,.13); float pl=floor(vP.z/15.); q.x+=h21(vec2(pl,3.))*9.; float gr=fb(q*vec2(1.,3.)+fb(q*2.)*1.4); alb*=.62+.75*gr; alb*=.85+.3*h21(vec2(pl,1.));
    float seam=abs(fract(vP.z/15.)-.5); alb*=smoothstep(.5,.487,seam)*.75+.25; metal=.0; rough=.42; spec=.05;
    float r=length(max(abs(vP.xz)-uHalf-1.,0.)); alb*=.45+.55*smoothstep(0.,9.,r);
  } else if(vType==10){
    // The river in its own coordinates, x along the stream and y across it, so that everything on it follows the bends.
    float y=vP.z+28.5-sin(vP.x*.07)*2.6-sin(vP.x*.19+1.)*.7,d=vC.r-.5,fw=length(vec2(dFdx(vP.x),dFdy(vP.z))),near=smoothstep(.12,.03,fw); vec2 w=vec2(vP.x,y);
    float w1=fb(vec2(w.x*.55-uTime*.55,w.y*1.3)),w2=fb(vec2(w.x*1.1-uTime*.9,w.y*2.2+7.)); n=normalize(vec3((w1-.5)*.5,1.,(w2-.5)*.8));
    float deep=smoothstep(.05,.8,d+(w1-.5)*.35); alb=mix(vec3(.16,.38,.36),vec3(.02,.13,.24),deep); alb*=.8+.4*w2;
    float ed=d+(vn(vec2(w.x*1.4-uTime*.25,sign(y)*3.))-.5)*.12+.03*sin(uTime*1.1+w.x*.6); // foam laps at the banks
    float lap=smoothstep(.1,.02,ed)+.7*smoothstep(.05,.0,abs(ed-.24))*smoothstep(.35,.6,w2);
    float line=smoothstep(.05,.0,abs(w1-.5))*smoothstep(.5,.62,vn(vec2(w.x*.35-uTime*.5,w.y*.9+20.))); // streaks where the current runs
    alb=mix(alb,vec3(.62,.74,.76),clamp(lap*.55+line*mix(.38,.5,near),0.,.8)); rough=.14; spec=.08; if(uRain>.01) add+=uSky*max(rings(w,.95),rings(w+17.3,.7))*uRain*.4;
  }
  if(vType!=14) cloud=mix(1.,smoothstep(.3,.62,fb(vP.xz*.022+vec2(uTime*.012,uTime*.006))),.5);
  float nl=dot(n,uSun),sh=nl>-.05?shadow(vP,n):0.; float dif=max(nl,0.)*sh*cloud; if(vType==5) dif=mix(dif,max(nl*.5+.5,0.)*mix(sh,1.,.25)*cloud,.45);
  vec3 F0=mix(vec3(spec),alb,metal),dc=alb*(1.-metal);
  vec3 amb=mix(uGround,uSky,n.y*.5+.5); vec3 c=dc*(amb+uSunC*dif);
  vec3 h=normalize(uSun+v); float a=rough*rough,nh=max(dot(n,h),0.),dn=nh*nh*(a*a-1.)+1.; float D=min(a*a/(3.14159*dn*dn),14.);
  float fr=pow(1.-max(dot(n,v),0.),5.); vec3 F=F0+(1.-F0)*fr;
  c+=uSunC*dif*D*F*.25; vec3 r=reflect(-v,n); c+=F*mix(uGround,uSky*1.6,smoothstep(-.3,.5,r.y))*(1.-rough*.7);
  vec3 warm=mix(dc,vec3(dot(dc,vec3(.35,.5,.15))),.6); // firelight on grass reads as amber, not lime
  vec3 li=vec3(0.); for(int i=0;i<10;i++){ if(uLC[i].w<=0.) continue; vec3 l=uLP[i].xyz-vP; float d2=dot(l,l),R=uLP[i].w; float at=max(1.-d2/(R*R),0.); at*=at/(1.+d2*uLC[i].w); if(at<=0.) continue; l=normalize(l); li+=uLC[i].rgb*at*(warm*max(dot(n,l)*.8+.2,0.)+F0*pow(max(dot(n,normalize(l+v)),0.),24.)*2.); }
  c+=li/(1.+max(li.r,max(li.g,li.b))*.42); // a blast close to pale stone rolls off and stays orange, not white
  c+=dc*uSky*pow(1.-max(dot(n,v),0.),3.)*.35;
  c+=vC*em*(1.+uNight*2.2)+add; { float k=max(vFlash,0.); c=c*(1.+2.2*k)+vec3(1.,.7,.45)*k*.22; } // a blow brightens a man without hiding whose he is
  float fog=smoothstep(57.,115.,length(vP.xz));c=mix(c,uBg+vec3(.22,.18,.135)*(1.-uNight),fog);
  o=vec4(c,1.);
}`),
      (et.fullVS = ct.fullVS),
      (et.partVS = `
layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c;
uniform mat4 uVP; uniform vec3 uRight,uUp; out vec2 q; out vec4 col; flat out vec4 k; out float vd;
void main(){ vec2 e=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; q=e; float s=sin(c.x),t=cos(c.x); vec2 r=vec2(e.x*t-e.y*s,e.x*s+e.y*t)*a.w;
  vec3 p=int(c.y+.5)==2? a.xyz+vec3(r.x,0.,r.y) : a.xyz+uRight*r.x+uUp*r.y; col=b;k=c; gl_Position=uVP*vec4(p,1.); vd=gl_Position.w; }`),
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
        strength: 0.2,
        term: "max(dot(d,n)-.04,0.)/(l+.12)*max(1.-l/(R*R*2.),0.)",
      })),
      (et.blurFS = ct.blur4FS),
      (et.downFS = ct.shrinkFS({
        limit: 40,
        prefilter: "float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.95,2.2,l)/(1.+l*.08);",
      })),
      (et.upFS = ct.growFS),
      (et.finalFS = `
in vec2 uv; out vec4 o; uniform sampler2D uT,uBloom,uAO,uDepth; uniform vec2 uRes,uNF; uniform float uFocus,uDof,uTime,uAOk,uFade,uNight,uRain; uniform vec3 uTint;
// one layer of falling streaks: thin slanted cells, each with its own column speed and gap
float drops(vec2 p,float n,float v){ p.x+=p.y*.12; p*=vec2(n,n*.09); float col=floor(p.x),r=fract(sin(col*127.1)*43758.5); p.y+=uTime*v*(.8+.4*r)+r*17.; float k=fract(sin(dot(vec2(col,floor(p.y)),vec2(12.99,78.23)))*43758.5); float x=abs(fract(p.x)-.5),y=fract(p.y); return step(.62,k)*smoothstep(.09,.0,x)*smoothstep(0.,.15,y)*smoothstep(.55,.2,y); }
${V}
${ct.linearDepth("lin", "uDepth", "uNF.x", "uNF.y")}
${ct.aces}
void main(){ vec2 px=1./uRes; float d=lin(uv); float coc=clamp((abs(d-uFocus)/d-.16)*3.,0.,1.)*uDof; vec3 c=texture(uT,uv).rgb;
  if(coc>.06){ float w=1.; float R=coc*uRes.y*.0075,a=h21(gl_FragCoord.xy)*.6; for(int i=1;i<=20;i++){ float r=sqrt(float(i)/20.),t=float(i)*2.39996+a; vec2 u=uv+vec2(cos(t),sin(t))*r*R*px; float dd=lin(u); float cc=clamp((abs(dd-uFocus)/dd-.16)*3.,0.,1.)*uDof; float k=dd<d-2.?max(cc,.05):1.; k*=step(.02,cc)+.05; c+=min(texture(uT,u).rgb,vec3(6.))*k; w+=k; } c/=w; }
  float ao=mix(1.,texture(uAO,uv).r,uAOk); c*=mix(vec3(ao),vec3(1.),vec3(.12,.06,.1)*(1.-ao)); 
  c+=texture(uBloom,uv).rgb*.55; c*=uTint; 
  vec2 q=uv-.5; c*=1.-dot(q,q)*1.05; c=aces(c*.6); 
  if(uRain>.01){ vec2 q=vec2(uv.x*uRes.x/uRes.y,uv.y); c+=vec3(.55,.65,.8)*uRain*(drops(q,70.,7.)*.16+drops(q+3.1,38.,5.)*.13); }
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.14-.3*uRain); c=mix(c*vec3(.96,.98,1.06),c*vec3(1.05,1.01,.95),smoothstep(.1,.7,l)); c=mix(c,vec3(l)*vec3(1.05,.98,.86),uFade);
  c=pow(max(c,0.),vec3(1./2.2)); c+=(h21(uv*uRes+fract(uTime)*91.)-.5)*.022; o=vec4(c,1.); }`),
      (ut.Shaders = et);
  })((globalThis.WG = globalThis.WG || {}));
