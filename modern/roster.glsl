  // Rigid joints carry their bind-space pivot in aBone.yzw. Each instanced
  // pose is evaluated identically for the depth and color passes.
  if(t>=30){
    vec3 pivot=aBone.yzw;
    if(t>=60){
      // Rift War joints, listed in rift-art.js. iB holds walk phase, walking
      // amount, attack kick and fall, and iD.y a free parameter.
      vec3 q=p-pivot;
      float side=pivot.x<0.?-1.:1.,beat=uTime+iA.x*1.7;
      if(t==61||t==62){
        // Legs swing in diagonal pairs. Arms swing against them and throw.
        float a=sin(iB.x+(side*(pivot.z<-.2?-1.:1.)<0.?3.14159265:0.))*iB.y;
        mat2 r=rot(t==61?a*.72:-a*.5-iB.z*1.35);
        q.yz=r*q.yz;n.yz=r*n.yz;
      }else if(t==63)q.z-=iB.z*.3;
      else if(t==64||t==65||t==69){
        mat2 r=rot(t==64?uTime*1.6:t==65?uTime*31.:uTime*1.1+iA.x);
        q.xz=r*q.xz;n.xz=r*n.xz;
        if(t==69)q.y+=.13*sin(beat*2.2+aPos.x*.9);
      }else if(t==66||t==76){
        mat2 r=rot(uTime*26.*(t==76?1.:step(.04,iB.z)));
        q.xy=r*q.xy;n.xy=r*n.xy;
      }else if(t==67){
        // Wings beat on the walk phase. The outer part lags behind.
        mat2 r=rot(side*(.16+.62*sin(iB.x-abs(q.x)*.35)));
        q.xy=r*q.xy;n.xy=r*n.xy;
      }else if(t==68)q.y+=.14*sin(beat*2.4+pivot.x*3.+pivot.z*2.);
      else if(t==70){
        mat2 r=rot(-iB.z*.75-.05*sin(beat*3.));
        q.yz=r*q.yz;n.yz=r*n.yz;
      }else if(t==71){
        mat2 r=rot(.3*sin(beat*5.-abs(q.z)*.8));
        q.xz=r*q.xz;n.xz=r*n.xz;
      }else if(t==72){
        // Cloth, drooping hats, beards and leaves trail what they hang from.
        float h=abs(q.y);
        q.x+=sin(beat*2.7+q.y*2.)*.07*h;
        q.z-=(iB.y*.2+iB.z*.3)*h;
      }else if(t==73){
        // Flames and light columns stand as tall as the parameter says.
        float k=iD.y*(.78+.3*sin(uTime*19.+pivot.x*7.+pivot.z*5.));
        q*=vec3(min(1.,iD.y*3.),k,min(1.,iD.y*3.));
        q.x+=.12*q.y*sin(uTime*11.+pivot.z*3.);
      }else if(t==74||t==75){
        // A turret head turns by the parameter, and 75 also recoils.
        if(t==75)q.z-=iB.z*.35;
        // rot() turns the other way from an instance's own yaw.
        mat2 r=rot(-iD.y);
        q.xz=r*q.xz;n.xz=r*n.xz;
      }else if(t==77)q*=vec3(1.-.035*sin(beat*4.),1.+.05*sin(beat*4.),1.-.035*sin(beat*4.));
      p=q+pivot;
    }else if(t>=52&&t<=54){
      // The socket offset comes from the authored launcher mesh. East and
      // west infantry are mirrored and fire from opposite shoulders.
      float hand=iD.y==-9.?-1.:1.;
      float sight=t==53?.088:t==54?.161:0.;
      p.x-=hand*sight;
      if(iB.y>.5){
        // Sling the tube behind the pack with its handles facing out.
        // Account for the deeper power unit on the two exoskeletons.
        mat2 diagonal=rot(-hand*.692);
        p=vec3(-p.x,p.z,p.y);
        n=vec3(-n.x,n.z,n.y);
        p.xy=diagonal*p.xy+vec2(-hand*.119,1.12);
        n.xy=diagonal*n.xy;
        p.z-=iB.x<.5?.275:iB.x<1.5?.374:.399;
      }else{
        mat2 up=rot(-iB.z);
        p.yz=up*p.yz+pivot.yz;n.yz=up*n.yz;
        p.x+=hand*pivot.x;
      }
    }else if(t>=33&&t<=35&&iD.y<=-8.){
      float hand=iD.y==-9.?-1.:1.;
      if(t==34){
        // Collapse every rifle triangle while a tube is equipped.
        p=vec3(0.);
      }else if(t==35){
        // Keep the shoulder seated, swing the elbow and place each glove
        // on its own grip. Joint locations are shared across all three LODs.
        bool trigger=abs(pivot.x)>.22;
        vec3 bind=trigger?vec3(.163*hand,1.322,.348):vec3(.101*hand,1.267,.59);
        vec2 grip=trigger?vec2(-.194,.272):vec2(-.169,.49);
        vec2 at=vec2(1.635,.048)+rot(-iB.z)*grip;
        vec3 offset=vec3((trigger?.288:.236)*hand,at)-bind;
        bool forearm=pivot.y<1.3;
        float weight=forearm?mix(.34,1.,smoothstep(pivot.z,bind.z-.042,p.z)):
          .34*(1.-smoothstep(1.22,1.396,p.y));
        p+=offset*weight;
      }else if(pivot.y>1.4){
        float tilt=-.065*hand;
        p.xy=rot(tilt)*(p.xy-vec2(0.,1.56))+vec2(0.,1.56);
        n.xy=rot(tilt)*n.xy;
        p.z+=.021;
      }
    }else if(t==31||t==32){
      float a=iB.x+(pivot.y>0.&&pivot.x<0.?3.14159265:0.);
      if(t==32){
        mat2 knee=rot(.64*max(0.,cos(a))*iB.y);
        p.yz=knee*(p.yz-pivot.yz)+pivot.yz;
        n.yz=knee*n.yz;
      }
      mat2 hip=rot((-.52*sin(a)-.08)*iB.y);
      p.yz=hip*(p.yz-vec2(.88,-.01))+vec2(.88,-.01);
      n.yz=hip*n.yz;
    }else if(t>=33&&t<=35){
      float stride=iB.y*sin(iB.x*2.);
      float kick=iB.z*(t==33?.032:.101);
      vec2 shoulder=vec2(1.43,.055);
      if(t==34) {
        // Keep the trigger at the grip while fitting each muzzle attachment.
        p.z+=max(0.,p.z-.56)*(iD.y==0.?-.46:iD.y<3.?0.:iD.y<5.?.33:.14);
      }
      mat2 lean=rot(stride*.027-kick-iD.z*(t==33?.32:1.));
      p.yz=lean*(p.yz-shoulder)+shoulder;
      n.yz=lean*n.yz;
      p.z-=kick*.91;
      p.y+=stride*.014;
    }else if(t==36){
      mat2 spin=rot(iB.x);
      p.yz=spin*(p.yz-pivot.yz)+pivot.yz;
      n.yz=spin*n.yz;
    }else if(t==37){
      if(iD.y<.5)p=vec3(0.);
      else p.z-=iB.y; // Slide a factory load through the open dock door.
    }else if(t==38||t==39){
      // The CIWS barrels are authored at 16 degrees of elevation.
      vec2 hinge=pivot.yz;
      p.yz=rot(.281)*(p.yz-hinge);n.yz=rot(.281)*n.yz;
      if(t==39){
        mat2 spin=rot(iB.x);
        p.xy=spin*p.xy;n.xy=spin*n.xy;
        p.z-=iB.z;
      }
      p.yz=rot(-iD.y)*p.yz+hinge;n.yz=rot(-iD.y)*n.yz;
    }else if(t==40||t==41||t==48){
      mat2 spin=rot(t==41?iA.w:t==40?iB.y:sin(iB.x*1.38)*.48);
      p.xz=spin*(p.xz-pivot.xz)+pivot.xz;
      n.xz=spin*n.xz;
    }else if(t==42){
      p.yz-=iB.z*vec2(iB.y,.34);
    }else if(t==43){
      mat2 spin=rot(iB.x*56.);
      p.yz=spin*(p.yz-pivot.yz)+pivot.yz;
      n.yz=spin*n.yz;
    }else if(t==44){
      mat2 spin=rot(iB.x*(pivot.z< -1.?-19.:19.));
      p.xz=spin*(p.xz-pivot.xz)+pivot.xz;
      n.xz=spin*n.xz;
    }else if(t==45){
      mat2 spin=rot(iB.x*41.);
      p.xy=spin*(p.xy-pivot.xy)+pivot.xy;
      n.xy=spin*n.xy;
    }else if(t==49){
      mat2 tilt=rot(.14*sin(iB.x*2.+pivot.x));
      p.yz=tilt*(p.yz-pivot.yz)+pivot.yz;
      n.yz=tilt*n.yz;
    }else if(t==50||t==51){
      // Move the gun along its bore and elevate it about the trunnion.
      // Only then rotate the entire assembly around the turret ring.
      if(t==51){
        mat2 elevate=rot(.028-iB.y);
        p.yz=elevate*(p.yz-pivot.yz)+pivot.yz;
        n.yz=elevate*n.yz;
        p.yz-=.47*iB.z*vec2(sin(iB.y),cos(iB.y));
      }
      vec2 ring=vec2(0.,-.291);
      mat2 yaw=rot(-iD.y);
      p.xz=yaw*(p.xz-ring)+ring;
      n.xz=yaw*n.xz;
    }
    // On one-way drones roll about the nose before following the flight
    // tangent, so banking cannot skew the heading in a steep dive.
    if(iD.y == -4.){
      p.x*=mix(.28,1.,iB.y);
      mat2 wing=rot(iD.w);
      p.xy=wing*p.xy;n.xy=wing*n.xy;
    }
    if(iD.z!=0.){
      mat2 tilt=rot(-iD.z);
      p.yz=tilt*p.yz;n.yz=tilt*n.yz;
    }
    if(iD.w!=0.&&iD.y != -4.){
      mat2 bank=rot(iD.w);
      p.xy=bank*p.xy;n.xy=bank*n.xy;
    }
  }
