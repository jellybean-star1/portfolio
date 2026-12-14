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
  const background = '#161616';
  const prismDuration = 820;
  const prismHold = 420;
  const wipeDuration = 900;
  const spectrum = ['#86ffe2', '#6bbfff', '#aaa0ff', '#ff8bcc', '#ffc3a5', '#f9f7dd', '#75f5e3'];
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
  let hovering = false;
  let inView = true;
  let points = [];
  let fibers = [];
  let scenes = [];

  function buildGrid() {
    const spacing = Math.min(72, Math.max(36, width * 0.05));
    const columns = Math.max(1, Math.floor(width / spacing + 1e-6));
    const rows = Math.max(1, Math.floor(height / spacing + 1e-6));
    const originX = (width - (columns - 1) * spacing) / 2;
    const originY = (height - (rows - 1) * spacing) / 2;

    points = Array.from({ length: columns * rows }, (_, index) => ({
      x: originX + (index % columns) * spacing,
      y: originY + Math.floor(index / columns) * spacing,
    }));

    // Each route uses adjacent grid squares so the light follows the same grid.
    fibers = Array.from({ length: 5 }, (_, index) => {
      const across = index % 2 === 0;
      const steps = across ? columns : rows;
      const lanes = across ? rows : columns;
      let lane = Math.round((index + 1) * (lanes - 1) / 6);
      const direction = index < 2 ? 1 : -1;
      const nodes = [];
      for (let step = 0; step < steps; step++) {
        const position = direction > 0 ? step : steps - 1 - step;
        const point = lane => across ? points[lane * columns + position] : points[position * columns + lane];
        nodes.push(point(lane));
        if (step > 0 && step < steps - 1 && step % (3 + index % 3) === 0 && lanes > 1) {
          const turn = random(index * 31 + step) < 0.5 ? -1 : 1;
          lane += lane + turn < 0 || lane + turn >= lanes ? -turn : turn;
          nodes.push(point(lane));
        }
      }
      return { nodes, phase: index * 4.7, stepDuration: 310 + index * 38, tint: index % 2 ? '#adaaff' : '#a2f1ff' };
    });
    layoutScenes();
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

  function layoutScenes() {
    context.font = font;
    const metrics = Array.from(title, letter => context.measureText(letter));
    const inkWidth = measure => measure.actualBoundingBoxLeft + measure.actualBoundingBoxRight;
    const tallest = Math.max(...metrics.map(measure => measure.actualBoundingBoxAscent + measure.actualBoundingBoxDescent));
    const gap = 8;

    const layouts = [
      [{ from: 0, to: 2, center: 0.345, baseline: 0.81 }, { from: 2, to: 4, center: 0.65, baseline: 0.405 }],
      [{ from: 4, to: 6, center: 0.335, baseline: 0.41 }, { from: 6, to: 9, center: 0.66, baseline: 0.83 }],
      [{ from: 0, to: 9, center: 0.5, baseline: 0.433 }],
    ];
    let offset = 0;
    scenes = layouts.map((groups, sceneIndex) => {
      const final = sceneIndex === 2;
      const widths = groups.map(({ from, to }) =>
        metrics.slice(from, to).reduce((sum, measure) => sum + inkWidth(measure), (to - from - 1) * gap)
      );
      const scale = Math.min(
        width * (final ? 0.86 : 0.47) / Math.max(...widths),
        height * (final ? 0.14 : 0.21) / tallest
      );
      const letters = groups.flatMap(({ from, to, center, baseline }, groupIndex) => {
        let x = width * center - widths[groupIndex] * scale / 2;
        return Array.from(title.slice(from, to), (letter, position) => {
          const index = from + position;
          const glyph = buildGlyph(letter, metrics[index], x, height * baseline, scale, !final);
          x += (inkWidth(metrics[index]) + gap) * scale;

          if (final) {
            const arrival = 100 + position * 145;
            return { ...glyph, arrival, traceEnd: arrival + mix(620, 970, random(index + 456)) };
          }

          const anchor = points.reduce((nearest, point) =>
            Math.hypot(point.x - glyph.left, point.y - glyph.top) < Math.hypot(nearest.x - glyph.left, nearest.y - glyph.top)
              ? point
              : nearest
          );
          const start = 120 + random(index + 240) * 1080;
          const arrival = start + mix(1750, 2300, random(index + 360));
          const traceEnd = arrival + mix(520, 840, random(index + 456));
          const brightenStart = traceEnd + mix(180, 360, random(index + 615));
          return {
            ...glyph, anchor, origin: nearestEdge(anchor, index),
            start, arrival, traceEnd, brightenStart,
            brightenEnd: brightenStart + mix(290, 470, random(index + 691)),
            retractEnd: traceEnd + mix(1500, 1950, random(index + 780)),
          };
        });
      });

      if (final) return { letters, final, start: offset };
      const prismStart = Math.max(...letters.map(letter => letter.brightenEnd));
      const wipeStart = Math.max(
        prismStart + prismDuration + prismHold,
        ...letters.map(letter => letter.retractEnd)
      );
      const start = offset;
      offset += wipeStart + wipeDuration;
      return { letters, final, start, prismStart, wipeStart, end: offset };
    });
  }

  function buildGlyph(letter, metrics, x, baseline, scale, prismEnabled) {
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

    let trace = bitmap;
    let prism;
    if (prismEnabled) {
      trace = document.createElement('canvas');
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
      for (let stripe = -renderHeight; stripe < renderWidth; stripe += stripeGap) {
        hatch.moveTo(stripe, renderHeight);
        hatch.lineTo(stripe + renderHeight, 0);
      }
      hatch.stroke();
      hatch.globalAlpha = 1;
      hatch.globalCompositeOperation = 'destination-in';
      hatch.drawImage(bitmap, 0, 0, renderWidth, renderHeight);

      prism = document.createElement('canvas');
      prism.width = bitmapWidth;
      prism.height = bitmapHeight;
      const tint = prism.getContext('2d');
      tint.setTransform(density, 0, 0, density, 0, 0);
      const dx = pad - x;
      const dy = pad - y;
      const gradient = tint.createLinearGradient(dx + width * 0.22, dy + height * 0.32,
        dx + width * 0.78, dy + height * 0.69);
      spectrum.forEach((stop, index) => gradient.addColorStop(index / (spectrum.length - 1), stop));
      tint.drawImage(bitmap, 0, 0, renderWidth, renderHeight);
      tint.globalCompositeOperation = 'source-in';
      tint.fillStyle = gradient;
      tint.fillRect(0, 0, renderWidth, renderHeight);
    }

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
      bitmap, trace, prism, mask, brush, renderWidth, renderHeight, pad, strokes, penLift, travel,
      left: x, top: y,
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

  function drawCenter(x, y, time) {
    const lock = ease(lockAmount);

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

  function drawLetters(scene, time) {
    const prism = scene.final ? 0 : ease(clamp((time - scene.prismStart) / prismDuration));
    if (!scene.final) {
      for (const letter of scene.letters) drawApproach(letter, time);
    }

    for (const letter of scene.letters) {
      const progress = clamp((time - letter.arrival) / (letter.traceEnd - letter.arrival));
      if (progress === 0) continue;
      const x = letter.left - letter.pad;
      const y = letter.top - letter.pad;
      const brightness = scene.final ? 0 : ease(clamp(
        (time - letter.brightenStart) / (letter.brightenEnd - letter.brightenStart)
      ));
      if (brightness < 1) {
        context.globalAlpha = 1 - brightness;
        context.drawImage(maskedGlyph(letter, progress), x, y, letter.renderWidth, letter.renderHeight);
      }
      if (brightness > 0) {
        context.globalAlpha = brightness;
        context.drawImage(letter.bitmap, x, y, letter.renderWidth, letter.renderHeight);
      }
      if (prism > 0) {
        context.globalAlpha = prism;
        context.drawImage(letter.prism, x, y, letter.renderWidth, letter.renderHeight);
      }
    }
  }

  function drawFibers(time) {
    context.save();
    for (const { nodes, phase, stepDuration, tint } of fibers) {
      const head = (time / stepDuration + phase) % (nodes.length + 7) - 1;
      const tail = head - 2.6;
      context.shadowColor = tint;
      context.shadowBlur = 8;
      for (let index = Math.max(0, Math.floor(tail)); index < Math.min(nodes.length - 1, head); index++) {
        const from = nodes[index];
        const to = nodes[index + 1];
        const start = clamp(tail - index);
        const end = clamp(head - index);
        const x1 = mix(from.x, to.x, start);
        const y1 = mix(from.y, to.y, start);
        const x2 = mix(from.x, to.x, end);
        const y2 = mix(from.y, to.y, end);
        const intensity = clamp(1 - (head - index - end) / 2.6);
        const gradient = context.createLinearGradient(x1, y1, x2, y2);
        gradient.addColorStop(0, tint + '08');
        gradient.addColorStop(1, tint + 'c0');
        context.globalAlpha = intensity * 0.72;
        context.strokeStyle = gradient;
        context.lineWidth = 1;
        line(x1, y1, x2, y2);
      }
      for (let index = Math.max(0, Math.floor(head - 2)); index <= Math.min(nodes.length - 1, head + 1); index++) {
        const glow = ease(clamp(1 - Math.abs(head - index) / 1.65));
        context.globalAlpha = glow * 0.92;
        context.fillStyle = tint;
        square(nodes[index].x, nodes[index].y, mix(1.3, 4.1, glow));
      }
    }
    context.restore();
  }

  function drawWipe(progress, vertical) {
    const dimension = vertical ? height : width;
    const edge = dimension * (1 - ease(progress));
    context.globalAlpha = 1;
    context.fillStyle = background;
    if (vertical) context.fillRect(0, edge, width, height - edge);
    else context.fillRect(edge, 0, width - edge, height);

    const glow = Math.min(30, dimension * 0.06);
    const gradient = vertical
      ? context.createLinearGradient(0, edge - glow, 0, edge)
      : context.createLinearGradient(edge - glow, 0, edge, 0);
    gradient.addColorStop(0, '#a6ddff00');
    gradient.addColorStop(1, '#b0c8ff54');
    context.globalAlpha = Math.sin(progress * Math.PI);
    context.fillStyle = gradient;
    if (vertical) context.fillRect(0, edge - glow, width, glow);
    else context.fillRect(edge - glow, 0, glow, height);
  }

  function draw(time, delta = 0) {
    if (!width || !height) return;
    const reduced = motion.matches;
    const idle = revealStart === undefined;
    const elapsed = idle ? 0 : reduced ? Infinity : time - revealStart;
    const scene = scenes.find(({ end }) => elapsed < end) ?? scenes[2];
    const sceneTime = elapsed - scene.start;

    context.clearRect(0, 0, width, height);
    context.fillStyle = color;
    context.strokeStyle = color;
    context.globalAlpha = 0.58;
    context.beginPath();
    for (const { x, y } of points) {
      context.rect(x - 0.65, y - 0.65, 1.3, 1.3);
    }
    context.fill();

    if (!reduced && (idle || scene.final)) drawFibers(time);

    context.globalAlpha = 1;
    if (idle) {
      const locked = hovering || trigger.matches(':focus-visible');
      if (!locked && !reduced) rotation = (rotation + delta / turnDuration * 2 * Math.PI) % (2 * Math.PI);
      lockAmount = mix(lockAmount, Number(locked), reduced ? 1 : 1 - Math.exp(-delta / 70));
      drawCenter(width / 2, height / 2, time);
    } else {
      square(width / 2, height / 2, 6);
      drawLetters(scene, sceneTime);
      if (!scene.final && sceneTime >= scene.wipeStart) {
        drawWipe((sceneTime - scene.wipeStart) / wipeDuration, scene === scenes[1]);
      }
    }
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
    trigger.hidden = true;
    draw(revealStart);
  });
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
