(() => {
  const intro = document.querySelector('.portfolio-intro');
  const canvas = intro?.querySelector('.portfolio-intro-canvas');
  const context = canvas?.getContext('2d');
  if (!context) return;

  const trigger = intro.querySelector('.portfolio-intro-trigger');
  const caption = intro.querySelector('.portfolio-intro-caption');
  const links = intro.querySelector('.portfolio-intro-links');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = '#161616';
  const white = '#fff';
  const turn = Math.PI * 2;
  const top = -Math.PI / 2;
  const seedAngle = top - Math.PI / 6;
  const font = 'Alexandria, sans-serif';
  const dotRadius = 6;
  const scene = {
    stretch: 0.88,
    stretchEnd: 1.22,
    split: 1.59,
    scan: 2.20,
    burst: 3.82,
    white: 4.19,
    arrival: 4.65,
    settled: 5.21,
    invert: 5.76,
    answer: 6.20,
    exit: 7.37,
    black: 7.98,
    finish: 8.20,
  };
  const mix = (a, b, t) => a + (b - a) * t;
  const between = (time, start, end) => Math.max(0, Math.min(1, (time - start) / (end - start)));
  const smooth = t => t * t * (3 - 2 * t);
  const easeOut = t => 1 - (1 - t) ** 3;

  let width = 0;
  let height = 0;
  let startTime;

  function paint(color) {
    context.globalAlpha = 1;
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
  }

  function circle(x, y, radius, color) {
    context.globalAlpha = 1;
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, turn);
    context.fill();
  }

  function text(value, x, y, size, color, align, alpha = 1) {
    if (alpha <= 0) return;
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.font = `500 ${size}px ${font}`;
    context.textAlign = align;
    context.textBaseline = 'middle';
    context.fillText(value, x, y);
    context.globalAlpha = 1;
  }

  function labelSize() {
    return Math.min(46, width * 0.082, height * 0.11);
  }

  function drawOpening(time, cx, cy) {
    const progress = between(time, 0, scene.stretch);
    const wipe = smooth(between(progress, 0, 0.80));
    const size = labelSize();
    context.font = `500 ${size}px ${font}`;
    const signal = context.measureText('SIGNAL').width;
    const thought = context.measureText('THOUGHT').width;
    caption.style.setProperty('--word-width', `${mix(signal, thought, wipe)}px`);
    caption.style.setProperty('--wipe', `${wipe * 100}%`);
    caption.style.opacity = 1 - smooth(between(progress, 0.84, 1));

    const rippleRadius = mix(dotRadius, Math.min(width, height) * 0.42, easeOut(progress));
    const rippleWidth = Math.min(58, width * 0.16) * mix(0.5, 1, progress);
    const glow = context.createConicGradient(top, cx, cy);
    glow.addColorStop(0, '#9dedff');
    glow.addColorStop(0.3, '#ff8bcc');
    glow.addColorStop(0.63, '#ffe7a0');
    glow.addColorStop(1, '#9dedff');
    context.strokeStyle = glow;
    context.beginPath();
    context.arc(cx, cy, rippleRadius, 0, turn);
    // Soft layers at the same radius form one feathered color wave.
    const alpha = 0.48 * (1 - smooth(progress));
    for (const width of [1, 0.78, 0.56, 0.34, 0.12]) {
      context.lineWidth = rippleWidth * width;
      context.globalAlpha = alpha * 0.22;
      context.stroke();
    }
    circle(cx, cy, dotRadius, white);
  }

  function drawLoader(time, cx, cy) {
    const radius = Math.min(196, height * 0.185, width * 0.31);
    let reach = radius;
    let thickness = Math.max(1.5, radius * 0.018);
    let angles;
    if (time < scene.stretchEnd) {
      const stretching = easeOut(between(time, scene.stretch, scene.stretchEnd));
      const spread = radius * stretching;
      const halfWidth = mix(dotRadius, thickness / 2, stretching);
      context.beginPath();
      if (stretching < 0.65) {
        context.fillStyle = '#ebebeb';
        context.ellipse(cx, cy, spread + halfWidth, halfWidth, seedAngle, 0, turn);
        context.fill();
      } else {
        const x = Math.cos(seedAngle) * spread;
        const y = Math.sin(seedAngle) * spread;
        context.strokeStyle = '#ebebeb';
        context.lineWidth = halfWidth * 2;
        context.lineCap = 'round';
        context.moveTo(cx - x, cy - y);
        context.lineTo(cx + x, cy + y);
        context.stroke();
      }
      return;
    }
    if (time < scene.scan) {
      const splitting = smooth(between(time, scene.split, scene.scan));
      const angle = mix(seedAngle, 0, splitting);
      angles = [angle];
      for (const [index, delay] of [[2, 0], [1, 0.23], [3, 0.47]]) {
        const apart = smooth(between(splitting, delay, 1));
        angles.push(angle + index * Math.PI / 4 * apart);
      }
    } else {
      const expanding = between(time, scene.burst, scene.white);
      const edge = Math.hypot(cx, cy);
      const spread = expanding ** 1.25;
      reach = mix(radius, edge * 1.32, spread);
      thickness = mix(thickness, edge * 0.92, spread);
      angles = Array.from({length: 4}, (_, i) => i * Math.PI / 4 + easeOut(expanding) * Math.PI / 22);
    }

    context.lineCap = time >= scene.burst ? 'butt' : 'round';
    context.lineWidth = thickness;
    const scanning = between(time, scene.scan, scene.burst) * 2;
    const burstWhite = smooth(between(time, scene.burst - 0.08, scene.burst));
    for (const [index, angle] of angles.entries()) {
      const x = Math.cos(angle) * reach;
      const y = Math.sin(angle) * reach;
      for (const side of [-1, 1]) {
        const spoke = (index + (side < 0 ? 4 : 0)) / 8;
        const distance = (scanning - spoke + 1) % 1;
        const shade = time < scene.scan ? 235 : Math.round(mix(70 + 185 * (1 - distance) ** 2, 255, burstWhite));
        context.strokeStyle = `rgb(${shade}, ${shade}, ${shade})`;
        context.beginPath();
        context.moveTo(cx, cy);
        context.lineTo(cx + side * x, cy + side * y);
        context.stroke();
      }
    }
    const labelAlpha = smooth(between(time, scene.split, scene.scan)) *
      (1 - smooth(between(time, scene.burst - 0.25, scene.burst)));
    text('CONNECTING', cx, height * 0.853, labelSize(), white, 'center', labelAlpha);
  }

  function drawStatements(time, cx, cy) {
    const light = time < scene.invert;
    const ink = light ? dark : white;
    paint(light ? white : dark);
    if (time < scene.arrival) return;

    const narrow = width <= 600;
    const radius = Math.min(6, width * 0.018);
    const gap = Math.min(27, width * 0.043);
    const size = Math.min(34, width * (narrow ? 0.048 : 0.024), height * 0.10);
    const arrival = easeOut(between(time, scene.arrival, scene.settled));
    const exit = smooth(between(time, scene.exit, scene.black));
    const travel = (cx + radius + size * 4 + gap) * exit;
    const dotShift = Math.max(0, travel - gap);
    const fade = 1 - smooth(between(exit, 0.72, 1));
    const wipe = smooth(between(time, scene.answer, scene.answer + 0.40));
    const y = cy;

    context.font = `500 ${size}px ${font}`;
    context.textAlign = 'right';
    const actionEdge = cx - radius - gap - context.measureText('ACTION').actualBoundingBoxRight;
    const entrance = mix(-cx - radius, 0, arrival);
    const actionX = actionEdge + entrance + travel;
    const dotX = cx + entrance + dotShift;
    context.globalAlpha = 1;
    if (fade > 0) circle(dotX, cy, radius * fade, ink);

    if (light) {
      const actionWidth = narrow ? 0 : context.measureText(' ACTION').width;
      text('THOUGHT BECOMES', actionX - actionWidth, y - (narrow ? size * 0.95 : 0), size, ink, 'right');
    }
    text('ACTION', actionX, y, size, ink, 'right', fade);

    if (wipe > 0 && fade > 0) {
      const x = dotX + radius + gap;
      const textWidth = context.measureText(narrow ? 'CONNECTION' : 'BECOMES CONNECTION').width;
      context.save();
      context.beginPath();
      context.rect(x, y - size * 1.3, (textWidth + 2) * wipe, size * 2.6);
      context.clip();
      if (narrow) {
        text('BECOMES', x, y - size * 0.45, size, ink, 'left', fade);
        text('CONNECTION', x, y + size * 0.65, size, ink, 'left', fade);
      } else {
        text('BECOMES CONNECTION', x, y, size, ink, 'left', fade);
      }
      context.restore();
    }
  }

  function draw(time) {
    const cx = width / 2;
    const cy = height / 2;
    caption.hidden = time >= scene.stretch;
    if (time < scene.white) {
      paint(dark);
      if (time < scene.stretch) drawOpening(time, cx, cy);
      else drawLoader(time, cx, cy);
    } else {
      drawStatements(time, cx, cy);
    }
  }

  function showPortfolio(focus) {
    intro.dataset.phase = 'complete';
    intro.removeAttribute('aria-busy');
    intro.toggleAttribute('data-fade-in', !reducedMotion.matches);
    canvas.hidden = true;
    trigger.hidden = true;
    links.hidden = false;
    if (focus) links.querySelector('a').focus({preventScroll: true});
  }

  let focusOnFinish = false;
  function tick(now) {
    const elapsed = Math.max(0, (now - startTime) / 1000);
    if (elapsed >= scene.finish) {
      startTime = undefined;
      intro.dataset.phase = 'paused';
      intro.removeAttribute('aria-busy');
      canvas.hidden = true;
      trigger.setAttribute('aria-label', '포트폴리오 열기');
      trigger.hidden = false;
      if (focusOnFinish) trigger.focus({preventScroll: true});
      return;
    }
    draw(elapsed);
    requestAnimationFrame(tick);
  }

  function resize() {
    ({width, height} = intro.getBoundingClientRect());
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  links.hidden = true;
  trigger.hidden = false;
  caption.hidden = false;
  intro.dataset.phase = 'idle';
  new ResizeObserver(resize).observe(intro);
  trigger.addEventListener('click', event => {
    if (startTime !== undefined) return;
    focusOnFinish = event.detail === 0;
    caption.hidden = true;
    if (intro.dataset.phase === 'paused' || reducedMotion.matches) {
      showPortfolio(focusOnFinish);
      return;
    }
    trigger.hidden = true;
    canvas.hidden = false;
    intro.dataset.phase = 'playing';
    intro.setAttribute('aria-busy', 'true');
    resize();
    startTime = performance.now();
    draw(0);
    requestAnimationFrame(tick);
  });
})();
