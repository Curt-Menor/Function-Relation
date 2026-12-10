/* The pulse returns along the same path before the entrance can release. */
EncounterFilms.register(3,'temple',f=>{
    const {scene,props,group,cube,part,lamp,wheel,hand,floorAt}=f;
    const {shot,unit}=Cinematography,{following,ramp,windowAt}=EncounterFilms;
    const y=floorAt(0,-2),doorY=props.door.position.y;
    const cores=props.crystals.map((c,i)=>{
        const core=lamp('Crystal heart '+i,0,.52,.345,0xb896e7,.28,.63,.07,c);
        return {core,base:c.position.y,crystal:c};
    });
    // A long prism grows from its actual emitting face, never ahead of the pulse.
    const rays=cores.slice(1).map(({crystal},i)=>{
        const a=cores[i].crystal.position,b=crystal.position;
        const origin=group('Resonance link '+i,a.x,a.y+.52,a.z+.34);
        const direction=new THREE.Vector3().subVectors(b,a);
        origin.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.clone().normalize());
        const beam=lamp('Conducting filament',0,direction.length()/2,0,0x91f9ff,.065,direction.length(),.065,origin);
        const pulse=lamp('Travelling return pulse',0,0,0,0xf5edff,.22,.22,.22,origin);
        return {origin,beam,pulse,length:direction.length()};
    });
    const latch=wheel('Temple iris lock',0,1.25,.47,.81,'moss',props.door);
    const slit=lamp('Lock index',0,0,.19,0xabeef1,.14,1.21,.08,latch);
    part(scene,0,y+5.7,-.7,b=>{
        for(const s of [-1,1]){b.add(s*4.8,-2.83,0,1.05,5.7,1.3,'moss');b.add(s*4.38,-.42,0,1.6,.81,1.25,'brick');}
        b.add(0,0,0,10.3,.57,1.65,'brick');
    });
    const stones=[[-1.58,-1.12,2.31,.88],[.07,-.65,2.87,.99],[1.5,-.41,3.43,.8]].map(([x,z,at,size],i)=>{
        const stone=part(scene,x,0,z,b=>{
            b.add(0,0,0,size,.73,size,'moss');b.add(.07,.35,0,size*.82,.22,size*.88,'brick');
        });stone.name='Loose voussoir '+i;return {stone,x,z,at};
    });
    const altar=cores[1].core;
    const wide=shot([6.3,5.3,8.7],[0,3.02,-2.5],48);
    const touch=shot([-4.1,3.6,-.03],[-1.91,2.63,-1.96],41);
    const relay=shot([.85,4.85,5.15],[0,3.03,-2.6],47);
    const threshold=shot([1.35,3.1,-8.2],[.76,2.55,-4.5],54);
    const contactX=-1.62,contactZ=-1.86;
    return kind=>{
        const ok=kind==='success',bad=kind==='failure';
        function stage(t){
            const lift=ok?ramp(t,3.65,5.11):0;
            props.door.position.y=doorY+5.05*lift;
            latch.rotation.z=ok?ramp(t,3.05,3.83)*Math.PI*.5:0;slit.visible=ok&&t>=2.89;
            cores.forEach(({core,crystal,base},i)=>{
                const charge=ok?ramp(t,1.06+i*.17,1.34+i*.17):0;
                const wobble=bad?windowAt(t,1.15,1.46,3.92,4.62):0;
                crystal.rotation.z=.075*wobble*Math.sin(t*26+i);
                crystal.position.y=base+.1*charge;
                core.material.color.setHex(wobble>.1?0xff936e:charge>.44?0x9dfcff:0xb896e7);
                core.scale.setScalar(1+charge*.55+wobble*.22);
            });
            rays.forEach(({origin,beam,pulse,length},i)=>{
                const forward=ramp(t,1.28+i*.18,1.61+i*.18),back=ramp(t,2.1+(3-i)*.18,2.44+(3-i)*.18);
                origin.visible=ok&&forward>0;
                origin.scale.y=Math.max(.001,forward);beam.material.color.setHex(back>.5?0xe2aeff:0x88f4ff);
                pulse.visible=back>0&&back<1;pulse.position.y=length*(1-back);
            });
            stones.forEach(({stone,x,z,at},i)=>{
                const u=bad?unit((t-at)/.53):0,shake=bad?windowAt(t,1.28,1.68,at,at+.15):0;
                stone.position.set(x+shake*.09*Math.sin(t*32+i)+.22*u,y+5.03-4.6*u*u,z+.2*u);
                stone.rotation.set(.24*u,.46*u,shake*.07*Math.cos(t*24)+.32*u);
            });
            if(ok||bad)hand(altar,windowAt(t,.23,.73,1.08,1.42));
        }
        if(kind==='approach')return {duration:6.5,path:[[0,1.34,5.45],[2.42,.45,.37],[3.98,contactX,contactZ]],yaw:[[0,3.28],[2.48,3.48],[3.96,3.62],[5.15,4.54],[6.15,5.45]],
            acting:[[0,'walk'],[1.83,'cautious'],[3.51,'examine'],[4.74,'surprise'],[5.43,'explain']],
            shots:[[0,wide],[2.02,following([2.75,2.35,2.61],[0,1.62,-.1],45),.49],[3.63,touch],[5.24,shot([-4.28,3.26,.07],[-1.67,2.67,-1.83],40),.44]],
            lines:[[2,3.64,'IVO','These facets face each other.'],[4.05,6.43,'THE ARCHIVIST','Listen for the signal that answers in reverse.']],sounds:[[.67,'step'],[1.6,'step'],[4.39,'portal']],stage};
        if(ok)return {duration:7.65,path:[[0,contactX,contactZ],[4.62,contactX,contactZ],[5.32,-1.07,-2.22],[6.04,-1.03,-3.9],[7.42,.56,-6.75]],
            yaw:[[0,5.45],[.62,3.67],[1.48,2.22],[2.66,3.04],[4.69,2.67],[6.08,2.87]],acting:[[0,'examine'],[.62,'point'],[1.45,'surprise'],[2.5,'pleased'],[4.64,'cautious'],[6.16,'walk']],
            shots:[[0,touch],[1.42,relay],[3.15,shot([1.53,2.83,-1.69],[0,3.68,-5],53)],[4.8,following([1.9,2.23,3.3],[0,1.45,0],45)],[6.37,threshold]],
            lines:[[2.15,3.58,'IVO','There. It came back!']],sounds:[[1.1,'click'],[1.48,'portal'],[2.31,'portal'],[3.56,'creak'],[5.11,'settle'],[6.4,'step']],light:[[0,0],[1.52,.04],[2.9,.33],[4.99,.1]],stage};
        return {duration:6.53,path:[[0,contactX,contactZ],[2.26,contactX,contactZ],[2.74,-.51,-.67],[3.2,.82,-.24],[3.82,2.01,.58],[4.33,2.25,1.04],[5.07,2.09,.95]],
            yaw:[[0,5.45],[.71,3.65],[1.74,5.8],[2.41,7.36],[3.7,7.02],[4.69,6.43]],run:[[0,0],[2.27,1],[3.88,1],[4.33,0]],roll:[[0,0],[3.68,0],[3.99,-.36],[4.42,-.12],[5.05,0]],
            acting:[[0,'examine'],[.65,'point'],[1.29,'surprise'],[1.68,'fear'],[2.33,'run'],[2.96,'land'],[3.29,'run'],[3.78,'knockback'],[4.09,'stumble'],[4.64,'recover'],[5.4,'frustrated']],
            shots:[[0,touch],[1.39,shot([-3.16,2.31,1.07],[-1.51,4.23,-1.35],53)],[2.22,shot([.26,3.7,5.04],[0,3.04,-.65],55)],[3.6,following([2.49,1.67,3.69],[-.42,1.51,0],47),.33],[4.86,following([1.16,2.1,3.1],[0,1.72,0],40),.55]],
            lines:[[1.6,2.48,'IVO','The arch—look up!'],[5.04,6.41,'IVO','Back to the links. Which ones are there?']],sounds:[[1.12,'portal'],[1.62,'creak'],[2.82,'crack'],[3.39,'crack'],[3.96,'damage'],[4.57,'settle']],impact:[[0,0],[3.92,0],[3.98,.067],[4.26,0]],stage};
    };
});
