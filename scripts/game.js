/* The campaign saves an answer before animating it. Reloading cannot rescore a choice. */
(() => {
    'use strict';
    const data = BLOCKBOUND, chapters = data.adventures, lessons = data.lessons;
    const slides = lessons.flatMap((c, ci) => c.slides.map((s, si) => ({ ...s, ci, si })));
    const key = 'blockbound.campaign.v1', optionsKey = 'blockbound.settings.v1';
    const $ = s => document.querySelector(s), app = $('#app'), overlay = $('#overlay');
    const defaults = { master: 65, music: 38, sfx: 65, mute: false, quality: 'High', motion: matchMedia('(prefers-reduced-motion: reduce)').matches, timer: 0 };
    const freshRun = () => ({ chapter: 0, round: 0, hearts: 5, good: 0, bad: 0, score: 0, status: 'ready', last: null });
    const freshSave = () => ({ version: 1, slide: 0, lessonVisited: false, started: false, unlocked: 0, run: freshRun() });
    let storageOK = true;
    function read(k, fallback) {
        try {
            const t = localStorage.getItem(k);
            return t ? JSON.parse(t) : fallback;
        }
        catch (e) {
            storageOK = false;
            return fallback;
        }
    }
    function write(k, v) {
        try {
            localStorage.setItem(k, JSON.stringify(v));
        }
        catch (e) {
            storageOK = false;
        }
    }
    const integer = (v, l, h, f = l) => Number.isInteger(v) && v >= l && v <= h ? v : f;
    let prefs = { ...defaults, ...read(optionsKey, {}) }, saved = read(key, null);
    if (!saved || saved.version !== 1 || !saved.run)
        saved = freshSave();
    saved.slide = integer(saved.slide, 0, slides.length - 1);
    saved.unlocked = integer(saved.unlocked, 0, 6);
    saved.run = { ...freshRun(), ...saved.run };
    saved.run.chapter = integer(saved.run.chapter, 0, 6);
    saved.run.round = integer(saved.run.round, 0, chapters[saved.run.chapter].questions.length - 1);
    if (!['ready', 'pass', 'fail', 'over', 'complete'].includes(saved.run.status))
        saved.run.status = 'ready';
    if (!saved.run.hearts && saved.run.status !== 'complete')
        saved.run.status = 'over';
    let screen = 'home', slideIndex = saved.slide, introStep = 0, intent = 'lesson', notes = false, revealed = false, paused = false;
    let practice = null, phase = 'brief', busy = false, modal = '', libraryTab = 'adventure', lastFocus, writer, timeout = null, timerHandle = null, remaining = 0, noticeHandle;
    const run = () => practice || saved.run, save = () => write(key, saved), num = n => String(n).padStart(2, '0');
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    function btn(action, label, icon, style = 'secondary', extra = '') {
        return '<button class="btn ' + style + '" data-act="' + action + '" ' + extra + '>' + ico(icon, 18) + label + '</button>';
    }
    function tool(action, label, icon) {
        return '<button class="icon-btn" data-act="' + action + '" title="' + label + '" aria-label="' + label + '">' + ico(icon, 17) + '</button>';
    }
    function note(t) {
        $('#notice').textContent = t;
        clearTimeout(noticeHandle);
        noticeHandle = setTimeout(() => $('#notice').textContent = '', 2200);
    }
    function audioPrefs() {
        Sound.apply(prefs);
        World.setSettings(prefs);
        document.body.classList.toggle('reduced', prefs.motion);
    }
    function header() {
        $('#topbar').innerHTML = '<button class="brand" data-act="home" aria-label="Blockbound main menu"><img src="assets/cube.svg" alt="">BLOCKBOUND</button><nav class="top-nav" aria-label="Main navigation"><button class="nav-item ' + (screen === 'home' && !modal ? 'active' : '') + '" data-act="home">Main Menu</button><button class="nav-item ' + (modal === 'chapters' ? 'active' : '') + '" data-act="chapters">Chapters</button><button class="nav-item ' + (modal === 'help' ? 'active' : '') + '" data-act="help">How to Play</button></nav><div class="tools"><button class="icon-btn mobile-nav" aria-label="Chapters" data-act="chapters">' + ico('grid', 16) + '</button>' + tool('mute', prefs.mute ? 'Unmute audio' : 'Mute audio', prefs.mute ? 'mute' : 'sound') + tool('full', document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen', 'full') + tool('settings', 'Settings', 'settings') + '</div>';
        $('#footer').innerHTML = '<span class="save-status"><i class="status-dot"></i>' + (storageOK ? 'Local save active' : 'Session progress only') + '</span><div class="foot-links"><button data-act="help">' + ico('book', 14) + 'Field guide</button><button data-act="credits">' + ico('people', 14) + 'Credits</button></div>';
    }
    function clearTiming() {
        clearInterval(timerHandle);
        timerHandle = null;
        clearTimeout(timeout);
        writer?.kill();
        writer = null;
    }
    function close(restore = true) {
        if (!modal)
            return;
        overlay.replaceChildren();
        modal = '';
        World.pause(false);
        document.body.style.overflow = '';
        header();
        if (restore && lastFocus?.isConnected)
            lastFocus.focus();
    }
    function change(name) {
        clearTiming();
        World.detach();
        close(false);
        screen = name;
        phase = 'brief';
        busy = false;
        document.body.classList.remove('paused');
        window.scrollTo(0, 0);
        header();
        Sound.setSection(name === 'lesson' ? 'lesson' : name === 'adventure' && run().chapter === 6 ? 'boss' : name);
    }
    function showModal(id, title, content, wide = false) {
        if (!modal)
            lastFocus = document.activeElement;
        modal = id;
        World.pause(true);
        document.body.style.overflow = 'hidden';
        header();
        overlay.innerHTML = '<section class="modal ' + (wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div class="modal-head"><h2 id="dialog-title">' + title + '</h2>' + tool('close', 'Close dialog', 'close') + '</div>' + content + '</section>';
        overlay.querySelector('.modal-head button').focus({ preventScroll: true });
        if (!prefs.motion)
            gsap.from(overlay.firstElementChild, { y: 8, opacity: .4, duration: .17 });
    }
    function card(i) {
        const c = chapters[i], isLocked = i > saved.unlocked;
        return '<button class="chapter-card" data-act="preview" data-i="' + i + '" aria-label="Preview ' + c.name + '"><div class="card-art"><img src="assets/scenes/world-' + (i === 6 ? 8 : i + 1) + '.jpg" alt=""><span class="card-tag">CHAPTER ' + num(i + 1) + '</span>' + (isLocked ? '<span class="card-lock">' + ico('lock', 12) + '</span>' : '') + '</div><div class="card-body"><div><b>' + c.name + '</b><small>' + c.topic + '</small></div>' + ico('next', 17) + '</div></button>';
    }
    function home() {
        change('home');
        practice = null;
        app.innerHTML = '<section class="hero" aria-label="Blockbound main menu"><div id="world"></div><div class="scene-shade"></div><div class="hero-copy"><div class="eyebrow">Discrete Structures</div><h1>FUNCTIONS<br><span>&amp;</span> RELATIONS</h1><div class="hero-sub">THE BLOCKBOUND ADVENTURE</div><p class="hero-desc">An Interactive Discrete Structures Experience</p><div class="action-row">' + btn('presentation', saved.lessonVisited ? 'Resume Presentation' : 'Start Presentation', 'play', 'primary') + btn('campaign', saved.run.status === 'complete' ? 'View Results' : saved.started ? 'Resume Adventure' : 'Start Adventure', 'sword') + '</div><div class="hero-stats"><span>' + ico('book', 15) + '9 lesson chapters</span><i></i><span>' + ico('compass', 15) + '7 story encounters</span></div></div><div class="location">' + ico('pin', 20) + '<div><small>OVERWORLD</small><strong>Riftwood Valley</strong></div></div></section><section class="atlas-section"><div class="section-head"><div class="section-title">' + ico('layers', 24) + '<h2>Adventure chapters</h2></div><button class="text-btn" data-act="atlas">View all chapters ' + ico('arrow', 16) + '</button></div><div class="chapter-grid">' + [0, 1, 2].map(card).join('') + '</div></section>';
        World.attach($('#world'), 0, .18);
    }
    function library(tab = libraryTab) {
        libraryTab = tab;
        showModal('chapters', 'Chapter selection', '<div class="modal-tabs"><button data-act="libstory" class="' + (tab === 'adventure' ? 'active' : '') + '">' + ico('compass', 16) + 'Adventure</button><button data-act="liblesson" class="' + (tab === 'lessons' ? 'active' : '') + '">' + ico('book', 16) + 'Presentation</button></div>' + (tab === 'adventure' ? '<div class="chapter-grid">' + chapters.map((_, i) => card(i)).join('') + '</div>' : '<div class="chapter-list">' + lessons.map((ch, i) => '<button data-act="jump" data-i="' + i + '"><b>' + num(i + 1) + '</b>' + ch.title + ico('next', 14) + '</button>').join('') + '</div>'), true);
    }
    function preview(i) {
        const c = chapters[i], locked = i > saved.unlocked;
        showModal('preview', c.name, '<img class="preview-art" src="assets/scenes/world-' + (i === 6 ? 8 : i + 1) + '.jpg" alt="Voxel landscape at ' + c.place + '"><div class="eyebrow">CHAPTER ' + num(i + 1) + ' · ' + c.topic + '</div><p>' + c.line + '</p>' + (locked ? '<p style="margin-top:12px">' + ico('lock', 14) + ' Complete ' + chapters[i - 1].name + ' to unlock this encounter.</p>' : '') + '<div class="action-row">' + (locked ? btn('campaign', 'Continue your journey', 'play', 'primary') : btn('enterchapter', i === saved.run.chapter && saved.run.status !== 'complete' ? 'Enter chapter' : 'Replay chapter', 'play', 'primary', 'data-i="' + i + '"')) + btn('atlas', 'Chapter selection', 'grid') + '</div>');
    }
    function help() {
        showModal('help', 'Field guide', '<ul class="help-list"><li><b>Start Presentation</b>Meet Ivo, then teach nine chapters at your own pace. Slides never advance on their own. Use <kbd>←</kbd> <kbd>→</kbd> or the on-screen controls.</li><li><b>Explore the lesson</b>Select a source to trace its arrows. Switch representation tabs, reveal explanations, or advance a worked solution one step at a time.</li><li><b>Start Adventure</b>Choose a route with <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> or click an answer. Correct choices earn 100 points; mistakes cost one heart and up to 20 points.</li><li><b>Classroom controls</b><kbd>F</kbd> toggles fullscreen. <kbd>Esc</kbd> opens the journey menu or closes a dialog. The optional question timer is off by default and pauses in menus.</li><li><b>Checkpoints</b>Progress saves after each answer. Restore five hearts at the current question after a game over. Replaying a cleared chapter leaves your campaign unchanged.</li></ul>');
    }
    function credits() {
        showModal('credits', 'Credits', '<div class="eyebrow">THE BLOCKBOUND ADVENTURE</div><p>' + esc(data.credits) + '</p><div class="setting-group"><h3>Reporting group</h3><p>' + esc(data.groupMembers.length ? data.groupMembers.join(' · ') : 'Discrete Structures reporting team') + '</p><h3>World & sound</h3><p>Original procedural voxel environments, characters and synthesized audio. Built with Three.js and GSAP.</p><h3>Typography</h3><p>Jersey 10 and Barlow, distributed under the SIL Open Font License.</p></div>');
    }
    function settings() {
        const volume = (id, title) => '<div class="setting-row"><label for="p-' + id + '">' + title + '</label><span class="control"><input id="p-' + id + '" data-pref="' + id + '" type="range" min="0" max="100" value="' + prefs[id] + '"><output>' + prefs[id] + '%</output></span></div>';
        const check = (id, title) => '<div class="setting-row"><label for="p-' + id + '">' + title + '</label><input id="p-' + id + '" data-pref="' + id + '" type="checkbox" ' + (prefs[id] ? 'checked' : '') + '></div>';
        showModal('settings', 'Settings', '<div class="setting-group"><h3>Audio</h3>' + volume('master', 'Master volume') + volume('music', 'Music & ambience') + volume('sfx', 'Sound effects') + check('mute', 'Mute all audio') + '<h3>Display & classroom</h3><div class="setting-row"><span>Fullscreen</span><button class="chip" id="fs-setting" data-act="full">' + (document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen') + '</button></div><div class="setting-row"><label for="quality">Graphics quality</label><select id="quality" data-pref="quality">' + ['High', 'Low'].map(v => '<option ' + (prefs.quality === v ? 'selected' : '') + '>' + v + '</option>').join('') + '</select></div>' + check('motion', 'Reduce motion') + '<div class="setting-row"><label for="question-timer">Decision timer</label><select id="question-timer" data-pref="timer">' + [0, 20, 40, 60].map(v => '<option value="' + v + '" ' + (prefs.timer === v ? 'selected' : '') + '>' + (v ? v + ' seconds' : 'Off') + '</option>').join('') + '</select></div><div class="setting-row"><span>Saved campaign</span><button class="chip danger" data-act="resetconfirm">Reset progress</button></div></div>');
    }
    function typeLine(el, txt) {
        writer?.kill();
        if (prefs.motion) {
            el.textContent = txt;
            return;
        }
        const n = { v: 0 };
        el.setAttribute('aria-label', txt);
        el.textContent = '';
        writer = gsap.to(n, { v: txt.length, duration: Math.min(1.65, txt.length * .019), ease: 'none', onUpdate: () => el.textContent = txt.slice(0, Math.ceil(n.v)), onComplete: () => el.textContent = txt });
    }
    function intro(target) {
        intent = target;
        introStep = 0;
        change('intro');
        app.innerHTML = '<section class="stage"><div id="world"></div><div class="stage-top"><div class="hud-chapter"><span class="cap">PROLOGUE</span><strong>The Fractured Paths</strong></div><button class="chip" data-act="skipintro">Skip intro ' + ico('next', 14) + '</button></div><div class="dialog" id="dialog"></div></section>';
        World.attach($('#world'), 0, .1);
        introLine();
    }
    function introLine() {
        World.storyShot(introStep);
        const [name, line] = data.intro[introStep];
        $('#dialog').innerHTML = '<div class="dialog-meta"><div class="speaker">' + name + '</div><span class="slide-no">' + num(introStep + 1) + ' / ' + num(data.intro.length) + '</span></div><p class="line"></p><div class="action-row">' + btn('introNext', introStep === data.intro.length - 1 ? (intent === 'lesson' ? 'Open field notes' : 'Approach the crossing') : 'Continue', 'arrow', 'primary') + '</div>';
        typeLine($('#dialog .line'), line);
    }
    function endIntro() {
        if (intent === 'lesson')
            lesson(saved.slide);
        else
            beginAdventure();
    }
    function lesson(i) {
        change('lesson');
        slideIndex = integer(i, 0, slides.length - 1);
        saved.slide = slideIndex;
        saved.lessonVisited = true;
        save();
        revealed = false;
        renderLesson();
    }
    function renderLesson() {
        const s = slides[slideIndex], c = lessons[s.ci];
        document.body.classList.toggle('paused', paused);
        app.innerHTML = '<section class="lesson"><div class="lesson-toolbar"><span class="cap">' + ico('book', 15) + ' &nbsp; REPORTING MODE</span><div class="action-row"><button class="chip" data-act="lessonchapters">' + ico('grid', 15) + 'Chapters</button><button class="chip" data-act="notes" aria-pressed="' + notes + '">' + ico('notes', 15) + '<span class="optional">Notes</span></button><button class="chip" data-act="pause" aria-label="' + (paused ? 'Resume animations' : 'Pause animations') + '" aria-pressed="' + paused + '">' + ico(paused ? 'play' : 'pause', 14) + '<span class="optional">' + (paused ? 'Resume' : 'Pause') + '</span></button></div></div><div class="progress-track"><i style="width:' + ((slideIndex + 1) / slides.length * 100) + '%"></i></div><div class="lesson-grid"><article><div class="eyebrow">CHAPTER ' + num(s.ci + 1) + ' / 09 · ' + c.topic + '</div><h1>' + s.title + '</h1><p class="lesson-lead">' + s.body + '</p><button class="chip reveal" data-act="reveal" aria-expanded="' + revealed + '">' + ico('info', 15) + (revealed ? 'Hide explanation' : 'Reveal explanation') + '</button><p class="reveal-copy" ' + (revealed ? '' : 'hidden') + '>' + s.reveal + '</p></article><div class="visual-box" id="visual"></div></div><aside class="presenter-note" ' + (notes ? '' : 'hidden') + '><b>Presenter note:</b> ' + s.notes + '</aside><div class="lesson-nav">' + btn('prev', 'Previous', 'back', 'secondary', slideIndex === 0 ? 'disabled' : '') + '<span class="slide-no">SLIDE ' + num(slideIndex + 1) + ' / ' + num(slides.length) + '</span>' + btn('next', slideIndex === slides.length - 1 ? 'Enter adventure' : 'Next slide', 'arrow', 'primary') + '</div></section>';
        Fieldwork.attach($('#visual'), s.visual);
        if (!paused && !prefs.motion)
            gsap.from('.lesson-grid', { opacity: .35, y: 7, duration: .22 });
    }
    function campaign() {
        practice = null;
        if (saved.run.status === 'complete') {
            results();
            return;
        }
        if (!saved.started) {
            intro('adventure');
            return;
        }
        beginAdventure();
    }
    function beginAdventure() {
        change('adventure');
        const r = run(), c = chapters[r.chapter];
        if (!practice) {
            saved.started = true;
            save();
        }
        app.innerHTML = '<section class="stage"><div id="world"></div><div class="stage-top"><div class="hud-chapter"><span class="cap">' + (practice ? 'REPLAY' : 'CHAPTER ' + num(r.chapter + 1) + ' / 07') + '</span><strong>' + c.name + '</strong></div><div class="hud-box" id="vitals"></div></div><div class="dialog" id="dialog"></div></section>';
        if (EncounterFilms.has(r.chapter+1)) {
            $('.stage').insertAdjacentHTML('beforeend','<div class="film-controls" hidden><button class="chip" data-act="filmPause" aria-label="Pause cinematic">'+ico('pause',13)+'</button><button class="chip" data-act="filmSkip">Skip scene <kbd>S</kbd></button></div><div class="film-caption" hidden><b>IVO</b><span></span></div>');
            $('#world').addEventListener('film-line',event=>{
                const caption=$('.film-caption');
                if (!caption) return;
                caption.querySelector('b').textContent=event.detail.speaker;
                caption.querySelector('span').textContent=event.detail.line;
                caption.hidden=!event.detail.line;
            });
        }
        World.attach($('#world'), r.chapter === 6 ? 8 : r.chapter + 1, 0);
        World.setPhase(r.round,r.last??-1);
        if (['pass', 'fail', 'over'].includes(r.status))
            World.restoreOutcome(r.status === 'pass', r.round);
        vitals();
        if (r.status === 'over')
            gameOver();
        else if (['pass', 'fail'].includes(r.status))
            feedback();
        else if (EncounterFilms.has(r.chapter+1)) {
            phase='arrival';busy=true;filmControls(true);
            World.playFilm('approach',()=>{
                busy=false;filmControls(false);briefing();
            });
        } else
            briefing();
    }
    function filmControls(playing) {
        const controls=$('.film-controls');
        if (!controls) return;
        $('.stage').classList.toggle('is-filming',playing);
        controls.hidden=!playing;
        $('#dialog').hidden=playing;
        if (!playing) $('.film-caption').hidden=true;
    }
    function vitals() {
        const r = run();
        $('#vitals').innerHTML = '<span class="hp" aria-label="' + r.hearts + ' of five hearts">' + Array.from({ length: 5 }, (_, i) => '<span class="' + (i >= r.hearts ? 'empty' : '') + '">' + ico('heart', 17) + '</span>').join('') + '</span><span class="score">' + r.score + ' POINTS</span>';
    }
    function briefing() {
        const r = run(), c = chapters[r.chapter];
        phase = 'brief';
        $('#dialog').className = 'dialog';
        $('#dialog').innerHTML = '<div class="dialog-meta"><div class="speaker">' + c.speaker + '</div><span class="round-label">' + c.place + '</span></div><p class="line"></p><div class="action-row">' + btn('question', r.round ? 'Resume encounter' : 'Investigate', 'compass', 'primary') + '</div>';
        if (EncounterFilms.has(r.chapter+1)) {
            // Keep the spoken line readable for discussion without making Ivo
            // perform it twice when the arrival hands control to the presenter.
            $('#dialog .line').textContent=c.line;
            World.filmDialogue('');
        } else typeLine($('#dialog .line'), c.line);
    }
    function question() {
        clearTiming();
        const r = run(), c = chapters[r.chapter], q = c.questions[r.round];
        r.status = 'ready';
        r.last = null;
        if (!practice)
            save();
        phase = 'choice';
        busy = false;
        $('#dialog').className = 'dialog';
        $('#dialog').style.visibility = '';
        $('#dialog').innerHTML = '<div class="dialog-meta"><div class="speaker">' + c.speaker + '</div><span class="slide-no">DECISION ' + num(r.round + 1) + ' / ' + num(c.questions.length) + '</span></div><p class="line">' + q.prompt + '</p>' + (q.visual ? '<div class="compact-map" id="challenge-map"></div>' : '') + '<div class="choices">' + q.choices.map((v, i) => '<button class="choice" data-act="answer" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd>' + v + '</button>').join('') + '</div><div id="timer"></div>';
        if (q.visual)
            Fieldwork.attach($('#challenge-map'), q.visual);
        if (EncounterFilms.has(r.chapter+1)) World.filmDialogue(q.prompt);
        startTimer();
    }
    function startTimer() {
        clearInterval(timerHandle);
        timerHandle = null;
        const el = $('#timer');
        if (!el)
            return;
        el.replaceChildren();
        if (!prefs.timer)
            return;
        remaining = prefs.timer * 1000;
        el.innerHTML = '<div class="timer-caption">Decision time <span>'+prefs.timer+' s</span></div><div class="timer-bar" role="progressbar" aria-label="Seconds remaining" aria-valuemin="0" aria-valuemax="'+prefs.timer+'" aria-valuenow="'+prefs.timer+'"><i style="width:100%"></i></div>';
        let previous = performance.now();
        timerHandle = setInterval(() => {
            let now = performance.now(), elapsed = now - previous;
            previous = now;
            if (modal || document.hidden || busy || phase !== 'choice')
                return;
            remaining -= Math.min(elapsed, 500);
            const seconds = Math.max(0, Math.ceil(remaining / 1000));
            el.querySelector('span').textContent = seconds + ' s';
            el.querySelector('.timer-bar').setAttribute('aria-valuenow', seconds);
            el.querySelector('i').style.width = Math.max(0, remaining / (prefs.timer * 10)) + '%';
            if (remaining <= 0)
                answer(-1);
        }, 100);
    }
    function answer(i) {
        if (screen !== 'adventure' || phase !== 'choice' || busy || modal)
            return;
        const r = run(), q = chapters[r.chapter].questions[r.round], correct = i === q.answer;
        busy = true;
        phase = 'acting';
        clearTiming();
        r.last = i;
        r.good += Number(correct);
        r.bad += Number(!correct);
        r.hearts -= Number(!correct);
        r.score = Math.max(0, r.score + (correct ? 100 : -20));
        r.status = correct ? 'pass' : r.hearts ? 'fail' : 'over';
        if (!practice)
            save();
        // Commit once above, including on reload. Reveal the new HUD totals
        // after Ivo lands or surfaces, not before the audience sees the outcome.
        if (EncounterFilms.has(r.chapter+1)) {World.setPhase(r.round,i);filmControls(true);}
        else vitals();
        $('#dialog').style.visibility = 'hidden';
        if (!EncounterFilms.has(r.chapter+1)) Sound.play(correct ? (r.chapter === 3 ? 'portal' : 'success') : 'failure');
        if (!correct && !EncounterFilms.has(r.chapter+1))
            timeout = setTimeout(() => Sound.play('damage'), 360);
        World.react(correct, r.round, () => {
            busy = false;
            if (screen !== 'adventure')
                return;
            if (EncounterFilms.has(r.chapter+1)) {filmControls(false);vitals();}
            $('#dialog').style.visibility = '';
            if (r.status === 'over')
                gameOver();
            else
                feedback();
        });
    }
    function reason() {
        const r = run(), q = chapters[r.chapter].questions[r.round];
        return r.last === -1 ? 'The decision window closed before a rune was selected. Take another look, or turn off the timer in Settings.' : q.why[r.last] || 'Return to the checkpoint to try again.';
    }
    function feedback() {
        const r = run(), correct = r.status === 'pass';
        phase = 'feedback';
        $('#dialog').className = 'dialog ' + (correct ? 'feedback' : 'failure');
        $('#dialog').innerHTML = '<div class="dialog-meta"><span class="speaker">' + (correct ? 'Path restored' : 'Connection disrupted') + '</span><span class="slide-no">' + (correct ? '+100 POINTS' : '−1 HEART') + '</span></div><p class="line">' + reason() + '</p><div class="action-row">' + btn(correct ? 'advance' : 'retry', correct ? (r.chapter === 6 && r.round === chapters[6].questions.length - 1 ? 'Restore the world' : 'Continue') : 'Retry decision', correct ? 'arrow' : 'reset', 'primary') + '</div>';
    }
    function gameOver() {
        phase = 'over';
        $('#dialog').className = 'dialog failure';
        $('#dialog').innerHTML = '<div class="eyebrow">CONNECTION LOST</div><h2 class="panel-title">The path goes dark.</h2><p class="small-line">' + reason() + '</p><p class="line">Your checkpoint holds. Restore five hearts and try this decision again.</p><div class="action-row">' + btn('restore', 'Restore checkpoint', 'reset', 'primary') + btn('lessonchapters', 'Review the lesson', 'book') + '</div>';
        if (!prefs.motion)
            gsap.from('#dialog', { opacity: .25, duration: .7 });
    }
    function advance() {
        const r = run();
        if (busy || r.status !== 'pass')
            return;
        const end = r.round === chapters[r.chapter].questions.length - 1;
        if (end && practice) {
            practice = null;
            home();
            library('adventure');
            note('Chapter replay complete. Campaign unchanged.');
            return;
        }
        if (end && r.chapter === 6) {
            r.status = 'complete';
            save();
            results(true);
            return;
        }
        r.status = 'ready';
        r.last = null;
        if (end) {
            r.chapter++;
            r.round = 0;
            saved.unlocked = Math.max(saved.unlocked, r.chapter);
            save();
            beginAdventure();
        }
        else {
            r.round++;
            if (!practice)
                save();
            World.reset();
            World.setPhase(r.round,r.last??-1);
            if (r.chapter===5 && EncounterFilms.has(6)) {
                phase='arrival';busy=true;filmControls(true);
                World.playFilm('approach',()=>{filmControls(false);question();});
            } else question();
        }
    }
    function results(animate = false) {
        change('results');
        const r = saved.run, total = r.good + r.bad;
        Sound.setSection('victory');
        if (animate)
            Sound.play('victory');
        const stats = [['Questions answered', total], ['Correct', r.good], ['Incorrect', r.bad], ['Accuracy', total ? Math.round(r.good / total * 100) + '%' : '—'], ['Hearts remaining', r.hearts + ' / 5'], ['Final score', r.score]];
        app.innerHTML = '<section class="results"><div id="world"></div><article class="result-panel"><div class="eyebrow">ADVENTURE COMPLETE</div><h1>The world is restored.</h1><p>Every connection has a meaning. Every function follows a rule. Every choice has a consequence.</p><div class="results-grid">' + stats.map(([l, v]) => '<div><b>' + v + '</b><small>' + l + '</small></div>').join('') + '</div>' + btn('thanks', 'Finish the journey', 'arrow', 'primary') + '</article></section>';
        World.attach($('#world'), 7, .2);
        if (animate) {
            World.react(true, 0, () => {});
            if (!prefs.motion) gsap.from('.result-panel', {autoAlpha: 0, y: 14, delay: 1.5, duration: .6});
        }
    }
    function thanks() {
        change('thanks');
        app.innerHTML = '<section class="results"><div id="world"></div><article class="result-panel"><div class="eyebrow">THE BLOCKBOUND ADVENTURE</div><h1>Thank You for Listening</h1><p>' + esc(data.groupMembers.length ? data.groupMembers.join(' · ') : 'The Discrete Structures reporting team') + '</p><div class="action-row">' + btn('home', 'Main menu', 'home', 'primary') + btn('results', 'Adventure results', 'flag') + '</div></article></section>';
        World.attach($('#world'), 7, .1);
    }
    async function fullscreen() {
        try {
            if (document.fullscreenElement)
                await document.exitFullscreen();
            else
                await document.documentElement.requestFullscreen();
        }
        catch (e) {
            note('Fullscreen is unavailable here. Open the page in a browser window.');
        }
    }
    function action(a, i) {
        if (!a)
            return;
        Sound.start();
        Sound.play('click');
        switch (a) {
            case 'filmPause':
                showModal('pause','Cinematic paused','<div class="action-row">'+btn('close','Resume scene','play','primary')+btn('settings','Settings','settings')+btn('home','Main menu','home')+'</div>');
                break;
            case 'filmSkip':
                if (!modal && busy && EncounterFilms.has(run().chapter+1)) World.skipCinematic();
                break;
            case 'home':
                home();
                break;
            case 'close':
                close();
                break;
            case 'help':
                help();
                break;
            case 'credits':
                credits();
                break;
            case 'settings':
                settings();
                break;
            case 'full':
                fullscreen();
                break;
            case 'mute':
                prefs.mute = !prefs.mute;
                write(optionsKey, prefs);
                audioPrefs();
                header();
                note(prefs.mute ? 'Audio muted' : 'Audio enabled');
                break;
            case 'chapters':
                library(screen === 'lesson' ? 'lessons' : 'adventure');
                break;
            case 'atlas':
            case 'libstory':
                library('adventure');
                break;
            case 'lessonchapters':
            case 'liblesson':
                library('lessons');
                break;
            case 'preview':
                preview(i);
                break;
            case 'presentation':
                saved.lessonVisited ? lesson(saved.slide) : intro('lesson');
                break;
            case 'campaign':
                campaign();
                break;
            case 'jump':
                lesson(slides.findIndex(s => s.ci === i));
                break;
            case 'enterchapter':
                if (i > saved.unlocked)
                    break;
                if (i !== saved.run.chapter || saved.run.status === 'complete')
                    practice = { ...freshRun(), chapter: i };
                else
                    practice = null;
                beginAdventure();
                break;
            case 'introNext':
                if (++introStep >= data.intro.length)
                    endIntro();
                else
                    introLine();
                break;
            case 'skipintro':
                endIntro();
                break;
            case 'prev':
                if (slideIndex > 0)
                    lesson(slideIndex - 1);
                break;
            case 'next':
                if (slideIndex === slides.length - 1) {
                    practice = null;
                    saved.run.status === 'complete' ? results() : beginAdventure();
                }
                else
                    lesson(slideIndex + 1);
                break;
            case 'reveal':
                revealed = !revealed;
                $('.reveal-copy').hidden = !revealed;
                $('.reveal').innerHTML = ico('info', 15) + (revealed ? 'Hide explanation' : 'Reveal explanation');
                $('.reveal').setAttribute('aria-expanded', revealed);
                break;
            case 'notes':
                notes = !notes;
                $('.presenter-note').hidden = !notes;
                $('[data-act="notes"]').setAttribute('aria-pressed', notes);
                break;
            case 'pause':
                paused = !paused;
                document.body.classList.toggle('paused', paused);
                gsap.getTweensOf('.lesson-grid,.machine-token').forEach(t => paused ? t.pause() : t.resume());
                $('[data-act="pause"]').innerHTML = ico(paused ? 'play' : 'pause', 14) + '<span class="optional">' + (paused ? 'Resume' : 'Pause') + '</span>';
                $('[data-act="pause"]').setAttribute('aria-pressed', paused);
                $('[data-act="pause"]').setAttribute('aria-label', paused ? 'Resume animations' : 'Pause animations');
                break;
            case 'question':
                if (phase === 'brief')
                    question();
                break;
            case 'answer':
                answer(i);
                break;
            case 'retry':
            case 'restore':
                if (busy || (a==='restore'?phase!=='over':phase!=='feedback' || run().status!=='fail')) break;
                if (a === 'restore')
                    run().hearts = 5;
                World.reset();
                World.setPhase(run().round);
                vitals();
                question();
                break;
            case 'advance':
                advance();
                break;
            case 'results':
                results();
                break;
            case 'thanks':
                thanks();
                break;
            case 'resetconfirm':
                showModal('confirm', 'Reset saved progress?', '<p>This clears lesson position, chapter unlocks, and campaign results on this device. Your audio and display settings stay unchanged.</p><div class="action-row">' + btn('settings', 'Keep progress', 'back', 'primary') + btn('reset', 'Reset progress', 'reset') + '</div>');
                break;
            case 'reset':
                saved = freshSave();
                save();
                slideIndex = 0;
                practice = null;
                home();
                note('Campaign progress reset.');
                break;
        }
    }
    document.addEventListener('click', e => {
        const t = e.target.closest('[data-act]');
        if (t && !t.disabled) {
            action(t.dataset.act, Number(t.dataset.i));
            return;
        }
        if (e.target === overlay)
            close();
    });
    document.addEventListener('pointerover', e => {
        const t = e.target.closest('button');
        if (t && !t.contains(e.relatedTarget) && !t.disabled)
            Sound.play('hover');
    });
    document.addEventListener('input', e => {
        const t = e.target, id = t.dataset.pref;
        if (!id)
            return;
        Sound.start();
        prefs[id] = t.type === 'checkbox' ? t.checked : t.type === 'range' || id === 'timer' ? Number(t.value) : t.value;
        if (t.type === 'range')
            t.nextElementSibling.textContent = t.value + '%';
        write(optionsKey, prefs);
        audioPrefs();
        header();
        if (id === 'timer' && phase === 'choice')
            startTimer();
    });
    document.addEventListener('fullscreenchange', () => {
        header();
        if ($('#fs-setting'))
            $('#fs-setting').textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen';
    });
    document.addEventListener('keydown', e => {
        if (e.altKey || e.ctrlKey || e.metaKey || e.repeat)
            return;
        if (modal) {
            if (e.key === 'Escape') {
                e.preventDefault();
                close();
            }
            else if (e.key === 'Tab') {
                const all = [...overlay.querySelectorAll('button:not(:disabled),input,select,[tabindex="0"]')];
                if (e.shiftKey && document.activeElement === all[0]) {
                    e.preventDefault();
                    all.at(-1)?.focus();
                }
                else if (!e.shiftKey && document.activeElement === all.at(-1)) {
                    e.preventDefault();
                    all[0]?.focus();
                }
            }
            return;
        }
        if (e.target.matches?.('input,select,textarea'))
            return;
        if (e.key.toLowerCase()==='s' && screen==='adventure' && busy && EncounterFilms.has(run().chapter+1)) {
            e.preventDefault();action('filmSkip');return;
        }
        if (e.key.toLowerCase() === 'f') {
            e.preventDefault();
            action('full');
            return;
        }
        if (e.key === 'Escape' && screen !== 'home') {
            showModal('pause', 'Journey menu', '<div class="action-row">' + btn('close', 'Return to journey', 'play', 'primary') + btn('home', 'Main menu', 'home') + btn('settings', 'Settings', 'settings') + '</div>');
            return;
        }
        if (screen === 'lesson' && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
            action(e.key === 'ArrowRight' ? 'next' : 'prev');
        }
        if (screen === 'adventure' && phase === 'choice' && /^[1-3]$/.test(e.key)) {
            e.preventDefault();
            action('answer', Number(e.key) - 1);
        }
    });
    audioPrefs();
    home();
})();
