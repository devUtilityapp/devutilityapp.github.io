import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDesktop = () => matchMedia('(min-width: 810px)').matches;
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
const small = innerWidth < 810;
const navOffset = () => -(document.querySelector('.nav').offsetHeight + 8);
const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const el = document.querySelector(id); if (!el) return;
    e.preventDefault(); lenis.scrollTo(el, { offset: id === '#top' ? 0 : (isDesktop() ? -10 : navOffset()) });
  }));
}

/* ---------- 3D hero: ring of real screens + chrome blob ---------- */
const canvas = document.getElementById('gl');
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
let heroP = 0;
(function hero3d() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { canvas.style.display = 'none'; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x090909, 9, 19);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 1.1, 11.5);

  const rig = new THREE.Group(); rig.rotation.set(0.1, 0, -0.1); scene.add(rig);
  const ring = new THREE.Group(); rig.add(ring);

  const list = ['work-aurora-d.jpg', 'demo-orders.jpg', 'work-neoteria-d.jpg', 'demo-approval.jpg', 'work-skinnypig-d.jpg',
    'demo-sheet-main.jpg', 'work-vivoir-d.jpg', 'demo-claude.jpg', 'work-wbl-d.jpg', 'demo-sheet-2.jpg'];
  const N = list.length, R = 4.3, slot = (Math.PI * 2) / N, theta = slot * 0.84;
  const H = R * theta * 0.74, panelAspect = (R * theta) / H;
  const loader = new THREE.TextureLoader();
  list.forEach((src, i) => {
    const geo = new THREE.CylinderGeometry(R, R, H, 40, 1, true, i * slot, theta);
    const tex = loader.load(src, (t) => {
      const ia = t.image.width / t.image.height;
      if (ia > panelAspect) { t.repeat.set(panelAspect / ia, 1); t.offset.set((1 - t.repeat.x) / 2, 0); }
      else { t.repeat.set(1, ia / panelAspect); t.offset.set(0, 1 - t.repeat.y); }
      t.needsUpdate = true;
    });
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const front = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide, toneMapped: false }));
    const back = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: 0x2a2a2a, side: THREE.BackSide, toneMapped: false }));
    ring.add(front, back);
  });

  // chrome blob lit by a GPT-generated studio environment map
  const blobGeo = small ? new THREE.SphereGeometry(1.15, 72, 54) : new THREE.SphereGeometry(1.15, 160, 120);
  const base = blobGeo.attributes.position.array.slice();
  const blobMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.04 });
  const blob = new THREE.Mesh(blobGeo, blobMat); rig.add(blob);
  const pmrem = new THREE.PMREMGenerator(renderer);
  loader.load('env-studio.jpg', (t) => {
    t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    blobMat.envMap = pmrem.fromEquirectangular(t).texture; blobMat.envMapIntensity = 1.6; blobMat.needsUpdate = true;
  }, undefined, () => { blobMat.color.set(0x6a4cf5); blobMat.metalness = 0.4; });
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));
  const pl = new THREE.PointLight(0xd44df0, 30, 20); pl.position.set(3, 3, 4); scene.add(pl);

  // dust
  const DUST = small ? 450 : 900;
  const pts = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) { const r = 6 + Math.random() * 9, a = Math.random() * Math.PI * 2, y = (Math.random() - 0.5) * 10; pts.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.025, transparent: true, opacity: 0.5 }));
  scene.add(dust);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w < 700 ? 52 : 34; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);

  const pos = blobGeo.attributes.position; const v = new THREE.Vector3();
  const clock = new THREE.Clock(); let spin = 0;
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    spin += reduce ? 0 : (canHover ? 0.0018 : 0.0026);
    ring.rotation.y = spin + heroP * 2.2 + mouse.x * 0.25;
    rig.rotation.x = 0.1 + mouse.y * 0.12 + heroP * 0.25;
    camera.position.z = 11.5 - heroP * 6.2;
    camera.position.y = 1.1 - heroP * 1.0;
    camera.position.x = mouse.x * 0.6;
    const wide = innerWidth >= 900;
    rig.position.x = wide ? 4.6 * (1 - heroP) : 0;
    rig.position.y = wide ? -0.2 : 1.6 * (1 - heroP);
    camera.lookAt(0, 0, 0);
    if (!reduce) {
      for (let i = 0; i < pos.count; i++) {
        v.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]);
        const n = Math.sin(v.x * 2.1 + t * 1.1) * Math.sin(v.y * 2.4 + t * 0.9) * Math.sin(v.z * 1.9 + t * 0.7);
        v.multiplyScalar(1 + n * 0.16 + heroP * 0.15);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true; blobGeo.computeVertexNormals();
    }
    blob.rotation.y = t * 0.2; blob.rotation.x = t * 0.13;
    dust.rotation.y = -t * 0.02;
    renderer.render(scene, camera);
  }
  frame();
})();

addEventListener('pointermove', (e) => {
  mouse.tx = (e.clientX / innerWidth) * 2 - 1;
  mouse.ty = (e.clientY / innerHeight) * 2 - 1;
});

/* ---------- hero intro + scroll ---------- */
const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
intro.to('.display .ln>span', { y: 0, duration: 1.4, stagger: 0.09, delay: 0.15 })
  .to('.reveal-up', { opacity: 1, y: 0, duration: 1.1, stagger: 0.08 }, '-=1.0');

ScrollTrigger.create({
  trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true,
  onUpdate: (s) => { heroP = s.progress; },
});
gsap.to('.hero-copy', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '60% top', scrub: true } });
gsap.to('.hero-foot .bar i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
gsap.to('.hero-glow', { opacity: 0.15, scale: 1.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

/* ---------- word-by-word reveal ---------- */
document.querySelectorAll('.words').forEach((el) => {
  el.innerHTML = el.textContent.trim().split(/(\s+)/).map((w) => /\s+/.test(w) ? w : `<span class="w">${w}</span>`).join('');
  gsap.to(el.querySelectorAll('.w'), {
    opacity: 1, stagger: 0.12, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 45%', scrub: true },
  });
});
gsap.utils.toArray('.do-item p').forEach((p) => gsap.from(p, { opacity: 0, y: 20, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 85%' } }));

/* ---------- work: pinned horizontal coverflow ---------- */
const track = document.getElementById('track');
const cards = [...track.querySelectorAll('.wcard')];
const wc = document.getElementById('wc');
const mm = gsap.matchMedia();
mm.add('(min-width: 810px)', () => {
  const dist = () => track.scrollWidth - innerWidth;
  const tween = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: {
      trigger: '.work', start: 'top top', end: () => '+=' + dist(), pin: '.work-pin', scrub: 0.8, invalidateOnRefresh: true,
      onUpdate: (s) => {
        document.getElementById('wp').style.transform = `scaleX(${s.progress})`;
        wc.textContent = String(Math.min(cards.length, Math.round(s.progress * (cards.length - 1)) + 1)).padStart(2, '0');
      },
    },
  });
  let raf;
  const coverflow = () => {
    raf = requestAnimationFrame(coverflow);
    const mid = innerWidth / 2;
    cards.forEach((c) => {
      const r = c.getBoundingClientRect();
      const d = Math.max(-1.4, Math.min(1.4, (r.left + r.width / 2 - mid) / innerWidth));
      const f = c.querySelector('.frame');
      f.style.transform = `rotateY(${-d * 22}deg) translateZ(${-Math.abs(d) * 160}px)`;
      c.querySelector('.info').style.opacity = String(1 - Math.min(1, Math.abs(d) * 1.3));
    });
  };
  coverflow();
  return () => { cancelAnimationFrame(raf); tween.kill(); cards.forEach((c) => { c.querySelector('.frame').style.transform = ''; c.querySelector('.info').style.opacity = ''; }); };
});
mm.add('(max-width: 809px)', () => {
  const wp = document.getElementById('wp');
  let ticking = false;
  const flow = () => {
    ticking = false;
    const mid = innerWidth / 2;
    let best = 0, bestD = 9;
    cards.forEach((c, i) => {
      const r = c.getBoundingClientRect();
      const d = Math.max(-1.2, Math.min(1.2, (r.left + r.width / 2 - mid) / innerWidth));
      if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
      if (!reduce) c.querySelector('.frame').style.transform = `rotateY(${-d * 28}deg) translateZ(${-Math.abs(d) * 90}px)`;
      c.querySelector('.info').style.opacity = String(1 - Math.min(0.7, Math.abs(d) * 1.4));
    });
    const max = track.scrollWidth - track.clientWidth;
    wp.style.transform = `scaleX(${max > 0 ? Math.max(0.04, track.scrollLeft / max) : 1})`;
    wc.textContent = String(best + 1).padStart(2, '0');
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(flow); } };
  track.addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  flow();
  gsap.from(track, { opacity: 0, x: 80, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: track, start: 'top 88%' } });
  return () => { track.removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cards.forEach((c) => { c.querySelector('.frame').style.transform = ''; c.querySelector('.info').style.opacity = ''; }); };
});

/* ---------- demo: 3D tilt + glare + entrance ---------- */
document.querySelectorAll('[data-tilt]').forEach((card) => {
  const g = document.createElement('i'); g.className = 'glare'; card.appendChild(g);
  if (!canHover) return;
  card.addEventListener('pointermove', (e) => {
    if (reduce) return;
    const r = card.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    card.style.transform = `rotateX(${(0.5 - py) * 9}deg) rotateY(${(px - 0.5) * 11}deg)`;
    card.style.setProperty('--gx', px * 100 + '%'); card.style.setProperty('--gy', py * 100 + '%');
  });
  card.addEventListener('pointerleave', () => { card.style.transform = ''; });
});
gsap.utils.toArray('.stat').forEach((c, i) => gsap.from(c, {
  opacity: 0, y: 50, rotateX: 18, duration: 1.2, ease: 'expo.out', delay: (i % 4) * 0.08,
  scrollTrigger: { trigger: c, start: 'top 92%' },
}));
gsap.utils.toArray('.ledger-item').forEach((c) => gsap.from(c.querySelectorAll('.lhead, li, .link'), {
  opacity: 0, y: 24, duration: 0.9, ease: 'expo.out', stagger: 0.06,
  scrollTrigger: { trigger: c, start: 'top 85%' },
}));
gsap.utils.toArray('.dcard').forEach((c, i) => gsap.from(c, {
  opacity: 0, y: 90, rotateX: 14, duration: 1.3, ease: 'expo.out', delay: (i % 2) * 0.12,
  scrollTrigger: { trigger: c, start: 'top 90%' },
}));

/* ---------- how: progress line + active steps ---------- */
gsap.to('.steps .line b', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 60%', end: 'bottom 60%', scrub: true } });
document.querySelectorAll('.steps li').forEach((li) => ScrollTrigger.create({
  trigger: li, start: 'top 62%', end: 'bottom 62%', onToggle: (s) => li.classList.toggle('on', s.isActive || s.progress === 1),
  onLeave: () => li.classList.add('on'), onEnterBack: () => li.classList.add('on'), onLeaveBack: () => li.classList.remove('on'),
}));

/* ---------- nav active ---------- */
['career', 'work', 'built', 'demo', 'contact'].forEach((id) => {
  const a = document.querySelector(`.links a[href="#${id}"]`); if (!a) return;
  ScrollTrigger.create({
    trigger: '#' + id, start: 'top 50%', end: 'bottom 50%',
    onToggle: (s) => {
      a.classList.toggle('on', s.isActive);
      if (s.isActive && !isDesktop()) { const nav = a.parentElement; nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' }); }
    },
  });
});

/* ---------- built: more button on mobile ---------- */
const bmore = document.getElementById('bmore');
if (bmore) bmore.addEventListener('click', () => {
  const grid = document.getElementById('bgrid');
  const open = grid.classList.toggle('open');
  bmore.setAttribute('aria-expanded', String(open));
  bmore.textContent = open ? '접기' : '기능 더 보기';
  if (!open) (lenis ? lenis.scrollTo('#built', { offset: navOffset() }) : document.getElementById('built').scrollIntoView());
  ScrollTrigger.refresh();
});

/* ---------- cursor + magnetic buttons ---------- */
const cur = document.querySelector('.cursor'); const curLabel = cur.querySelector('span');
let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; });
if (canHover) (function loop() { cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2; cur.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
document.querySelectorAll('[data-cursor]').forEach((el) => {
  el.addEventListener('pointerenter', () => { curLabel.textContent = el.dataset.cursor; cur.classList.add('big'); });
  el.addEventListener('pointerleave', () => cur.classList.remove('big'));
});
document.querySelectorAll('[data-magnet]').forEach((b) => {
  b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4 }); });
  b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1,.4)' }));
});

/* contact pills etc. */
gsap.from('.contact .cta', { opacity: 0, y: 30, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.contact .cta', start: 'top 90%' } });
addEventListener('load', () => ScrollTrigger.refresh());
