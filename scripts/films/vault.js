/* The completed seals are derived from the saved round, not accumulated transforms. */
EncounterFilms.register(6,'vault',f=>{
    const {scene,props,group,part,cube,wheel,lamp,plaque,hand,floorAt}=f;
    const {shot,track}=Cinematography,{following,ramp,windowAt}=EncounterFilms;
    const y=floorAt(0,-2),brass='#e3af72',colors=[0x8be1e2,0xffc874,0xa5e8b3];
    const xs=[-2.65,0,2.65],zs=[-1.55,-2.48,-1.55];
    const hinge=group('Vault hinge',-2.43,0,-5.32);
    hinge.add(props.door);props.door.position.set(2.43,y+2.4,.32);
    part(props.door,0,0,0,b=>{
        b.add(0,0,-.16,4.69,4.79,.77,'rock');
        for(const side of [-1,1]){
            b.add(side*1.97,0,.39,.21,4.57,.25,'plank',brass);
            b.add(0,side*2.01,.36,4.63,.22,.21,'plank',brass);
        }
    });
    const drum=wheel('Central deadbolt',0,-.18,.87,1.03,'brick',props.door);
    lamp('Bronze index',0,0,.18,0xfac270,.18,1.35,.11,drum);
    const bolts=[-1,1].map(s=>cube(props.door,s*1.62,-.16,.8,1.71,.34,.35,'plank',brass));
    const markers=xs.map((_,i)=>lamp('Door seal '+(i+1),(i-1)*.83,1.25,.74,colors[i],.37,.37,.12,props.door));
    markers.forEach(m=>m.rotation.z=Math.PI*.25);
    part(scene,0,y,-6.35,b=>{
        for(const s of [-1,1]){
            b.add(s*2.56,2.51,-.41,.66,5.03,2.67,'dark');
            for(let i=0;i<3;i++)b.add(s*1.98,1.76,-i*.66,.29,3.5,.18,'moss');
        }
        b.add(0,2.77,-2.3,5,5.54,.3,'dark','#333e44');b.add(0,3.08,-1.96,2.44,2.18,.42,'dark','#546168');
        b.add(0,1.04,-1.97,2.74,1.9,.42,'moss','#47575b');
    });
    const eyes=[-.53,.53].map(x=>lamp('Guardian beyond the threshold',x,y+3.36,-8.03,0x6af6b1,.54,.19,.08));
    const seals=xs.map((x,i)=>{
        const p=group('Seal station '+(i+1),x,y,zs[i]);
        part(p,0,0,0,b=>{
            b.add(0,.16,0,1.69,.32,1.23,'brick');b.add(0,.73,0,1.27,.89,.93,'moss');
            b.add(0,1.26,0,1.59,.19,1.08,'dark');
        });
        const touch=lamp('Seal contact '+i,0,1.44,.28,colors[i],.24,.17,.32,p);
        plaque(['I','II','III'][i],0,.8,.48,.57,.32,p);
        return {p,touch};
    });
    // I: two independent sliders enter different sockets; the third remains unused.
    const rail=seals[0].p;
    const keys=[-.45,.08].map((x,i)=>{
        cube(rail,x,1.38,-.16,.14,.12,.64,'dark');
        return cube(rail,x,1.5,-.4,.19,.26,.37,'plank',brass);
    });
    const sockets=[-.45,.08,.59].map(x=>lamp('Receiver',x,1.43,.09,0x8be1e2,.18,.1,.18,rail));
    // II: two piles drive two independent receiver columns; both must rise.
    const drums=[-.43,.43].map((x,i)=>{
        const p=group('Coverage piston '+i,x,1.42,-.19,seals[1].p);
        cube(p,0,0,0,.41,.65,.41,'brick');lamp('Crown',0,.35,0,colors[1],.43,.09,.43,p);return p;
    });
    // III: offset toothed rings rotate in opposite directions into a single index.
    const rotors=[0,1].map(i=>{
        const r=wheel('Pairing rotor '+i,(i-.5)*.66,1.69,-.13,.38,'plank',seals[2].p);
        lamp('Pairing mark',0,.24,.15,colors[2],.12,.13,.07,r);return r;
    });
    const pend=group('Stone pendulum',-4.1,y+4.5,-.53);
    part(pend,0,0,0,b=>{
        b.add(0,-1.29,0,.16,2.61,.18,'dark');b.add(0,-2.78,0,1.02,.91,.85,'brick');
        b.add(0,-2.73,.44,.81,.18,.1,'plank',brass);
    });
    part(scene,-4.1,y,-.53,b=>{b.add(-.79,2.25,0,.56,4.5,.62,'moss');b.add(-.34,4.48,0,1.49,.46,.68,'brick');});
    const teeth=[-.79,.02,.85].map((z,k)=>part(scene,.46,0,z,b=>{
        for(let i=-1;i<=1;i++){b.add(i*.45,.44,0,.27,.86,.29,'dark');b.add(i*.45,.95,0,.14,.26,.17,'plank',brass);}
    }));
    const jaws=[-1,1].map(s=>{
        const p=part(scene,0,y,-.42,b=>{
            b.add(0,1.07,0,.62,2.14,1.17,'brick');b.add(-s*.29,1.09,0,.19,1.5,.96,'plank',brass);
            b.add(s*.67,.74,0,1.05,.29,.34,'dark');
        });
        return {p,grip:group('Brace face',-s*.37,1.53,.34,p)};
    });
    const wide=shot([5.63,y+4.97,8.52],[0,y+2.19,-3.03],49);
    const door=shot([.12,y+3.65,1.05],[0,y+2.68,-5.04],51);
    const release=shot([-2.35,y+4.62,.96],[-.21,y+2.37,-5.11],54);
    const beyond=shot([1.59,y+2.63,-2.93],[-.2,y+2.52,-6.92],53);
    return (kind,round)=>{
        const ok=kind==='success',bad=kind==='failure';
        const x=xs[round],z=zs[round],cx=x+.46,cz=z+1.0;
        const contact=shot([x-2.03,y+2.64,z+2.13],[x+.13,y+1.54,z+.52],44);
        const ready=shot([cx+1.81,y+2.72,cz+3.19],[cx-.15,y+1.65,cz-.42],46);
        const timings=[1.28,1.45,1.59];
        function level(i,t,a,b){return i<round?1:i===round&&ok?ramp(t,a,b):0;}
        function stage(t){
            const turn=ok&&round===2?ramp(t,3.69,6.26):0;
            hinge.rotation.y=turn*1.59;hinge.position.z=-5.32-(ok&&round===2?.27*ramp(t,3.13,3.71):0);
            const aligned=level(2,t,1.53,2.99);
            drum.rotation.z=-aligned*Math.PI*.5;
            bolts.forEach((b,j)=>b.position.x=(j?1:-1)*(1.62-.94*(ok&&round===2?ramp(t,2.86,3.68):0)));
            markers.forEach((m,i)=>{m.scale.setScalar(.71+.29*level(i,t,2.36,2.85));
                m.material.color.setHex(level(i,t,2.36,2.85)>.36?colors[i]:0x575146);});
            eyes.forEach(o=>o.visible=turn>.18);
            seals.forEach(({touch},i)=>{touch.scale.y=1-.45*level(i,t,.85,1.29);});
            keys.forEach((k,i)=>k.position.z=-.41+.5*level(0,t,1.27+i*.42,1.76+i*.42));
            sockets.forEach((s,i)=>s.material.color.setHex(i<2&&level(0,t,1.3+i*.42,1.82+i*.42)>.78?colors[0]:0x504b48));
            drums.forEach((d,i)=>d.position.y=1.36+.65*level(1,t,1.42+i*.54,1.95+i*.54));
            rotors.forEach((r,i)=>r.rotation.z=(i?1:-1)*(1-aligned)*Math.PI*.71);
            const swing=bad&&round===0?track([[0,-.89],[1.49,-.89],[1.92,-1.09],[2.65,.96],[3.26,-.5],[3.82,.1],[4.73,-.89]],t):-.89;
            pend.rotation.z=swing;
            teeth.forEach((row,i)=>{
                const u=bad&&round===1?windowAt(t,1.76+i*.48,2.05+i*.48,3.74+i*.13,4.31+i*.13):0;
                row.position.y=y-1.17+u*1.38;
            });
            const squeeze=bad&&round===2?windowAt(t,1.57,2.81,3.95,4.8):0;
            jaws.forEach(({p},i)=>{
                p.position.x=xs[2]+.46+(i?1:-1)*(1.96-1.1*squeeze);
                p.position.y=y-2.48+2.48*(bad&&round===2?windowAt(t,1.13,1.77,4.79,5.38):0);
            });
            if(ok||bad)hand(seals[round].touch,windowAt(t,.25,.84,timings[round],timings[round]+.36));
            if(bad&&round===2){
                const brace=windowAt(t,2.23,2.7,3.34,3.79);
                hand(jaws[0].grip,brace,0);hand(jaws[1].grip,brace,1);
            }
        }
        if(kind==='approach'){
            if(round===0)return {duration:6.85,path:[[0,.86,6.43],[2.45,.55,1.87],[3.67,-.12,.49],[5.25,cx,cz]],yaw:[[0,3.23],[2.36,3.12],[3.52,2.27],[4.17,4.27],[5.22,3.56],[6.54,4.85]],acting:[[0,'walk'],[1.98,'surprise'],[2.97,'point'],[3.77,'cautious'],[5.02,'examine'],[6.06,'explain']],
                shots:[[0,wide],[2.12,shot([1.74,y+1.35,3.31],[0,y+2.81,-4.71],58)],[3.68,shot([-1.27,y+3.75,2.95],[-.19,y+1.27,-1.9],53)],[5.14,contact,.5]],
                lines:[[2.19,3.68,'IVO','Three seals. One enormous door.'],[4.01,6.76,'VAULT KEEPER','First, find the rule that keeps travellers apart.']],sounds:[[.72,'step'],[1.54,'step'],[3.02,'creak'],[4.8,'step']],stage};
            const from=round===1?[xs[0]+.46,zs[0]+1]:[xs[1]+.46,zs[1]+1];
            return {duration:3.92,path:[[0,...from],[.86,...from],[2.8,cx,cz]],yaw:[[0,4.7],[.9,1.55],[2.18,1.54],[2.9,3.32],[3.75,4.89]],acting:[[0,'pleased'],[.74,'walk'],[2.41,'examine'],[3.14,'point']],
                shots:[[0,door],[.84,following([1.65,2.11,3.61],[0,1.38,-.09],48)],[2.64,contact,.35]],
                lines:[[.87,3.68,'VAULT KEEPER',round===1?'Now look for the seal that leaves no destination empty.':'For the last seal, match every destination exactly once.']],sounds:[[.55,'settle'],[1.46,'step'],[2.29,'step']],stage};
        }
        const origin=[[0,cx,cz]];
        if(ok&&round<2)return {duration:4.87,path:origin,yaw:[[0,4.89],[.79,3.42],[2.17,3.25],[3.22,2.77],[4.57,1.49]],
            acting:[[0,'examine'],[.72,'point'],[1.63,'cautious'],[2.72,'surprise'],[3.48,'pleased']],
            shots:[[0,ready],[.68,contact],[1.49,shot([x-1.44,y+2.87,z+1.76],[x,y+1.5,z],round===0?34:39)],[2.67,door],[3.59,following([2.33,2.23,2.99],[0,1.69,0],42),.41]],
            lines:[[2.47,4.68,'IVO',round===0?'Separate sockets. The spare stayed dark.':'Two arrivals at p, one at q. Both are reached.']],
            sounds:[[1.09,'click'],[1.57,'settle'],[2.17,'settle'],[2.79,'success']],light:[[0,0],[2.66,.17]],stage};
        if(ok)return {duration:8.61,path:[...origin,[3.47,cx,cz],[4.43,1.68,.38],[5.45,1.31,-2.71],[6.55,.74,-4.09],[7.59,.31,-5.42]],yaw:[[0,4.89],[.78,3.51],[2.42,3.76],[3.55,4.2],[4.79,3.41],[7.3,3.1],[8.38,3.52]],
            acting:[[0,'examine'],[.77,'point'],[1.82,'cautious'],[2.84,'surprise'],[3.64,'walk'],[5.53,'cautious'],[6.89,'surprise'],[7.57,'point']],
            shots:[[0,ready],[.75,contact],[1.66,shot([x-1.36,y+2.21,z+1.68],[x,y+1.64,z],37)],[2.74,door],[3.96,release],[5.78,following([1.74,1.93,3.17],[-.39,1.91,-1.39],52),.48],[7.13,beyond]],
            lines:[[2.41,3.74,'VAULT KEEPER','A perfect pairing. All three seals agree.'],[6.91,8.53,'IVO','Those aren’t lanterns. Something is waiting.']],sounds:[[1.23,'click'],[1.82,'creak'],[2.49,'settle'],[3.31,'crack'],[3.94,'creak'],[5.27,'creak'],[6.37,'settle'],[7.63,'portal']],light:[[0,0],[2.94,.24],[5.71,-.09]],stage};
        if(round===0)return {duration:5.86,path:[...origin,[2.19,cx,cz],[2.69,cx+.81,cz+.42],[3.23,cx+1.23,cz+.67],[4.12,cx+1.05,cz+.66]],
            yaw:[[0,4.89],[.84,3.4],[1.83,4.72],[2.51,5.58],[3.79,5.37],[5.39,5.88]],roll:[[0,0],[2.34,0],[2.69,-.54],[3.4,-.17],[4.17,0]],acting:[[0,'examine'],[.72,'point'],[1.52,'surprise'],[1.92,'fear'],[2.37,'knockback'],[2.85,'stumble'],[3.51,'recover'],[4.49,'frustrated']],
            shots:[[0,contact],[1.46,shot([-1.12,y+2.5,3.98],[-3.01,y+2.44,-.61],55)],[2.76,following([1.49,1.76,3.65],[-.48,1.49,0],48),.23],[4.26,following([.85,2.02,3.16],[0,1.67,0],40),.45]],
            lines:[[1.61,2.4,'IVO','That balance arm is loose!'],[4.19,5.69,'IVO','Next time, I’ll check each destination.']],sounds:[[1.12,'click'],[1.68,'creak'],[2.54,'damage'],[3.33,'settle']],stage};
        if(round===1)return {duration:6.04,path:[...origin,[1.74,cx,cz],[2.25,.53,-.56],[2.81,.75,.44],[3.39,.86,1.51],[4.04,1.28,1.92]],yaw:[[0,4.89],[.76,3.23],[1.83,5.78],[2.4,6.35],[4.67,6.53]],
            lift:[[0,0],[1.86,0],[2.17,.63],[2.43,.08],[2.51,.07],[2.88,.89],[3.32,0]],
            acting:[[0,'examine'],[.75,'point'],[1.48,'surprise'],[1.83,'jump'],[2.36,'land'],[2.5,'jump'],[3.28,'stumble'],[3.75,'land'],[4.32,'recover']],
            shots:[[0,contact],[1.43,shot([-3.04,y+1.29,3.17],[.47,y+1.34,-.69],55)],[2.39,shot([3.94,y+2.02,3.81],[.65,y+1.54,.2],57)],[3.58,following([1.89,1.81,3.72],[-.3,1.37,0],47),.35]],
            lines:[[1.55,2.27,'IVO','The floor!'],[4.29,5.91,'VAULT KEEPER','Check every place in the codomain.']],sounds:[[1.12,'click'],[1.82,'crack'],[2.35,'crack'],[2.83,'crack'],[3.32,'damage']],stage};
        return {duration:6.35,path:[...origin,[3.22,cx,cz],[3.77,cx+.1,cz+.73],[4.35,cx+.29,cz+1.65],[4.74,cx+.18,cz+1.8]],yaw:[[0,4.89],[.82,3.19],[1.47,3.45],[1.96,5.04],[2.42,6.25],[3.43,6.26],[4.42,5.63],[5.74,6.43]],roll:[[0,0],[3.21,0],[3.81,-.37],[4.18,-.55],[4.73,-.15],[5.27,0]],
            acting:[[0,'examine'],[.73,'point'],[1.54,'fear'],[2.34,'cautious'],[3.21,'knockback'],[3.56,'stumble'],[4.17,'land'],[4.78,'recover'],[5.52,'frustrated']],
            shots:[[0,contact],[1.26,shot([cx,y+3.31,cz+5.61],[cx,y+1.26,cz],52)],[2.46,shot([cx+.18,y+2.58,cz+3.26],[cx,y+1.55,cz],47)],[3.49,shot([cx-2.19,y+1.62,cz+4.6],[cx,y+1.27,cz+.62],50)],[4.91,following([1.56,2.06,3.32],[0,1.56,0],43),.42]],
            lines:[[2.05,3.39,'IVO','I can’t hold these apart!'],[5.05,6.24,'IVO','One route each. No doubles.']],sounds:[[1.1,'click'],[1.62,'creak'],[2.68,'creak'],[3.55,'damage'],[4.45,'settle']],stage};
    };
});
