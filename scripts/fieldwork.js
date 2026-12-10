/* Interactive views share exactly one set of ordered pairs. */
const Fieldwork = (() => {
    let spec, view, step = 0, selected = -1, host;
    const views = ['Mapping', 'Pairs', 'Table', 'Graph', 'Matrix'];
    function attach(el, v) {
        host = el;
        spec = v;
        view = v.rep || 'Mapping';
        step = 0;
        selected = -1;
        draw();
    }
    function mapping() {
        const a = spec.left, b = spec.right, ys = (i, len) => 48 + i * (len === 1 ? 0 : 118 / (len - 1)), labels = spec.labels || ['SOURCE A', 'TARGET B'];
        const edges = spec.edges.map(([i, j]) => '<g class="map-edge ' + (selected < 0 || selected === i ? 'on' : 'off') + '"><path d="M 94 ' + ys(i, a.length) + ' C 165 ' + ys(i, a.length) + ', 175 ' + ys(j, b.length) + ', 238 ' + ys(j, b.length) + '"/><path class="tip" d="m232 ' + (ys(j, b.length) - 4) + ' 7 4-7 4z"/></g>').join('');
        function nodes(list, x, left) {
            return list.map((n, i) => {
                const active = selected < 0 || (left ? i === selected : spec.edges.some(e => e[0] === selected && e[1] === i));
                const voxel = spec.left.includes('Ivo');
                const portrait = left ? '<path d="M2 1h12v10H2z" fill="#d9a67f"/><path d="M1 0h14v4H3v3H1z" fill="#614c3a"/><path d="M5 5h2v2H5zm6 0h2v2h-2z" fill="#2a3937"/><path d="M0 12h16v6H0z" fill="' + ['#71a69f', '#c8a15e', '#a991b5'][i] + '"/>' : '<path d="M1 7h14v11H1z" fill="#c9b589"/><path d="M0 6h3V3h3V0h4v3h3v3h3v3H0z" fill="#ad7651"/><path d="M6 12h4v6H6z" fill="#665341"/>';
                return '<g ' + (left ? 'role="button" tabindex="0" aria-label="Trace ' + n + '" data-node="' + i + '"' : '') + ' class="map-node ' + (active ? 'on' : 'off') + '"><rect x="' + x + '" y="' + (ys(i, list.length) - 15) + '" width="72" height="30" rx="3"/>' + (voxel ? '<g transform="translate(' + (x + 5) + ' ' + (ys(i, list.length) - 9) + ')">' + portrait + '</g>' : '') + '<text x="' + (x + (voxel ? 46 : 36)) + '" y="' + (ys(i, list.length) + 5) + '">' + n + '</text></g>';
            }).join('');
        }
        return '<svg class="mapping" viewBox="0 0 332 195" aria-label="Mapping diagram"><text class="map-label" x="58" y="13">' + labels[0] + '</text><text class="map-label" x="274" y="13">' + labels[1] + '</text>' + edges + nodes(a, 22, true) + nodes(b, 238, false) + '</svg><p class="viz-hint">Select a source to trace its connections.</p>';
    }
    function graph() {
        const xo = i => 74 + i * 91, yo = j => 158 - j * 53;
        return '<svg class="mapping" viewBox="0 0 332 200" aria-label="Coordinate graph"><path d="M46 19v153h247" fill="none" stroke="#758582"/>' + spec.left.map((n, i) => '<text x="' + xo(i) + '" y="190">' + n + '</text>').join('') + spec.right.map((n, j) => '<text x="30" y="' + (yo(j) + 5) + '">' + n + '</text><path d="M47 ' + yo(j) + 'H288" stroke="#34413f" stroke-dasharray="3 5"/>').join('') + spec.edges.map(([i, j]) => '<rect fill="#e9b858" x="' + (xo(i) - 5) + '" y="' + (yo(j) - 5) + '" width="10" height="10"/>').join('') + '</svg><p class="viz-hint">Horizontal: source · Vertical: destination</p>';
    }
    function table() {
        return '<table><thead><tr><th>Source</th><th>Destination</th></tr></thead><tbody>' + spec.edges.map(([i, j]) => '<tr><td>' + spec.left[i] + '</td><td>' + spec.right[j] + '</td></tr>').join('') + '</tbody></table>';
    }
    function matrix() {
        return '<table class="matrix"><thead><tr><th>A ∖ B</th>' + spec.right.map(n => '<th>' + n + '</th>').join('') + '</tr></thead><tbody>' + spec.left.map((n, i) => '<tr><th>' + n + '</th>' + spec.right.map((m, j) => {
            let hit = spec.edges.some(e => e[0] === i && e[1] === j);
            return '<td class="' + (hit ? 'hit' : '') + '">' + (+hit) + '</td>';
        }).join('') + '</tr>').join('') + '</tbody></table>';
    }
    function draw() {
        if (!host)
            return;
        if (spec.type === 'steps') {
            host.innerHTML = '<div class="viz-label">' + ico('layers', 16) + ' STEP BY STEP <span>' + String(step + 1).padStart(2, '0') + ' / ' + String(spec.items.length).padStart(2, '0') + '</span></div><div class="steps">' + spec.items.slice(0, step + 1).map((s, i) => '<div class="step ' + (i === step ? 'current' : '') + '"><b>' + String(i + 1).padStart(2, '0') + '</b><span>' + s + '</span></div>').join('') + '</div><button class="chip" data-step>' + ico(step === spec.items.length - 1 ? 'reset' : 'play', 15) + (step === spec.items.length - 1 ? 'Replay steps' : 'Reveal next step') + '</button>';
            if (spec.machine) {
                const x = [35, 113, 198, 280][step];
                host.querySelector('.steps').insertAdjacentHTML('beforebegin', '<svg viewBox="0 0 335 87" class="machine-diagram" aria-label="Function machine, current value ' + spec.machine[step] + '"><path d="M10 64h311v12H10z" fill="#59685b"/><path d="M10 63l8-6h311l-8 6z" fill="#91a087"/><path d="M94 14h136v43H94z" fill="#435e55"/><path d="m94 14 8-7h136l-8 7z" fill="#779280"/><path d="m230 14 8-7v43l-8 7z" fill="#30483e"/><text x="160" y="38" text-anchor="middle" fill="#e7e4cb" font-family="Consolas" font-size="15">× 2   |   + 3</text><g class="machine-token" transform="translate(' + x + ' 0)"><path d="M0 37h29v24H0z" fill="#dba654"/><path d="m0 37 5-5h29l-5 5z" fill="#f6d286"/><path d="m29 37 5-5v24l-5 5z" fill="#a47942"/><text x="15" y="55" text-anchor="middle" font-family="Consolas" font-size="17" fill="#312d21">' + spec.machine[step] + '</text></g></svg>');
                if (step && !document.body.matches('.paused,.reduced'))
                    gsap.fromTo(host.querySelector('.machine-token'), { attr: { transform: 'translate(' + [35, 113, 198][step - 1] + ' 0)' } }, { attr: { transform: 'translate(' + x + ' 0)' }, duration: .45, ease: 'power2.out' });
            }
            host.querySelector('[data-step]').onclick = () => {
                step = (step + 1) % spec.items.length;
                draw();
            };
            return;
        }
        host.innerHTML = (spec.views ? '<div class="rep-tabs">' + views.map(v => '<button class="' + (v === view ? 'active' : '') + '" data-view="' + v + '">' + v + '</button>').join('') + '</div>' : '<div class="viz-label">' + ico('branch', 16) + (spec.self ? 'RELATION ON {1, 2, 3}' : view === 'Pairs' ? 'ORDERED PAIRS' : 'MAPPING DIAGRAM') + '</div>') + '<div class="viz-content">' + (view === 'Pairs' ? '<div class="pairs">{ ' + spec.edges.map(([i, j]) => '(' + spec.left[i] + ', ' + spec.right[j] + ')').join(', ') + ' }</div>' : view === 'Graph' ? graph() : view === 'Table' ? table() : view === 'Matrix' ? matrix() : mapping()) + '</div>';
        host.querySelectorAll('[data-view]').forEach(b => b.onclick = () => {
            view = b.dataset.view;
            draw();
        });
        host.querySelectorAll('[data-node]').forEach(n => {
            n.onclick = () => {
                selected = selected === +n.dataset.node ? -1 : +n.dataset.node;
                draw();
            };
            n.onkeydown = e => {
                if (['Enter', ' '].includes(e.key)) {
                    e.preventDefault();
                    n.onclick();
                    host.querySelector('[data-node="' + n.dataset.node + '"]').focus();
                }
            };
        });
    }
    return { attach };
})();
