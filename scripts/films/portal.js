EncounterFilms.register(4,'portal',f=>{
    const {scene,part,group,mesh,lamp,hand,portalMat,floorAt}=f;
    const {shot,unit}=Cinematography,{ramp,windowAt,following}=EncounterFilms;
    const deck=2.82, quay=2.12;
    const gates=[[2.6,-3,0xc491ff],[-4.7,-3.3,0x83f3ee],[8.7,-5.3,0xffc97a]].map(([x,z,color],i)=>({
        x,z,color,y:floorAt(x,z)+(i ? .56 : 1)
    }));
    function lane(x){return x<-.9?gates[1]:x>5.7?gates[2]:gates[0];}
    // A continuous raised concourse spans the river; each flight lands on its gate sill.
    function ground(x,z){
        if(x<-20)return 28;
        if(z>6.5)return quay;
        const g=lane(x),u=unit((1.52-z)/(1.52-g.z-.37));
        return deck+(g.y-deck)*Math.round(u*8)/8;
    }
    part(scene,0,0,0,b=>{
        b.add(2.1,deck-.19,2.58,16.6,.38,2.43,'brick','#c6c2ac');
        b.add(1.25,deck-.19,4.7,3,.38,2.02,'brick','#c6c2ac');
        for(const x of [-5.1,-1.8,2,5.8,9.45]) b.add(x,deck*.46,2.55,.68,deck,.94,'moss');
        for(const g of gates){
            const length=1.52-g.z-.37;
            for(let j=1;j<=8;j++){
                const z=1.52-(j-.5)*length/8;
                b.add(g.x,deck+(g.y-deck)*j/8-.21,z,2.68,.42,length/8+.06,'rock','#bcb7ad');
            }
        }
    });
    function ring(name,x,y,z,r,color,parent=scene){
        return mesh(name,new THREE.TorusGeometry(r,.068,4,8),new THREE.MeshBasicMaterial({color,toneMapped:false}),x,y,z,parent);
    }
    gates.forEach((g,i)=>{
        g.dial=group('Rift tuner '+i,g.x+.81,g.y+1.46,g.z+1.48);
        part(g.dial,0,0,0,b=>{b.add(0,-.64,0,.36,1.35,.41,'dark');b.add(0,-.04,0,.57,.27,.47,'moss');});
        g.touch=lamp('Tuning stone',0,.15,.06,g.color,.26,.2,.25,g.dial);
        g.field=ring('Threshold interference '+i,g.x,g.y+(i?1.67:2.59),g.z+.43,i?1.31:2.28,g.color);
    });
    const wave=ring('Expanding shock front',0,0,0,.94,0xffffff);
    const shards=Array.from({length:8},(_,i)=>lamp('Rift shock fragment '+i,0,0,0,0xffc998,.16,.16,.43));
    const tunnel=group('Transit corridor',-26,28,0);
    const lining=mesh('Obsidian transit throat',new THREE.CylinderGeometry(2.85,3.22,22,8,1,true),
        new THREE.MeshBasicMaterial({color:0x251b46,side:THREE.BackSide,fog:false}),0,1.45,-3,tunnel);
    lining.rotation.x=Math.PI/2;
    const membrane=group('Membrane contact point',gates[0].x-.47,gates[0].y+1.52,gates[0].z+.36);
    const bands=Array.from({length:9},(_,i)=>ring('Transit boundary '+i,0,1.45,4-i*1.6,2.16,i%2?0xc399ff:0x93ece4,tunnel));
    // A second physical location: the Copperworks receiving platform, not a screen wipe.
    const receiver=group('Copperworks receiving dock',-8,quay,9.36);
    part(receiver,0,0,0,b=>{
        b.add(0,-.24,1.31,7.5,.48,5.5,'plank');b.add(0,-1.19,1.31,6.3,1.65,4.1,'brick');
        for(const x of [-1.5,1.5]){b.add(x,1.8,0,.47,3.6,.58,'dark');b.add(x,3.63,0,.72,.48,.72,'plank','#de9967');}
        b.add(0,3.71,0,3.64,.43,.57,'dark');
        b.add(-3.13,1.43,0,1.06,2.86,2.6,'brick');b.add(-3.13,3.22,-.76,.47,2.51,.55,'plank','#ca8966');
        b.add(-2.63,1.35,.81,.08,.91,.81,'pixel','#ffba65');b.add(2.83,1.65,-.23,.36,3.33,.44,'log');
        b.add(2.8,2.98,-.23,1.52,.42,.47,'plank');
    });
    const exit=ring('Receiver aperture',0,1.56,.17,1.37,0x83e1cb,receiver);
    const survey=shot([7.4,7.93,13.0],[1.4,4.55,-2.13],49);
    const question=shot([4.23,5.14,5.42],[2.16,4.73,1.7],47);
    const dock=shot([-5.34,quay+3.3,14.84],[-8.18,quay+1.72,10],50);
    return (kind,round,answer)=>{
        const ok=kind==='success',bad=kind==='failure',i=bad?(answer===2?2:1):0,g=gates[i],x=g.x,z=g.z;
        const touch=shot([x+3.48,g.y+2.71,z+2.85],[x+.48,g.y+1.74,z+1.72],43);
        function stage(t){
            const active=kind==='approach'?0:ramp(t,ok?1.28:2.17,ok?2.73:3.07);
            gates.forEach((gate,j)=>{
                const selected=j===i,p=selected?active:0;
                gate.field.rotation.z=.1*Math.sin(t*2+j)*(1-p)+(bad&&selected?p*t*1.8:0);
                const radius=1+.036*Math.sin(t*4+j)*(1-p)-(ok&&selected?.08*p:0);
                gate.field.scale.set(radius,radius*(1+.042*Math.sin(t*4.5+j)*(1-p)),1);
                gate.touch.scale.y=1-(selected?.45*p:0);
                gate.field.material.color.setHex(selected&&active>.55?(ok?0xaff9e2:0xff9d7b):gate.color);
            });
            portalMat.uniforms.power.value=ok?1+.48*active:1;
            portalMat.uniforms.restored.value=ok?active:0;
            if(ok||bad)hand(g.touch,ok?windowAt(t,.58,1.24,1.52,1.98):windowAt(t,1.55,2.14,2.47,2.81),0);
            if(ok)hand(membrane,windowAt(t,2.89,3.22,3.48,3.79));
            const blast=ramp(t,3.12,3.8);
            wave.visible=bad&&t>=3.12&&t<3.8;wave.position.set(x,g.y+1.48,z+.55+blast*4.89);
            wave.material.color.setHex(g.color);wave.scale.setScalar(.39+1.5*blast);
            shards.forEach((s,j)=>{
                const a=j*Math.PI/4;s.visible=wave.visible;
                s.position.set(wave.position.x+Math.cos(a)*wave.scale.x,wave.position.y+Math.sin(a)*wave.scale.y,wave.position.z-.24);
            });
            tunnel.visible=ok&&t>=3.82&&t<5.26;
            if(tunnel.visible)bands.forEach((b,j)=>{b.rotation.z=t*.71+j*.18;b.position.z=4-j*1.6+((t-3.82)*3.1)%1.6;});
            exit.scale.setScalar(ok?1+.13*windowAt(t,5.17,5.43,5.81,6.2):.9);
        }
        if(kind==='approach')return {duration:6.36,ground,path:[[0,.94,5.29],[2.02,1.54,2.46],[3.92,2.11,1.75]],yaw:[[0,3.03],[1.96,3.1],[2.9,4.38],[4.15,2.04],[5.31,2.89],[6.26,1.25]],
            acting:[[0,'walk'],[1.77,'cautious'],[2.53,'point'],[3.52,'surprise'],[4.44,'examine'],[5.36,'explain']],
            shots:[[0,survey],[1.95,shot([2.51,5.17,4.05],[-2.06,4.37,-2.93],57)],[3.59,shot([2.6,5.63,3.15],[7.29,5.64,-4.18],56)],[4.94,question,.47]],
            lines:[[2,3.7,'IVO','Three gates. They all sing differently.'],[4.68,6.35,'IVO','Which one can carry every traveller?']],sounds:[[.68,'step'],[1.48,'step'],[2.57,'portal']],stage};
        if(ok)return {duration:7.62,ground,path:[[0,2.11,1.75],[1.22,x+.51,z+2.12],[2.31,x+.51,z+2.12],[3.13,x+.04,z+.98],[3.84,x,z-.29],[3.85,-26,2,'cut'],[5.24,-26,-3.5,'linear'],[5.26,-8,9.56,'cut'],[6.32,-8,11.29],[7.12,-7.66,11.64]],
            yaw:[[0,1.25],[.61,3.04],[2.6,3.27],[3.83,3.12],[5.23,3.12],[5.26,.12],[6.71,.43]],lift:[[0,0],[3.66,0],[3.95,.45],[5.25,.45],[5.42,.24],[5.69,0]],
            acting:[[0,'walk'],[.78,'point'],[1.57,'pleased'],[2.24,'cautious'],[3.12,'point'],[3.83,'jump'],[5.27,'land'],[5.75,'walk'],[6.36,'surprise'],[7.03,'pleased']],
            shots:[[0,question],[.8,touch],[1.71,shot([-.68,5.21,-.47],[2.67,4.26,-2.35],56)],[2.81,shot([5.01,3.65,-.82],[2.61,3.51,-2.28],54)],[3.85,following([.52,1.96,-3.31],[0,1.37,0],60)],[5.26,dock],[6.51,following([1.48,2.38,3.1],[0,1.61,0],41),.56]],
            lines:[[1.74,2.89,'IVO','Steady. Just one destination.'],[6.07,7.56,'IVO','Copperworks. Solid ground!']],sounds:[[1.27,'click'],[1.8,'portal'],[3.75,'portal'],[5.34,'settle'],[6.36,'step']],light:[[0,0],[2.52,.25],[3.82,.1],[5.32,.04]],stage};
        return {duration:6.78,ground,path:[[0,2.11,1.75],[1.14,x+.43,1.66],[2.1,x+.56,z+2.13],[3.28,x+.56,z+2.13],[3.76,x+.2,z+4.08],[4.12,x-.25,z+4.57],[5.45,x-.22,z+4.57]],
            yaw:[[0,1.25],[.32,i===1?-1.51:1.54],[1.34,i===1?-3:3.03],[2.53,i===1?-3.22:3.07],[4.63,i===1?-4.53:2.12],[6.3,i===1?-5.7:.66]],
            lift:[[0,0],[3.28,0],[3.56,.84],[3.98,.12],[4.1,0]],pitch:[[0,0],[3.28,0],[3.72,-.93],[4.01,-1.14],[4.64,-1.14],[5.58,0]],run:[[0,1],[1.14,1],[1.87,0]],acting:[[0,'run'],[1.53,'examine'],[2.05,'point'],[2.53,'surprise'],[2.98,'fear'],[3.3,'knockback'],[3.62,'fall'],[4.03,'land'],[4.76,'recover'],[5.76,'frustrated']],
            shots:[[0,survey],[1.37,touch],[2.61,shot([x-2.9,g.y+2.65,z+2.7],[x+.31,g.y+1.72,z+1.54],50)],[3.16,shot([x+4.55,g.y+2.54,z+5.14],[x,g.y+1.29,z+2.58],57)],[4.76,following([1.57,2.09,3.61],[0,1.23,0],42),.56]],
            lines:[[2.48,3.23,'IVO',i===1?'It’s pulling in two directions!':'No route for the second input!'],[5.49,6.68,'IVO','All right. Not that gate.']],sounds:[[.56,'step'],[2.19,'click'],[2.67,'creak'],[3.13,'portal'],[3.97,'damage']],impact:[[0,0],[3.94,0],[4.01,.074],[4.26,0]],stage};
    };
});
