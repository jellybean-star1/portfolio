(() => {
  const canvas = document.querySelector('.portfolio-intro-canvas');
  const context = canvas?.getContext('2d');
  if (!context) return;
  const intro = canvas.parentElement;
  const trigger = intro.querySelector('.portfolio-intro-trigger');
  const links = intro.querySelector('.portfolio-intro-links');
  const aboutLink = links.querySelector('.intro-link-about');
  const projectSquares = Array.from(links.querySelectorAll('.intro-project-square'));
  links.hidden = true;

  // Each guide starts at the stroke touched by that letter's incoming line.
  const penGuides = {
    S: [[[0, 8.45], [1.25, 8.95], [2.8, 9.28], [4.85, 9.33], [6.85, 8.95], [8.45, 7.95],
      [8.6, 6.65], [7.65, 5.7], [5, 5], [2.3, 4.15], [1.25, 3.1], [1.42, 1.88], [2.85, 0.97],
      [4.85, 0.65], [7, 0.93], [9.2, 1.8]]],
    T: [[[0, 0], [0.5, 0.58], [10, 0.58]], [[5, 0.58], [5, 10]]],
    A: [[[0, 10], [4.75, 0.55], [5.25, 0.55], [10, 10]], [[2.15, 6.9], [7.85, 6.9]]],
    R: [[[0, 10], [0.82, 9.1], [0.82, 0.7], [6.7, 0.7], [8.3, 1.3], [8.95, 2.65],
      [8.2, 4.2], [6.6, 5.35], [0.82, 6.15]], [[6.05, 5.75], [9.55, 10]]],
    P: [[[0.1, 10], [0.82, 9.1], [0.82, 0.7], [6.7, 0.7], [8.3, 1.3], [9, 2.65],
      [8.5, 4.35], [6.85, 5.65], [0.82, 6.15]]],
    O: [[[1.8, 1.3], [2.8, 1.15], [5, 0.65], [7.2, 1.15], [8.7, 2.55], [9.3, 5], [8.7, 7.45],
      [7.2, 8.85], [5, 9.35], [2.8, 8.85], [1.3, 7.45], [0.7, 5], [1.3, 2.55], [2.8, 1.15]]],
    I: [[[0, 0], [5, 0.72], [5, 10]]],
    N: [[[0.1, 10], [0.78, 9.15], [0.78, 0.75], [9.2, 9.25], [9.2, 0]]],
  };
  const fontFamily = 'Alexandria, sans-serif';
  const referenceFontSize = 268;
  const titleFont = `500 ${referenceFontSize}px ${fontFamily}`;
  const subtitleFont = size => `300 ${size}px ${fontFamily}`;
  const referenceWidth = 1440;
  const referenceHeight = 900;
  const referenceLetters = [
    { baseline: 727, origin: [0, 848] },
    { baseline: 727, origin: [466, 0], axis: 'vertical' },
    { baseline: 365, origin: [0, 364], axis: 'horizontal' },
    { baseline: 365, origin: [899, 900], axis: 'vertical' },
    { baseline: 365, origin: [1417, 0] },
    { baseline: 370, origin: [252, 900], axis: 'vertical' },
    { baseline: 370, origin: [808, 0] },
    { baseline: 745, origin: [0, 558], axis: 'horizontal' },
    { baseline: 745, origin: [828, 900], axis: 'vertical' },
    { baseline: 745, origin: [1440, 293] },
  ];
  // The first pair in each word draws before its final three letters.
  const shotDuration = 1520;
  const lineStarts = [0, 220, shotDuration, shotDuration + 120, shotDuration + 240];
  const incomingLineDuration = 500;
  const incomingStrokeDuration = 300;
  const incomingRetractDuration = 430;
  const title = 'START POINT';
  const subtitle = 'The First Signal Within';
  const titleSize = 80;
  const subtitleSize = 46;
  const wordBreak = title.indexOf(' ');
  const characters = title.replace(' ', '');
  const color = '#f7f4ee';
  const turnDuration = 3200;
  const slideStart = 2 * shotDuration;
  const slideDuration = 240;
  const sceneDuration = slideStart + slideDuration;
  const finalLetterInterval = 88;
  const finalStrokeDuration = 648;
  const subtitleOverlap = 180;
  const subtitleFadeDuration = 540;
  const revealDuration = 2 * sceneDuration + (characters.length - 1) * finalLetterInterval
    + finalStrokeDuration - subtitleOverlap + subtitleFadeDuration;
  const fiberColors = ['#a2f1ff', '#adaaff'];
  const centerGlowColors = [fiberColors[0], '#ff8bcc', '#f9f7dd'];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (from, to, fraction) => from + (to - from) * fraction;
  const ease = value => value * value * (3 - 2 * value);
  let density = 1;
  let width = 0;
  let height = 0;
  let frame;
  let previousTime;
  let rotation = 0;
  let lockAmount = 0;
  let hovering = false;
  let revealStart;
  let projectFiberStart = 0;
  let projectFibers = [];
  let focusMenuOnReveal = false;
  let inView = false;
  let fibers = [];
  let fiberStart = 0;
  let fiberSpeed = 0;
  let fiberCycle = 0;
  let fiberTrail = 0;
  let fiberGlow = 0;
  let scenes = [];

  function buildGrid() {
    const spacing = Math.min(72, Math.max(36, width * 0.05));
    const columns = Math.max(1, Math.floor(width / spacing + 1e-6));
    const rows = Math.max(1, Math.floor(height / spacing + 1e-6));
    const originX = (width - (columns - 1) * spacing) / 2;
    const originY = (height - (rows - 1) * spacing) / 2;

    const points = Array.from({ length: columns * rows }, (_, index) => ({
      x: originX + (index % columns) * spacing,
      y: originY + Math.floor(index / columns) * spacing,
    }));

    const center = { x: width / 2, y: height / 2 };
    fibers = Array.from({ length: 4 }, (_, index) => {
      const horizontal = index < 2;
      const forward = index % 2 === 0;
      const steps = horizontal ? columns : rows;
      const lanes = horizontal ? rows : columns;
      const lane = Math.round((lanes - 1) * (forward ? 0.73 : 0.28));
      const track = Array.from({ length: steps }, (_, step) =>
        points[horizontal ? lane * columns + step : step * columns + lane]
      );
      const exitTrack = forward ? track.slice(Math.floor(steps / 2)) : track.slice(0, Math.ceil(steps / 2)).reverse();
      const first = exitTrack[0];
      const bend = horizontal ? { x: center.x, y: first.y } : { x: first.x, y: center.y };
      const edge = horizontal ? { x: forward ? width : 0, y: first.y } : { x: first.x, y: forward ? height : 0 };
      const nodes = measureRoute([center, bend, ...exitTrack, edge]);
      return { nodes, length: nodes.at(-1).distance, tint: fiberColors[index % 2] };
    });
    // Keep the pace of the regular grid steps, including through longer bends.
    fiberSpeed = spacing / 278;
    fiberTrail = spacing * 2.6;
    fiberGlow = spacing * 1.65;
    fiberCycle = Math.max(6000, ...fibers.map(({ length }) => (length + fiberTrail + spacing) / fiberSpeed));
    layoutScenes({ points, columns, rows, originY, spacing, center });
  }

  function measureRoute(route) {
    const nodes = [];
    for (const point of route) {
      const previous = nodes.at(-1);
      const step = previous ? Math.hypot(point.x - previous.x, point.y - previous.y) : 0;
      if (previous && step === 0) continue;
      nodes.push({ ...point, distance: (previous?.distance ?? 0) + step });
    }
    return nodes;
  }

  function layoutProjectFibers() {
    const viewport = canvas.getBoundingClientRect();
    const points = projectSquares.map(marker => {
      const bounds = marker.getBoundingClientRect();
      return {
        marker,
        x: bounds.left + bounds.width / 2 - viewport.left,
        y: bounds.top + bounds.height / 2 - viewport.top,
      };
    });
    const [first, middle, last] = points;
    const center = { x: width / 2, y: height / 2 };
    const stacked = Math.abs(first.x - last.x) < 1;
    if (stacked) {
      for (const point of points) point.x = center.x;
      projectFibers = [{ nodes: measureRoute([center, ...points, { x: center.x, y: height }]), offset: 0, tint: fiberColors[0] }];
    } else {
      for (const point of points) point.y = middle.y;
      middle.x = center.x;
      const bend = { x: center.x, y: middle.y };
      projectFibers = [
        { nodes: measureRoute([center, middle, last, { x: width, y: middle.y }]), offset: 0, tint: fiberColors[0] },
        { nodes: measureRoute([bend, first, { x: 0, y: first.y }]), offset: middle.y - center.y, tint: fiberColors[1] },
      ];
    }
    for (const { nodes, tint } of projectFibers) {
      for (const { marker } of nodes) marker?.style.setProperty('--fiber-tint', tint);
    }
  }

  function layoutScenes(grid) {
    context.font = titleFont;
    const metrics = Array.from(characters, letter => context.measureText(letter));
    const inkWidth = measure => measure.actualBoundingBoxLeft + measure.actualBoundingBoxRight;
    const horizontalScale = width / referenceWidth;
    const verticalScale = height / referenceHeight;
    const scale = Math.min(1, horizontalScale, verticalScale);
    const letterGap = 36;
    const groupGap = 76;
    const positions = [metrics.slice(0, wordBreak), metrics.slice(wordBreak)].flatMap(word => {
      const ink = word.reduce((sum, metric) => sum + inkWidth(metric), 0);
      const wordWidth = (ink + (word.length - 2) * letterGap + groupGap) * scale;
      let left = (width - wordWidth) / 2;
      return word.map((metric, index) => {
        const position = left;
        left += (inkWidth(metric) + (index === 1 ? groupGap : letterGap)) * scale;
        return position;
      });
    });
    const incoming = referenceLetters.map(({ baseline, origin, axis }, index) => {
      const glyph = buildGlyph(characters[index], metrics[index], positions[index], baseline * verticalScale, scale);
      const [first] = glyph.strokes[0].vertices;
      const anchor = { x: glyph.left - glyph.pad + first.x, y: glyph.top - glyph.pad + first.y };
      const start = lineStarts[index % lineStarts.length];
      const arrival = start + incomingLineDuration;
      const traceEnd = arrival + incomingStrokeDuration;
      return {
        ...glyph,
        anchor,
        origin: {
          x: axis === 'vertical' ? anchor.x : origin[0] * horizontalScale,
          y: axis === 'horizontal' ? anchor.y : origin[1] * verticalScale,
        },
        start, arrival, traceEnd, retractEnd: traceEnd + incomingRetractDuration,
      };
    });

    context.font = titleFont;
    const titleMetrics = context.measureText(title);
    context.font = subtitleFont(subtitleSize);
    const subtitleMetrics = context.measureText(subtitle);
    const displayScale = Math.min(1, width * 0.88 / Math.max(inkWidth(titleMetrics) * titleSize / referenceFontSize, inkWidth(subtitleMetrics)));
    const finalScale = titleSize / referenceFontSize * displayScale;
    const titleOrigin = (width + (titleMetrics.actualBoundingBoxLeft - titleMetrics.actualBoundingBoxRight) * finalScale) / 2;
    const baseline = height * (195 / referenceHeight);
    context.font = titleFont;
    const finalLetters = Array.from(characters, (letter, index) => {
      const titleIndex = index < wordBreak ? index : index + 1;
      const prefixWidth = context.measureText(title.slice(0, titleIndex + 1)).width;
      const metric = metrics[index];
      const x = titleOrigin + (prefixWidth - metric.width - metric.actualBoundingBoxLeft) * finalScale;
      const glyph = buildGlyph(letter, metric, x, baseline, finalScale);
      const arrival = index * finalLetterInterval;
      return { ...glyph, arrival, traceEnd: arrival + finalStrokeDuration };
    });

    scenes = [incoming.slice(0, wordBreak), incoming.slice(wordBreak)].map(letters => ({
      letters,
      shots: [cameraShot(letters.slice(0, 2), grid, 1), cameraShot(letters.slice(2), grid, -1)],
    }));
    scenes.push({
      letters: finalLetters,
      final: true,
      subtitleFont: subtitleFont(subtitleSize * displayScale),
      subtitleX: (width + (subtitleMetrics.actualBoundingBoxLeft - subtitleMetrics.actualBoundingBoxRight) * displayScale) / 2,
      subtitleBaseline: baseline + 62 * displayScale,
    });
  }

  function cameraShot(letters, grid, direction) {
    const [first] = letters;
    const left = Math.min(...letters.map(letter => letter.left));
    const right = Math.max(...letters.map(letter => letter.left + letter.inkWidth));
    const top = Math.min(...letters.map(letter => letter.top));
    const bottom = Math.max(...letters.map(letter => letter.top + letter.inkHeight));
    const centerY = (top + bottom) / 2;
    const startX = first.left + first.inkWidth / 2;
    const { points, columns, rows, originY, spacing, center } = grid;
    // Carry the pulse from the center along a grid row just outside the lettering.
    const lane = direction === 1 ? Math.floor((top - 8 - originY) / spacing)
      : Math.ceil((bottom + 8 - originY) / spacing);
    const row = Math.max(0, Math.min(rows - 1, lane));
    const rowPoints = points.slice(row * columns, (row + 1) * columns);
    const laneY = rowPoints[0].y;
    const laneFit = height * 0.46 / Math.abs(laneY - centerY);
    const startZoom = Math.min(3.8, width / (first.inkWidth * 1.22), height / (first.inkHeight * 1.24), laneFit);
    const exitTrack = rowPoints.filter(point => direction * (point.x - center.x) <= 0);
    if (direction === 1) exitTrack.reverse();
    const nodes = measureRoute([center, { x: center.x, y: laneY }, ...exitTrack, { x: direction === 1 ? 0 : width, y: laneY }]);
    const distanceToView = direction * (center.x - startX) - width / (2 * startZoom);
    const headStart = distanceToView > 0 ? Math.abs(laneY - center.y) + distanceToView
      : Math.max(0, Math.abs(center.y - centerY) - height / (2 * startZoom));
    return {
      startX,
      endX: (left + right) / 2,
      centerY,
      startZoom,
      endZoom: Math.min(2.65, width / ((right - left) * 1.22), height / ((bottom - top) * 1.3), laneFit),
      fiber: { nodes, headStart, tint: fiberColors[direction === 1 ? 0 : 1] },
    };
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
    ink.font = titleFont;
    ink.fillStyle = '#fff';
    ink.fillText(letter, metrics.actualBoundingBoxLeft, metrics.actualBoundingBoxAscent);

    const mask = document.createElement('canvas');
    mask.width = bitmapWidth;
    mask.height = bitmapHeight;
    const brush = mask.getContext('2d');
    brush.setTransform(density, 0, 0, density, 0, 0);
    brush.lineCap = 'round';
    brush.lineJoin = 'round';
    brush.lineWidth = Math.max(1, glyphHeight * 0.30);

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
      bitmap, mask, brush, renderWidth, renderHeight, pad, strokes, penLift, travel,
      left: x, top: y, inkWidth: glyphWidth, inkHeight: glyphHeight,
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
    const size = 6 + lock * 5;
    const glowRadius = size * 2.6;

    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.globalAlpha = motion.matches ? 0.78 : 0.78 + 0.12 * Math.sin(time / 720);
    for (const [index, tint] of centerGlowColors.entries()) {
      const angle = index * Math.PI * 2 / 3;
      const glowX = Math.cos(angle) * size * 0.7;
      const glowY = Math.sin(angle) * size * 0.7;
      const halo = context.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowRadius);
      halo.addColorStop(0, tint + '58');
      halo.addColorStop(0.45, tint + '20');
      halo.addColorStop(1, tint + '00');
      context.fillStyle = halo;
      context.fillRect(glowX - glowRadius, glowY - glowRadius, glowRadius * 2, glowRadius * 2);
    }
    context.globalAlpha = 1;
    context.fillStyle = '#fff';
    square(0, 0, size);
    context.restore();

    if (lock === 0) return;
    context.globalAlpha = 0.8 * lock;
    context.lineWidth = 1;
    const reticleRadius = mix(26, 18, lock);
    for (const horizontal of [-1, 1]) {
      for (const vertical of [-1, 1]) {
        const cornerX = x + horizontal * reticleRadius;
        const cornerY = y + vertical * reticleRadius;
        line(cornerX, cornerY, cornerX - horizontal * 8, cornerY);
        line(cornerX, cornerY, cornerX, cornerY - vertical * 8);
      }
    }
  }

  function drawApproach(letter, time, zoom, view) {
    if (time <= letter.start || time >= letter.retractEnd) return;
    const head = ease(clamp((time - letter.start) / (letter.arrival - letter.start)));
    const tail = ease(clamp((time - letter.traceEnd) / (letter.retractEnd - letter.traceEnd)));

    const { origin, anchor } = letter;
    // Time the visible portion of the guide from the current camera edge.
    const dx = anchor.x - origin.x;
    const dy = anchor.y - origin.y;
    const enterX = dx === 0 ? 0 : ((dx > 0 ? view.left : view.right) - origin.x) / dx;
    const enterY = dy === 0 ? 0 : ((dy > 0 ? view.top : view.bottom) - origin.y) / dy;
    const entry = Math.max(0, enterX, enterY);
    if (entry >= 1) return;
    const startX = mix(origin.x, anchor.x, entry);
    const startY = mix(origin.y, anchor.y, entry);
    context.lineWidth = 1 / zoom;
    context.globalAlpha = 0.88;
    line(mix(startX, anchor.x, tail), mix(startY, anchor.y, tail),
      mix(startX, anchor.x, head), mix(startY, anchor.y, head));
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

  function drawLetters(scene, time, zoom, view) {
    if (view) {
      for (const letter of scene.letters) drawApproach(letter, time, zoom, view);
    }

    for (const letter of scene.letters) {
      const progress = clamp((time - letter.arrival) / (letter.traceEnd - letter.arrival));
      if (progress === 0) continue;
      const x = letter.left - letter.pad;
      const y = letter.top - letter.pad;
      context.globalAlpha = 1;
      context.drawImage(maskedGlyph(letter, progress), x, y, letter.renderWidth, letter.renderHeight);
    }
  }

  function drawFibers(time, zoom) {
    // Stagger the pulses so each branch starts at the center in turn.
    for (const [index, { nodes, tint }] of fibers.entries()) {
      const phase = index * fiberCycle / fibers.length;
      const head = ((time - fiberStart - phase + fiberCycle) % fiberCycle) * fiberSpeed;
      drawFiber(nodes, tint, head, zoom);
    }
  }

  function drawFiber(nodes, tint, head, zoom, closeup = false, showNodes = true) {
    const trail = fiberTrail * (closeup ? 1.4 : 1);
    const tail = head - trail;
    context.save();
    context.shadowColor = tint;
    context.shadowBlur = closeup ? 16 : 8;
    context.lineWidth = (closeup ? 2.2 : 1) / zoom;
    context.globalAlpha = closeup ? 0.96 : 0.72;
    for (let step = 1; step < nodes.length; step++) {
      const from = nodes[step - 1];
      const to = nodes[step];
      if (to.distance <= tail) continue;
      if (from.distance >= head) break;
      const length = to.distance - from.distance;
      const start = clamp((tail - from.distance) / length);
      const end = clamp((head - from.distance) / length);
      const x1 = mix(from.x, to.x, start);
      const y1 = mix(from.y, to.y, start);
      const x2 = mix(from.x, to.x, end);
      const y2 = mix(from.y, to.y, end);
      const gradient = context.createLinearGradient(x1, y1, x2, y2);
      for (const [stop, fraction] of [start, end].entries()) {
        const distance = from.distance + fraction * length;
        const opacity = Math.round((closeup ? 255 : 192) * clamp((distance - tail) / trail));
        gradient.addColorStop(stop, tint + opacity.toString(16).padStart(2, '0'));
      }
      context.strokeStyle = gradient;
      line(x1, y1, x2, y2);
    }
    for (const node of showNodes ? nodes : []) {
      const gap = Math.abs(head - node.distance);
      if (gap >= fiberGlow) continue;
      const glow = ease(1 - gap / fiberGlow);
      context.globalAlpha = glow * 0.92;
      context.fillStyle = tint;
      square(node.x, node.y, closeup ? mix(2, 10, glow) / zoom : mix(1.3, 4.1, glow));
    }
    context.restore();
  }

  function drawProjectFibers(time) {
    const position = ((time - projectFiberStart) % fiberCycle) * fiberSpeed;
    for (const { nodes, offset, tint } of projectFibers) {
      const head = motion.matches ? -1 : position - offset;
      if (head > 0) drawFiber(nodes, tint, head, 1, true, false);
      for (const { distance, marker } of nodes) {
        const lit = head >= distance && head - distance < fiberTrail * 0.55;
        marker?.toggleAttribute('data-lit', lit);
      }
    }
  }

  function drawScene(scene, time, sceneTime, zoom = 1, view) {
    context.strokeStyle = color;
    if (!motion.matches) drawFibers(time, zoom);
    if (scene) drawLetters(scene, sceneTime, zoom, view);
    if (scene?.final) {
      const subtitleStart = scene.letters.at(-1).traceEnd - subtitleOverlap;
      const progress = clamp((sceneTime - subtitleStart) / subtitleFadeDuration);
      if (progress > 0) {
        context.globalAlpha = ease(progress);
        context.fillStyle = '#fff';
        context.font = scene.subtitleFont;
        context.fillText(subtitle, scene.subtitleX, scene.subtitleBaseline);
      }
    }
  }

  function drawCloseup(scene, time, sceneTime) {
    const index = sceneTime < shotDuration ? 0 : 1;
    const shot = scene.shots[index];
    const shotTime = sceneTime - index * shotDuration;
    const progress = ease(clamp(shotTime / shotDuration));
    const zoom = mix(shot.startZoom, shot.endZoom, progress);
    const x = mix(shot.startX, shot.endX, progress);
    const y = shot.centerY;
    const halfWidth = width / (2 * zoom);
    const halfHeight = height / (2 * zoom);
    context.save();
    context.translate(width / 2, height / 2);
    context.scale(zoom, zoom);
    context.translate(-x, -y);
    const { nodes, tint, headStart } = shot.fiber;
    drawFiber(nodes, tint, headStart + shotTime * fiberSpeed, zoom, true);
    drawScene(scene, time, sceneTime, zoom, {
      left: x - halfWidth,
      right: x + halfWidth,
      top: y - halfHeight,
      bottom: y + halfHeight,
    });
    context.restore();
  }

  function drawPanel(scene, time, sceneTime = 0, offsetY = 0) {
    context.save();
    if (offsetY !== 0) {
      context.translate(0, offsetY);
      context.beginPath();
      context.rect(0, 0, width, height);
      context.clip();
    }

    if (scene?.shots) {
      drawCloseup(scene, time, sceneTime);
    } else {
      drawScene(scene, time, sceneTime);
      drawCenter(width / 2, height / 2, time);
    }
    context.restore();
  }

  function draw(time, delta = 0) {
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    const reduced = motion.matches;
    const locked = revealStart === undefined && hovering;
    if (!locked && !reduced) rotation = (rotation + delta / turnDuration * Math.PI * 2) % (Math.PI * 2);
    if (revealStart === undefined) {
      lockAmount = mix(lockAmount, Number(locked), reduced ? 1 : 1 - Math.exp(-delta / 70));
      drawPanel(null, time);
      return;
    }

    const elapsed = reduced ? Infinity : Math.max(0, time - revealStart);
    const index = Math.min(scenes.length - 1, Math.floor(elapsed / sceneDuration));
    const scene = scenes[index];
    const sceneTime = elapsed - index * sceneDuration;
    const slide = index === 1 ? ease(clamp((sceneTime - slideStart) / slideDuration)) : 0;
    const offsetY = -height * slide;
    drawPanel(scene, time, sceneTime, offsetY);
    if (slide > 0) drawPanel(scenes[index + 1], time, 0, height + offsetY);

    if (links.hidden && elapsed >= revealDuration) {
      links.toggleAttribute('data-appear', revealStart >= fiberStart);
      links.hidden = false;
      projectFiberStart = time;
      layoutProjectFibers();
      if (focusMenuOnReveal) aboutLink.focus({ preventScroll: true });
    }
    if (!links.hidden) drawProjectFibers(time);
  }

  function resize() {
    ({ width, height } = canvas.getBoundingClientRect());
    if (!width || !height) return;
    density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    buildGrid();
    if (!links.hidden) layoutProjectFibers();
    draw(performance.now());
  }

  function tick(time) {
    const delta = Math.max(0, Math.min(64, time - (previousTime ?? time)));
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
  trigger.addEventListener('click', event => {
    if (revealStart !== undefined) return;
    revealStart = performance.now();
    focusMenuOnReveal = event.detail === 0;
    lockAmount = 0;
    trigger.hidden = true;
    draw(revealStart);
  });

  function start() {
    fiberStart = performance.now();
    const reloaded = performance.getEntriesByType('navigation')[0]?.type === 'reload';
    if (location.hash === '#intro' && !reloaded) revealStart = fiberStart - revealDuration;
    canvas.hidden = false;
    trigger.hidden = revealStart !== undefined;
    resize();
    intro.dataset.animated = '';
    new ResizeObserver(resize).observe(canvas);
    motion.addEventListener('change', updateAnimation);
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateAnimation();
    }).observe(intro);
  }

  Promise.allSettled([
    document.fonts.load(titleFont, title),
    document.fonts.load(subtitleFont(subtitleSize), subtitle),
  ]).then(start);
})();
