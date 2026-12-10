/* Everything from the billet to Ivo's hand is part of one seekable press cycle. */
EncounterFilms.register(5,'machine',f=>{
    const {scene,props,actor,part,cube,group,lamp,wheel,plaque,hand,floorAt}=f;
    const {shot,unit,track}=Cinematography,{following,ramp,windowAt}=EncounterFilms;
    const y=floorAt(0,-1),copper='#dd9a71';
    const base=group('Copperworks transfer press',0,y,0);
    part(base,0,0,0,b=>{
        b.add(-1.92,.88,.98,2.53,.23,.88,'brick');b.add(-2.74,.42,.98,.29,.85,.64,'dark');
        b.add(-.43,1.35,.63,.28,2.7,.42,'dark');b.add(.9,1.35,.63,.28,2.7,.42,'dark');
        b.add(.23,2.7,.85,1.85,.36,.83,'plank',copper);
        b.add(.22,1.02,.96,1.45,.31,.84,'brick');
        b.add(-2.15,1.5,.44,.88,.85,.39,'dark');
        b.add(-1.61,4.54,-.58,.31,2.52,.32,'plank',copper);
    });
    const pivot=group('Output setting lever',-1.54,1.53,.76,base);
    cube(pivot,0,.32,0,.12,.64,.13,'dark');
    const handle=cube(pivot,0,.62,0,.39,.14,.19,'plank',copper);
    const display=['?','14','11','10'].map(n=>plaque(n,-2.13,1.56,.648,.65,.43,base));
    const input=group('Input billet',-2.78,1.28,1.01,base);
    cube(input,0,0,0,.53,.54,.56,'plank',copper);plaque('4',0,.02,.289,.38,.33,input);
    const gears=[wheel('Feed pinion',1.02,2.89,.69,.34,'brick',base),wheel('Drive pinion',1.96,1.92,.69,.43,'plank',base)];
    const ram=part(base,.22,0,.99,b=>{
        b.add(0,.49,0,.34,1.01,.34,'dark');b.add(0,0,0,1.04,.32,.71,'plank',copper);
    });
    const tray=part(base,.51,1.09,1.14,b=>{
        b.add(0,0,0,1.28,.14,.83,'dark');b.add(0,0,.42,1.31,.22,.11,'plank',copper);
    });
    const key=part(scene,0,0,0,b=>{
        const k=(x,v,w,h)=>b.add(x,v,0,w,h,.13,'pixel','#ffcf72');
        k(0,.16,.42,.09);k(0,-.16,.42,.09);k(-.17,0,.09,.32);k(.17,0,.09,.32);
        k(.47,0,.62,.10);k(.73,-.09,.09,.22);k(.58,-.07,.09,.16);
    });key.name='Freshly forged vault key';
    const boot=part(base,0,0,0,b=>{
        b.add(0,0,0,.65,.21,.37,'plank','#ab755b');b.add(-.19,.18,0,.3,.34,.37,'dark');
        b.add(.2,.11,0,.25,.11,.38,'plank',copper);
    });boot.name='Misforged copper boot';
    const pickup=group('Key bow in drawer',.28,1.36,1.13,base);
    const inspect=group('Raised hand mark',.3,1.82,.64,actor.body);
    const exhaust=Array.from({length:9},(_,i)=>cube(base,0,0,0,.36,.41,.33,'pixel',i%2?'#a9a398':'#827e79'));
    const sparks=Array.from({length:9},(_,i)=>lamp('Axle spark '+i,0,0,0,0xffc85b,.074,.074,.13,base));
    const wide=shot([5.78,y+4.93,8.05],[-.15,y+1.97,.31],49);
    const dial=shot([-3.82,y+2.29,3.42],[-1.73,y+1.54,1.05],40);
    const work=shot([1.46,y+2.65,4.88],[.04,y+1.72,.83],43);
    const trayView=shot([-.89,y+2.24,3.47],[.56,y+1.42,1.68],47);
    return (kind,round,answer)=>{
        const ok=kind==='success',bad=kind==='failure';
        function stage(t){
            const drive=kind==='approach'?0:ramp(t,.79,1.5);
            const travel=kind==='approach'?.08*t:ok?track([[0,0],[1.4,.2],[3.78,12.5],[4.5,13.1]],t):
                track([[0,0],[1.4,.2],[2.33,5.7],[2.55,4.97],[2.8,5.43],[3.09,4.68],[3.41,4.92]],t);
            const jam=bad?windowAt(t,2.11,2.38,3.13,3.57):0;
            pivot.rotation.x=-.47+drive*1.36;
            display.forEach((d,i)=>d.visible=(drive<.55||answer<0?0:answer+1)===i);
            props.wheel.rotation.z=-travel;gears[0].rotation.z=travel*2.35;gears[1].rotation.z=travel*1.8;
            const feed=kind==='approach'?0:ramp(t,1.43,2.56);
            input.position.x=-2.78+feed*3.03;input.visible=kind==='approach'||t<(ok?2.86:2.77);
            input.scale.y=ok?1-.77*ramp(t,2.49,2.86):1;
            const press=kind==='approach'?0:ok?windowAt(t,2.43,2.92,3.13,3.66):windowAt(t,2.27,2.57,3.24,3.52);
            ram.position.set(.22+.07*jam*Math.sin(t*41),2.36-1.03*press,.99);
            const drawer=ok?ramp(t,3.69,4.41):bad?ramp(t,3.12,3.52):0;
            tray.position.z=1.14+.72*drawer;pickup.position.set(.28,1.36,1.15+.72*drawer);
            key.visible=ok&&t>=3.08;
            if(ok||bad)hand(handle,windowAt(t,.3,.8,1.44,1.84));
            if(ok){
                hand(pickup,windowAt(t,4.25,4.92,5.12,5.48));
                hand(inspect,ramp(t,5.09,5.82));
                pickup.getWorldPosition(key.position);
                key.position.lerp(actor.palm(),ramp(t,4.96,5.18));
                key.rotation.set(.06, .22*ramp(t,5.18,5.82),.08+.77*ramp(t,5.16,5.97));
            }
            boot.visible=bad&&t>3.41;
            const fling=unit((t-3.41)/.97);
            boot.position.set(.5+.86*fling,1.29+3.27*Math.sin(Math.PI*fling)-1.09*fling,1.42+1.67*fling);
            boot.rotation.z=.18+fling*Math.PI*2;
            exhaust.forEach((p,i)=>{
                const u=(t-2.18-i*.12)/1.52;p.visible=bad&&u>0&&u<1;
                if(p.visible){p.position.set(-1.4+.82*u+.17*Math.sin(i+u*2),5.95+1.98*u,-1+.24*Math.cos(i));p.scale.setScalar(.34+Math.sin(Math.PI*u)*1.53);}
            });
            sparks.forEach((p,i)=>{
                const u=(t-2.57-i*.059)/.64;p.visible=bad&&u>0&&u<1;
                if(p.visible)p.position.set(1.55+Math.cos(i*2)*u*1.13,2.42+u*(2.3+i%3*.36)-u*u*3,.71+u*1.32);
            });
        }
        if(kind==='approach')return {duration:6.25,path:[[0,2.76,5.33],[2.25,1.83,1.81],[3.28,.77,1.9],[4.68,-1.04,1.55]],yaw:[[0,3.35],[1.87,3.25],[2.96,4.13],[4.26,4.38],[4.95,3.52],[6.05,4.89]],
            acting:[[0,'walk'],[1.8,'examine'],[2.8,'point'],[3.59,'walk'],[4.31,'cautious'],[5.19,'explain']],shots:[[0,wide],[1.78,shot([3.7,y+2.35,2.75],[1.4,y+2.15,.77],45)],[3.28,shot([-3.9,y+1.86,3.18],[-1.95,y+1.38,.98],46)],[4.91,dial,.46]],
            lines:[[1.65,3.24,'MIRA','Follow the feed gear to the press.'],[4.0,6.19,'IVO','Four on the block. What goes on the dial?']],sounds:[[.74,'step'],[1.39,'step'],[2.6,'creak']],stage};
        if(ok)return {duration:7.12,path:[[0,-1.04,1.55],[2.05,-1.04,1.55],[2.82,-.76,2.27],[4.49,.86,2.54],[5.11,.86,2.54],[6.16,1.02,2.76]],
            yaw:[[0,4.89],[.68,3.23],[1.65,2.61],[3.06,1.56],[4.57,3.18],[5.16,3.16],[6.08,.43]],acting:[[0,'examine'],[.73,'point'],[1.57,'cautious'],[3.19,'walk'],[4.34,'examine'],[5.32,'pleased'],[6.24,'celebrate']],
            shots:[[0,dial],[1.44,shot([-3.58,y+2.7,2.13],[-1.37,y+1.4,1.01],48)],[2.5,work],[3.78,trayView],[5.27,following([1.62,2.25,3.16],[.04,1.66,0],43),.48]],
            lines:[[2.08,3.57,'MIRA','Eight, plus three. Hold the setting.'],[5.77,7.05,'IVO','Eleven. And one very real key.']],sounds:[[1.24,'click'],[1.75,'creak'],[2.86,'settle'],[3.76,'creak'],[5.11,'success']],light:[[0,0],[2.89,.17],[3.57,0]],stage};
        return {duration:6.57,path:[[0,-1.04,1.55],[1.91,-1.04,1.55],[2.73,-.61,2.06],[3.27,-.63,2.06],[3.91,-1.03,3.18],[4.44,-.98,3.26],[5.76,-.08,3.22]],yaw:[[0,4.89],[.64,3.24],[2.37,2.49],[3.38,2.99],[4.41,2.12],[5.71,1.61],[6.39,1.05]],
            lift:[[0,0],[3.27,0],[3.58,.65],[3.91,0]],acting:[[0,'examine'],[.73,'point'],[1.86,'cautious'],[2.34,'surprise'],[2.82,'fear'],[3.27,'jump'],[3.88,'land'],[4.41,'recover'],[4.97,'examine'],[5.76,'frustrated']],
            shots:[[0,dial],[1.47,work],[2.12,shot([3.37,y+3.77,6.39],[0,y+3.03,.25],55)],[3.31,shot([2.87,y+3,6.91],[.35,y+2.2,2.16],60)],[4.81,shot([1.51,y+1.57,5.83],[.27,y+1.02,3.06],48),.48]],
            lines:[[2.3,3.22,'MIRA','Back! The axle’s binding.'],[4.89,6.48,'IVO','That is a boot. Definitely not a key.']],sounds:[[1.23,'click'],[1.73,'creak'],[2.57,'crack'],[3.41,'failure'],[3.91,'damage'],[4.36,'settle']],stage};
    };
});
