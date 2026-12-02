(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WA_NUMBER = '50254770548'; // +502 5477 0548

  /* ---------- Stagger: cada hijo entra un poco después que el anterior ---------- */
  document.querySelectorAll('[data-stagger]').forEach(group => {
    const cols = parseInt(group.dataset.stagger, 10) || 0; // en cuadrículas: el retraso sigue la columna
    [...group.children].forEach((child, i) => {
      const k = cols ? i % cols : i;
      child.style.setProperty('--d', `${k * 130}ms`);
    });
  });

  /* ---------- Reveal al hacer scroll ---------- */
  const revealEls = [...document.querySelectorAll('.reveal')];
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        // entra al verse y vuelve a animarse cada vez que reaparece
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(el => io.observe(el));
  }

  /* ---------- Barra de progreso, nav, parallax (un solo loop por scroll) ---------- */
  const bar = document.getElementById('scrollProgress');
  const nav = document.getElementById('nav');
  const parallaxEls = [...document.querySelectorAll('[data-speed]')];
  const photoEls = [...document.querySelectorAll('.pkg__photo img, .gal__item img')];
  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      nav.classList.toggle('is-scrolled', y > 40);
      if (!reduce) {
        parallaxEls.forEach(el => {
          const speed = parseFloat(el.dataset.speed) || 0;
          el.style.transform = `translate3d(0, ${y * speed}px, 0)`;
        });
        // las fotos se deslizan suavemente dentro de su marco mientras haces scroll
        const vh = window.innerHeight;
        photoEls.forEach(img => {
          const r = img.parentElement.getBoundingClientRect();
          if (r.bottom < 0 || r.top > vh) return;
          const p = (r.top + r.height / 2) / vh - 0.5; // -0.5 .. 0.5
          img.style.setProperty('--py', `${(p * -r.height * 0.22).toFixed(1)}px`);
        });
      }
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Copos de nieve ---------- */
  const canvas = document.getElementById('snow');
  if (canvas && !reduce) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, flakes = [];

    function resize() {
      w = canvas.width = Math.floor(window.innerWidth * dpr);
      h = canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      const count = window.innerWidth < 700 ? 30 : 60;
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: (Math.random() * 2 + 0.8) * dpr,
        s: (Math.random() * 0.6 + 0.3) * dpr,
        d: Math.random() * Math.PI * 2
      }));
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (const f of flakes) {
        f.y += f.s;
        f.d += 0.01;
        f.x += Math.sin(f.d) * 0.4 * dpr;
        if (f.y > h) { f.y = -10; f.x = Math.random() * w; }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(frame);
  }

  /* ---------- Tilt 3D en las tarjetas de paquete (solo con mouse) ---------- */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('[data-tilt]').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-6px)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }

  /* ---------- Botones "Reservar" de cada paquete ---------- */
  const select = document.getElementById('paquete');
  document.querySelectorAll('[data-choose]').forEach(btn => {
    btn.addEventListener('click', () => {
      select.value = btn.dataset.choose;
      document.getElementById('reserva').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Formulario ---------- */
  const form = document.getElementById('bookingForm');
  const petDetail = form.querySelector('.pet-detail');
  const petInput = petDetail.querySelector('input');

  form.querySelectorAll('input[name="mascotas"]').forEach(radio => {
    radio.addEventListener('change', () => {
      const tiene = form.elements.mascotas.value === 'Sí';
      petDetail.hidden = !tiene;
      petInput.required = tiene;
      if (!tiene) petInput.value = '';
    });
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(form);
    const lines = [
      '¡Hola! Quiero reservar mi sesión de Navidad 🎄',
      `Nombre: ${f.get('nombre')}`,
      `Teléfono: ${f.get('telefono')}`,
      `Personas: ${f.get('personas')}`,
      `Paquete: ${f.get('paquete')}`,
      `Mascotas: ${f.get('mascotas')}${f.get('detalle_mascotas') ? ' - ' + f.get('detalle_mascotas') : ''}`
    ];
    if (f.get('fecha')) lines.push(`Fecha preferida: ${f.get('fecha')}`);
    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  });

  /* ---------- Galería + lightbox ---------- */
  const dlg = document.getElementById('lightbox');
  const dImg = dlg.querySelector('img');
  document.querySelectorAll('.gal__item').forEach(btn => {
    btn.addEventListener('click', () => {
      const img = btn.querySelector('img');
      dImg.src = img.src;
      dImg.alt = img.alt;
      dlg.showModal();
    });
  });
  dlg.querySelector('.lightbox__close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
})();
