/* Original synthesized score and sound effects. No audio request or autoplay on load. */
const Sound = (() => {
    let ctx, master, music, sfx, ambient, beat = 0, interval, section = 'home', prefs = {};
    function apply(p) {
        prefs = p;
        if (!ctx)
            return;
        master.gain.setTargetAtTime(p.mute ? 0 : p.master / 100, ctx.currentTime, .035);
        music.gain.value = p.music / 100 * .24;
        sfx.gain.value = p.sfx / 100 * .38;
    }
    function start() {
        if (!ctx) {
            try {
                ctx = new (window.AudioContext || window.webkitAudioContext)();
                master = ctx.createGain();
                music = ctx.createGain();
                sfx = ctx.createGain();
                music.connect(master);
                sfx.connect(master);
                master.connect(ctx.destination);
                const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
                let prior = 0;
                for (let i = 0; i < d.length; i++) {
                    prior = (prior + .025 * (Math.random() * 2 - 1)) / 1.025;
                    d[i] = prior * .32;
                }
                ambient = ctx.createBufferSource();
                ambient.buffer = buf;
                ambient.loop = true;
                ambient.connect(music);
                ambient.start();
                apply(prefs);
                interval = setInterval(pulse, 630);
            }
            catch (e) {
                return;
            }
        }
        if (ctx.state === 'suspended')
            ctx.resume().catch(() => {
            });
    }
    function tone(freq, duration, delay = 0, wave = 'sine', gain = .22, bus = sfx) {
        if (!ctx || prefs.mute || document.hidden)
            return;
        let at = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = wave;
        o.frequency.value = freq;
        o.connect(g);
        g.connect(bus);
        g.gain.setValueAtTime(.001, at);
        g.gain.exponentialRampToValueAtTime(gain, at + .025);
        g.gain.exponentialRampToValueAtTime(.001, at + duration);
        o.start(at);
        o.stop(at + duration + .02);
        o.onended = () => {
            o.disconnect();
            g.disconnect();
        };
    }
    function pulse() {
        if (!ctx || section === 'lesson' || prefs.mute || document.hidden)
            return;
        const boss = section === 'boss', line = boss ? [110, 130.81, 110, 146.83, 110, 164.81, 123.47, 146.83] : [196, 246.94, 293.66, 369.99, 329.63, 293.66, 246.94, 220];
        let i = beat++ % 8;
        if (boss || i % 2 === 0)
            tone(line[i], boss ? .34 : 1.8, 0, boss ? 'triangle' : 'sine', .15, music);
        if (!i)
            tone(line[0] / 2, 2.6, 0, 'sine', .19, music);
    }
    const notes = { click: [390], hover: [510], success: [330, 415, 494, 659], failure: [233, 174, 110], damage: [147, 82], portal: [294, 440, 587, 880], victory: [262, 330, 392, 523, 659, 784] };
    function play(name) {
        if (['step','settle','creak','crack','splash'].includes(name)) {
            bridgeSound(name);return;
        }
        (notes[name] || []).forEach((f, i) => tone(f, name === 'hover' ? .055 : name === 'click' ? .09 : .32, i * .105, name === 'damage' ? 'sawtooth' : 'triangle', name === 'hover' ? .045 : .19));
    }
    function bridgeSound(name) {
        if (!ctx || prefs.mute || document.hidden) return;
        if (name==='settle') {tone(177,.14,0,'triangle',.26);tone(528,.24,.035,'sine',.16);return;}
        if (name==='step') {tone(85,.085,0,'triangle',.12);return;}
        if (name==='creak') {tone(119,.21,0,'sawtooth',.055);tone(143,.16,.1,'triangle',.09);return;}
        const duration=name==='splash'?.55:.16;
        const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate);
        const samples=noise.getChannelData(0);
        for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
        const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
        source.buffer=noise;filter.type='lowpass';
        filter.frequency.setValueAtTime(name==='splash'?4400:1800,ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(310,ctx.currentTime+duration);
        gain.gain.setValueAtTime(.28,ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(.002,ctx.currentTime+duration);
        source.connect(filter);filter.connect(gain);gain.connect(sfx);
        source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
        source.start();
    }
    function setSection(v) {
        section = v;
        beat = 0;
    }
    return { apply, start, play, setSection };
})();
