// Canvas ember/starfield backdrop + floating combat text helpers.
export function startEmberBackdrop(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, raf = 0;
  const motes = [];
  function resize() {
    w = canvas.width = canvas.clientWidth || 1280;
    h = canvas.height = canvas.clientHeight || 720;
  }
  resize();
  window.addEventListener('resize', resize);
  for (let i = 0; i < 130; i++) {
    motes.push({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 2.4,
      speed: 0.00012 + Math.random() * 0.00045, drift: (Math.random() - 0.5) * 0.00022,
      hue: Math.random() < 0.72 ? '255,150,70' : '140,210,255', tw: Math.random() * Math.PI * 2 });
  }
  function frame(t) {
    ctx.clearRect(0, 0, w, h);
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, 60, w * 0.5, h * 0.5, w * 0.75);
    grad.addColorStop(0, 'rgba(88,38,18,0.55)');
    grad.addColorStop(0.55, 'rgba(28,16,34,0.35)');
    grad.addColorStop(1, 'rgba(5,4,12,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    for (const m of motes) {
      m.y -= m.speed; m.x += m.drift + Math.sin(t / 1600 + m.tw) * 0.00006;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      if (m.x < -0.02) m.x = 1.02; if (m.x > 1.02) m.x = -0.02;
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t / 700 + m.tw));
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${m.hue},${alpha.toFixed(3)})`;
      ctx.shadowColor = `rgba(${m.hue},0.9)`; ctx.shadowBlur = 9;
      ctx.fill(); ctx.shadowBlur = 0;
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

export function spawnFloatingText(layer, x, y, text, kind = 'damage') {
  const el = document.createElement('div');
  el.className = `float-text float-${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`; el.style.top = `${y}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1450);
}
export function burstSparks(layer, x, y, color = '#ffb36b', count = 14) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'spark';
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = 34 + Math.random() * 58;
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    el.style.background = color;
    el.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
    el.style.setProperty('--dy', `${Math.sin(ang) * dist - 18}px`);
    layer.appendChild(el);
    setTimeout(() => el.remove(), 750);
  }
}
export function shakeStage(stage) {
  stage.classList.remove('stage-shake');
  void stage.offsetWidth;
  stage.classList.add('stage-shake');
  setTimeout(() => stage.classList.remove('stage-shake'), 420);
}
