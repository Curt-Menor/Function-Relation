/* Willow Crossing: movement, acting, cuts, props and sound share one clock.
   Times are in seconds, positions in world units, travel from Willow to Slate is +X. */
const BridgeFilm = (() => {
    const {unit,smooth,track,pose,shot,Director,Player}=Cinematography;
    const decision=shot([.65,4.12,5.15],[-2.22,2.97,-.12],38);
    const portrait=shot([2.42,2.5,1.85],[0,1.94,0],32,true,true);
    const trackSide=shot([1.55,1.78,4.9],[.37,1.26,0],42,true,true);
    const overShoulder=shot([-1.78,2.68,1.46],[1.6,1.51,-.12],54,true,false);
    const bridgeInsert=shot([2.91,3.12,4.42],[.08,1.16,0],39);
    const waterline=shot([1.24,.73,3.55],[-.56,.12,.16],38);
    const films={
        approach:{
            duration:7.15,
            x:[[0,-7.35],[.28,-7.35],[.76,-6.85,'in'],[2.35,-3.34,'linear'],[3.04,-2.58,'out']],
            gait:[[0,0],[.48,1],[2.69,1],[3.08,0]],
            yaw:[[0,Math.PI/2],[3.12,Math.PI/2],[3.74,1.31],[4.82,1.56],[5.89,1.56],[6.62,.97]],
            acting:[[0,'walk'],[2.7,'cautious',.48],[3.24,'examine',.54],[4.77,'point',.56],[6.05,'explain',.48]],
            shots:[[0,shot([3,5.25,10.5],[-2.19,2.24,0],45)],[1.24,trackSide,.82],
                [3.13,shot([2.68,1.56,1.92],[.07,1.36,.09],37,true,true)],[4.72,overShoulder],[6.12,decision,.86]],
            lines:[[3.18,4.77,'The river took the middle span.'],[5.00,7.15,'The keystone still remembers which bank comes first.']],
            sounds:[[.6,'step'],[1.05,'step'],[1.52,'step'],[1.96,'step'],[2.42,'step'],[2.91,'creak']]
        },
        success:{
            duration:8.75,
            x:[[0,-2.58],[3.28,-2.58],[3.7,-2.32,'in'],[4.62,-1.15,'linear'],[5.15,-.21,'in'],[6.42,3.64,'linear'],[6.98,4.92,'out'],[7.48,5.46,'out']],
            gait:[[0,0],[3.24,0],[3.64,1],[6.49,1],[6.96,.27],[7.4,0]],
            run:[[0,0],[4.65,0],[5.15,1],[6.5,1],[7.35,0]],
            yaw:[[0,.97],[.61,1.15],[1.15,Math.PI/2],[7.28,Math.PI/2],[7.95,.5]],
            acting:[[0,'explain'],[.11,'pleased',.28],[1.06,'point'],[3.05,'cautious',.32],[4.77,'run',.36],[6.43,'jump',.22],[6.99,'land',.13],[7.31,'recover',.22],[7.69,'celebrate',.28],[8.49,'pleased',.26]],
            shots:[[0,portrait],[1.12,bridgeInsert],[3.16,overShoulder],[4.27,trackSide,.8],
                [6.49,shot([1.65,.83,3.95],[.06,1.33,0],46,true,true),.45],
                [7.62,shot([1.82,2.12,2.95],[0,1.82,0],36,true,true),.6]],
            lines:[[.15,1.06,'Willow to Slate.'],[7.82,8.75,'Made it!']],
            sounds:[[.18,'success'],[1.73,'settle'],[2.13,'settle'],[2.53,'settle'],[3.72,'step'],[4.32,'step'],[4.93,'step'],[5.35,'step'],[5.76,'step'],[6.13,'step'],[7,'step']]
        },
        failure:{
            duration:7.65,
            x:[[0,-2.58],[.34,-2.58],[1.31,-1.92],[2.24,-1.84],[2.67,-2.02],[3.27,-1.59],[3.84,-1.29],[4.37,-.76,'in'],[4.85,-.56,'out'],[6.08,-.52],[7.65,-.53]],
            gait:[[0,0],[.53,.75],[1.26,.45],[1.5,0],[2.65,0],[3,.66],[3.65,0]],
            yaw:[[0,.97],[.45,1.53],[2.04,1.53],[2.65,.89],[3.4,1.69],[4.45,.94],[5.61,.56]],
            acting:[[0,'explain'],[.22,'cautious'],[1.38,'surprise',.22],[1.91,'fear',.37],[2.58,'stumble',.28],[3.05,'recover',.2],[3.39,'stumble',.18],[3.85,'fall',.21],[4.46,'knockback',.12],[5.18,'recover',.49],[6.01,'frustrated',.34],[7.13,'recover',.45]],
            shots:[[0,trackSide],[1.24,shot([-.32,2.34,3.63],[-1.65,1.72,0],35)],[1.9,portrait],
                [3.03,shot([2.21,3.12,5.81],[-1.27,2.01,0],41)],[4.27,waterline],
                [5.72,shot([1.14,.94,2.85],[-.51,.12,.13],34),.78]],
            lines:[[1.94,2.82,'That’s not holding.'],[6.03,7.39,'Right. Let’s read that rune again.']],
            sounds:[[1.27,'creak'],[2.7,'creak'],[3.62,'crack'],[4.45,'splash']]
        }
    };

    function create({scene,camera,actor,boards,floorAt,assets,caption,sound,render,quality,reduced}){
        const director=new Director(camera),root=actor.body,deck=1.48,water=-.335;
        let lastCue=-1,shown='',lastTime=0,state='choice',talkUntil=0,idleTime=0;
        const scratch=new THREE.Object3D();
        // One instanced draw call for the droplets. All effects are owned by the set.
        const dropGeometry=new THREE.BoxGeometry(1,1,1);
        const dropMaterial=new THREE.MeshBasicMaterial({color:0xace7e1});
        const drops=new THREE.InstancedMesh(dropGeometry,dropMaterial,32);
        drops.name='River splash';drops.frustumCulled=false;drops.visible=false;scene.add(drops);
        const ringMaterial=new THREE.MeshBasicMaterial({color:0xd0f3e8,transparent:true,depthWrite:false,side:THREE.DoubleSide});
        const ringGeometry=new THREE.RingGeometry(.91,1,16);
        const ring=new THREE.Mesh(ringGeometry,ringMaterial);
        ring.rotation.x=-Math.PI/2;ring.position.set(-.67,water+.025,.12);ring.visible=false;scene.add(ring);
        assets.push(dropGeometry,dropMaterial,ringGeometry,ringMaterial,{dispose:()=>drops.dispose()});
        const directions=Array.from({length:32},(_,i)=>{
            const angle=i*2.39996,energy=((i*17)%31)/31;
            return [Math.cos(angle)*(.65+energy*1.55),2.1+energy*2.8,Math.sin(angle)*(.65+energy*1.55)];
        });
        function splash(elapsed){
            const visible=elapsed>=0&&elapsed<1.23;
            drops.visible=visible;ring.visible=visible;
            if(!visible)return;
            const count=quality()==='Low'?14:32;
            drops.count=count;
            for(let i=0;i<count;i++){
                const [vx,vy,vz]=directions[i],t=Math.max(0,elapsed-(i%4)*.021);
                const height=vy*t-5.3*t*t, size=height>0?.052+(i%4)*.015:0;
                scratch.position.set(-.67+vx*t,water+.02+height,.12+vz*t);
                scratch.rotation.set(t*vx,t*2,t*vz);
                scratch.scale.set(size,size*(1.3+Math.abs(vy-10.6*t)*.23),size);
                scratch.updateMatrix();drops.setMatrixAt(i,scratch.matrix);
            }
            drops.instanceMatrix.needsUpdate=true;
            ring.scale.setScalar(.15+2.22*Math.sqrt(elapsed));ringMaterial.opacity=.75*(1-unit(elapsed/1.23));
        }
        function planks(kind,t){
            boards.forEach((p,i)=>{
                const k=i-5,missing=Math.abs(k)<2;
                p.position.set(k*.93,missing?-1.2:1.35,0);
                p.rotation.set(0,0,missing?k*.2:0);
                if(kind==='success'&&missing){
                    const u=unit((t-1.27-(k+1)*.4)/.67),rise=1-(1-u)**3;
                    p.position.y=-1.2+2.55*rise+Math.sin(u*Math.PI)*.24;
                    p.rotation.set((1-u)*.26,0,(1-u)*k*.27);
                }
                if(kind==='failure'&&!missing&&k>=-3&&k<=2){
                    const wobble=unit((t-1.31)/.38)*(1-unit((t-3.6)/.3));
                    const fall=unit((t-3.61-(k===-2?0:.21))/.96);
                    p.rotation.z=wobble*.092*Math.sin(t*23+i)+fall*(k===-2?-1.26:.71);
                    p.position.y+=wobble*.056*Math.cos(t*21+i)-3.12*fall*fall;
                    p.position.z+=fall*(k===-2?.39:-.28);
                }
            });
        }
        function surface(x){
            if(Math.abs(x)<4.8)return deck;
            const nearest=Math.round(x/1.24)*1.24;
            const next=nearest+(x>=nearest?1.24:-1.24);
            const land=THREE.MathUtils.lerp(floorAt(nearest,0),floorAt(next,0),Math.abs(x-nearest)/1.24);
            return THREE.MathUtils.lerp(deck,land,smooth(unit((Math.abs(x)-4.8)/.95)));
        }
        function setCaption(line){if(shown!==line){shown=line;caption(line);}}
        function draw(kind,t,still){
            state=kind;
            const film=films[kind],x=track(film.x,t),line=film.lines.find(([start,end])=>t>=start&&t<end);
            let y=surface(x),z=0,roll=0,pitch=0,impact=0;
            if(kind==='success'){
                const leap=unit((t-6.49)/.51);
                y+=.39*4*leap*(1-leap);
            }else if(kind==='failure'){
                y+=track([[0,0],[3.54,0],[3.91,-.17],[4.45,-2.62,'in'],[4.68,-4.07,'out'],[5.34,-3.55,'out'],[5.68,-3.63],[7.65,-3.64]],t);
                z=track([[0,0],[3.43,0],[4.48,.15]],t);
                roll=track([[0,0],[2.54,0],[2.85,.22],[3.14,-.12],[3.73,.28],[4.50,1.04],[5.46,-.14],[5.94,0]],t);
                pitch=track([[0,0],[3.69,0],[4.54,-.59],[5.6,.02]],t);
                if(t>4.43&&!still)impact=.087*Math.exp(-11*(t-4.43));
            }
            root.position.set(x,y,z);root.rotation.set(pitch,track(film.yaw,t),roll,'YXZ');
            actor.perform({...pose(film.acting,t),time:t,distance:Math.abs(x-film.x[0][1]),
                gait:track(film.gait,t),run:film.run?track(film.run,t):0,
                stride:kind==='success'?1.63:kind==='failure'?1.04:1.34,talk:line&&!still?1:0,quiet:still&&reduced()});
            planks(kind,t);splash(kind==='failure'?t-4.43:-1);
            director.frame(film.shots,t,root.position,impact);
            setCaption(!still&&line?line[2]:'');
            if(!still){
                while(lastCue+1<film.sounds.length&&film.sounds[lastCue+1][0]<=t){
                    const [at,key]=film.sounds[++lastCue];
                    if(t-at<.23)sound(key);
                }
            }
            // Rendering is throttled by World. Only a terminal seek needs an immediate draw.
            lastTime=t;
            if(still)render();
        }
        const player=new Player(draw);
        function play(kind,done){
            lastCue=-1;idleTime=0;talkUntil=0;
            player.play(kind,films[kind].duration,done,reduced());
        }
        function choice(line=''){
            player.still('approach',films.approach.duration);
            state='choice';idleTime=0;talkUntil=line?Math.min(4.2,line.length*.042):0;
            actor.perform({to:'explain',quiet:reduced()});render();
        }
        function idle(dt){
            if(player.done)return;
            idleTime+=dt;
            const speaking=idleTime<talkUntil&&!reduced();
            const held=state==='choice'||state==='approach'?'explain':state==='success'?'pleased':'recover';
            actor.perform({to:held,time:lastTime+idleTime,talk:speaking?1:0,quiet:reduced()});
            if(state==='failure'&&!reduced())root.position.y=deck-3.64+.038*Math.sin(idleTime*2.65);
        }
        return {
            play,choice,idle,
            restore(kind){player.still(kind,films[kind].duration);idleTime=0;},
            skip(){player.finish();},pause(value){player.pause(value);},
            cancel(){player.cancel();setCaption('');},
            reframe(){const kind=state==='choice'?'approach':state;director.frame(films[kind].shots,state==='choice'?films.approach.duration:lastTime,root.position);},
            get running(){return !!player.done;},
            get lighting(){return state==='success'?.14*smooth(unit((lastTime-1.2)/1.7)):0;}
        };
    }
    return {create};
})();
