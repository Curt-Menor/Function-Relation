EncounterFilms.register(2,'village',f=>{
    const {scene,props,part,cube,group,lamp,wheel,hand,floorAt}=f;
    const {shot}=Cinematography,{ramp,windowAt,following}=EncounterFilms;
    const y=floorAt(0,-1),doorY=props.door.position.y;
    const desk=group('Village switchboard',0,y,-1.56);
    part(desk,0,.67,0,b=>{b.add(0,0,0,2.55,1.33,.58,'plank');b.add(0,.68,0,2.7,.13,.72,'dark');});
    const levers=[],grips=[],lights=[];
    for(let i=0;i<3;i++){
        const x=(i-1)*.72,pivot=group('Route lever '+i,x,1.4,.08,desk);
        cube(pivot,0,.19,0,.1,.38,.1,'dark');
        grips.push(cube(pivot,0,.41,0,.29,.12,.16,'plank','#e9be81'));
        levers.push(pivot);lights.push(lamp('Route lamp '+i,x,1.37,.3,0xecb35f,.24,.07,.09,desk));
    }
    const drum=wheel('Gate winding drum',-1.87,doorY+2.65,-4.12,.57);
    const weight=cube(scene,-2.08,doorY+1.9,-4.0,.48,.8,.51,'brick');
    const signals=Array.from({length:8},(_,i)=>lamp('Register signal '+i,-1.5-i*.06,y+.13,-1.85-i*.33,0x97e8af,.16,.1,.26));
    const cage=part(scene,0,0,0,b=>{
        for(const s of [-1,1])for(const h of [.12,2.98]){
            b.add(0,h,s*1.05,2.2,.14,.12,'dark');b.add(s*1.05,h,0,.12,.14,2.2,'dark');
        }
        for(const s of [-1,1])for(const n of [-1,-.52,.52,1]){
            b.add(n,1.55,s*1.05,.09,2.85,.1,'dark');b.add(s*1.05,1.55,n,.1,2.85,.09,'dark');
        }
        b.add(0,3.06,0,2.28,.15,2.28,'dark');
    });cage.name='Falling portcullis cage';
    const wide=shot([7.2,5.4,8],[0,2.1,-2.5],45);
    const register=shot([-2.65,3.7,-.12],[.34,2.02,-1.26],43);
    const gate=shot([-.65,2.83,2.75],[0,2.8,-4.7],48);
    const wait=shot([3.5,3.25,3.35],[.35,1.97,-1.15],42);
    return (kind,phase,answer)=>{
        const ok=kind==='success',bad=kind==='failure',slot=ok?2:Math.max(0,answer),x=(slot-1)*.72+.55;
        function stage(t){
            const press=kind==='approach'?0:ramp(t,.87,1.53);
            levers.forEach((o,i)=>{o.rotation.x=-.43+(i===slot?press*1.35:0);lights[i].visible=i===slot&&press>.45;lights[i].material.color.setHex(ok?0x95e6b1:0xf08465);});
            signals.forEach((o,i)=>o.visible=ok&&t>1.45+i*.105);
            const open=ok?ramp(t,2.45,4.26):0;
            props.door.position.y=doorY+open*4.93;drum.rotation.z=-open*8;weight.position.y=doorY+1.92-open*2.5;
            cage.visible=bad&&t>=1.83;cage.position.set(x+.26,y+5.5*(1-ramp(t,2.62,3.19))+
                (bad&&t>3.19?.19*Math.exp(-8*(t-3.19))*Math.abs(Math.sin((t-3.19)*21)):0),-.37);
            if(kind!=='approach')hand(grips[slot],windowAt(t,.36,.83,1.49,1.89));
            for(const [i,v] of props.villagers.entries()){
                const cheer=ok?ramp(t,2.3,2.9)*(1-ramp(t,6.1,6.9)):0;
                v.head.rotation.y=.22*Math.sin(t*1.7+i);v.head.rotation.x=bad&&t>2.6?-.17:0;
                v.limbs[3].rotation.x=-.24-cheer*(2+.24*Math.sin(t*8+i))-(bad?ramp(t,2.1,2.7)*.86:0);
            }
        }
        if(kind==='approach')return {duration:6.2,path:[[0,-2.1,5.5],[2,-2.1,1.1],[2.8,-2.1,1.1],[4.45,.55,-.85]],yaw:[[0,3.1],[1.7,3.1],[2.25,-1.0],[2.85,1.6],[4.45,3.13],[5.7,.8]],acting:[[0,'walk'],[1.8,'explain'],[2.9,'walk'],[4.1,'examine'],[5.25,'point']],
            shots:[[0,wide],[1.8,shot([-4.12,2.75,3.27],[-3.26,1.92,.12],42)],[3.03,following([2.1,2.15,3.8],[0,1.42,0]),.48],[4.53,register],[5.46,wait,.48]],
            lines:[[1.55,3.05,'MIRA','Our gate follows the village register.'],[4.4,6.2,'IVO','Three routes. Which one is yours?']],sounds:[[.65,'step'],[1.32,'step'],[3.61,'step']],stage};
        if(ok)return {duration:7.55,path:[[0,.55,-.85],[.68,x,-.85],[3.95,x,-.85],[4.68,-1.7,-.72],[5.45,-1.53,-3.05],[6.89,-.65,-6.73]],yaw:[[0,.8],[.7,Math.PI],[2.3,Math.PI],[3.4,2.75],[4.56,-1.54],[5.18,-3.05],[6.94,-3.22]],
            acting:[[0,'examine'],[.84,'point'],[1.65,'pleased'],[2.5,'celebrate'],[3.95,'walk'],[6.9,'pleased']],shots:[[0,wait],[.64,register],[2.22,gate],[4.21,following([2.8,2.15,3.2],[0,1.4,0]),.55],[5.72,shot([.42,2.94,-8.6],[-1.06,2,-4.8],47)]],
            lines:[[2.52,3.92,'MIRA','That’s the inn. You found my route!'],[6.76,7.55,'IVO','After you.']],sounds:[[1.49,'settle'],[2.52,'creak'],[3.22,'settle'],[4.27,'success'],[5.4,'step'],[6.27,'step']],light:[[0,0],[2.4,.12]],stage};
        return {duration:6.43,path:[[0,.55,-.85],[.7,x,-.85],[2.36,x,-.85],[3.07,x+.52,-.05],[3.67,x+.52,-.05],[4.35,x+.22,.17]],yaw:[[0,.8],[.71,3.12],[2,1.72],[2.78,.55],[4.35,.35]],lift:[[0,0],[2.57,0],[2.86,.29],[3.18,0]],
            acting:[[0,'examine'],[.85,'point'],[1.68,'surprise'],[2.22,'fear'],[2.56,'jump'],[3.07,'land'],[3.68,'stumble'],[4.08,'point'],[4.72,'frustrated'],[5.89,'recover']],
            shots:[[0,wait],[.69,register],[1.82,following([1.63,.78,2.97],[0,1.65,0],47)],[2.62,shot([3.25,3.23,1.38],[x+.27,2.05,-.35],55)],[4.08,following([.72,1.97,2.83],[0,1.68,0],36),.55]],
            lines:[[1.77,2.65,'IVO','That wasn’t the gate.'],[4.79,6.24,'MIRA','The safety cage. Wrong route.']],sounds:[[1.45,'creak'],[2.35,'crack'],[3.17,'damage'],[4.18,'creak']],impact:[[0,0],[3.16,0],[3.19,.075],[3.43,0]],stage};
    };
});
