/* Shared staging for the standard encounters. An authored take samples actor,
   scenery, lens, dialogue and sound from the existing seekable Player clock. */
const EncounterFilms=(()=>{
    const factories=new Map();
    const {track,pose,shot,smooth,unit,Director,Player}=Cinematography;
    const ramp=(t,a,b)=>smooth(unit((t-a)/(b-a)));
    const windowAt=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
    const value=(keys,t,defaultValue=0)=>keys==null?defaultValue:typeof keys==='number'?keys:track(keys,t);
    const following=(eye,aim,fov=39)=>shot(eye,aim,fov,true,true);
    function create(id,ctx){
        const {scene,camera,actor,part,floorAt,assets,caption,sound,render,reduced}=ctx;
        const director=new Director(camera),point=new THREE.Vector3();
        // All scene objects are allocated once per set, never inside a playback cue.
        function group(name,x,y,z,parent=scene){const o=new THREE.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o;}
        function mesh(name,geo,mat,x,y,z,parent=scene){
            const o=new THREE.Mesh(geo,mat);o.name=name;o.position.set(x,y,z);parent.add(o);assets.push(geo,mat);return o;
        }
        function lamp(name,x,y,z,color,w=.18,h=w,d=w,parent=scene){
            return mesh(name,new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color,toneMapped:false}),x,y,z,parent);
        }
        function plaque(label,x,y,z,w,h,parent=scene){
            const canvas=document.createElement('canvas');canvas.width=192;canvas.height=80;
            const g=canvas.getContext('2d');
            g.fillStyle='#493d34';g.fillRect(0,0,192,80);
            g.fillStyle='#ffde96';g.font='bold 62px monospace';g.textAlign='center';g.textBaseline='middle';
            g.fillText(label,96,42,177);
            const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
            map.magFilter=THREE.NearestFilter;assets.push(map);
            return mesh('Inscription: '+label,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}),x,y,z,parent);
        }
        function wheel(name,x,y,z,r,key='plank',parent=scene){
            const o=part(parent,x,y,z,b=>{
                b.add(0,0,0,r*1.42,r*1.42,.21,key);b.add(0,0,.14,r*.5,r*.5,.16,'dark');
                for(const sign of [-1,1]){
                    b.add(sign*r*.84,0,0,r*.36,r*.48,.26,key);
                    b.add(0,sign*r*.84,0,r*.48,r*.36,.26,key);
                }
            });o.name=name;return o;
        }
        function hand(target,weight=1,index=1){target.getWorldPosition(point);actor.reach(point,weight,index);}
        const stage=factories.get(id).factory({...ctx,group,mesh,lamp,plaque,wheel,hand});
        let phase=0,answer=-1,take,kind='approach',at=0,ambient=0,talkFor=0,cue=-1,subtitle='';
        const location={x:0,z:0,distance:0,gait:0,heading:0};
        function pathAt(path,t){
            let total=0;
            Object.assign(location,{x:path[0][1],z:path[0][2],distance:0,gait:0,heading:0});
            for(let i=1;i<path.length;i++){
                const [a,x,z]=path[i-1],[b,nx,nz,style]=path[i];
                const dx=nx-x,dz=nz-z,length=Math.hypot(dx,dz);
                const u=unit((t-a)/(b-a)),v=style==='cut'?Number(t>=b):style==='linear'?u:smooth(u);
                location.x=x+dx*v;location.z=z+dz*v;
                if(length>.001&&style!=='cut')location.heading=Math.atan2(dx,dz);
                location.distance=total+(style==='cut'?0:length*v);
                location.gait=length>.001&&style!=='cut'?Math.min(1,u*9,(1-u)*9):0;
                if(t<b)return location;
                total=location.distance;
            }
            return location;
        }
        function text(speaker,line){
            const key=speaker+line;if(key===subtitle)return;
            subtitle=key;caption(line,speaker);
        }
        function draw(k,t,still=false,idle=false){
            at=t;const path=pathAt(take.path,t),root=actor.body;
            const surface=take.ground||floorAt;
            root.position.set(path.x,surface(path.x,path.z)+value(take.lift,t),path.z);
            root.rotation.set(value(take.pitch,t),value(take.yaw,t,path.heading),value(take.roll,t),'YXZ');
            root.scale.setScalar(1.12*value(take.scale,t,1));root.visible=true;
            const line=take.lines?.find(([a,b])=>t>=a&&t<b);
            actor.perform({...pose(take.acting,t),time:t+(idle?ambient:0),distance:path.distance,gait:path.gait,
                run:value(take.run,t),stride:take.stride||1.4,quiet:reduced(),talk:(!still&&line?.[2]==='IVO')||(idle&&ambient<talkFor)?1:0});
            take.stage(t,still,ambient);
            director.frame(take.shots,t,root.position,still?0:value(take.impact,t));
            text(line&&!still?line[2]:'',line&&!still?line[3]:'');
            if(!still && take.sounds){
                while(cue+1<take.sounds.length && take.sounds[cue+1][0]<=t){
                    const [time,key]=take.sounds[++cue];if(t-time<.38)sound(key);
                }
            }
            if(still&&!idle)render();
        }
        const player=new Player(draw);
        function select(k){kind=k;ambient=0;talkFor=0;cue=-1;take=stage(k,phase,answer);}
        select('approach');
        return {
            setPhase(n,selected=-1){phase=n;answer=selected;},
            play(k,done){select(k);player.play(k,take.duration,done,reduced());},
            restore(k){select(k);player.still(k,take.duration);},
            choice(line=''){select('approach');player.still(kind,take.duration);talkFor=Math.min(3.3,line.length*.035);},
            idle(dt){if(!player.done){ambient+=dt;draw(kind,at,true,true);}},
            reframe(){director.frame(take.shots,at,actor.body.position);},
            pause(v){player.pause(v);},skip(){player.finish();},cancel(){player.cancel();text('','');},
            get running(){return !!player.done;},get lighting(){return value(take.light,at);}
        };
    }
    function register(id,name,factory){factories.set(id,{name,factory});}
    function poster(id,kind,phase=0,answer=-1){
        if(id===1)return 'assets/scenes/bridge-'+kind+'.jpg';
        return 'assets/scenes/'+factories.get(id).name+'-'+phase+'-'+kind+
            (id===4&&kind==='failure'&&answer===2?'-alt':'')+'.jpg';
    }
    return {register,create,has:id=>id===1||factories.has(id),poster,ramp,windowAt,following};
})();
