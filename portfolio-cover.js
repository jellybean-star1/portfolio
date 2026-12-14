(() => {
  const canvas = document.querySelector('.portfolio-cover-canvas');
  const coverContext = canvas?.getContext('2d');
  if (!coverContext) return;

  const closeupCanvas = document.createElement('canvas');
  const closeupContext = closeupCanvas.getContext('2d');
  let context = coverContext;
  const cover = canvas.parentElement;
  const trigger = cover.querySelector('.portfolio-cover-trigger');

  // Pen guides uncover the corresponding Alexandria glyph one stroke at a time.
  const penGuides = {
    P: [[[0.55, 10], [0.55, 0.55], [7.8, 0.55], [9.2, 0.9], [9.55, 1.9], [9.55, 4.2], [9.05, 5.25], [7.8, 5.6], [0.55, 5.6]]],
    O: [[[5, 0.65], [7.2, 1.15], [8.7, 2.55], [9.3, 5], [8.7, 7.45], [7.2, 8.85], [5, 9.35], [2.8, 8.85], [1.3, 7.45], [0.7, 5], [1.3, 2.55], [2.8, 1.15], [5, 0.65]]],
    R: [[[0.55, 10], [0.55, 0.55], [7.8, 0.55], [9.2, 0.9], [9.55, 1.9], [9.55, 4], [9.05, 5.05], [7.8, 5.4], [0.55, 5.4]], [[7, 5.4], [9.2, 10]]],
    T: [[[0, 0.5], [10, 0.5]], [[5, 0.5], [5, 10]]],
    F: [[[10, 0.5], [0.65, 0.5], [0.65, 10]], [[0.65, 4.95], [9.6, 4.95]]],
    L: [[[0.67, 0], [0.67, 9.45], [10, 9.45]]],
    I: [[[5, 0], [5, 10]]],
  };
  const font = '500 268px Alexandria, sans-serif';
  const referenceWidth = 1440;
  const referenceHeight = 900;
  // Glyph positions and line endpoints are measured from the two reference frames.
  const referenceLetters = [
    { x: 312, baseline: 727, origin: [0, 723], target: [313, 540] },
    { x: 495, baseline: 727, origin: [1440, 538.5], target: [594, 538.5] },
    { x: 748, baseline: 365, origin: [2, 178.5], target: [748, 178.5] },
    { x: 961, baseline: 365, origin: [1269, 0], target: [962, 178] },
    { x: 297, baseline: 370, origin: [605, 0], target: [297, 179] },
    { x: 470, baseline: 364, origin: [1440, 178.5], target: [596, 178.5] },
    { x: 744, baseline: 745, origin: [0, 558], target: [745, 558] },
    { x: 901, baseline: 747, origin: [671, 900], target: [902, 747] },
    { x: 967, baseline: 746, origin: [864, 900], target: [1106, 741] },
  ];
  // In layout order: PORT, then FO above LIO. The second close-up starts at 775 ms.
  const lineStarts = [0, 235, 1010, 775, 0, 235, 1160, 1030, 775];
  const title = 'PORTFOLIO';
  const color = '#f7f4ee';
  const turnDuration = 3200;
  const shotDuration = 775;
  const closeupEnd = 2 * shotDuration;
  const fadeDuration = 270;
  const prismStart = closeupEnd + fadeDuration;
  const prismDuration = 200;
  const slideStart = prismStart + prismDuration + 180;
  const slideDuration = 156;
  const sceneDuration = slideStart + slideDuration;
  const finalLetterInterval = 88;
  const finalStrokeDuration = 616;
  const prismPink = '#ff8bcc';
  const prismYellow = '#f9f7dd';
  const spectrum = ['#86ffe2', '#6bbfff', '#aaa0ff', prismPink, '#ffc3a5', prismYellow, '#75f5e3'];
  const fiberColors = ['#a2f1ff', '#adaaff'];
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
  let revealStart;
  let hovering = false;
  let inView = true;
  let points = [];
  let fibers = [];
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

    points = Array.from({ length: columns * rows }, (_, index) => ({
      x: originX + (index % columns) * spacing,
      y: originY + Math.floor(index / columns) * spacing,
    }));

    const center = { x: width / 2, y: height / 2 };
    fibers = Array.from({ length: 4 }, (_, index) => {
      const horizontal = index < 2;
      const steps = horizontal ? columns : rows;
      const lanes = horizontal ? rows : columns;
      const half = Math.floor((steps - 1) / 2);
      const exit = Math.ceil((steps - 1) / 2);
      const startLane = Math.round((lanes - 1) * (index % 2 === 0 ? 0.25 : 0.68));
      const endLane = Math.round((lanes - 1) * (index % 2 === 0 ? 0.78 : 0.37));
      const track = lane => Array.from({ length: steps }, (_, step) =>
        points[horizontal ? lane * columns + step : step * columns + lane]
      );
      const entryTrack = track(startLane).slice(0, half + 1);
      const exitTrack = track(endLane).slice(exit);
      const entryPoint = entryTrack.at(-1);
      const exitPoint = exitTrack[0];
      const entryBend = horizontal ? { x: entryPoint.x, y: center.y } : { x: center.x, y: entryPoint.y };
      const exitBend = horizontal ? { x: exitPoint.x, y: center.y } : { x: center.x, y: exitPoint.y };
      const route = [...entryTrack, entryBend, center, exitBend, ...exitTrack];
      if (index % 2 !== 0) route.reverse();
      const nodes = [];
      for (const point of route) {
        const previous = nodes.at(-1);
        const step = previous ? Math.hypot(point.x - previous.x, point.y - previous.y) : 0;
        if (previous && step === 0) continue;
        nodes.push({ ...point, distance: (previous?.distance ?? 0) + step });
      }
      const centerDistance = nodes.find(point => point.x === center.x && point.y === center.y).distance;
      return { nodes, centerDistance, length: nodes.at(-1).distance, tint: fiberColors[index % 2] };
    });
    // Keep the pace of the regular grid steps, including through longer bends.
    fiberSpeed = spacing / 278;
    fiberTrail = spacing * 2.6;
    fiberGlow = spacing * 1.65;
    fiberCycle = Math.max(6000, ...fibers.map(({ length }) => (length + fiberTrail + spacing) / fiberSpeed));
    layoutScenes();
  }

  function layoutScenes() {
    context.font = font;
    const metrics = Array.from(title, letter => context.measureText(letter));
    const inkWidth = measure => measure.actualBoundingBoxLeft + measure.actualBoundingBoxRight;
    const horizontalScale = width / referenceWidth;
    const verticalScale = height / referenceHeight;
    const scale = Math.min(1, horizontalScale, verticalScale);
    const centerGap = Math.max(12, 28 * scale);
    const leftEdges = [[0, 2, 4], [4, 6, 9]].flatMap(([from, split, to]) => {
      const groups = [[from, split], [split, to]].map(([start, end]) => {
        const widths = metrics.slice(start, end).map(inkWidth);
        const totalInk = widths.reduce((total, glyphWidth) => total + glyphWidth, 0);
        const referenceSpan = referenceLetters[end - 1].x - referenceLetters[start].x + widths.at(-1);
        return { widths, totalInk, referenceSpan };
      });

      // Match both columns' visible widths while leaving each glyph at its original scale.
      const referenceAverage = (groups[0].referenceSpan + groups[1].referenceSpan) / 2;
      const columnWidth = Math.max(referenceAverage, ...groups.map(({ widths, totalInk }) =>
        totalInk + 12 * (widths.length - 1)
      ));
      return groups.flatMap(({ widths, totalInk }, index) => {
        const gap = (columnWidth - totalInk) * scale / (widths.length - 1);
        let left = width / 2 + (index === 0 ? -centerGap - columnWidth * scale : centerGap);
        return widths.map(glyphWidth => {
          const position = left;
          left += glyphWidth * scale + gap;
          return position;
        });
      });
    });
    const incoming = referenceLetters.map(({ x, baseline, origin, target }, index) => {
      const left = leftEdges[index];
      const bottom = baseline * verticalScale;
      const anchor = { x: left + (target[0] - x) * scale, y: bottom + (target[1] - baseline) * scale };
      const start = lineStarts[index];
      const arrival = start + 175;
      const traceEnd = arrival + 190;
      return {
        ...buildGlyph(title[index], metrics[index], left, bottom, scale),
        anchor, origin: {
          x: origin[0] * horizontalScale,
          y: origin[1] === target[1] ? anchor.y : origin[1] * verticalScale,
        },
        start, arrival, traceEnd, retractEnd: traceEnd + 180,
      };
    });

    const gap = 12;
    const titleWidth = metrics.reduce((sum, metric) => sum + inkWidth(metric), (title.length - 1) * gap);
    const finalScale = Math.min(1, width * 0.77 / titleWidth, height * 0.72 / referenceHeight);
    const titleLeft = (width - titleWidth * finalScale) / 2;
    let x = titleLeft;
    const finalLetters = Array.from(title, (letter, index) => {
      const glyph = buildGlyph(letter, metrics[index], x, height * 0.433, finalScale, { left: titleLeft, width: titleWidth });
      x += (inkWidth(metrics[index]) + gap) * finalScale;
      const arrival = index * finalLetterInterval;
      return { ...glyph, arrival, traceEnd: arrival + finalStrokeDuration };
    });

    const groups = [incoming.slice(0, 2), incoming.slice(2, 4), incoming.slice(4, 6), incoming.slice(6)];
    scenes = [
      { letters: incoming.slice(0, 4), shots: [cameraShot(groups[0], 0), cameraShot(groups[1], 1)] },
      { letters: incoming.slice(4), shots: [cameraShot(groups[2], 0), cameraShot(groups[3], 2)] },
      { letters: finalLetters, final: true },
    ];
  }

  function cameraShot(letters, firstIndex) {
    const first = letters[firstIndex];
    const left = Math.min(...letters.map(letter => letter.left));
    const right = Math.max(...letters.map(letter => letter.left + letter.inkWidth));
    const top = Math.min(...letters.map(letter => letter.top));
    const bottom = Math.max(...letters.map(letter => letter.top + letter.inkHeight));
    return {
      startX: first.left + first.inkWidth / 2,
      startY: first.top + first.inkHeight / 2,
      endX: (left + right) / 2,
      endY: (top + bottom) / 2,
      startZoom: Math.min(3.8, width / (first.inkWidth * 1.22), height / (first.inkHeight * 1.24)),
      endZoom: Math.min(2.65, width / ((right - left) * 1.22), height / ((bottom - top) * 1.3)),
    };
  }

  function buildGlyph(letter, metrics, x, baseline, scale, fiberFill) {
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
    if (fiberFill) {
      const start = (fiberFill.left - x) / scale;
      const gradient = ink.createLinearGradient(start, 0, start + fiberFill.width, 0);
      gradient.addColorStop(0, fiberColors[0]);
      gradient.addColorStop(0.28, fiberColors[1]);
      gradient.addColorStop(0.52, prismPink);
      gradient.addColorStop(0.76, prismYellow);
      gradient.addColorStop(1, fiberColors[0]);
      ink.fillStyle = gradient;
    }
    ink.fillText(letter, metrics.actualBoundingBoxLeft, metrics.actualBoundingBoxAscent);

    let prism;
    if (!fiberFill) {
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
      bitmap, prism, mask, brush, renderWidth, renderHeight, pad, strokes, penLift, travel,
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
    for (const [index, tint] of [fiberColors[0], prismPink, prismYellow].entries()) {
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

  function drawApproach(letter, time, zoom) {
    if (time <= letter.start || time >= letter.retractEnd) return;
    const head = ease(clamp((time - letter.start) / (letter.arrival - letter.start)));
    const tail = ease(clamp((time - letter.traceEnd) / (letter.retractEnd - letter.traceEnd)));

    const { origin, anchor } = letter;
    context.lineWidth = 1 / zoom;
    context.globalAlpha = 0.76;
    line(mix(origin.x, anchor.x, tail), mix(origin.y, anchor.y, tail),
      mix(origin.x, anchor.x, head), mix(origin.y, anchor.y, head));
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

  function drawLetters(scene, time, zoom) {
    const prism = scene.final ? 0 : ease(clamp((time - prismStart) / prismDuration));
    if (!scene.final) {
      for (const letter of scene.letters) drawApproach(letter, time, zoom);
    }

    for (const letter of scene.letters) {
      const progress = clamp((time - letter.arrival) / (letter.traceEnd - letter.arrival));
      if (progress === 0) continue;
      const x = letter.left - letter.pad;
      const y = letter.top - letter.pad;
      context.globalAlpha = 1;
      context.drawImage(maskedGlyph(letter, progress), x, y, letter.renderWidth, letter.renderHeight);
      if (prism > 0) {
        context.globalAlpha = prism;
        context.drawImage(letter.prism, x, y, letter.renderWidth, letter.renderHeight);
      }
    }
  }

  function drawFibers(time) {
    // A shared cycle spaces the center crossings apart even when routes differ in length.
    context.save();
    for (const [index, { nodes, centerDistance, tint }] of fibers.entries()) {
      const phase = (index + 0.5) * fiberCycle / fibers.length;
      const startTime = phase - centerDistance / fiberSpeed;
      const head = ((time - startTime + fiberCycle) % fiberCycle) * fiberSpeed;
      const tail = head - fiberTrail;
      context.shadowColor = tint;
      context.shadowBlur = 8;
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
          const opacity = Math.round(192 * clamp((distance - tail) / fiberTrail));
          gradient.addColorStop(stop, tint + opacity.toString(16).padStart(2, '0'));
        }
        context.globalAlpha = 0.72;
        context.strokeStyle = gradient;
        context.lineWidth = 1;
        line(x1, y1, x2, y2);
      }
      for (const node of nodes) {
        const gap = Math.abs(head - node.distance);
        if (gap >= fiberGlow) continue;
        const glow = ease(1 - gap / fiberGlow);
        context.globalAlpha = glow * 0.92;
        context.fillStyle = tint;
        square(node.x, node.y, mix(1.3, 4.1, glow));
      }
    }
    context.restore();
  }

  function drawScene(scene, time, sceneTime, zoom = 1) {
    context.fillStyle = color;
    context.strokeStyle = color;
    context.globalAlpha = 0.58;
    context.beginPath();
    for (const { x, y } of points) {
      context.rect(x - 0.65, y - 0.65, 1.3, 1.3);
    }
    context.fill();

    if (!motion.matches && (!scene || scene.final)) drawFibers(time);
    if (scene) drawLetters(scene, sceneTime, zoom);
  }

  function drawCloseup(scene, time, sceneTime) {
    const index = sceneTime < shotDuration ? 0 : 1;
    const shot = scene.shots[index];
    const shotTime = sceneTime - index * shotDuration;
    const progress = ease(clamp((shotTime - 105) / (shotDuration - 105)));
    const zoom = mix(shot.startZoom, shot.endZoom, progress);
    const x = mix(shot.startX, shot.endX, progress);
    const y = mix(shot.startY, shot.endY, progress);
    context.save();
    context.translate(width / 2, height / 2);
    context.scale(zoom, zoom);
    context.translate(-x, -y);
    drawScene(scene, time, sceneTime, zoom);
    context.restore();
  }

  function drawPanel(scene, time, sceneTime = 0, offsetX = 0, offsetY = 0) {
    context.save();
    if (offsetX !== 0 || offsetY !== 0) {
      context.translate(offsetX, offsetY);
      context.beginPath();
      context.rect(0, 0, width, height);
      context.clip();
    }

    if (scene?.shots && sceneTime < closeupEnd) {
      drawCloseup(scene, time, sceneTime);
    } else {
      drawScene(scene, time, sceneTime);
      if (scene?.shots && sceneTime < prismStart) {
        // Fade the close shot over an independently rendered full view.
        closeupContext.fillStyle = getComputedStyle(cover).backgroundColor;
        closeupContext.fillRect(0, 0, width, height);
        context = closeupContext;
        drawCloseup(scene, time, sceneTime);
        context = coverContext;
        context.globalAlpha = 1 - ease(clamp((sceneTime - closeupEnd) / fadeDuration));
        context.drawImage(closeupCanvas, 0, 0, width, height);
      }
    }
    context.globalAlpha = 1;
    drawCenter(width / 2, height / 2, time);
    context.restore();
  }

  function draw(time, delta = 0) {
    if (!width || !height) return;
    const reduced = motion.matches;
    const idle = revealStart === undefined;
    const locked = idle && hovering;
    if (!locked && !reduced) rotation = (rotation + delta / turnDuration * 2 * Math.PI) % (2 * Math.PI);
    lockAmount = idle ? mix(lockAmount, Number(locked), reduced ? 1 : 1 - Math.exp(-delta / 70)) : 0;

    context.clearRect(0, 0, width, height);
    if (idle) {
      drawPanel(null, time);
      return;
    }

    const elapsed = reduced ? Infinity : time - revealStart;
    const index = Math.min(scenes.length - 1, Math.floor(elapsed / sceneDuration));
    const scene = scenes[index];
    const sceneTime = elapsed - index * sceneDuration;
    const slide = scene.final ? 0 : ease(clamp((sceneTime - slideStart) / slideDuration));
    const slideWidth = index === 0 ? width : 0;
    const slideHeight = index === 1 ? height : 0;
    const offsetX = -slideWidth * slide;
    const offsetY = -slideHeight * slide;
    drawPanel(scene, time, sceneTime, offsetX, offsetY);
    if (slide > 0) drawPanel(scenes[index + 1], time, 0, slideWidth + offsetX, slideHeight + offsetY);
  }

  function resize() {
    ({ width, height } = canvas.getBoundingClientRect());
    density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    closeupCanvas.width = canvas.width;
    closeupCanvas.height = canvas.height;
    closeupContext.setTransform(density, 0, 0, density, 0, 0);
    context.setTransform(density, 0, 0, density, 0, 0);
    buildGrid();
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
