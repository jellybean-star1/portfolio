(() => {
  const canvas = document.querySelector('.portfolio-cover-canvas');
  const context = canvas?.getContext('2d');
  if (!context) return;

  const cover = canvas.parentElement;
  const trigger = cover.querySelector('.portfolio-cover-trigger');

  // Pen guides uncover the corresponding Michroma glyph one stroke at a time.
  const penGuides = {
    P: [[[0.55, 10], [0.55, 0.55], [7.8, 0.55], [9.2, 0.9], [9.55, 1.9], [9.55, 4.2], [9.05, 5.25], [7.8, 5.6], [0.55, 5.6]]],
    O: [[[2.6, 0.55], [7.4, 0.55], [8.9, 0.95], [9.45, 2.3], [9.45, 7.7], [8.9, 9.05], [7.4, 9.45], [2.6, 9.45], [1.1, 9.05], [0.55, 7.7], [0.55, 2.3], [1.1, 0.95], [2.6, 0.55]]],
    R: [[[0.55, 10], [0.55, 0.55], [7.8, 0.55], [9.2, 0.9], [9.55, 1.9], [9.55, 4], [9.05, 5.05], [7.8, 5.4], [0.55, 5.4]], [[7, 5.4], [9.2, 10]]],
    T: [[[0, 0.5], [10, 0.5]], [[5, 0.5], [5, 10]]],
    F: [[[10, 0.5], [0.65, 0.5], [0.65, 10]], [[0.65, 4.95], [9.6, 4.95]]],
    L: [[[0.67, 0], [0.67, 9.45], [10, 9.45]]],
    I: [[[5, 0], [5, 10]]],
  };
  const font = '100px Michroma, sans-serif';
  const title = 'PORTFOLIO';
  // Each letter is placed as [column, row, width in cells, height in cells].
  const wideLayout = [
    [1, 1, 3, 4], [2, 6, 2, 1], [6, 4, 2, 2],
    [7, 7, 2, 2], [12, 3, 2, 2], [13, 6, 2, 3],
    [15, 1, 2, 2], [17, 4, 1, 2], [18, 7, 1, 2],
  ];
  const narrowLayout = [
    [0, 3, 2, 4], [3, 5, 1, 2], [5, 3, 2, 3],
    [0, 9, 2, 3], [3, 8, 1, 2], [5, 10, 2, 3],
    [0, 15, 1, 3], [3, 16, 1, 2], [5, 16, 2, 3],
  ];
  const color = '#f7f4ee';
  const turnDuration = 3200;
  const revealDuration = 3600;
  const retractDuration = 460;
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

  function buildGrid() {
    const spacing = Math.min(72, Math.max(36, width * 0.05));
    const columns = Math.max(1, Math.floor(width / spacing + 1e-6));
    const rows = Math.max(1, Math.floor(height / spacing + 1e-6));
    const narrow = columns < 20;
    const layout = narrow ? narrowLayout : wideLayout;
    const designColumns = narrow ? 8 : 20;
    const designRows = narrow ? 20 : 12;
    const originX = (width - (columns - 1) * spacing) / 2;
    const originY = (height - (rows - 1) * spacing) / 2;

    points = Array.from({ length: columns * rows }, (_, index) => ({
      x: originX + (index % columns) * spacing,
      y: originY + Math.floor(index / columns) * spacing,
      twinkle: random(index + 90) < 0.12,
      phase: random(index + 300),
      period: mix(4200, 6500, random(index + 520)),
    }));
    letters = Array.from(title, (letter, index) => {
      const [column, row, letterWidth, letterHeight] = layout[index];
      const cellWidth = (columns - 1) * spacing / (designColumns - 1);
      const cellHeight = (rows - 1) * spacing / (designRows - 1);
      const left = originX + column * cellWidth;
      const top = originY + row * cellHeight;
      const right = left + letterWidth * cellWidth;
      const bottom = top + letterHeight * cellHeight;
      const centerX = (left + right) / 2;
      const centerY = (top + bottom) / 2;
      const anchor = points.reduce((nearest, point) =>
        Math.hypot(point.x - centerX, point.y - centerY) < Math.hypot(nearest.x - centerX, nearest.y - centerY)
          ? point
          : nearest
      );
      const edge = random(index + 500);
      const origins = [
        { x: width * edge, y: -16 },
        { x: width + 16, y: height * edge },
        { x: width * edge, y: height + 16 },
        { x: -16, y: height * edge },
      ];
      return {
        anchor,
        ...buildGlyph(letter, left, top, right, bottom),
        origin: origins[index % origins.length],
        start: 120 + random(index + 240) * 1150,
        approach: mix(460, 830, random(index + 360)),
        drawing: mix(510, 990, random(index + 456)),
        offsetX: 0,
        offsetY: 0,
      };
    });
  }

  function buildGlyph(letter, left, top, right, bottom) {
    context.font = font;
    const metrics = context.measureText(letter);
    const inkWidth = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
    const inkHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
    const scale = Math.min((right - left) / inkWidth, (bottom - top) / inkHeight);
    const glyphWidth = inkWidth * scale;
    const glyphHeight = inkHeight * scale;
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
    ink.fillStyle = color;
    ink.fillText(letter, metrics.actualBoundingBoxLeft, metrics.actualBoundingBoxAscent);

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
    const x = (left + right - glyphWidth) / 2;
    const y = (top + bottom - glyphHeight) / 2;
    return {
      bitmap, mask, brush, renderWidth, renderHeight, pad, strokes, penLift, travel,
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
    const beam = ease(clamp(revealTime / 970));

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
    if (time <= 0) return;
    const head = ease(clamp(time / letter.approach));
    const tail = ease(clamp((time - letter.approach - letter.drawing) / retractDuration));
    if (tail === 1) return;

    const { origin, anchor } = letter;
    context.lineWidth = 1;
    context.globalAlpha = 0.76;
    line(mix(origin.x, anchor.x, tail), mix(origin.y, anchor.y, tail),
      mix(origin.x, anchor.x, head), mix(origin.y, anchor.y, head));
    const hit = clamp((time - letter.approach) / 230);
    if (head === 1 && hit < 1) {
      context.globalAlpha = 1 - hit;
      square(anchor.x, anchor.y, mix(4, 2, hit));
    }
  }

  function maskedGlyph(letter, progress) {
    if (progress === 1) return letter.bitmap;

    const { brush, mask, bitmap, renderWidth, renderHeight } = letter;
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
    brush.drawImage(bitmap, 0, 0, renderWidth, renderHeight);
    return mask;
  }

  function drawLetters(revealTime, delta) {
    if (revealTime <= 0) return;

    const follow = motion.matches ? 1 : 1 - Math.exp(-delta / 110);
    for (const letter of letters) {
      const activeTime = revealTime - letter.start;
      if (!motion.matches) drawApproach(letter, activeTime);
      const progress = clamp((activeTime - letter.approach) / letter.drawing);
      if (progress === 0) continue;

      let targetX = 0;
      let targetY = 0;
      if (pointer && progress === 1 && !motion.matches) {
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

      context.globalAlpha = 1;
      context.drawImage(
        maskedGlyph(letter, progress),
        letter.left - letter.pad + letter.offsetX,
        letter.top - letter.pad + letter.offsetY,
        letter.renderWidth,
        letter.renderHeight
      );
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
    const revealTime = revealStart === undefined ? 0 : reduced ? revealDuration : time - revealStart;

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
