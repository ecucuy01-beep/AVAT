/* ============================================
   AVAT — Scroll-Triggered Animations
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

    // ── Theme Toggle (Day/Night Mode) ──
    const themeToggle = document.getElementById('themeToggle');
    const themeToggleMobile = document.getElementById('themeToggleMobile');
    const root = document.documentElement;

    // Check saved preference or system preference
    function getPreferredTheme() {
        const saved = localStorage.getItem('avat-theme');
        if (saved) return saved;
        return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }

    function setTheme(theme) {
        root.setAttribute('data-theme', theme);
        localStorage.setItem('avat-theme', theme);
    }

    function toggleTheme() {
        const current = root.getAttribute('data-theme') || 'dark';
        setTheme(current === 'dark' ? 'light' : 'dark');
    }

    // Initialize theme
    setTheme(getPreferredTheme());

    // Listen for toggle clicks
    themeToggle?.addEventListener('click', toggleTheme);
    themeToggleMobile?.addEventListener('click', toggleTheme);

    // Listen for system preference changes
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
        if (!localStorage.getItem('avat-theme')) {
            setTheme(e.matches ? 'light' : 'dark');
        }
    });

    // ── Navigation Scroll Effect ──
    const nav = document.getElementById('nav');
    let lastScroll = 0;

    const handleNavScroll = () => {
        const scrollY = window.scrollY;
        nav.classList.toggle('scrolled', scrollY > 50);
        lastScroll = scrollY;
    };

    window.addEventListener('scroll', handleNavScroll, { passive: true });

    // ── Mobile Menu ──
    const menuBtn = document.getElementById('menuBtn');
    const mobileMenu = document.getElementById('mobileMenu');

    menuBtn?.addEventListener('click', () => {
        mobileMenu.classList.toggle('open');
        menuBtn.classList.toggle('active');
    });

    // Close mobile menu on link click
    mobileMenu?.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            mobileMenu.classList.remove('open');
            menuBtn.classList.remove('active');
        });
    });

    // ── Scroll Reveal (Intersection Observer) ──
    const revealElements = document.querySelectorAll('.scroll-reveal');

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const delay = parseInt(entry.target.dataset.delay) || 0;
                setTimeout(() => {
                    entry.target.classList.add('visible');
                }, delay);
                revealObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.15,
        rootMargin: '0px 0px -60px 0px'
    });

    revealElements.forEach(el => revealObserver.observe(el));

    // ── Word-by-Word Reveal for Statement ──
    const statementEl = document.querySelector('.scroll-reveal-words');

    if (statementEl) {
        const text = statementEl.textContent.trim();
        statementEl.innerHTML = '';

        const words = text.split(/\s+/);
        words.forEach((word, i) => {
            const span = document.createElement('span');
            span.className = 'word';
            span.textContent = word;
            statementEl.appendChild(span);

            // Add space between words
            if (i < words.length - 1) {
                statementEl.appendChild(document.createTextNode(' '));
            }
        });

        const wordEls = statementEl.querySelectorAll('.word');

        const wordObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    revealWords(wordEls);
                    wordObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.3 });

        wordObserver.observe(statementEl);
    }

    function revealWords(words) {
        words.forEach((word, i) => {
            setTimeout(() => {
                word.classList.add('revealed');
            }, i * 80);
        });
    }

    // ── Animated Number Counters ──
    const statNumbers = document.querySelectorAll('.stat-number[data-target]');

    const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                counterObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    statNumbers.forEach(el => counterObserver.observe(el));

    function animateCounter(el) {
        const target = parseFloat(el.dataset.target);
        const isDecimal = target % 1 !== 0;
        const duration = 2000;
        const startTime = performance.now();

        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Ease out quart
            const eased = 1 - Math.pow(1 - progress, 4);
            const current = target * eased;

            el.textContent = isDecimal
                ? current.toFixed(1)
                : Math.floor(current);

            if (progress < 1) {
                requestAnimationFrame(update);
            } else {
                el.textContent = isDecimal ? target.toFixed(1) : target;
            }
        }

        requestAnimationFrame(update);
    }

    // ── Smooth Scroll for Anchor Links ──
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', (e) => {
            const id = anchor.getAttribute('href');
            if (id === '#') return;

            const target = document.querySelector(id);
            if (target) {
                e.preventDefault();
                const offset = 80;
                const top = target.getBoundingClientRect().top + window.scrollY - offset;

                window.scrollTo({
                    top,
                    behavior: 'smooth'
                });
            }
        });
    });

    // ── Parallax Scroll on Hero Orb ──
    const heroOrb = document.getElementById('heroOrb');
    const heroGradient = document.querySelector('.hero-gradient');
    const heroContent = document.querySelector('.hero-content');

    function handleHeroParallax() {
        const scrollY = window.scrollY;
        const windowH = window.innerHeight;
        const scrollRatio = Math.min(scrollY / windowH, 1.5);

        if (heroOrb) {
            // Orb moves UP faster than scroll (parallax) + slight scale down + fade
            const orbY = -50 + scrollRatio * -80;
            const orbScale = 1 - scrollRatio * 0.3;
            const orbOpacity = 1 - scrollRatio * 1.2;
            heroOrb.style.transform = `translate(-50%, ${orbY}%) scale(${Math.max(orbScale, 0.5)})`;
            heroOrb.style.opacity = Math.max(orbOpacity, 0);
        }

        if (heroGradient) {
            // Gradient parallax (slower)
            heroGradient.style.transform = `translateY(${scrollY * 0.3}px)`;
        }

        if (heroContent) {
            // Content fades out on scroll
            const contentOpacity = 1 - scrollRatio * 1.5;
            const contentY = scrollY * 0.4;
            heroContent.style.transform = `translateY(${contentY}px)`;
            heroContent.style.opacity = Math.max(contentOpacity, 0);
        }
    }

    window.addEventListener('scroll', handleHeroParallax, { passive: true });

    // ── Mouse follow on orb (3D tilt) ──
    if (heroOrb) {
        window.addEventListener('mousemove', (e) => {
            if (window.scrollY > window.innerHeight) return; // skip if scrolled past hero
            const x = (e.clientX / window.innerWidth - 0.5) * 30;
            const y = (e.clientY / window.innerHeight - 0.5) * 30;
            const orbInner = heroOrb.querySelector('.hero-orb');
            if (orbInner) {
                orbInner.style.transform = `rotateY(${x}deg) rotateX(${-y}deg)`;
            }
            // Also move the gradient
            if (heroGradient && window.scrollY < 10) {
                heroGradient.style.transform = `translate(${x * 0.7}px, ${y * 0.7}px)`;
            }
        }, { passive: true });
    }

    // ── Contact Form ──
    const form = document.getElementById('contactForm');
    form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const btn = form.querySelector('button[type="submit"]');
        const originalText = btn.textContent;
        btn.textContent = 'Sending...';
        btn.disabled = true;

        const formData = new FormData(form);

        fetch('https://formsubmit.co/ajax/Andrei@avat.network', {
            method: 'POST',
            body: formData,
            headers: {
                'Accept': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            btn.textContent = 'Thank You!';
            btn.style.background = '#30d158';

            setTimeout(() => {
                btn.textContent = originalText;
                btn.style.background = '';
                btn.disabled = false;
                form.reset();
            }, 3000);
        })
        .catch(error => {
            console.error('Error submitting form:', error);
            btn.textContent = 'Error. Try Again.';
            btn.style.background = '#ff3b30';

            setTimeout(() => {
                btn.textContent = originalText;
                btn.style.background = '';
                btn.disabled = false;
            }, 3000);
        });
    });

    // ── Back to Top Button ──
    const backToTop = document.getElementById('backToTop');

    window.addEventListener('scroll', () => {
        backToTop?.classList.toggle('visible', window.scrollY > window.innerHeight);
    }, { passive: true });

    backToTop?.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // ── Magnetic Button Effect ──
    const magneticBtns = document.querySelectorAll('.btn-primary, .btn-ghost, .nav-cta');

    magneticBtns.forEach(btn => {
        btn.addEventListener('mousemove', (e) => {
            const rect = btn.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            btn.style.transform = `translate(${x * 0.15}px, ${y * 0.15}px)`;
        });

        btn.addEventListener('mouseleave', () => {
            btn.style.transform = '';
        });
    });

    // ── Tilt Effect on Why Cards ──
    const tiltCards = document.querySelectorAll('.why-card');

    tiltCards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            card.style.transform = `translateY(-4px) perspective(600px) rotateX(${-y * 5}deg) rotateY(${x * 5}deg)`;
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = '';
        });
    });

});
