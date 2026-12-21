/* GTRY motion: GSAP + ScrollTrigger + Lenis */
(function () {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ok = !RM && window.gsap && window.ScrollTrigger;
  let lenis = null;
  if (ok) {
    gsap.registerPlugin(ScrollTrigger);
    // HP / layar sentuh: pakai scroll bawaan, lebih ringan dan nggak nge-lag
    const touch = matchMedia('(pointer: coarse)').matches;
    if (window.Lenis && !touch) {
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, touchMultiplier: 1.4, prevent: (n) => !!(n.closest && n.closest('#modal,.sheet,.drawer,.evs,.tabs,.car')) });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    document.addEventListener('click', (e) => {
      const a = e.target.closest('nav.bn a'); if (a) gsap.fromTo(a, { scale: 0.85 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
      const b = e.target.closest('.btn,.mi,.ev'); if (b) gsap.fromTo(b, { scale: 0.96 }, { scale: 1, duration: 0.4, ease: 'back.out(2.5)' });
    });
  }
  const words = (el) => {
    if (!el || el.dataset.split) return [];
    el.dataset.split = '1';
    const out = [];
    const walk = (node) => [...node.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((w) => { if (!w) return; if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(w)); return; } const o = document.createElement('span'); o.className = 'wd'; const i = document.createElement('span'); i.textContent = w; o.appendChild(i); f.appendChild(o); out.push(i); });
        c.replaceWith(f);
      } else if (c.nodeType === 1) walk(c);
    });
    walk(el); return out;
  };
  window.Motion = {
    on: ok,
    top() { if (lenis) lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0); },
    stop() { lenis && lenis.stop(); }, start() { lenis && lenis.start(); },
    page(v) {
      if (!ok) return false;
      ScrollTrigger.getAll().forEach((t) => t.kill());
      const kids = [...v.children];
      const vh = innerHeight;
      const hb = v.querySelector('.hb');
      if (hb) {
        const art = hb.querySelector('.hb-art');
        gsap.fromTo(art, { scale: 1.25, opacity: 0 }, { scale: 1.08, opacity: 0.75, duration: 1.4, ease: 'expo.out' });
        gsap.to(art, { yPercent: 18, scale: 1.18, ease: 'none', scrollTrigger: { trigger: hb, start: 'top top', end: 'bottom top', scrub: true } });
        const w = words(hb.querySelector('.hb-t'));
        gsap.from(w, { yPercent: 110, duration: 0.8, ease: 'power4.out', stagger: 0.05, delay: 0.15 });
        gsap.from(hb.querySelectorAll('.hb-k,.hb-s,.hb-st span,.hb-in .row .btn,.hb .av'), { y: 18, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06, delay: 0.3 });
      }
      let cs = null;
      const db = v.querySelector('.db') || (document.body.dataset.route === '' ? v : null);
      if (db) {
        cs = db === v ? [...v.querySelectorAll(':scope > .card, :scope > .bar, :scope > a.row, :scope > div[style*="border-radius:22px"], .grid2 > *')].filter((c) => c.getBoundingClientRect().top < innerHeight * 1.05) : db.querySelectorAll(':scope > .db-c');
        gsap.from(cs, { opacity: 0, scale: 0.94, y: 24, duration: 0.8, ease: 'expo.out', stagger: 0.1, delay: 0.1 });
        cs.forEach((c, k) => gsap.from(c.children, { opacity: 0, y: 10, duration: 0.6, ease: 'power3.out', stagger: 0.08, delay: 0.55 + k * 0.1 }));
      }
      kids.forEach((el, i) => {
        if (el === db || (db === v && [...(cs || [])].some((c) => c === el || el.contains(c)))) return;
        if (el === hb) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.95) gsap.from(el, { y: 26, opacity: 0, duration: 0.7, ease: 'power3.out', delay: 0.08 * Math.min(i, 6) });
        else if (!el.matches('.grid2,.evs,.car')) gsap.from(el, { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      });
      const batch = (sel, from) => { const skip = [...(cs || [])]; const els = [...v.querySelectorAll(sel)].filter((e) => !skip.includes(e)); if (!els.length) return; gsap.set(els, from); ScrollTrigger.batch(els, { start: 'top 94%', once: true, onEnter: (b) => gsap.to(b, { y: 0, x: 0, opacity: 1, scale: 1, rotate: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07, overwrite: true }) }); };
      batch('.grid2 > *', { y: 40, opacity: 0, scale: 0.96 });
      batch('.evs > .ev', { x: 60, opacity: 0, rotate: 2 });
      v.querySelectorAll('h2.sec').forEach((h) => gsap.from(h, { '--ln': 0, clipPath: 'inset(0 100% 0 0)', duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 92%', once: true } }));
      requestAnimationFrame(() => ScrollTrigger.refresh());
      return true;
    }
  };
})();
