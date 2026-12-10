/* Seeded voxel sets. Static terrain is batched into camera-cullable chunks. */
const World = (() => {
    const T = THREE, cell = 1.24;
    let renderer, scene, camera, liveHost, sky, mode, settings = {};
    let hero, props, clouds, motes, portalMat, sun, baseCamera, focus, seed, tick = 0, frame, lastTime = 0;
    let locked = false, paused = false, fallback = false, quality = 'High', tween, shot, observer, homeOffset = 0;
    let pendingConsequence = null;
    let sceneFilm = null, filmPhase = 0, selectedRoute = -1, filmView = 'approach', daylight = 1;
    const pointer = { x: 0, y: 0 }, activeSets = [];
    const tones = {
        grass: ['#66873f', '#7e9a49', '#64813b', '#94aa52'], dirt: ['#785634', '#8d6339', '#65462f', '#9e7447'],
        rock: ['#797974', '#92928a', '#646866', '#aba79a'], dark: ['#42444b', '#5c5861', '#34373d', '#6b6674'],
        brick: ['#8e8e7a', '#aaa78e', '#7a806f', '#b5ad96'], log: ['#695036', '#82613a', '#51402b', '#93724d'],
        leaf: ['#456a36', '#537b3e', '#3f6135', '#6b8844'], pine: ['#285749', '#39674c', '#284b40', '#50734a'],
        plank: ['#a07845', '#c19857', '#8c663d', '#b58a53'], water: ['#468f91', '#61a29d', '#569a9a', '#7bb6aa'],
        sand: ['#bfaa75', '#d0bb88', '#b49c6c', '#c7b27e'], moss: ['#626f50', '#819062', '#545e47', '#929374'],
        pixel: ['#ffffff', '#f4f2ee', '#e6e7e2', '#faf9f6'], roof: ['#9a542e', '#b86d3c', '#81412d', '#c07b41']
    };
    const tileNames = Object.keys(tones), atlas = document.createElement('canvas');
    atlas.width = 256;
    atlas.height = 16;
    const ac = atlas.getContext('2d');
    let aseed = 721;
    const arand = () => ((aseed = Math.imul(1664525, aseed) + 1013904223 | 0) >>> 0) / 4294967296;
    tileNames.forEach((key, i) => {
        const p = tones[key], sx = i * 16;
        ac.fillStyle = p[0];
        ac.fillRect(sx, 0, 16, 16);
        for (let j = 0; j < 100; j++) {
            ac.fillStyle = p[1 + Math.floor(arand() * 3)];
            const x = arand() * 16 | 0, y = arand() * 16 | 0;
            ac.fillRect(sx + x, y, Math.min(16 - x, 1 + (arand() * 3 | 0)), Math.min(16 - y, key === 'log' ? 4 : 1 + (arand() * 2 | 0)));
        }
        if (['brick', 'dark', 'plank', 'roof'].includes(key)) {
            ac.fillStyle = 'rgba(23,23,24,.25)';
            ac.fillRect(sx, 15, 16, 1);
            ac.fillRect(sx, 7, 16, 1);
            ac.fillRect(sx + 3, 0, 1, 7);
            ac.fillRect(sx + 11, 8, 1, 7);
        }
    });
    const texture = new T.CanvasTexture(atlas);
    texture.magFilter = T.NearestFilter;
    texture.minFilter = T.NearestMipmapLinearFilter;
    texture.colorSpace = T.SRGBColorSpace;
    const solid = new T.MeshLambertMaterial({ map: texture, vertexColors: true });
    // Foliage and water stay in the terrain batch. Wind and current need no
    // per-tree tweens, extra meshes, or per-frame geometry uploads.
    const terrainMaterial = solid.clone();
    const weatherTime = { value: 0 };
    terrainMaterial.onBeforeCompile = shader => {
        shader.uniforms.weatherTime = weatherTime;
        shader.vertexShader = 'uniform float weatherTime; attribute float motionKind; varying float vMotion; varying vec2 vGround;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
            #include <begin_vertex>
            vMotion = motionKind;
            vGround = position.xz;
            float breeze = sin(weatherTime*1.06 + position.z*.32 + position.x*.21);
            if(motionKind > .5 && motionKind < 1.5){
                transformed.x += breeze * (.023 + .008*clamp(position.y,0.,10.));
                transformed.z += .027*sin(weatherTime*.82 + position.x*.35);
            }
            if(motionKind > 2.5){
                transformed.z += .28*sin(weatherTime*.86 + position.x*.69);
                transformed.x += .07*breeze;
            }`);
        shader.fragmentShader = 'uniform float weatherTime; varying float vMotion; varying vec2 vGround;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
            #include <color_fragment>
            if(vMotion > 1.5 && vMotion < 2.5){
                vec2 p = floor(vGround*7.)/7.;
                float current = sin(p.y*4.2-weatherTime*1.8+sin(p.x*2.6+p.y*.5));
                float glint = smoothstep(.78,.99,current)*(.5+.5*sin(p.x*2.1+p.y*.8));
                diffuseColor.rgb += glint*vec3(.052,.085,.078);
            }`);
    };
    const box = new T.BoxGeometry(1, 1, 1), pos = box.attributes.position, norm = box.attributes.normal, uv = box.attributes.uv;
    function rand() {
        seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
        return (seed >>> 0) / 4294967296;
    }
    function pick(list) {
        return list[rand() * list.length | 0];
    }
    class Batch {
        constructor(environment = false) {
            this.motion = environment ? [] : null;
            this.p = [];
            this.n = [];
            this.u = [];
            this.c = [];
            this.i = [];
        }
        add(x, y, z, w, h, d, key = 'pixel', tint = '#ffffff', top = null, motion = 0, faces = 63) {
            const k = tileNames.indexOf(key), color = new T.Color(tint);
            for (let face=0;face<6;face++) {
                if (!(faces & (1<<face))) continue;
                const first=face*4,start=this.p.length/3;
                for (let i = first; i < first+4; i++) {
                if (this.motion) this.motion.push(key==='leaf'||key==='pine'?1:key==='water'?2:motion);
                this.p.push(x + pos.getX(i) * w, y + pos.getY(i) * h, z + pos.getZ(i) * d);
                this.n.push(norm.getX(i), norm.getY(i), norm.getZ(i));
                const tile = top && norm.getY(i) > 0 ? tileNames.indexOf(top) : k;
                this.u.push((tile + (0.025 + uv.getX(i) * .95)) / 16, .025 + uv.getY(i) * .95);
                this.c.push(color.r, color.g, color.b);
                }
                for (let i=face*6;i<face*6+6;i++) this.i.push(start+box.index.array[i]-first);
            }
        }
        finish(parent) {
            if (!this.i.length)
                return;
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
            g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
            g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
            g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
            g.setIndex(this.i);
            if (this.motion) g.setAttribute('motionKind', new T.Float32BufferAttribute(this.motion,1));
            const m = new T.Mesh(g, this.motion ? terrainMaterial : solid);
            m.castShadow = true;
            m.receiveShadow = true;
            parent.add(m);
            activeSets.push(g);
            return m;
        }
    }
    // Close-ups need only a fraction of the valley. Keep the static set batched,
    // but let Three cull distant groups rather than sending every cube for every shot.
    class TerrainChunks {
        constructor() {this.chunks=new Map();}
        add(x,y,z,...rest) {
            const key=Math.floor(x/16)+','+Math.floor(z/16);
            if (!this.chunks.has(key)) this.chunks.set(key,new Batch(true));
            this.chunks.get(key).add(x,y,z,...rest);
        }
        finish(parent) {this.chunks.forEach(batch=>batch.finish(parent));}
    }
    function part(parent, x, y, z, fn) {
        const g = new T.Group();
        g.position.set(x, y, z);
        parent.add(g);
        const b = new Batch();
        fn(b);
        b.finish(g);
        return g;
    }
    function cube(parent, x, y, z, w, h, d, key, tint) {
        return part(parent, x, y, z, b => b.add(0, 0, 0, w, h, d, key, tint));
    }
    function river(z) {
        const bank = mode === 2 || mode === 5 ? -10 : mode === 0 || mode === 7 ? -4 : 0;
        return bank + Math.sin(z * .105) * 2.9 + z * .075;
    }
    function ground(x, z) {
        let bank = Math.abs(x - river(z)), hills = 1.35 + .52 * Math.sin(x * .26) + .5 * Math.cos(z * .29) + .38 * Math.sin(x * .49 + z * .31);
        if (mode === 2 || mode === 5)
            hills = .7 + Math.max(0, Math.abs(x) - 8) * .2;
        if (mode === 3 || mode === 6 || mode === 8)
            return .45 * Math.floor((1 + Math.max(0, Math.abs(x) - 7) * .18 + Math.max(0, -z - 6) * .21) / .45);
        if (mode === 4 || mode === 0 || mode === 7)
            hills += 1.6 * Math.exp(-((x - 3.2) ** 2 + (z + 2.5) ** 2) / 70);
        return Math.floor(Math.min(hills, (bank - 2.1) * .82) * 2) / 2;
    }
    const floorAt = (x, z) => Math.max(.0, ground(Math.round(x / cell) * cell, Math.round(z / cell) * cell));
    function tree(b, x, y, z, h, pine = true) {
        const t = pick(['#f3eed8', '#dfeddb', '#e1dbc8', '#c8d3b7', '#fdf1c5']);
        b.add(x, y + h * .26, z, h * .115, h * .57, h * .12, 'log', t);
        if (pine) {
            for (let j = 0; j < 4; j++) {
                let size = h * (.67 - j * .14), yy = y + h * (.42 + j * .15);
                b.add(x, yy, z, size, h * .16, size * .7, 'pine', t);
                b.add(x, yy + .03, z, size * .66, h * .17, size, 'pine', t);
                for (let n = 0; n < 4; n++)
                    b.add(x + (rand() - .5) * size * .8, yy - h * .06, z + (rand() - .5) * size * .75, size * .34, h * .13, size * .31, 'pine', t);
            }
        }
        else {
            for (let n = 0; n < 9; n++) {
                const dx = (rand() - .5) * h * .6, dz = (rand() - .5) * h * .5, ww = h * (.32 + rand() * .19);
                b.add(x + dx, y + h * .72 + rand() * h * .2, z + dz, ww, h * (.26 + rand() * .15), ww, 'leaf', t);
            }
        }
    }
    function terrain(b) {
        const stoneSet = [3, 6, 8].includes(mode);
        for (let iz = -32; iz <= 13; iz++)
            for (let ix = -29; ix <= 29; ix++) {
                const x = ix * cell, z = iz * cell, h = ground(x, z), bank = Math.abs(x - river(z)), t = pick(['#efeacb', '#fff0d4', '#dbe2c0', '#e1e5c3', '#fff5d7']);
                if (h < -.6)
                    continue;
                const path = mode === 2 && Math.abs(z - 1) < 1.4 || mode === 0 && Math.abs(x - (2.5 + Math.sin(z * .5))) < 1.35 && z >= -1;
                const key = stoneSet ? 'brick' : h <= 0 ? 'sand' : path ? 'sand' : 'grass';
                // Adjacent columns hide these sides. Retain perimeter and riverbank
                // faces, including those seen by the water-level camera.
                const sides=(ix===29||ground(x+cell,z)<h?1:0)
                    |(ix===-29||ground(x-cell,z)<h?2:0)
                    |(iz===13||ground(x,z+cell)<h?16:0)
                    |(iz===-32||ground(x,z-cell)<h?32:0);
                if(sides) b.add(x,(h-3.8)/2,z,cell+.004,h+3.8,cell+.004,stoneSet?'rock':h<.25?'sand':'dirt',t,null,0,sides);
                b.add(x,h-.15,z,cell+.015,.31,cell+.015,key,t,null,0,sides|4);
                if (h > .3 && !stoneSet && !path && rand() < .23) {
                    const ax = x + (rand() - .5) * .8, az = z + (rand() - .5) * .8, sh = .14 + rand() * .27;
                    b.add(ax, h + sh * .5, az, .11, sh, .1, 'pixel', pick(['#8a9c4c', '#697c3a', '#a9a054']));
                    b.add(ax + .09, h + .085, az + .04, .09, .17, .08, 'grass');
                    if (rand() < .14) {
                        b.add(ax, h + sh, az, .19, .12, .16, 'pixel', pick(['#edbf6a', '#e3b694', '#afa0c0']));
                    }
                }
                else if (h > .1 && rand() < .03)
                    b.add(x + .2, h + .1, z - .17, .41, .2, .31, 'rock');
                if (bank < 3.1 && !stoneSet && rand() < .45)
                    b.add(x, -.31 + rand() * .021, z, .3 + rand() * .85, .012, .05 + rand() * .19, 'pixel', pick(['#74b6b5', '#99c9b5', '#6ba4a0']),null,3);
            }
        if (!stoneSet) {
            b.add(0, -.52, -10, 83, .37, 66, 'water', '#b8e5e9');
            for (let j = 0; j < 240; j++) {
                const z = rand() * 54 - 40, x = river(z) + (rand() - .5) * 4.1;
                if (ground(x, z) > -.4)
                    continue;
                b.add(x, -.325, z, .2 + rand() * .92, .009, .04 + rand() * .11, 'pixel', pick(['#87beba', '#5b999d', '#83b8b3', '#459291']),null,3);
            }
            for (let j = 0; j < 38; j++) {
                const z = rand() * 43 - 32, x = river(z) + (rand() < .5 ? -1 : 1) * (2.1 + rand());
                if (ground(x, z) > .4)
                    continue;
                for (let k = 0; k < 4; k++) {
                    const h = .4 + rand() * .6;
                    b.add(x + rand() * .3, h / 2 - .24, z + rand() * .27, .075, h, .075, 'pixel', '#677e48',null,1);
                }
            }
        }
        for (let i = 0; i < 205; i++) {
            const x = rand() * 70 - 35, z = rand() * 53 - 39, h = floorAt(x, z);
            if (ground(x, z) < .4 || Math.abs(x) < 8 && z > -10 || x > 3 && x < 17 && z > 0 || z > 6 && x < 0 && x > -12)
                continue;
            if (stoneSet && Math.abs(x) < 13)
                continue;
            if (mode === 4 && x > 4 && x < 15 && z > -10)
                continue;
            tree(b, x, h, z, 3.2 + rand() * 4.2, rand() < .75);
        }
        for (let i = 0; i < 65; i++) {
            const x = rand() * 115 - 57, z = -43 - rand() * 25, w = 5 + rand() * 10, h = 6 + rand() * 15;
            for (let j = 0; j < 4; j++)
                b.add(x + j * .42, h * (j * .22 + .12) - 1, z, w * (1 - j * .2), h * .28, w * .87, 'rock', j === 3 ? '#c5c7ab' : '#a9b6a3');
        }
    }
    function portal(b, x, y, z) {
        const group = new T.Group();
        group.position.set(x, y, z);
        scene.add(group);
        props.portal = group;
        const p = new Batch(), unit = .99, W = 5, H = 7;
        for (let i = -3; i <= 3; i++)
            for (let j = 0; j <= H; j++) {
                if (Math.abs(i) !== 3 && j > 0 && j < H)
                    continue;
                const tint = pick(['#9a8fa2', '#b1a3ad', '#958a9d', '#c0a7af']);
                p.add(i * unit, j * unit + .5, 0, unit - .016, unit - .02, 1.46, 'dark', tint);
                if (Math.abs(i) === 3 && j > 0 && j < H) {
                    p.add(i * unit, j + .44, .746, .14, .37, .036, 'pixel', '#8c7b95');
                    if (j % 2 === 0) {
                        p.add(i * unit - .13, j + .53, .75, .28, .12, .04, 'pixel', '#baa0c0');
                        p.add(i * unit, j + .35, .76, .09, .18, .04, 'pixel', '#ceb4d6');
                    }
                }
            }
        for (let i = -1; i <= 1; i++) {
            p.add(0, -.27 - i * .26, 1.2 + i * .91, 7.9 + i * .5, .55, 1.08, 'brick', '#b7b9a8');
        }
        p.add(0, -.85, 0, 7.25, 1.75, 1.7, 'moss', '#c5c5b1');
        for (let j = -2; j <= 2; j++) {
            p.add(j, 7.52, .747, .25, .23, .042, 'pixel', '#a98ca8');
            p.add(j + .11, 7.65, .75, .12, .22, .045, 'pixel', '#dec1db');
        }
        for (const s of [-1, 1]) {
            p.add(s * 3.11, .09, 1.96, .69, .75, .7, 'brick');
            p.add(s * 3.11, .64, 1.96, .37, .52, .37, 'dark');
            p.add(s * 3.11, .96, 1.96, .29, .28, .29, 'pixel', '#ffd78a');
            p.add(s * 3.11, 1.14, 1.96, .41, .1, .42, 'dark');
        }
        for (let k = 0; k < 2; k++) {
            const s = k ? -1 : 1;
            p.add(s * 3, 1, 0, 1.48, 1.7, 1.9, 'moss');
            p.add(s * 3, 7.19, 0, 1.46, .45, 1.88, 'rock', '#aea4af');
            p.add(s * 3, 7.93, 0, 1.28, .27, 1.65, 'moss');
        }
        p.add(0, 8.03, 0, 5.05, .28, 1.52, 'rock', '#ada4a7');
        p.finish(group);
        portalMat = new T.ShaderMaterial({
            uniforms: {uT: {value: 0}, power: {value: 1}, restored: {value: mode === 7 ? 1 : 0}},
            side: T.DoubleSide,
            vertexShader: `
                varying vec2 v;
                void main() {
                    v = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
                }`,
            fragmentShader: `
                varying vec2 v;
                uniform float uT, power, restored;
                float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 438.5453); }
                float noise(vec2 p) {
                    vec2 i = floor(p), f = fract(p);
                    f = f*f*(3.-2.*f);
                    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                               mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y);
                }
                void main() {
                    vec2 grid = vec2(62., 82.), p = floor(v*grid)/grid;
                    float t = uT*.19;
                    float n = noise(p*5.+vec2(t,-t)) + noise(p*10.+t)*.45;
                    float wave = sin(length((p-.51)*vec2(1.,.82))*29. + n*6. - t*3.);
                    float edge = 1.-smoothstep(0.,.14,min(min(v.x,1.-v.x),min(v.y,1.-v.y)));
                    vec3 c = mix(vec3(.105,.045,.27), vec3(.52,.30,.81), smoothstep(-.7,1.,wave)*.5+n*.37);
                    vec2 sparks = p*vec2(29.,43.) - vec2(0.,t*1.85);
                    float dust = step(.963,hash(floor(sparks))) *
                                 (1.-smoothstep(.08,.30,length(fract(sparks)-.5)));
                    float rim = .93+.07*sin(uT*1.25+p.y*5.);
                    c += dust*vec3(.73,.59,.82) + vec3(.52,.31,.67)*edge*rim;
                    c = mix(c, vec3(c.b*.49,c.b*.92,c.r*.62+c.b*.37), restored);
                    gl_FragColor = vec4(c*power,1.);
                }`
        });
        const geom = new T.PlaneGeometry(W * unit, 5.98);
        activeSets.push(geom);
        let pane = new T.Mesh(geom, portalMat);
        pane.position.set(0, 3.98, .24);
        group.add(pane);
        let halo = document.createElement('canvas');
        halo.width = halo.height = 128;
        let hc = halo.getContext('2d'), gr = hc.createRadialGradient(64, 64, 8, 64, 64, 64);
        gr.addColorStop(0, 'rgba(186,77,255,.31)');
        gr.addColorStop(1, 'rgba(175,65,255,0)');
        hc.fillStyle = gr;
        hc.fillRect(0, 0, 128, 128);
        const map = new T.CanvasTexture(halo), sm = new T.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), sprite = new T.Sprite(sm);
        sprite.scale.set(10, 11, 1);
        sprite.position.set(0, 4, .9);
        group.add(sprite);
        activeSets.push(map, sm);
    }
    function person(x, y, z, giant = false, palette = {}) {
        const body = new T.Group();
        scene.add(body);
        body.position.set(x, y, z);
        body.rotation.y = giant ? .35 : -.57;
        const limbs = [];
        const sk = palette.skin || (giant ? '#638477' : '#d8a47b');
        const shirt = palette.shirt || (giant ? '#637c70' : '#3c8079');
        const scarf = palette.scarf || (giant ? '#78ffd1' : '#d68d39');
        const hair = palette.hair || (giant ? '#454e50' : '#493129');
        part(body, 0, 1.24, 0, b => {
            b.add(0, 0, 0, .77, .86, .48, 'pixel', shirt);
            b.add(0, -.3, 0, .81, .14, .5, 'pixel', hair);
            b.add(-.15, -.3, .256, .19, .13, .04, 'pixel', '#d2ac60');
            b.add(0, .3, 0, .84, .24, .55, 'pixel', scarf);
            b.add(.21, .05, .26, .17, .46, .09, 'pixel', scarf);
            b.add(0, -.01, -.3, .59, .61, .23, 'log', '#b59e7f');
            b.add(-.23, .02, .25, .10, .52, .04, 'pixel', '#70563c');
        });
        const head = part(body, 0, 1.99, 0, b => {
            b.add(0, 0, 0, .7, .69, .64, 'pixel', sk);
            b.add(0, .31, -.015, .75, .2, .69, 'pixel', hair);
            b.add(-.26, .19, .30, .21, .22, .08, 'pixel', hair);
            b.add(.24, .24, .31, .22, .13, .09, 'pixel', hair);
            b.add(0, -.015, -.303, .72, .52, .11, 'pixel', hair);
            [-1, 1].forEach(s => {
                b.add(s * .19, .015, .326, .155, .08, .025, 'pixel', giant ? '#69ffd4' : '#f3dfbe');
                b.add(s * .16 + .016, .015, .345, .072, .08, .015, 'pixel', giant ? '#3bffd2' : '#304143');
            });
            b.add(.01, -.17, .329, .17, .045, .02, 'pixel', giant ? '#30433e' : '#a37158');
        });
        for (const side of [-1, 1]) {
            limbs.push(part(body, side * .225, .85, 0, b => {
                b.add(0, -.35, 0, .36, .68, .39, 'pixel', giant ? '#4a605a' : '#384a53');
                b.add(0, -.72, .047, .4, .26, .51, 'pixel', giant ? '#45524d' : '#544333');
            }));
            limbs.push(part(body, side * .55, 1.61, 0, b => {
                b.add(0, -.15, 0, .29, .34, .42, 'pixel', shirt);
                b.add(0, -.48, 0, .27, .37, .34, 'pixel', sk);
                b.add(0, -.63, .005, .29, .13, .36, 'pixel', hair);
            }));
        }
        if (giant) {
            part(body, 0, 0, 0, b => {
                for (const s of [-1, 1]) {
                    b.add(s * .58, 1.6, 0, .49, .45, .64, 'moss', '#99b5aa');
                    b.add(s * .6, 1.67, .33, .24, .18, .08, 'dark');
                    b.add(s * .6, 1.7, .39, .12, .04, .03, 'pixel', '#86ffd0');
                    b.add(s * .26, 1.89, .34, .13, .35, .15, 'rock', '#859f98');
                    b.add(s * .24, 2.36, 0, .25, .24, .72, 'brick', '#789288');
                }
                b.add(0, 1.34, .3, .43, .32, .14, 'dark');
                b.add(0, 1.36, .386, .2, .14, .04, 'pixel', '#78ebbc');
                b.add(0, 1.93, .35, .12, .25, .14, 'rock', '#90a398');
                b.add(0, 1.76, .315, .37, .12, .13, 'dark');
            });
            const runeMaterial = new T.MeshBasicMaterial({color: 0x67ffd0, toneMapped: false});
            activeSets.push(runeMaterial);
            for (const [parent, x, y, z, w, h] of [
                [head, -.19, .035, .359, .18, .065], [head, .19, .035, .359, .18, .065],
                [body, 0, 1.36, .414, .15, .10]
            ]) {
                const glyph = new T.PlaneGeometry(w, h);
                const light = new T.Mesh(glyph, runeMaterial);
                light.position.set(x, y, z);
                parent.add(light);
                activeSets.push(glyph);
            }
        }
        body.scale.setScalar(giant ? 3.25 : 1.12);
        return { body, head, limbs, origin: body.position.clone(), stride: 0 };
    }
    function bridge(b) {
        const cx = river(0);
        props.bridge = [];
        for (let i = -5; i <= 5; i++) {
            const x = cx + i * .93, partGroup = part(scene, x, 1.35, 0, bb => {
                bb.add(0, 0, 0, .89, .25, 2.15, 'plank');
                bb.add(0, -.21, .7, .94, .22, .18, 'log');
                bb.add(0, -.21, -.7, .94, .22, .18, 'log');
                if (Math.abs(i)<2) {
                    for(const edge of [-.35,.35])
                        bb.add(edge,.128,0,.044,.022,2.07,'pixel','#ccaa69');
                }
                if (Math.abs(i)>1) {
                    bb.add(0,.66,-1.15,.96,.13,.16,'plank');
                    bb.add(0,.66,1.15,.96,.13,.16,'plank');
                }
            });
            partGroup.userData.y = partGroup.position.y;
            partGroup.name = 'Bridge plank '+i;
            if (Math.abs(i) < 2) {
                partGroup.position.y = -1.2;
                partGroup.rotation.z = i * .2;
            }
            props.bridge.push(partGroup);
            if ((i !== 0 && i % 3 === 0) || Math.abs(i) === 5) {
                b.add(x, .63, 1.15, .24, 2.93, .24, 'log');
                b.add(x, .63, -1.15, .24, 2.93, .24, 'log');
            }
            if (i===0) b.add(.16,-.39,-1.15,.23,.46,.23,'log');
        }
        for(const [x,name] of [[-5.65,'WILLOW'],[5.7,'SLATE']]){
            const z=-1.75,y=floorAt(x,z);
            b.add(x,y+.73,z,.16,1.48,.16,'log');
            b.add(x,y+1.41,z,1.42,.46,.15,'plank');
            const label=document.createElement('canvas');label.width=160;label.height=48;
            const g=label.getContext('2d');
            g.fillStyle='#3f3024';g.fillRect(0,0,160,48);
            g.fillStyle='#ebd9a8';g.font='bold 29px monospace';g.textAlign='center';g.fillText(name,80,34);
            const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter;
            const mat=new T.MeshLambertMaterial({map}),geo=new T.PlaneGeometry(1.27,.36);
            const marker=new T.Mesh(geo,mat);
            marker.position.set(x,y+1.41,z+.081);scene.add(marker);activeSets.push(map,mat,geo);
        }
    }
    function house(b, x, z, w = 3.5) {
        const y = floorAt(x, z);
        b.add(x, y + 1.6, z, w, 3.2, 3.3, 'pixel', '#d7bf8d');
        b.add(x, y + .3, z, w + .15, .6, 3.5, 'brick');
        for (const s of [-1, 1]) {
            b.add(x + s * (w / 2 - .13), y + 1.7, z + .01, .25, 3.25, 3.42, 'log');
            b.add(x + s * .96, y + 1.75, z + 1.67, .67, .84, .07, 'pixel', '#6c9ca3');
            b.add(x + s * .96, y + 1.75, z + 1.72, .09, .85, .07, 'log');
        }
        b.add(x, y + .94, z + 1.7, .77, 1.87, .12, 'plank', '#987e69');
        for (let i = 0; i < 5; i++)
            b.add(x, y + 3.22 + i * .31, z, w + 1.1 - i * .85, .39, 4.12, 'roof');
        b.add(x + .98, y + 4.65, z - .81, .49, 1.4, .52, 'brick');
    }
    function crystals(b) {
        props.crystals = [];
        for (let n = 0; n < 5; n++) {
            const x = (n - 2) * 2.05, z = -2 - Math.abs(n - 2) * .65, y = floorAt(x, z);
            b.add(x, y + .45, z, 1.45, .9, 1.48, 'moss');
            const crystal = part(scene, x, y + 1.7, z, bb => {
                bb.add(0, .31, 0, .63, 1.48, .67, 'pixel', '#a47de9');
                bb.add(0, 1.16, 0, .35, .29, .4, 'pixel', '#d6baff');
                bb.add(-.32, .03, .17, .35, .62, .39, 'pixel', '#8160b7');
            });
            props.crystals.push(crystal);
        }
    }
    function arch(b, temple) {
        const y = floorAt(0, -5);
        for (const s of [-1, 1]) {
            for (let i = 0; i < 5; i++)
                b.add(s * 3, y + i + .5, -5, 1.4, .97, 1.65, temple ? 'moss' : 'brick');
            b.add(s * 3, y + 5.05, -5, 2.05, .42, 2.1, 'brick');
        }
        b.add(0, y + 5.56, -5, 7.94, .74, 1.9, 'brick');
        b.add(0, y + 6.14, -5, 6.24, .44, 1.62, 'moss');
        props.door = part(scene, 0, y + 2.4, -5, bb => {
            for (let k = -2; k <= 2; k++)
                bb.add(k * .93, 0, 0, .9, 4.8, .53, temple ? 'brick' : 'plank', temple ? '#9caaa0' : '#ac9976');
            bb.add(0, .3, .33, 4.75, .3, .16, 'dark');
        });
    }
    function setDressing(b) {
        if ([0, 4, 7, 8].includes(mode))
            portal(b, mode === 8 ? -3 : 2.6, floorAt(mode === 8 ? -3 : 2.6, -3), -3);
        if (mode === 4) {
            // Each physical portal carries the same mapping as its matching decision.
            const gates = [[2.6, -3, [[0, 0], [1, 0]]], [-4.7, -3.3, [[0, 0], [0, 1], [1, 0]]], [8.7, -5.3, [[0, 1]]]];
            gates.forEach(([x, z, links], n) => {
                const y = floorAt(x, z), scale = n ? .57 : 1;
                if (n) {
                    for (const side of [-1, 1])
                        b.add(x + side * 1.7, y + 2.2, z, .56, 4.4, .85, 'dark');
                    b.add(x, y + 4.47, z, 3.98, .55, .87, 'moss');
                    b.add(x, y + .28, z, 3.98, .56, .87, 'dark');
                }
                const art = document.createElement('canvas');
                art.width = 128;
                art.height = 160;
                const g = art.getContext('2d');
                g.fillStyle = ['#442862', '#264a54', '#594332'][n];
                g.fillRect(0, 0, 128, 160);
                g.strokeStyle = ['#cf99ff', '#87e8de', '#fbe0a1'][n];
                g.lineWidth = 3;
                g.fillStyle = g.strokeStyle;
                g.font = 'bold 20px monospace';
                g.textAlign = 'center';
                g.fillText(['I', 'II', 'III'][n], 64, 32);
                links.forEach(([a, c]) => {
                    const y0 = 70 + a * 43, y1 = 70 + c * 43;
                    g.beginPath();
                    g.moveTo(27, y0);
                    g.lineTo(101, y1);
                    g.stroke();
                    g.beginPath();
                    g.moveTo(94, y1 - 3);
                    g.lineTo(102, y1);
                    g.lineTo(94, y1 + 3);
                    g.fill();
                });
                for (let j = 0; j < 2; j++) {
                    g.fillRect(21, 65 + 43 * j, 8, 10);
                    g.fillRect(100, 65 + 43 * j, 8, 10);
                }
                const tex = new T.CanvasTexture(art);
                tex.colorSpace = T.SRGBColorSpace;
                tex.magFilter = T.NearestFilter;
                const mat = new T.MeshBasicMaterial({ map: tex });
                const geom = new T.PlaneGeometry(n ? 2.88 : 2.07, n ? 3.62 : 2.56);
                const sign = new T.Mesh(geom, mat);
                sign.position.set(x, y + 4 * scale, z + .35);
                scene.add(sign);
                activeSets.push(tex, mat, geom);
            });
        }
        if (mode === 1)
            bridge(b);
        if (mode === 2) {
            house(b, -5, -3);
            house(b, 4, -6, 4.1);
            house(b, -10, -9);
            house(b, 8, 1);
            arch(b, false);
            for (const x of [-2, 2]) {
                b.add(x, 1.5, 2, .25, 2.4, .25, 'log');
                b.add(x, 2.8, 2, .46, .48, .45, 'pixel', '#ffca6e');
            }
        }
        if (mode === 3 || mode === 6) {
            arch(b, true);
            if(mode === 3) crystals(b);
            for (let i = 0; i < 5; i++) {
                b.add(-6 - i * .35, 2.3, -3 - i * 2, 2.3, 4.5 + i * .55, 2.6, 'moss');
                b.add(6 + i * .35, 2, -3 - i * 2, 2.2, 4.1 + i * .54, 2.8, 'rock');
            }
            if (mode === 6) {
                part(props.door, 0, 0, .38, plate => {
                    plate.add(0, 0, 0, 3.6, 3.6, .3, 'dark');
                    plate.add(0, 0, .22, 1.5, 1.5, .19, 'plank', '#d2a051');
                });
            }
        }
        if (mode === 5) {
            const y = floorAt(0, -1);
            b.add(0, y + 1.33, -1, 4.8, 2.6, 2.4, 'dark');
            b.add(0, y + 2.8, -1, 5, .4, 2.68, 'plank');
            b.add(.7, y + 1.35, .24, 1.72, 1.2, .08, 'pixel', '#483e39');
            b.add(-1.2, y + 1.4, .26, .94, .76, .12, 'pixel', '#e9a34a');
            b.add(-1.4, y + 4.4, -1, .78, 3.12, .75, 'brick');
            props.wheel = part(scene, 1.56, y + 2.43, .43, bb => {
                bb.add(0, 0, 0, 1.7, .4, .36, 'plank');
                bb.add(0, 0, 0, .4, 1.7, .36, 'plank');
                bb.add(0, 0, .08, .63, .63, .46, 'dark');
            });
        }
        const p = mode === 1 ? [-4.7, 0] : mode === 8 ? [-1.5, 3.4] : [1.12, 4.4];
        hero = VoxelActor.create(scene, part, p[0], mode === 1 ? 1.48 : floorAt(...p) + .015, p[1]);
        hero.body.rotation.y = mode === 1 ? 1.58 : mode === 0 ? .98 : .16;
        if (mode === 2) {
            const mira = person(-3.7, floorAt(-3.7, .1), .1, false,
                {skin:'#ab7756', shirt:'#947592', scarf:'#cb9e64', hair:'#3d302d'});
            const pax = person(3.6, floorAt(3.6, -2.8), -2.8, false,
                {skin:'#d2aa84', shirt:'#71845b', scarf:'#b77754', hair:'#96795e'});
            mira.body.rotation.y = .72;
            pax.body.rotation.y = -.27;
            props.villagers = [mira, pax];
        }
        if (mode === 0 || mode === 7) {
            hero.body.scale.setScalar(1.37);
            const x = p[0] + 1.2, z = p[1] + .6, y = floorAt(x, z);
            part(scene, x, y, z, f => {
                f.add(0, .42, 0, .45, .38, .84, 'pixel', '#d78036');
                f.add(0, .69, .36, .55, .43, .47, 'pixel', '#db863a');
                f.add(0, .58, .63, .35, .2, .22, 'pixel', '#ecd8b4');
                f.add(0, .62, .75, .15, .1, .08, 'pixel', '#393737');
                for (const s of [-1, 1]) {
                    f.add(s * .17, .98, .34, .15, .22, .16, 'pixel', '#a25c36');
                    f.add(s * .17, .74, .605, .07, .08, .04, 'pixel', '#302f2d');
                    for (const k of [-1, 1])
                        f.add(s * .16, .15, k * .27, .13, .3, .14, 'pixel', '#513d35');
                }
                f.add(.06, .5, -.61, .28, .3, .48, 'pixel', '#cc7433');
                f.add(.06, .55, -.86, .27, .22, .18, 'pixel', '#eedcbc');
            });
        }
        if (mode === 3 || mode === 6) {
            for (let j = 0; j < 42; j++) {
                const x = rand() * 29 - 14, z = -9 - rand() * 9, h = 4 + rand() * 7;
                b.add(x, h * .5, z, 2 + rand() * 4, h, 2.8, 'rock', '#6a7989');
            }
            for (let j = 0; j < 20; j++) {
                const x = rand() * 25 - 13, z = -7 - rand() * 7;
                b.add(x, 8.8 + rand() * 1.4, z, 3.2 + rand() * 4, 1.4 + rand() * 1.7, 4, 'rock', '#657181');
            }
            for (const s of [-1, 1]) {
                for (let j = 0; j < 3; j++) {
                    const x = s * (3.4 + j * .42), z = -2 + j * .24, y = floorAt(x, z);
                    b.add(x, y + .37 + j * .17, z, .32, .8 + j * .22, .33, 'pixel', '#b398ef');
                    b.add(x, y + .87 + j * .28, z, .17, .19, .2, 'pixel', '#e9d0ff');
                }
                const torch = new T.PointLight(mode===6?0xffc67b:0xba84ff, mode===6?15:28, 9);
                torch.position.set(s * 3, 3, -1);
                scene.add(torch);
            }
        }
        if (mode === 8) {
            props.boss = person(2.5, floorAt(2.5, -2), -2, true);
            props.boss.body.rotation.y = -.32;
            hero.body.rotation.y = 2.54;
        }
    }
    function skyPaint() {
        if (!sky)
            return;
        const cool = [3, 6, 8].includes(mode), ctx = sky.getContext('2d');
        const w = sky.width = 1000, h = sky.height = 420;
        let gr = ctx.createLinearGradient(0, 0, 0, h * .88);
        const colors = cool ? ['#42405b', '#b78681', '#eac09f'] : ['#8495ae', '#f1b393', '#ffe0aa'];
        gr.addColorStop(0, colors[0]);
        gr.addColorStop(.39, colors[1]);
        gr.addColorStop(1, colors[2]);
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, w, h);
        const sx = w * .623, sy = h * .115;
        gr = ctx.createRadialGradient(sx, sy, 9, sx, sy, 140);
        gr.addColorStop(0, '#ffedb6');
        gr.addColorStop(.31, 'rgba(255,199,124,.60)');
        gr.addColorStop(1, 'rgba(255,211,146,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#fff2c9';
        ctx.fillRect(sx - 13, sy - 13, 26, 26);
    }
    function build(id) {
        sceneFilm?.cancel();
        sceneFilm = null;
        if (tween)
            tween.kill();
        activeSets.splice(0).forEach(v => v.dispose());
        if (portalMat)
            portalMat.dispose();
        portalMat = null;
        mode = id;
        seed = 9812 + id * 831;
        sun?.shadow.dispose();
        scene = new T.Scene();
        props = {};
        clouds = [];
        const cool = [3, 6, 8].includes(mode);
        scene.fog = new T.FogExp2(cool ? 0x605978 : 0xd2c2ac, cool ? .039 : .0215);
        scene.add(new T.HemisphereLight(cool ? 0xc6c9ff : 0xfff0de, cool ? 0x69667d : 0x869d8e, cool ? .96 : 1.5));
        sun = new T.DirectionalLight(cool ? 0xb9c8ff : 0xffdfb6, cool ? 1.45 : 2.56);
        daylight = sun.intensity;
        sun.position.set(-15, 24, 6);
        sun.castShadow = true;
        Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 22, bottom: -20, near: .5, far: 76 });
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.normalBias = .045;
        sun.shadow.bias = -.0003;
        scene.add(sun);
        const landscape = new TerrainChunks();
        terrain(landscape);
        landscape.finish(scene);
        const b = new Batch();
        setDressing(b);
        b.finish(scene);
        for (let n = 0; n < 19; n++) {
            const c = part(scene, rand() * 110 - 55, 10 + rand() * 10, -20 - rand() * 35, bb => {
                for (let j = 0; j < 4; j++)
                    bb.add(j * 2.2, rand() * .45, rand() * 2, 2.8 + rand() * 3, .5 + rand() * .65, 2 + rand() * 2, 'pixel', '#ffecce');
            });
            clouds.push(c);
        }
        const positions = new Float32Array(100 * 3);
        for (let i = 0; i < 100; i++) {
            positions[i * 3] = (rand() - .5) * 24;
            positions[i * 3 + 1] = rand() * 9;
            positions[i * 3 + 2] = (rand() - .5) * 15;
        }
        const mg = new T.BufferGeometry();
        mg.setAttribute('position', new T.BufferAttribute(positions, 3));
        const mm = new T.PointsMaterial({ color: 0xffe9aa, size: .055, transparent: true, opacity: .8 });
        mm.onBeforeCompile = shader => {
            shader.uniforms.weatherTime=weatherTime;
            shader.vertexShader='uniform float weatherTime;\n'+shader.vertexShader;
            shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
                #include <begin_vertex>
                float phase = position.x*.78 + position.z*.55;
                transformed.x += .23*sin(weatherTime*.52 + phase);
                transformed.y += .26*sin(weatherTime*.72 + phase*1.9);
                transformed.z += .16*cos(weatherTime*.41 + phase);
            `);
        };
        motes = new T.Points(mg, mm);
        scene.add(motes);
        activeSets.push(mg, mm);
        camera = new T.PerspectiveCamera(39, 1, .1, 155);
        const views = { 0: [[12, 8, 18], [1.1, 5.05, -1]], 1: [[9, 5.7, 11], [0, 1.75, -1]], 2: [[10, 6.5, 14], [0, 2.85, -3]], 3: [[9, 6.8, 12], [0, 3, -3]], 4: [[10, 7.5, 15], [2.2, 4.8, -2]], 5: [[7, 4.8, 9], [0, 2.45, -1]], 6: [[7, 5.6, 10], [0, 3, -4]], 7: [[12, 8, 18], [1.1, 5.05, -1]], 8: [[9, 5.2, 13], [1.1, 4.25, -1.6]] };
        baseCamera = new T.Vector3(...views[id][0]);
        focus = new T.Vector3(...views[id][1]);
        camera.position.copy(baseCamera);
        camera.lookAt(focus);
        if (EncounterFilms.has(id)) {
            const context = {props,part,cube,portalMat,
                scene, camera, actor:hero, boards:props.bridge, floorAt, assets:activeSets,
                caption:(line,speaker='IVO')=>liveHost?.dispatchEvent(new CustomEvent('film-line',{bubbles:true,detail:{line,speaker}})),
                sound:key=>Sound.play(key), render:()=>renderer.render(scene,camera),
                quality:()=>quality, reduced:()=>settings.motion
            };
            sceneFilm=id===1?BridgeFilm.create(context):EncounterFilms.create(id,context);
        }
        skyPaint();
        resize();
    }
    function resize() {
        if (!liveHost || !camera || fallback)
            return;
        const w = liveHost.clientWidth || 800, h = liveHost.clientHeight || 480;
        camera.aspect = w / h;
        camera.clearViewOffset();
        if (homeOffset)
            camera.setViewOffset(w, h, -w * (w < 700 ? .2 : homeOffset), 0, w, h);
        camera.updateProjectionMatrix();
        renderer?.setSize(w, h, false);
        sceneFilm?.reframe();
        // A resize clears the drawing buffer even when idle animation is paused.
        lastTime = 0;
        if (settings.motion || paused) renderer?.render(scene, camera);
    }
    function attach(host, id = 0, offset = 0) {
        detach();
        liveHost = host;
        homeOffset = offset;
        locked = false;
        paused = false;
        tick = 0;
        host.innerHTML = '';
        host.classList.add('world-host');
        sky = document.createElement('canvas');
        sky.className = 'sky';
        host.append(sky);
        if (!renderer && !fallback) {
            try {
                renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
                renderer.setClearColor(0, 0);
                renderer.shadowMap.enabled = true;
                renderer.shadowMap.type = T.PCFSoftShadowMap;
                renderer.outputColorSpace = T.SRGBColorSpace;
                renderer.toneMapping = T.ACESFilmicToneMapping;
                renderer.toneMappingExposure = 1.04;
                renderer.domElement.addEventListener('webglcontextlost', e => {
                    e.preventDefault();
                    fallback = true;
                    const finish = pendingConsequence;
                    if (liveHost) {
                        const still=EncounterFilms.has(mode)?poster(filmView):'';
                        attach(liveHost, mode, homeOffset);
                        if(still)liveHost.style.backgroundImage=still;
                    }
                    finish?.();
                });
            }
            catch (e) {
                fallback = true;
            }
        }
        if (fallback) {
            mode = id;
            host.classList.add('flat-world');
            host.style.backgroundImage = 'url("assets/scenes/world-' + id + '.jpg")';
            sky.hidden = true;
        }
        else {
            host.append(renderer.domElement);
            host.classList.remove('flat-world');
            host.style.backgroundImage = '';
            build(id);
            setSettings(settings);
        }
        observer = new ResizeObserver(resize);
        observer.observe(host);
        host.onpointermove = e => {
            let r = host.getBoundingClientRect();
            pointer.x = (e.clientX - r.left) / r.width - .5;
            pointer.y = (e.clientY - r.top) / r.height - .5;
        };
        lastTime = 0;
        frame = requestAnimationFrame(loop);
    }
    function detach() {
        cancelAnimationFrame(frame);
        pendingConsequence = null;
        sceneFilm?.cancel();
        sceneFilm = null;
        observer?.disconnect();
        tween?.kill();
        shot?.kill();
        tween = null;
        shot = null;
        if (liveHost)
            liveHost.onpointermove = null;
        liveHost = null;
        pointer.x = 0;
        pointer.y = 0;
    }
    function loop(now) {
        if (!liveHost)
            return;
        frame = requestAnimationFrame(loop);
        if (fallback || document.hidden || ((paused || (!locked && settings.motion)) && lastTime))
            return;
        const gap = quality === 'Low' ? 66 : 32;
        if (now - lastTime < gap)
            return;
        const dt = Math.min((now - lastTime) / 1000, .09);
        lastTime = now;
        tick += dt;
        if (sceneFilm) {
            if (!paused) sceneFilm.idle(dt);
        } else if (!locked) {
            camera.position.x = baseCamera.x + Math.sin(tick * .13) * .24 + pointer.x * .36;
            camera.position.y = baseCamera.y + Math.sin(tick * .17) * .09 - pointer.y * .15;
            camera.position.z = baseCamera.z;
            camera.lookAt(focus);
            hero.perform({time:tick,quiet:settings.motion});
            props.villagers?.forEach((v, i) => {
                v.head.rotation.y = Math.sin(tick * .61 + i) * .18;
                v.limbs[1].rotation.x = -.22 + Math.sin(tick + i) * .12;
            });
        }
        weatherTime.value = settings.motion ? 0 : tick;
        if (mode!==8) sun.intensity=daylight+(settings.motion?0:.065*Math.sin(tick*.27))+(sceneFilm?.lighting||0);
        if (portalMat) portalMat.uniforms.uT.value = settings.motion ? 0 : tick;
        motes.position.y = Math.sin(tick * .32) * .48;
        motes.rotation.y = tick * .015;
        clouds.forEach((c, i) => c.position.x += dt * (.06 + i % 3 * .026));
        renderer.render(scene, camera);
    }
    function setSettings(s) {
        settings = s || {};
        quality = s.quality || 'High';
        if (sceneFilm?.running && settings.motion) sceneFilm.skip();
        if (renderer && !fallback) {
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'Low' ? .8 : 1.65));
            renderer.shadowMap.enabled = quality !== 'Low';
            motes?.geometry.setDrawRange(0,quality==='Low'?36:100);
            lastTime = 0;
            if (scene && camera)
                renderer.render(scene, camera);
        }
    }
    function burst(tl, origin, color, count = 18, fall = false) {
        for (let i = 0; i < count; i++) {
            const p = cube(scene, origin.x + (rand() - .5) * 2, origin.y + (fall ? 4 + rand() * 2 : 1), origin.z + (rand() - .5) * 2, .19 + rand() * .24, .22 + rand() * .23, .22, 'pixel', color);
            tl.to(p.position, { x: p.position.x + (rand() - .5) * 4, y: p.position.y + (fall ? -4.4 : rand() * 2.8), z: p.position.z + (rand() - .5) * 3, duration: .63 + rand() * .49, ease: fall ? 'power2.in' : 'power2.out' }, .13 + rand() * .28);
            tl.to(p.scale, { x: .02, y: .02, z: .02, duration: .23 }, 1.2);
        }
    }
    function react(correct, phase, done) {
        if (!liveHost) {
            done();
            return;
        }
        if (EncounterFilms.has(mode)) {
            playFilm(correct?'success':'failure',done);
            return;
        }
        locked = true;
        const finish = () => {
            pendingConsequence = null;
            done();
        };
        pendingConsequence = finish;
        const id = mode;
        if (fallback) {
            const tl = tween = gsap.timeline({ onComplete: finish });
            tl.to(liveHost, { filter: correct ? 'brightness(1.45)' : 'sepia(.7)', duration: .25 }).to(liveHost, { x: correct ? 0 : 8, scale: correct ? 1.045 : 1.02, duration: .17, repeat: 3, yoyo: true }).to(liveHost, { filter: 'none', x: 0, scale: 1, duration: .25 });
            if (settings.motion)
                tl.timeScale(4);
            return;
        }
        const tl = tween = gsap.timeline({ onComplete: () => {
                renderer.render(scene, camera);
                finish();
            } }), hp = hero.body.position;
        if (!correct)
            tl.to(camera.position, { x: '+=.18', y: '+=.1', duration: .062, repeat: 7, yoyo: true }, .12);
        if (id === 8) {
            const boss = props.boss;
            tl.to(camera.position, { z: '-=' + (1 + phase * .19), duration: 1.1 }, 0);
            tl.to((correct ? hero : boss).limbs[3].rotation, { x: -1.57, duration: .27, repeat: 1, yoyo: true }, .05);
            const from = correct ? hero : boss, to = correct ? boss : hero, orb = cube(scene, from.body.position.x, from.body.position.y + (correct ? 1.6 : 4), from.body.position.z, .5, .5, .5, 'pixel', correct ? '#ffcb62' : '#8fe3bd');
            tl.to(orb.position, { x: to.body.position.x, y: to.body.position.y + 1.4, z: to.body.position.z, duration: .52 }, .25);
            tl.to(orb.scale, { x: .02, y: .02, z: .02, duration: .15 }, .77);
            tl.to(to.body.rotation, { z: correct ? .15 : -.29, duration: .17, repeat: 3, yoyo: true }, .71);
            burst(tl, to.body.position, correct ? '#ffce71' : '#78d4b3');
            if (correct && phase === window.BLOCKBOUND.adventures[6].questions.length - 1)
                tl.to(boss.body.scale, { x: .02, y: .02, z: .02, duration: .86 }, 1.1);
        }
        else {
            tl.to(hp, { y: '+=1.1', duration: .39, yoyo: true, repeat: 3 });
            burst(tl, hp, '#ffdd85');
        }
        if (settings.motion)
            tl.timeScale(5);
    }
    function reset() {
        if (!liveHost)
            return;
        if (fallback) {
            gsap.set(liveHost, { clearProps: 'transform,filter' });
            locked = false;
            return;
        }
        if (sceneFilm) {
            locked=false;sceneFilm.choice();lastTime=0;
            return;
        }
        build(mode);
        locked = false;
        lastTime = 0;
    }
    function pause(value) {
        paused = value;
        sceneFilm?.pause(value || document.hidden);
        lastTime = 0;
    }
    function storyShot(index) {
        if (fallback)
            return;
        shot?.kill();
        const shots = [[[7.8, 5.3, 12.5], [1.4, 2.8, 3.1]], [[11, 8.2, 16.5], [2.2, 5, -2.8]], [[7.2, 5.1, 11.8], [1.45, 2.7, 3.5]]];
        const [eye, look] = shots[index];
        shot = gsap.timeline();
        shot.to(baseCamera, { x: eye[0], y: eye[1], z: eye[2], duration: settings.motion ? 0 : 1.65, ease: 'sine.inOut' }, 0).to(focus, { x: look[0], y: look[1], z: look[2], duration: settings.motion ? 0 : 1.65, ease: 'sine.inOut' }, 0);
        lastTime = 0;
    }
    function restoreOutcome(correct, n) {
        if (EncounterFilms.has(mode)) {
            const kind=correct?'success':'failure';
            filmView=kind;
            if (sceneFilm) sceneFilm.restore(kind);
            else if (liveHost) liveHost.style.backgroundImage=poster(kind);
            return;
        }
        react(correct, n, () => {
        });
        tween?.progress(1);
    }
    function poster(kind){ return 'url('+JSON.stringify(EncounterFilms.poster(mode,kind,filmPhase,selectedRoute))+')'; }
    function playFilm(kind, done) {
        filmView=kind;
        if (!sceneFilm) {
            if (liveHost) liveHost.style.backgroundImage=poster(kind);
            done();
            return;
        }
        locked=true;
        pendingConsequence=()=>{
            pendingConsequence=null;locked=false;lastTime=0;
            if (fallback && liveHost) liveHost.style.backgroundImage=poster(kind);
            done();
        };
        sceneFilm.play(kind,pendingConsequence);
    }
    function filmDialogue(line) {
        filmView='approach';
        if (sceneFilm) sceneFilm.choice(line);
        else if (EncounterFilms.has(mode) && liveHost) liveHost.style.backgroundImage=poster('approach');
        lastTime=0;
    }
    document.addEventListener('visibilitychange',()=>sceneFilm?.pause(document.hidden || paused));
    function setPhase(n,selected=-1) {
        filmPhase=n; selectedRoute=selected;
        if(EncounterFilms.has(mode)){sceneFilm?.setPhase?.(n,selected);return;}
        if (fallback || !liveHost || !n)
            return;
        if (mode === 8) {
            sun.color.lerp(new T.Color('#f39874'), n * .16);
            sun.intensity += n * .2;
            baseCamera.z -= n * .52;
            camera.position.copy(baseCamera);
            scene.fog.density += n * .0025;
            if (portalMat)
                portalMat.uniforms.power.value += n * .15;
        }
        lastTime = 0;
    }
    function capture() {
        if (!renderer || fallback)
            return null;
        resize();
        renderer.render(scene, camera);
        const c = document.createElement('canvas');
        c.width = renderer.domElement.width;
        c.height = renderer.domElement.height;
        let ctx = c.getContext('2d');
        ctx.drawImage(sky, 0, 0, c.width, c.height);
        ctx.drawImage(renderer.domElement, 0, 0);
        return c.toDataURL('image/jpeg', .9);
    }
    return { attach, detach, react, reset, pause, setSettings, setPhase, storyShot, restoreOutcome, capture,
        playFilm,filmDialogue,skipCinematic:()=>sceneFilm?.skip(),get fallback() {
            return fallback;
        } };
})();
