/* Seekable direction: no shot depends on how many frames were rendered before it. */
const Cinematography = (() => {
    const unit = n => Math.max(0, Math.min(1, n));
    const smooth = u => u*u*(3-2*u);
    const ease = {linear:u=>u, smooth, in:u=>u*u, out:u=>1-(1-u)**2};
    function track(keys,t) {
        let previous=keys[0];
        for(let i=1;i<keys.length;i++){
            const next=keys[i];
            if(t<=next[0]){
                const u=unit((t-previous[0])/(next[0]-previous[0]));
                return THREE.MathUtils.lerp(previous[1],next[1],(ease[next[2]]||smooth)(u));
            }
            previous=next;
        }
        return previous[1];
    }
    function cueIndex(cues,t) {
        let index=0;
        while(index+1<cues.length && cues[index+1][0]<=t) index++;
        return index;
    }
    function pose(cues,t) {
        const i=cueIndex(cues,t), [at,to,blend=.26]=cues[i];
        return {from:cues[Math.max(0,i-1)][1],to,mix:blend?smooth(unit((t-at)/blend)):1};
    }
    // eye/aim offsets can each independently follow the actor. A zero blend is an edit.
    const shot=(eye,aim,fov=39,travel=false,followFocus=false)=>({eye,aim,fov,travel,followFocus});
    class Director {
        constructor(camera){
            this.camera=camera;
            this.eye=new THREE.Vector3(); this.aim=new THREE.Vector3();
            this.previousEye=new THREE.Vector3(); this.previousAim=new THREE.Vector3();
        }
        place(setup,root,eye,aim) {
            eye.fromArray(setup.eye);aim.fromArray(setup.aim);
            if(setup.travel) eye.add(root);
            if(setup.followFocus) aim.add(root);
            // Preserve the two banks and the actor on narrow screens.
            const widen=Math.min(1.86,Math.max(1,1.28/this.camera.aspect));
            if(widen>1) eye.sub(aim).multiplyScalar(widen).add(aim);
        }
        frame(cues,time,root,impact=0) {
            const i=cueIndex(cues,time),[at,setup,blend=0]=cues[i];
            this.place(setup,root,this.eye,this.aim);
            let fov=setup.fov;
            if(i && blend>0 && time<at+blend){
                const prior=cues[i-1][1],u=smooth(unit((time-at)/blend));
                this.place(prior,root,this.previousEye,this.previousAim);
                this.eye.lerp(this.previousEye,1-u);this.aim.lerp(this.previousAim,1-u);
                fov=THREE.MathUtils.lerp(prior.fov,fov,u);
            }
            if(impact){
                this.eye.x+=impact*Math.sin(time*69);
                this.eye.y+=impact*.63*Math.cos(time*87);
            }
            this.camera.position.copy(this.eye);
            this.camera.lookAt(this.aim);
            if(Math.abs(this.camera.fov-fov)>.001){
                this.camera.fov=fov;this.camera.updateProjectionMatrix();
            }
        }
    }
    // One master tween; skip, restore, and normal completion share an exact end pose.
    class Player {
        constructor(draw) {this.draw=draw;this.handle=null;this.done=null;this.kind=null;this.time=0;}
        play(kind,duration,done,reduced=false) {
            this.cancel();this.kind=kind;this.duration=duration;this.time=0;this.done=done;
            if(reduced){this.finish();return;}
            this.draw(kind,0,false);
            this.handle=gsap.to(this,{time:duration,duration,ease:'none',
                onUpdate:()=>this.draw(kind,this.time,false),onComplete:()=>this.finish()});
        }
        finish() {
            if(!this.done) return;
            const done=this.done;
            this.cancel();this.time=this.duration;
            this.draw(this.kind,this.time,true);done();
        }
        still(kind,duration) {
            this.cancel();this.kind=kind;this.time=duration;this.duration=duration;
            this.draw(kind,duration,true);
        }
        pause(paused) {this.handle?.paused(paused);}
        cancel() {this.handle?.kill();this.handle=null;this.done=null;}
    }
    return {unit,smooth,track,pose,shot,Director,Player};
})();
