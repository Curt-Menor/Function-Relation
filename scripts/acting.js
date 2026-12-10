/* Ivo's root is the ground contact, not the pelvis. The original body/head/limbs
   handles remain usable by the other six encounters. Distances are world units. */
const VoxelActor = (() => {
    const neutral = {
        crouch: 0, lean: 0, roll: 0, twist: 0, pitch: 0, glance: 0, tilt: 0,
        armL: -.05, armR: .05, spreadL: .06, spreadR: .06,
        elbowL: -.14, elbowR: -.17, wrist: 0, brow: 0, worry: 0,
        eye: 1, mouth: .04, smile: 0, gaze: 0, gazeY: 0, tuck: 0
    };
    // Poses are targets, not clips: the same gesture can be blended into a walk or a line.
    const poses = {
        idle: {}, walk: {lean:.06}, run: {lean:.18, elbowL:-.82, elbowR:-.86},
        examine: {crouch:.28, lean:.39, pitch:.38, glance:-.14, armR:-.88, elbowR:-.43, armL:.12, elbowL:-.54, worry:-.036, gazeY:-.023},
        point: {twist:-.14, pitch:-.05, armR:-1.24, elbowR:-.21, spreadR:.18, armL:.12, brow:.031, gaze:.024},
        explain: {tilt:-.08, glance:-.23, armL:-.34, elbowL:-.83, armR:-.12, elbowR:-.64, wrist:.22, brow:.026},
        pleased: {pitch:-.1, tilt:.09, smile:.07, eye:.87, armR:-.4, elbowR:-1.07, brow:.033},
        cautious: {crouch:.13, pitch:.21, lean:.14, armL:-.19, armR:-.32, spreadL:.43, spreadR:.36, brow:.028, worry:.047, gazeY:-.017},
        surprise: {crouch:.12, lean:-.16, pitch:.14, brow:.084, eye:1.34, mouth:.115, armL:-.58, armR:-.68, elbowL:-.61, elbowR:-.64},
        fear: {crouch:.22, lean:-.19, roll:-.13, tilt:.16, pitch:.14, worry:.085, brow:.041, eye:1.3, mouth:.105, spreadL:1.12, spreadR:.93, elbowR:-.6},
        stumble: {crouch:.22, lean:.23, roll:.34, twist:-.27, tilt:-.18, spreadL:1.55, spreadR:1.14, armR:-.73, elbowL:-.5, worry:.08, mouth:.11, tuck:.19},
        fall: {lean:-.12, roll:-.23, pitch:-.16, armL:-1.45, armR:-1.73, spreadL:.8, spreadR:1, elbowR:-.42, tuck:.28, eye:1.25, worry:.075, mouth:.13},
        knockback: {crouch:.26, lean:-.26, roll:.16, pitch:-.2, eye:.18, mouth:.08, elbowR:-1.09, armL:-.76, tuck:.13},
        recover: {crouch:.08, pitch:.13, roll:-.04, armL:-.73, armR:-.52, elbowL:-.67, spreadL:.55, spreadR:.6},
        frustrated: {pitch:.08, tilt:-.11, roll:.08, brow:-.025, worry:-.09, eye:.79, mouth:.033, smile:-.04, armR:-.7, elbowR:-1.53, wrist:.24},
        jump: {lean:.16, pitch:-.12, tuck:.28, armL:-1.11, armR:-.86, elbowL:-.63, elbowR:-.52},
        land: {crouch:.32, lean:.32, pitch:.11, armL:-.62, armR:-.74, spreadL:.3, spreadR:.28, eye:.75},
        celebrate: {lean:-.05, tilt:.09, pitch:-.1, armR:-2.68, elbowR:-.37, spreadR:.31, armL:-.67, elbowL:-1.08, smile:.095, brow:.04, eye:.86}
    };
    for (const name of Object.keys(poses)) poses[name] = {...neutral, ...poses[name]};
    const channels = Object.keys(neutral);
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    const TAU = Math.PI * 2;

    function create(scene, part, x, y, z) {
        function joint(parent, name, px=0, py=0, pz=0) {
            const group = new THREE.Group();
            group.name = name; group.position.set(px,py,pz); parent.add(group); return group;
        }
        const body = joint(scene,'Ivo',x,y,z);
        body.scale.setScalar(1.12);
        const pelvis = joint(body,'pelvis',0,.94,0);
        const chest = joint(pelvis,'spine');
        const skin='#dba981', hair='#49332c', coat='#3d8079', scarf='#d9923f', boot='#534334';
        part(chest,0,.35,0,b=>{
            b.add(0,0,0,.73,.76,.44,'pixel',coat);
            b.add(0,-.28,0,.76,.13,.46,'pixel',boot);
            b.add(-.10,-.28,.24,.14,.105,.035,'pixel','#d6b475');
            b.add(0,.29,0,.78,.19,.51,'pixel',scarf);
            b.add(.17,.085,.245,.17,.37,.065,'pixel',scarf);
            b.add(-.23,-.01,.23,.093,.47,.035,'pixel','#70553e');
            b.add(0,-.02,-.32,.54,.57,.24,'log','#ab9072');
            b.add(0,.17,-.45,.57,.17,.06,'pixel','#b38b58');
        });
        const head=joint(chest,'neck',0,1.05,0);
        part(head,0,0,0,b=>{
            b.add(0,0,0,.69,.67,.62,'pixel',skin);
            b.add(0,.298,-.012,.73,.18,.66,'pixel',hair);
            b.add(-.245,.18,.295,.21,.19,.077,'pixel',hair);
            b.add(.18,.237,.30,.25,.1,.063,'pixel',hair);
            b.add(0,.008,-.295,.71,.48,.10,'pixel',hair);
            for(const side of [-1,1]){
                b.add(side*.34,.102,-.07,.045,.27,.39,'pixel',hair);
                b.add(side*.354,-.015,.015,.06,.125,.11,'pixel',skin);
            }
            b.add(0,-.065,.325,.097,.088,.077,'pixel','#ca926d');
        });
        const eyes=[], brows=[], pupils=[], lips=[], arms=[], legs=[], limbs=[];
        const mouth=part(head,0,-.169,.322,b=>b.add(0,0,0,.14,1,.026,'pixel','#724e42'));
        mouth.name='mouth';
        for(const s of [-1,1]){
            const eye=part(head,s*.175,.021,.32,b=>b.add(0,0,0,.172,.089,.025,'pixel','#f4e3c9'));
            const pupil=part(eye,-.006,0,.023,b=>{
                b.add(0,0,0,.076,.087,.022,'pixel','#374b46');
                b.add(-.015,.022,.014,.022,.024,.009,'pixel','#fbf0ce');
            });
            const brow=part(head,s*.18,.116,.333,b=>b.add(0,0,0,.18,.033,.027,'pixel',hair));
            const lip=part(head,s*.083,-.17,.325,b=>b.add(0,0,0,.042,.031,.023,'pixel','#885d49'));
            eyes.push(eye);pupils.push(pupil);brows.push(brow);lips.push(lip);
            const hip=part(pelvis,s*.195,0,0,b=>b.add(0,-.208,0,.335,.44,.34,'pixel','#465969'));
            const knee=part(hip,0,-.44,0,b=>b.add(0,-.215,0,.32,.43,.33,'pixel','#3a4b55'));
            const ankle=part(knee,0,-.43,0,b=>{
                b.add(0,-.006,.034,.35,.234,.42,'pixel',boot);
                b.add(0,-.113,.056,.366,.054,.47,'pixel','#45382e');
                b.add(0,.085,.046,.36,.065,.41,'pixel','#826344');
            });
            const shoulder=part(chest,s*.49,.66,0,b=>{
                b.add(0,-.14,0,.281,.36,.35,'pixel',coat);
                b.add(0,-.3,0,.25,.075,.31,'pixel','#608e7d');
            });
            const elbow=part(shoulder,0,-.33,0,b=>b.add(0,-.126,0,.236,.28,.272,'pixel',skin));
            const hand=part(elbow,0,-.263,.007,b=>{
                b.add(0,.014,0,.25,.083,.28,'pixel',boot);
                b.add(0,-.079,.008,.246,.142,.28,'pixel',skin);
            });
            const sideName=s<0?'left':'right';
            for(const [node,name] of [[eye,'eye'],[brow,'brow'],[hip,'thigh'],[knee,'shin'],[ankle,'boot'],[shoulder,'upper-arm'],[elbow,'forearm'],[hand,'hand']])
                node.name=sideName+'-'+name;
            legs.push({hip,knee,ankle});arms.push({shoulder,elbow,hand});limbs.push(hip,shoulder);
        }
        const pose={...neutral};

        function perform({from='idle',to=from,mix=1,time=0,distance=0,gait=0,run=0,stride=1.34,talk=0,quiet=false}={}) {
            for(const key of channels) pose[key]=THREE.MathUtils.lerp(poses[from][key],poses[to][key],mix);
            const clock=quiet?0:time, breath=Math.sin(clock*2.7);
            const cycle=distance/(stride*body.scale.x);
            const stance=.56-run*.13, sway=Math.sin(TAU*cycle)*gait;
            const bob=(1-Math.cos(TAU*cycle*2))*.028*gait;
            pelvis.position.set(sway*.043,.94-pose.crouch+bob+breath*.009,0);
            // Plan both ankles before solving either leg. A long stride lowers
            // the pelvis slightly rather than stretching the planted foot off its mark.
            for (let i=0;i<2;i++) {
                const leg=legs[i],phase=(cycle+i*.5+.25)%1;
                let reach=stride*(.25-phase),lift=0,toe=0;
                if (phase>stance) {
                    const u=(phase-stance)/(1-stance);
                    reach+=stride*u*u*(3-2*u);
                    lift=Math.sin(Math.PI*u)**2*(.205+run*.115);
                    toe=Math.sin(TAU*u)*.22;
                }
                leg.phase=phase;
                leg.forward=reach*gait+pose.tuck*(i?.32:-.18);
                leg.height=.14+lift*gait+pose.tuck*(i?1:.65);
                leg.toe=toe*gait;
                const extension=Math.sqrt(Math.max(.02,.866**2-leg.forward**2-pelvis.position.x**2));
                pelvis.position.y=Math.min(pelvis.position.y,leg.height+extension);
            }
            chest.rotation.set(pose.lean+breath*.012,pose.twist+sway*.088,pose.roll+sway*.027);
            head.rotation.set(pose.pitch-breath*.012+talk*Math.sin(clock*7.3)*.041,
                pose.glance+Math.sin(clock*.78)*.035,pose.tilt-sway*.028);
            const blinkTime=(clock+1.12)%3.83;
            const blink=quiet?1:1-.96*Math.max(0,1-Math.abs(blinkTime-.11)/.103);
            const syllable=talk*(.3+.7*Math.abs(Math.sin(clock*12.7)*Math.cos(clock*4.1)));
            mouth.scale.set(1+pose.smile*3-syllable*.14,pose.mouth+syllable*.1,1);
            for(let i=0;i<2;i++){
                const s=i?1:-1, side=i?'R':'L',leg=legs[i];
                eyes[i].scale.y=blink*pose.eye;
                pupils[i].position.set(pose.gaze-.006,pose.gazeY,.023);
                brows[i].position.y=.116+pose.brow+talk*Math.sin(clock*5.4+i*.6)*.009;
                brows[i].rotation.z=-s*pose.worry*4;
                lips[i].position.y=-.17+pose.smile*.45;
                lips[i].rotation.z=s*pose.smile*3;
                // Stance subtracts exactly the root's travel. The planted boot stays
                // still in world space; its partner swings forward on a lifted arc.
                const dz=leg.forward, vertical=pelvis.position.y-leg.height;
                const lateral=-pelvis.position.x,dy=Math.hypot(vertical,lateral);
                const hipRoll=Math.atan2(lateral,vertical);
                const length=clamp(Math.hypot(dy,dz),.03,.8699);
                const hipAngle=-Math.atan2(dz,dy)-Math.acos(clamp((.44**2+length**2-.43**2)/(.88*length),-1,1));
                const kneeAngle=Math.PI-Math.acos(clamp((.44**2+.43**2-length**2)/(.88*.43),-1,1));
                leg.hip.rotation.set(hipAngle,0,hipRoll,'ZXY');
                leg.knee.rotation.x=kneeAngle;
                leg.ankle.rotation.set(-hipAngle-kneeAngle+leg.toe,0,-hipRoll);
                const arm=arms[i], swing=Math.cos(TAU*(leg.phase-.02))*gait*(.47+.28*run);
                arm.shoulder.rotation.set(pose['arm'+side]+swing+breath*.021,0,s*(pose['spread'+side]+talk*.045*Math.sin(clock*5)));
                arm.elbow.rotation.x=pose['elbow'+side]-Math.max(0,-swing)*.34;
                arm.hand.rotation.z=s*(pose.wrist+talk*.1*Math.sin(clock*5.7));
            }
        }
        // Aim two rigid links at a world-space handle without stretching the arm.
        const down=new THREE.Vector3(0,-1,0), local=new THREE.Vector3(), direction=new THREE.Vector3();
        const bend=new THREE.Vector3(), upper=new THREE.Vector3(), lower=new THREE.Vector3();
        const qUpper=new THREE.Quaternion(),qLower=new THREE.Quaternion(),inverseUpper=new THREE.Quaternion();
        function reach(point,weight=1,index=1) {
            if(weight<=0)return;
            const {shoulder,elbow}=arms[index];
            shoulder.parent.worldToLocal(local.copy(point)).sub(shoulder.position);
            const d=clamp(local.length(),.05,.681),a=.33,b=.352;
            direction.copy(local).normalize();
            bend.set(index?.85:-.85,-.38,-.5);
            bend.addScaledVector(direction,-bend.dot(direction)).normalize();
            const along=(a*a+d*d-b*b)/(2*d);
            upper.copy(direction).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
            lower.copy(direction).multiplyScalar(d).sub(upper).normalize();upper.normalize();
            qUpper.setFromUnitVectors(down,upper);
            qLower.setFromUnitVectors(down,lower).premultiply(inverseUpper.copy(qUpper).invert());
            shoulder.quaternion.slerp(qUpper,weight);elbow.quaternion.slerp(qLower,weight);
        }
        const grip=new THREE.Vector3();
        function palm(index=1){return arms[index].hand.localToWorld(grip.set(0,-.09,0));}
        perform({quiet:true});
        return {body,head,limbs,origin:body.position.clone(),perform,reach,palm};
    }
    return {create};
})();
