(() => {
  const canvas = document.querySelector('.portfolio-cover-canvas');
  const context = canvas?.getContext('2d');
  if (!context) return;

  const cover = canvas.parentElement;
  const trigger = cover.querySelector('.portfolio-cover-trigger');

  // Pen guides uncover the corresponding Orbitron glyph one stroke at a time.
  const penGuides = {
    P: [[[0.55, 10], [0.55, 0.55], [7.8, 0.55], [9.2, 0.9], [9.55, 1.9], [9.55, 4.2], [9.05, 5.25], [7.8, 5.6], [0.55, 5.6]]],
    O: [[[2.6, 0.55], [7.4, 0.55], [8.9, 0.95], [9.45, 2.3], [9.45, 7.7], [8.9, 9.05], [7.4, 9.45], [2.6, 9.45], [1.1, 9.05], [0.55, 7.7], [0.55, 2.3], [1.1, 0.95], [2.6, 0.55]]],
    R: [[[0.55, 10], [0.55, 0.55], [7.8, 0.55], [9.2, 0.9], [9.55, 1.9], [9.55, 4], [9.05, 5.05], [7.8, 5.4], [0.55, 5.4]], [[7, 5.4], [9.2, 10]]],
    T: [[[0, 0.5], [10, 0.5]], [[5, 0.5], [5, 10]]],
    F: [[[10, 0.5], [0.65, 0.5], [0.65, 10]], [[0.65, 4.95], [9.6, 4.95]]],
    L: [[[0.67, 0], [0.67, 9.45], [10, 9.45]]],
    I: [[[5, 0], [5, 10]]],
  };
  const font = '100px Orbitron, sans-serif';
  const title = 'PORTFOLIO';
  const color = '#f7f4ee';
  const turnDuration = 3200;
  const centerBeamDuration = 970;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (from, to, fraction) => from + (to - from) * fraction;
  const ease = value => value * value * (3 - 2 * value);
  const random = seed => {
    const wave = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return wave - Math.floor(wave);
  };

  let density = 1;
  let width = 0;
  let height = 0;
  let frame;
  let previousTime;
  let rotation = 0;
  let lockAmount = 0;
  let revealStart;
  let pointer;
  let hovering = false;
  let inView = true;
  let points = [];
  let letters = [];
  let centerBeamStart = 0;

  function buildGrid() {
    const spacing = Math.min(72, Math.max(36, width * 0.05));
    const columns = Math.max(1, Math.floor(width / spacing + 1e-6));
    const rows = Math.max(1, Math.floor(height / spacing + 1e-6));
    const originX = (width - (columns - 1) * spacing) / 2;
    const originY = (height - (rows - 1) * spacing) / 2;

    points = Array.from({ length: columns * rows }, (_, index) => ({
      x: originX + (index % columns) * spacing,
      y: originY + Math.floor(index / columns) * spacing,
      twinkle: random(index + 90) < 0.12,
      phase: random(index + 300),
      period: mix(4200, 6500, random(index + 520)),
    }));
    layoutLetters();
  }

  function nearestEdge(anchor, index) {
    const offset = (random(index + 500) - 0.5) * Math.min(96, width * 0.14);
    const edges = [
      { distance: anchor.y, x: anchor.x + offset, y: -16 },
      { distance: height - anchor.y, x: anchor.x + offset, y: height + 16 },
      { distance: anchor.x, x: -16, y: anchor.y + offset },
      { distance: width - anchor.x, x: width + 16, y: anchor.y + offset },
    ];
    return edges.reduce((nearest, edge) => edge.distance < nearest.distance ? edge : nearest);
  }

  function layoutLetters() {
    context.font = font;
    const metrics = Array.from(title, letter => context.measureText(letter));
    const inkWidth = measure => measure.actualBoundingBoxLeft + measure.actualBoundingBoxRight;
    const gap = 8;
    const groupWidth = group => group.reduce((sum, measure) => sum + inkWidth(measure), (group.length - 1) * gap);
    const leftWidth = groupWidth(metrics.slice(0, 4));
    const rightWidth = groupWidth(metrics.slice(4));
    const tallest = Math.max(...metrics.map(measure => measure.actualBoundingBoxAscent + measure.actualBoundingBoxDescent));
    const centerSpace = Math.min(62, Math.max(18, width * 0.04));
    const scale = Math.min((width * 0.46 - centerSpace / 2) / Math.max(leftWidth, rightWidth), height * 0.19 / tallest);
    const baseline = height / 2;
    let x = width / 2 - centerSpace / 2 - leftWidth * scale;

    letters = Array.from(title, (letter, index) => {
      if (index === 4) x = width / 2 + centerSpace / 2;
      const glyph = buildGlyph(letter, metrics[index], x, baseline, Math.max(0.01, scale));
      x += (inkWidth(metrics[index]) + gap) * scale;

      const centerX = (glyph.left + glyph.right) / 2;
      const centerY = (glyph.top + glyph.bottom) / 2;
      const anchor = points.reduce((nearest, point) =>
        Math.hypot(point.x - centerX, point.y - centerY) < Math.hypot(nearest.x - centerX, nearest.y - centerY)
          ? point
          : nearest
      );
      const start = 150 + random(index + 240) * 1750;
      const arrival = start + mix(1750, 2500, random(index + 360));
      const traceEnd = arrival + mix(520, 840, random(index + 456));
      const brightenStart = traceEnd + mix(180, 360, random(index + 615));
      return {
        ...glyph, anchor,
        origin: nearestEdge(anchor, index),
        start, arrival, traceEnd, brightenStart,
        brightenEnd: brightenStart + mix(290, 470, random(index + 691)),
        retractEnd: traceEnd + mix(1500, 2100, random(index + 780)),
        offsetX: 0,
        offsetY: 0,
      };
    });
    centerBeamStart = Math.max(...letters.map(letter => letter.retractEnd));
  }

  function buildGlyph(letter, metrics, x, baseline, scale) {
    const inkWidth = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
    const inkHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
    const glyphWidth = inkWidth * scale;
    const glyphHeight = inkHeight * scale;
    const y = baseline - metrics.actualBoundingBoxAscent * scale;
    const pad = 2;
    const bitmapWidth = Math.max(1, Math.ceil((glyphWidth + 2 * pad) * density));
    const bitmapHeight = Math.max(1, Math.ceil((glyphHeight + 2 * pad) * density));
    const renderWidth = bitmapWidth / density;
    const renderHeight = bitmapHeight / density;
    const bitmap = document.createElement('canvas');
    bitmap.width = bitmapWidth;
    bitmap.height = bitmapHeight;
    const ink = bitmap.getContext('2d');
    ink.setTransform(density * scale, 0, 0, density * scale, pad * density, pad * density);
    ink.font = font;
    ink.fillStyle = '#fff';
    ink.fillText(letter, metrics.actualBoundingBoxLeft, metrics.actualBoundingBoxAscent);

    const trace = document.createElement('canvas');
    trace.width = bitmapWidth;
    trace.height = bitmapHeight;
    const hatch = trace.getContext('2d');
    hatch.setTransform(density, 0, 0, density, 0, 0);
    hatch.fillStyle = color;
    hatch.strokeStyle = color;
    hatch.globalAlpha = 0.12;
    hatch.fillRect(0, 0, renderWidth, renderHeight);
    hatch.globalAlpha = 0.23;
    hatch.lineWidth = Math.max(0.65, glyphHeight * 0.018);
    const stripeGap = Math.max(2, glyphHeight * 0.062);
    hatch.beginPath();
    for (let x = -renderHeight; x < renderWidth; x += stripeGap) {
      hatch.moveTo(x, renderHeight);
      hatch.lineTo(x + renderHeight, 0);
    }
    hatch.stroke();
    hatch.globalAlpha = 1;
    hatch.globalCompositeOperation = 'destination-in';
    hatch.drawImage(bitmap, 0, 0, renderWidth, renderHeight);

    const mask = document.createElement('canvas');
    mask.width = bitmapWidth;
    mask.height = bitmapHeight;
    const brush = mask.getContext('2d');
    brush.setTransform(density, 0, 0, density, 0, 0);
    brush.lineCap = 'round';
    brush.lineJoin = 'round';
    brush.lineWidth = Math.max(1, glyphHeight * 0.24);

    const strokes = penGuides[letter].map(path => {
      const vertices = path.map(([x, y]) => ({
        x: pad + x / 10 * glyphWidth,
        y: pad + y / 10 * glyphHeight,
      }));
      const lengths = vertices.slice(1).map((vertex, i) =>
        Math.hypot(vertex.x - vertices[i].x, vertex.y - vertices[i].y)
      );
      return { vertices, lengths, length: lengths.reduce((total, length) => total + length, 0) };
    });
    const penLift = glyphHeight * 0.1;
    const travel = strokes.reduce((total, stroke) => total + stroke.length, 0) + penLift * (strokes.length - 1);
    return {
      bitmap, trace, mask, brush, renderWidth, renderHeight, pad, strokes, penLift, travel,
      left: x, top: y, right: x + glyphWidth, bottom: y + glyphHeight,
    };
  }

  function square(x, y, size) {
    context.fillRect(x - size / 2, y - size / 2, size, size);
  }

  function line(x1, y1, x2, y2) {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  function drawCenter(x, y, time, revealTime) {
    const lock = ease(lockAmount);
    const beam = ease(clamp((revealTime - centerBeamStart) / centerBeamDuration));

    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.shadowColor = color;
    context.shadowBlur = motion.matches ? 11 : 11 + 3 * Math.sin(time / 720);
    square(0, 0, 6 + lock * 5);
    context.restore();

    context.globalAlpha = 0.8 * lock;
    context.lineWidth = 1;
    const radius = mix(26, 18, lock);
    for (const horizontal of [-1, 1]) {
      for (const vertical of [-1, 1]) {
        const cornerX = x + horizontal * radius;
        const cornerY = y + vertical * radius;
        line(cornerX, cornerY, cornerX - horizontal * 8, cornerY);
        line(cornerX, cornerY, cornerX, cornerY - vertical * 8);
      }
    }

    if (beam > 0) {
      context.globalAlpha = 0.65;
      line(x, y + 6, x, mix(y + 6, height * 0.83, beam));
    }
  }

  function drawApproach(letter, time) {
    if (time <= letter.start || time >= letter.retractEnd) return;
    const head = ease(clamp((time - letter.start) / (letter.arrival - letter.start)));
    const tail = ease(clamp((time - letter.traceEnd) / (letter.retractEnd - letter.traceEnd)));

    const { origin, anchor } = letter;
    context.lineWidth = 1;
    context.globalAlpha = 0.76;
    line(mix(origin.x, anchor.x, tail), mix(origin.y, anchor.y, tail),
      mix(origin.x, anchor.x, head), mix(origin.y, anchor.y, head));
    const hit = clamp((time - letter.arrival) / 230);
    if (head === 1 && hit < 1) {
      context.globalAlpha = 1 - hit;
      square(anchor.x, anchor.y, mix(4, 2, hit));
    }
  }

  function maskedGlyph(letter, progress) {
    if (progress === 1) return letter.trace;

    const { brush, mask, trace, renderWidth, renderHeight } = letter;
    brush.globalCompositeOperation = 'source-over';
    brush.clearRect(0, 0, renderWidth, renderHeight);
    let remaining = letter.travel * progress;
    for (const { vertices, lengths, length } of letter.strokes) {
      if (remaining <= 0) break;

      brush.beginPath();
      brush.moveTo(vertices[0].x, vertices[0].y);
      let distance = remaining;
      for (const [index, segment] of lengths.entries()) {
        if (!segment) continue;
        const from = vertices[index];
        const to = vertices[index + 1];
        const fraction = Math.min(1, distance / segment);
        brush.lineTo(mix(from.x, to.x, fraction), mix(from.y, to.y, fraction));
        distance -= segment;
        if (distance <= 0) break;
      }
      brush.stroke();
      remaining -= length + letter.penLift;
    }
    brush.globalCompositeOperation = 'source-in';
    brush.drawImage(trace, 0, 0, renderWidth, renderHeight);
    return mask;
  }

  function drawLetters(revealTime, delta) {
    if (revealTime <= 0) return;

    const follow = motion.matches ? 1 : 1 - Math.exp(-delta / 110);
    for (const letter of letters) {
      if (!motion.matches) drawApproach(letter, revealTime);
      const progress = clamp((revealTime - letter.arrival) / (letter.traceEnd - letter.arrival));
      const brightness = ease(clamp((revealTime - letter.brightenStart) / (letter.brightenEnd - letter.brightenStart)));
      if (progress === 0) continue;

      let targetX = 0;
      let targetY = 0;
      if (pointer && brightness === 1 && !motion.matches) {
        const gapX = Math.max(letter.left - pointer.x, 0, pointer.x - letter.right);
        const gapY = Math.max(letter.top - pointer.y, 0, pointer.y - letter.bottom);
        const strength = 8 * ease(clamp(1 - Math.hypot(gapX, gapY) / 110));
        const dx = (letter.left + letter.right) / 2 - pointer.x;
        const dy = (letter.top + letter.bottom) / 2 - pointer.y;
        const distance = Math.hypot(dx, dy) || 1;
        targetX = dx / distance * strength;
        targetY = dy / distance * strength;
      }
      letter.offsetX = mix(letter.offsetX, targetX, follow);
      letter.offsetY = mix(letter.offsetY, targetY, follow);

      const x = letter.left - letter.pad + letter.offsetX;
      const y = letter.top - letter.pad + letter.offsetY;
      if (brightness < 1) {
        context.globalAlpha = 1 - brightness;
        context.drawImage(maskedGlyph(letter, progress), x, y, letter.renderWidth, letter.renderHeight);
      }
      if (brightness > 0) {
        context.globalAlpha = brightness;
        context.drawImage(letter.bitmap, x, y, letter.renderWidth, letter.renderHeight);
      }
    }
  }

  function draw(time, delta = 0) {
    if (!width || !height) return;
    const reduced = motion.matches;
    const locked = hovering || trigger.matches(':focus-visible');
    if (!locked && !reduced) {
      rotation = (rotation + delta / turnDuration * 2 * Math.PI) % (2 * Math.PI);
    }
    lockAmount = mix(lockAmount, Number(locked), reduced ? 1 : 1 - Math.exp(-delta / 70));
    const revealTime = revealStart === undefined ? 0 : reduced
      ? centerBeamStart + centerBeamDuration
      : time - revealStart;

    context.clearRect(0, 0, width, height);
    context.fillStyle = color;
    context.strokeStyle = color;
    context.globalAlpha = 0.58;
    context.beginPath();
    for (const { x, y } of points) {
      context.rect(x - 0.65, y - 0.65, 1.3, 1.3);
    }
    context.fill();

    if (!reduced) {
      for (const point of points) {
        if (!point.twinkle) continue;
        const phase = (time / point.period + point.phase) % 1;
        const pulse = (0.5 - 0.5 * Math.cos(phase * 2 * Math.PI)) ** 2;
        context.globalAlpha = pulse * 0.83;
        square(point.x, point.y, mix(1.3, 3.1, pulse));
      }
    }

    drawLetters(revealTime, delta);
    context.globalAlpha = 1;
    drawCenter(width / 2, height / 2, time, revealTime);
    context.globalAlpha = 1;
  }

  function resize() {
    ({ width, height } = canvas.getBoundingClientRect());
    density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    buildGrid();
    draw(performance.now());
  }

  function tick(time) {
    const delta = Math.min(64, time - (previousTime ?? time));
    previousTime = time;
    draw(time, delta);
    frame = requestAnimationFrame(tick);
  }

  function updateAnimation() {
    cancelAnimationFrame(frame);
    previousTime = undefined;
    draw(performance.now());
    if (inView && !motion.matches) frame = requestAnimationFrame(tick);
  }

  trigger.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    hovering = true;
    if (motion.matches) draw(performance.now());
  });
  trigger.addEventListener('pointerleave', () => {
    hovering = false;
    if (motion.matches) draw(performance.now());
  });
  for (const event of ['focus', 'blur']) {
    trigger.addEventListener(event, () => {
      if (motion.matches) draw(performance.now());
    });
  }
  trigger.addEventListener('click', () => {
    if (revealStart !== undefined) return;
    revealStart = performance.now();
    trigger.setAttribute('aria-disabled', 'true');
    trigger.setAttribute('aria-label', 'PORTFOLIO 글자 펼쳐짐');
    draw(revealStart);
  });
  cover.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || motion.matches || revealStart === undefined) return;
    const bounds = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  });
  cover.addEventListener('pointerleave', () => { pointer = undefined; });

  function start() {
    canvas.hidden = false;
    trigger.hidden = false;
    resize();
    cover.dataset.animated = '';
    new ResizeObserver(resize).observe(canvas);
    motion.addEventListener('change', updateAnimation);
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateAnimation();
    }).observe(cover);
    updateAnimation();
  }

  document.fonts.load(font, title).then(start, start);
})();
