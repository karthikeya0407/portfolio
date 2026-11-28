var typed = new Typed(".text", {
    strings: ["AI Application Engineer", "LLM & RAG Developer", "Full-Stack Developer"],
    typeSpeed: 100,
    backSpeed: 60,
    backDelay: 1000,
    loop: true
});

const links = document.querySelectorAll('.navbar a');
const sections = [...links].map(a => document.querySelector(a.getAttribute('href')));
window.addEventListener('scroll', () => {
    const y = window.scrollY + 200;
    sections.forEach((s, i) => {
        if (s.offsetTop <= y && s.offsetTop + s.offsetHeight > y) {
            links.forEach(l => l.classList.remove('active'));
            links[i].classList.add('active');
        }
    });
});

const menu = document.getElementById('menu-icon');
menu.addEventListener('click', () => document.querySelector('.navbar').classList.toggle('open'));
links.forEach(l => l.addEventListener('click', () => document.querySelector('.navbar').classList.remove('open')));

// header gets a background once scrolled
const header = document.querySelector('.header');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 60);
window.addEventListener('scroll', onScroll); onScroll();

// ---- Contact form ----
const TO_EMAIL = 'karthikeya04.11.05@gmail.com';
// API base: same origin when served by the backend, localhost:8000 when index.html is opened as a file
const API = location.protocol === 'file:' ? 'http://localhost:8000' : '';
const form = document.getElementById('contact-form');
const note = document.getElementById('form-note');
const btn = document.getElementById('send-btn');
const val = id => document.getElementById(id).value.trim();

function setNote(msg, ok) {
    note.textContent = msg;
    note.className = 'form-note ' + (ok ? 'ok' : 'err');
}
function mark(id, bad) { document.getElementById(id).classList.toggle('invalid', bad); }

['first', 'email', 'message'].forEach(id =>
    document.getElementById(id).addEventListener('input', () => mark(id, false)));

form.addEventListener('submit', async e => {
    e.preventDefault();
    if (val('website')) return; // honeypot: bots only

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'));
    mark('first', !val('first'));
    mark('email', !emailOk);
    mark('message', !val('message'));
    if (!val('first') || !emailOk || !val('message')) {
        setNote('Please fill in your first name, a valid email and a message.', false);
        return;
    }

    btn.disabled = true; btn.textContent = 'Sending...';
    setNote('', true);
    try {
        const res = await fetch(API + '/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                first_name: val('first'), last_name: val('last'), email: val('email'),
                message: val('message'), website: val('website')
            })
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 429) throw new Error(data.detail || 'Too many messages');
        if (!res.ok) throw new Error('failed');
        form.reset();
        setNote(data.detail || 'Thank you! Your message has been sent.', true);
    } catch (err) {
        // fallback: open the visitor's email app
        const body = val('message') + '\n\nFrom: ' + val('first') + ' ' + val('last') + ' (' + val('email') + ')';
        window.location.href = 'mailto:' + TO_EMAIL + '?subject=' + encodeURIComponent('Portfolio message from ' + val('first')) + '&body=' + encodeURIComponent(body);
        setNote('Could not send directly, opening your email app instead.', false);
    } finally {
        btn.disabled = false; btn.textContent = 'Send';
    }
});


// ================= 3D UPGRADE =================
// scroll progress + reveal
const progress = document.getElementById('progress');
window.addEventListener('scroll', () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';
});
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
document.querySelectorAll('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 0.12 + 's'; io.observe(el); });

// cursor glow
const glow = document.querySelector('.cursor-glow');
window.addEventListener('mousemove', e => { glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px'; });

// 3D card tilt
document.querySelectorAll('.tilt').forEach(card => {
    card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.transitionDelay = '0s';
        card.style.transform = `perspective(900px) rotateY(${(x - .5) * 16}deg) rotateX(${(.5 - y) * 16}deg) translateZ(14px)`;
        card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%');
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
});

// Three.js scene: neural particle network + orbiting rings around the profile photo
(function () {
    if (typeof THREE === 'undefined') return;
    const canvas = document.getElementById('bg3d');
    const mobile = innerWidth < 800;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.z = 14;

    // particle network
    const N = mobile ? 55 : 130, R = 22;
    const pos = new Float32Array(N * 3), vel = [];
    for (let i = 0; i < N; i++) {
        pos[i*3] = (Math.random() - .5) * R * 1.8; pos[i*3+1] = (Math.random() - .5) * R; pos[i*3+2] = (Math.random() - .5) * 12;
        vel.push([(Math.random()-.5)*.012, (Math.random()-.5)*.012, (Math.random()-.5)*.006]);
    }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: .12, transparent: true, opacity: .9 }));
    scene.add(points);
    const maxL = N * N;
    const lpos = new Float32Array(maxL * 6);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lpos, 3).setUsage(THREE.DynamicDrawUsage));
    const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xaaaaaa, transparent: true, opacity: .28 }));
    scene.add(lines);

    // orbit rings + wireframe core around the photo
    const photo = new THREE.Group(); scene.add(photo);
    const mkRing = (r, t, col, rx, ry) => {
        const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 120), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .4 }));
        m.rotation.set(rx, ry, 0); photo.add(m); return m;
    };
    const ringA = mkRing(4.3, .025, 0xffffff, 1.2, .2);
    const ringB = mkRing(4.8, .02, 0xcccccc, .3, 1.1);
    const ringC = mkRing(5.3, .015, 0x888888, 1.9, -.6);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(6.2, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .08 }));
    photo.add(core);
    // ---- 3D AI brain: neural sphere + inner wireframe core + "AI" hologram ----
    const brain = new THREE.Group(); photo.add(brain);
    const BN = 110, BR = 3.3, bp = [];
    for (let i = 0; i < BN; i++) { // fibonacci sphere
        const y = 1 - (i / (BN - 1)) * 2, rr = Math.sqrt(1 - y * y), th = i * 2.399963;
        bp.push(new THREE.Vector3(Math.cos(th) * rr * BR, y * BR, Math.sin(th) * rr * BR));
    }
    const bpg = new THREE.BufferGeometry().setFromPoints(bp);
    brain.add(new THREE.Points(bpg, new THREE.PointsMaterial({ color: 0xffffff, size: .16, transparent: true, opacity: 1 })));
    const seg = [];
    for (let a = 0; a < BN; a++) for (let b = a + 1; b < BN; b++) if (bp[a].distanceTo(bp[b]) < 1.25) seg.push(bp[a], bp[b]);
    brain.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({ color: 0xdddddd, transparent: true, opacity: .55 })));
    const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 2), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .5 }));
    brain.add(inner);
    const solid = new THREE.Mesh(new THREE.SphereGeometry(3.2, 32, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .55 }));
    brain.add(solid); brain.children.unshift(brain.children.pop());
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const cx2 = cv.getContext('2d'); cx2.fillStyle = '#fff'; cx2.font = 'bold 150px Poppins, Arial'; cx2.textAlign = 'center'; cx2.textBaseline = 'middle';
    cx2.shadowColor = '#fff'; cx2.shadowBlur = 30; cx2.fillText('AI', 128, 134);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false }));
    label.scale.set(2.6, 2.6, 1); photo.add(label);
    // data pulses travelling over the network
    const pulses = Array.from({ length: 14 }, () => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        brain.add(m); return { m, a: Math.floor(Math.random() * BN), b: Math.floor(Math.random() * BN), t: Math.random() };
    });
    // floating cubes (data blocks)
    const cubes = [0, 1, 2, 3, 4, 5].map(i => {
        const c = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .5), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }));
        photo.add(c); return c;
    });

    // ---- extra 3D models: robot head, DNA helix, puzzle cube ----
    const W = (c, o) => new THREE.LineBasicMaterial({ color: c || 0xffffff, transparent: true, opacity: o || 1 });
    const edges = (geo, o) => new THREE.LineSegments(new THREE.EdgesGeometry(geo), W(0xffffff, o));
    const dark = new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: .85 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const robot = new THREE.Group();
    const headG = new THREE.BoxGeometry(3.6, 3.0, 3.2);
    robot.add(new THREE.Mesh(headG, dark), edges(headG));
    const place = (o, p, r) => { if (p) o.position.copy(p); if (r) o.rotation.copy(r); return o; };
    const faceG = new THREE.BoxGeometry(3.0, 1.5, .1); const face = new THREE.Mesh(faceG, new THREE.MeshBasicMaterial({ color: 0x111111 }));
    face.position.set(0, .25, 1.62); robot.add(face, place(edges(faceG, .8), face.position));
    const eyes = [-.75, .75].map(x => { const e = new THREE.Mesh(new THREE.BoxGeometry(.7, .45, .12), glowMat); e.position.set(x, .35, 1.7); robot.add(e); return e; });
    for (let i = -2; i <= 2; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.18, .35, .1), glowMat); m.position.set(i * .38, -.45, 1.68); robot.add(m); }
    [-1, 1].forEach(s => { const g = new THREE.CylinderGeometry(.5, .5, .5, 20); const ear = new THREE.Mesh(g, dark); ear.rotation.z = Math.PI / 2; ear.position.set(s * 2.05, .1, 0); robot.add(ear, place(edges(g), ear.position, ear.rotation)); });
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .9, 8), glowMat); ant.position.set(0, 1.95, 0);
    const antBall = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 16), glowMat); antBall.position.set(0, 2.5, 0);
    const neckG = new THREE.CylinderGeometry(.6, .8, .7, 16); const neck = new THREE.Mesh(neckG, dark); neck.position.y = -1.85;
    const bodyG = new THREE.BoxGeometry(4.2, 1.1, 2.4); const body = new THREE.Mesh(bodyG, dark); body.position.y = -2.7;
    robot.add(ant, antBall, neck, edges(neckG).translateY(-1.85), body, edges(bodyG).translateY(-2.7));
    robot.position.y = .3; photo.add(robot);

    const helix = new THREE.Group();
    const HN = 46;
    for (let i = 0; i < HN; i++) {
        const y = (i / (HN - 1) - .5) * 8.2, a = i * .42;
        const p1 = new THREE.Vector3(Math.cos(a) * 1.7, y, Math.sin(a) * 1.7), p2 = new THREE.Vector3(Math.cos(a + Math.PI) * 1.7, y, Math.sin(a + Math.PI) * 1.7);
        [p1, p2].forEach((p, k) => { const s = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 12), new THREE.MeshBasicMaterial({ color: k ? 0xaaaaaa : 0xffffff })); s.position.copy(p); helix.add(s); });
        helix.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([p1, p2]), W(0xffffff, .45)));
    }
    photo.add(helix);

    const cube = new THREE.Group(); const cubies = [];
    const cg = new THREE.BoxGeometry(1.05, 1.05, 1.05);
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
        const c = new THREE.Group(); c.add(new THREE.Mesh(cg, dark), edges(cg, .95)); c.position.set(x * 1.25, y * 1.25, z * 1.25);
        if (!x && !y && !z) c.add(new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .5), glowMat));
        cube.add(c); cubies.push(c);
    }
    photo.add(cube);

    const models = { brain: { g: brain, s: 1 }, robot: { g: robot, s: 0 }, helix: { g: helix, s: 0 }, cube: { g: cube, s: 0 } };
    let current = 'brain';
    window.__setModel = name => { current = name; };

    const orbs = [0xffffff, 0xcccccc, 0x888888].map((c, i) => {
        const o = new THREE.Mesh(new THREE.SphereGeometry(.16, 16, 16), new THREE.MeshBasicMaterial({ color: c }));
        photo.add(o); return o;
    });

    // floating 3D shapes in the page background
    const shapes = [];
    [[-9, -9, -4, 0], [9, -16, -3, 1], [-8, -26, -5, 2], [10, -34, -4, 0], [-9, -44, -3, 1], [8, -54, -5, 2]].forEach(([x, y, z, t]) => {
        const g = [new THREE.OctahedronGeometry(1.2), new THREE.TorusKnotGeometry(.9, .28, 80, 10), new THREE.TetrahedronGeometry(1.4)][t];
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: [0xffffff, 0x888888, 0xcccccc][t], wireframe: true, transparent: true, opacity: .35 }));
        m.position.set(x, y, z); scene.add(m); shapes.push(m);
    });

    let mx = 0, my = 0;
    addEventListener('mousemove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
    function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
    addEventListener('resize', resize); resize();

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t = 0;
    function frame() {
        t += .01;
        const unit = 2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.z / innerHeight; // world units per px
        // particles
        const p = pg.attributes.position.array;
        for (let i = 0; i < N; i++) {
            for (let k = 0; k < 3; k++) { p[i*3+k] += vel[i][k]; }
            if (Math.abs(p[i*3]) > R * .9) vel[i][0] *= -1;
            if (Math.abs(p[i*3+1]) > R * .5) vel[i][1] *= -1;
            if (Math.abs(p[i*3+2]) > 6) vel[i][2] *= -1;
        }
        pg.attributes.position.needsUpdate = true;
        let n = 0;
        for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
            const dx = p[i*3]-p[j*3], dy = p[i*3+1]-p[j*3+1], dz = p[i*3+2]-p[j*3+2];
            if (dx*dx + dy*dy + dz*dz < 14) {
                lpos.set([p[i*3], p[i*3+1], p[i*3+2], p[j*3], p[j*3+1], p[j*3+2]], n * 6); n++;
            }
        }
        lg.setDrawRange(0, n * 2); lg.attributes.position.needsUpdate = true;
        scene.rotation.y = mx * .25; scene.rotation.x = my * .15;
        // rings track the photo (about 72% across, 50% down the hero) and scroll away with the page
        camera.position.y = -scrollY * unit * .55;
        photo.position.set((.74 - .5) * innerWidth * unit, camera.position.y + scrollY * unit, 0);
        photo.scale.setScalar(Math.min(innerWidth / 1280, innerHeight / 720) * 1.15);
        photo.visible = scrollY < innerHeight * 1.2 && innerWidth > 800;
        for (const k in models) { const m = models[k]; m.s += ((k === current ? 1 : 0) - m.s) * .08; m.g.visible = m.s > .02; m.g.scale.setScalar(Math.max(m.s, .001)); }
        label.visible = current === 'brain' && models.brain.s > .5; label.material.opacity = models.brain.s;
        robot.rotation.y = Math.sin(t * .8) * .3 + mx * .9; robot.rotation.x = my * .5; robot.position.y = .3 + Math.sin(t * 2) * .15;
        eyes.forEach(e => e.scale.y = (Math.sin(t * 1.3) > .96) ? .1 : 1); antBall.scale.setScalar(1 + Math.sin(t * 6) * .25);
        helix.rotation.y = t * .6 + mx; helix.rotation.z = .25 + my * .3;
        cube.rotation.y = t * .5 + mx; cube.rotation.x = t * .35 + my;
        cubies.forEach((c, i) => { c.rotation.y = (c.position.y > .5) ? Math.sin(t * 1.2) * .5 : 0; });
        brain.rotation.y = t * .35 + mx * 1.2; brain.rotation.x = Math.sin(t * .4) * .25 + my * .8; inner.rotation.y = -t * .8; inner.rotation.z = t * .5;
        const pul = 1 + Math.sin(t * 3) * .03; inner.scale.setScalar(pul);
        pulses.forEach(q => { q.t += .02; if (q.t >= 1) { q.t = 0; q.a = q.b; q.b = Math.floor(Math.random() * BN); } q.m.position.lerpVectors(bp[q.a], bp[q.b], q.t); });
        cubes.forEach((c, i) => { const a = t * .7 + i * 1.047, r = 5.6 + Math.sin(t + i) * .4; c.position.set(Math.cos(a) * r, Math.sin(a * 1.3) * 2.8, Math.sin(a) * r * .6); c.rotation.x += .02; c.rotation.y += .03; });
        ringA.rotation.z = t * 1.2; ringB.rotation.z = -t * .9; ringC.rotation.z = t * .6; core.rotation.y = t * .3; core.rotation.x = t * .2;
        orbs.forEach((o, i) => { const a = t * (1.4 - i * .3) + i * 2.1, r = 4.3 + i * .5; o.position.set(Math.cos(a) * r, Math.sin(a) * r * Math.cos(1.2 - i * .4), Math.sin(a) * r * .5); });
        // background shapes: spin and scroll with parallax
        shapes.forEach((s, i) => { s.rotation.x += .004 + i * .0008; s.rotation.y += .006; });
        renderer.render(scene, camera);
        if (!still) requestAnimationFrame(frame);
    }
    frame();
})();


// ================= UNIQUE UPGRADE =================
// boot-sequence preloader
(function () {
    const loader = document.getElementById('loader'), out = document.getElementById('boot-text'), fill = document.getElementById('boot-fill');
    const lines = ['> booting karthikeya.portfolio ...', '> loading models ............ OK', '> connecting agents .......... OK', '> rendering 3D scene ......... OK', '> welcome.'];
    let i = 0, done = false;
    const finish = () => { if (done) return; done = true; loader.classList.add('done'); setTimeout(() => loader.remove(), 800); };
    document.body.style.overflow = 'hidden';
    const step = () => {
        if (i < lines.length) { out.textContent += lines[i++] + '\n'; fill.style.width = (i / lines.length * 100) + '%'; setTimeout(step, 330); }
        else setTimeout(() => { finish(); document.body.style.overflow = ''; }, 350);
    };
    step();
    setTimeout(() => { finish(); document.body.style.overflow = ''; }, 4000); // safety
})();

// custom cursor ring
const ring = document.querySelector('.cursor-ring');
let rx = 0, ry = 0, tx = 0, ty = 0;
addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; });
(function follow() { rx += (tx - rx) * .18; ry += (ty - ry) * .18; ring.style.left = rx + 'px'; ring.style.top = ry + 'px'; requestAnimationFrame(follow); })();
document.querySelectorAll('a, button, .chips span, .tilt, input, textarea').forEach(el => {
    el.addEventListener('mouseenter', () => ring.classList.add('big'));
    el.addEventListener('mouseleave', () => ring.classList.remove('big'));
});

// magnetic buttons
document.querySelectorAll('.magnetic, .contact-form .btn-box').forEach(b => {
    b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px) scale(1.06)`; });
    b.addEventListener('mouseleave', () => { b.style.transform = ''; });
});

// count-up stats
document.querySelectorAll('[data-count]').forEach(el => {
    const target = +el.dataset.count; let n = 0; const start = performance.now() + 2400;
    (function tick(now) {
        const p = Math.min(Math.max((now - start) / 1500, 0), 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
    })(performance.now());
});

// back to top
const toTop = document.getElementById('to-top');
addEventListener('scroll', () => toTop.classList.toggle('show', scrollY > 600));

// nav text scramble on hover
document.querySelectorAll('.navbar a').forEach(a => {
    const orig = a.textContent, chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ01';
    a.addEventListener('mouseenter', () => {
        let f = 0;
        const iv = setInterval(() => {
            a.textContent = orig.split('').map((c, i) => i < f ? c : chars[Math.floor(Math.random() * chars.length)]).join('');
            if (++f > orig.length) { clearInterval(iv); a.textContent = orig; }
        }, 40);
    });
});


// model switcher (hero 3D object)
(function () {
    const wrap = document.getElementById('model-switch'); if (!wrap) return;
    const btns = [...wrap.querySelectorAll('button')]; let auto = true, idx = 0;
    const pick = (name, manual) => { if (manual) auto = false; window.__setModel && window.__setModel(name); btns.forEach(b => b.classList.toggle('on', b.dataset.m === name)); };
    btns.forEach((b, i) => b.addEventListener('click', () => { idx = i; pick(b.dataset.m, true); }));
    setInterval(() => { if (!auto || scrollY > innerHeight) return; idx = (idx + 1) % btns.length; pick(btns[idx].dataset.m); }, 7000);
})();


// visit counter (backend)
fetch(API + '/api/visit', { method: 'POST' }).then(r => r.json()).then(d => {
    const el = document.getElementById('visits'); if (el) el.textContent = d.visits.toLocaleString();
}).catch(() => { const w = document.getElementById('visit-wrap'); if (w) w.style.display = 'none'; });
const rl = document.getElementById('resume-btn'); if (rl) rl.href = API + '/api/resume';
