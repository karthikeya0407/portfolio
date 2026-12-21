/* =====================================================
   K. Karthikeya Sharma - Portfolio scripts
   ===================================================== */
(function () {
    'use strict';
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // API base: same origin when served by the backend, localhost:8000 when index.html is opened as a file
    var API = location.protocol === 'file:' ? 'http://localhost:8000' : '';
    var TO_EMAIL = 'karthikeya04.11.05@gmail.com';

    /* ---------- header, progress, back-to-top ---------- */
    var header = $('#header'), progress = $('#progress'), toTop = $('#to-top');
    function onScroll() {
        var y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
        header.classList.toggle('scrolled', y > 40);
        progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
        toTop.classList.toggle('show', y > 700);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- mobile menu ---------- */
    var menuBtn = $('#menu-btn'), nav = $('#nav');
    function setMenu(open) {
        nav.classList.toggle('open', open);
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        menuBtn.innerHTML = open ? "<i class='bx bx-x'></i>" : "<i class='bx bx-menu'></i>";
    }
    menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

    /* ---------- active nav link ---------- */
    var links = $$('.nav a[href^="#"]');
    var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
            if (en.isIntersecting) {
                links.forEach(function (l) { l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id); });
            }
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (l) { var s = $(l.getAttribute('href')); if (s) spy.observe(s); });

    /* ---------- reveal on scroll ---------- */
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(function (el, i) { el.style.transitionDelay = ((i % 4) * 0.08) + 's'; io.observe(el); });

    /* ---------- typing role ---------- */
    var roleEl = $('#role');
    var roles = ['AI Application Engineer', 'LLM & RAG Developer', 'Agentic AI Builder', 'Full-Stack Developer'];
    if (reduce) { roleEl.textContent = roles[0]; }
    else {
        var ri = 0, ci = 0, del = false;
        (function type() {
            var word = roles[ri];
            roleEl.textContent = word.slice(0, ci);
            var wait = del ? 45 : 95;
            if (!del && ci === word.length) { del = true; wait = 1500; }
            else if (del && ci === 0) { del = false; ri = (ri + 1) % roles.length; wait = 350; }
            else { ci += del ? -1 : 1; }
            setTimeout(type, wait);
        })();
    }

    /* ---------- count-up numbers ---------- */
    var counters = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            var el = en.target, target = +el.dataset.count, t0 = null;
            counters.unobserve(el);
            if (reduce) { el.textContent = target; return; }
            (function step(ts) {
                if (!t0) t0 = ts;
                var p = Math.min((ts - t0) / 1400, 1);
                el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
                if (p < 1) requestAnimationFrame(step);
            })(performance.now());
        });
    }, { threshold: 0.5 });
    $$('[data-count]').forEach(function (el) { counters.observe(el); });

    /* ---------- hero network canvas (light 2D) ---------- */
    (function () {
        var cv = $('#net'); if (!cv || reduce) return;
        var ctx = cv.getContext('2d'), w, h, pts = [], visible = true;
        var mobile = window.innerWidth < 800, N = mobile ? 26 : 56;
        function size() { w = cv.width = cv.offsetWidth; h = cv.height = cv.offsetHeight; }
        size(); window.addEventListener('resize', size);
        for (var i = 0; i < N; i++) pts.push({ x: Math.random() * 1400, y: Math.random() * 900, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35 });
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(cv);
        (function draw() {
            if (visible) {
                ctx.clearRect(0, 0, w, h);
                for (var i = 0; i < N; i++) {
                    var p = pts[i];
                    p.x += p.vx; p.y += p.vy;
                    if (p.x < 0 || p.x > w) p.vx *= -1;
                    if (p.y < 0 || p.y > h) p.vy *= -1;
                    ctx.fillStyle = 'rgba(90,214,160,.9)';
                    ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 6.283); ctx.fill();
                    for (var j = i + 1; j < N; j++) {
                        var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d = dx * dx + dy * dy;
                        if (d < 18000) {
                            ctx.strokeStyle = 'rgba(90,214,160,' + (0.28 * (1 - d / 18000)) + ')';
                            ctx.lineWidth = 1;
                            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
                        }
                    }
                }
            }
            requestAnimationFrame(draw);
        })();
    })();

    /* ---------- contact form (talks to the backend) ---------- */
    var form = $('#contact-form'), note = $('#form-note'), btn = $('#send-btn');
    var val = function (id) { return document.getElementById(id).value.trim(); };
    function setNote(msg, ok) { note.textContent = msg; note.className = 'form-note ' + (ok ? 'ok' : 'err'); }
    function mark(id, bad) { document.getElementById(id).classList.toggle('invalid', bad); }
    ['first', 'email', 'message'].forEach(function (id) {
        document.getElementById(id).addEventListener('input', function () { mark(id, false); });
    });

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (val('website')) return; // honeypot: bots only
        var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'));
        mark('first', !val('first')); mark('email', !emailOk); mark('message', !val('message'));
        if (!val('first') || !emailOk || !val('message')) {
            setNote('Please fill in your first name, a valid email and a message.', false);
            return;
        }
        var label = btn.innerHTML;
        btn.disabled = true; btn.textContent = 'Sending...'; setNote('', true);

        fetch(API + '/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ first_name: val('first'), last_name: val('last'), email: val('email'), message: val('message'), website: val('website') })
        }).then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (data) {
                if (res.status === 429) throw new Error(data.detail || 'Too many messages. Please try again later.');
                if (!res.ok) throw new Error('failed');
                form.reset();
                setNote(data.detail || 'Thank you! Your message has been sent.', true);
            });
        }).catch(function (err) {
            if (err && err.message && err.message !== 'failed' && err.message !== 'Failed to fetch') { setNote(err.message, false); return; }
            // fallback: open the visitor's email app so nothing is lost
            var body = val('message') + '\n\nFrom: ' + val('first') + ' ' + val('last') + ' (' + val('email') + ')';
            window.location.href = 'mailto:' + TO_EMAIL + '?subject=' + encodeURIComponent('Portfolio message from ' + val('first')) + '&body=' + encodeURIComponent(body);
            setNote('Could not send directly, opening your email app instead.', false);
        }).then(function () { btn.disabled = false; btn.innerHTML = label; });
    });

})();

/* =====================================================
   POLISH LAYER scripts
   ===================================================== */
(function () {
    'use strict';
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var touch = window.matchMedia('(hover: none)').matches;

    /* hero name: letter-by-letter reveal */
    var nm = $('#hero-name');
    if (nm && !reduce) {
        var lines = ['Karthikeya', 'Sharma'], n = 0;
        nm.innerHTML = lines.map(function (l) {
            return '<span class="ln" aria-hidden="true">' + l.split('').map(function (c) { return '<span class="ch" style="--i:' + (n++) + '">' + c + '</span>'; }).join('') + '</span>';
        }).join('');
    }

    /* hero: parallax for floating chips */
    var hero = $('#home');
    if (hero && !reduce && !touch) {
        hero.addEventListener('mousemove', function (e) {
            var r = hero.getBoundingClientRect();
            hero.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
            hero.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
        });
    }

    /* spotlight on dark sections */
    if (!touch) {
        $$('.section.dark').forEach(function (s) {
            s.addEventListener('mousemove', function (e) {
                var r = s.getBoundingClientRect();
                s.style.setProperty('--mx', (e.clientX - r.left) + 'px');
                s.style.setProperty('--my', (e.clientY - r.top) + 'px');
            });
        });
    }

    /* subtle 3D tilt on cards */
    if (!reduce && !touch) {
        $$('.project, .mini, .skill-card').forEach(function (c) {
            c.addEventListener('mousemove', function (e) {
                var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
                c.style.transition = 'transform .1s linear, box-shadow .35s, border-color .35s';
                c.style.transform = 'perspective(900px) rotateY(' + (x * 7) + 'deg) rotateX(' + (-y * 7) + 'deg) translateY(-8px)';
            });
            c.addEventListener('mouseleave', function () {
                c.style.transition = '';
                c.style.transform = '';
            });
        });
    }

    /* timeline line draws itself */
    var tl = $('.timeline');
    if (tl) {
        new IntersectionObserver(function (en, ob) {
            if (en[0].isIntersecting) { tl.classList.add('drawn'); ob.disconnect(); }
        }, { threshold: 0.15 }).observe(tl);
    }
})();


/* click the lamp to switch its light on / off */
(function () {
    var hero = document.getElementById('home'), hit = document.querySelector('.lamp-hit');
    if (hero && hit) hit.addEventListener('click', function () { hero.classList.toggle('lamp-off'); });
})();


/* keep the lamp in view on narrow screens */
(function () {
    var svg = document.querySelector('.hero-art svg');
    if (!svg) return;
    function fit() { svg.setAttribute('preserveAspectRatio', window.innerWidth < 800 ? 'xMaxYMax slice' : 'xMidYMax slice'); }
    fit(); window.addEventListener('resize', fit);
})();
