(() => {
  const canvas = document.querySelector('.portfolio-intro-canvas');
  const context = canvas?.getContext('2d');
  if (!context) return;

  const intro = canvas.parentElement;
  const trigger = intro.querySelector('.portfolio-intro-trigger');
  const links = intro.querySelector('.portfolio-intro-links');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const dark = '#161616';
  const black = '#000';
  const white = '#ffffff';
  const turn = Math.PI * 2;
  const top = -Math.PI / 2;
  const fontFamily = 'Alexandria, sans-serif';
  const centerDotRadius = 6;
  const idleDotColor = '#dedede';
  const stretchDuration = 0.14;
  const splitEnd = 0.68;
  const spokeCount = 12;
  const spokeAngle = turn / spokeCount;
  const seedAngle = top - 0.68;
  const scanTurnDuration = 0.95;
  const fillStart = splitEnd + scanTurnDuration;
  const revealEnd = fillStart + scanTurnDuration;
  const fillEnd = revealEnd + 0.38;
  const thoughtsStart = fillEnd + 0.52;
  const phases = {
    scan: splitEnd,
    fill: fillStart,
    thoughts: thoughtsStart,
    replace: thoughtsStart + 1.85,
    invert: thoughtsStart + 2.45,
    exit: thoughtsStart + 3.51,
    return: thoughtsStart + 4.73,
    grid: thoughtsStart + 5.61,
    swirl: thoughtsStart + 7.11,
    bloom: thoughtsStart + 8.47,
    follow: thoughtsStart + 10.33,
    ripple: thoughtsStart + 12.27,
    finish: thoughtsStart + 14.49,
  };
  const spokeSplits = [
    { parent: 0, steps: 2, start: 0.02, end: 0.62 },
    { parent: 1, steps: 4, start: 0.17, end: 0.75 },
    { parent: 0, steps: 1, start: 0.34, end: 0.68 },
    { parent: 1, steps: 3, start: 0.48, end: 0.87 },
    { parent: 2, steps: 5, start: 0.61, end: 0.96 },
  ];
  const stillFrames = [phases.grid + 1.24, phases.bloom + 1.63, phases.ripple + 0.86];
  const stillDuration = 1.35;
  const pauseDelay = 0.24;

  const branches = [
    [[0, 0], [-18, -20], [-44, -31], [-78, -39], [-124, -32], [-155, -44]],
    [[-44, -31], [-71, -66], [-101, -84], [-140, -87]],
    [[-71, -66], [-92, -108], [-126, -130]],
    [[-18, -20], [-38, -59], [-57, -94], [-88, -132], [-98, -153]],
    [[-38, -59], [-38, -109], [-51, -144], [-72, -174]],
    [[0, 0], [2, -37], [-6, -77], [-4, -124], [-13, -168], [-3, -190]],
    [[-6, -77], [15, -107], [18, -154], [35, -182]],
    [[2, -37], [27, -51], [41, -85], [53, -124], [76, -162]],
    [[41, -85], [73, -100], [96, -128], [107, -151]],
    [[0, 0], [33, -24], [61, -35], [86, -53], [116, -69], [150, -91]],
    [[86, -53], [109, -83], [132, -104]],
    [[61, -35], [95, -33], [125, -44], [153, -56]],
  ];
  const clamp = number => Math.min(1, Math.max(0, number));
  const mix = (a, b, progress) => a + (b - a) * progress;
  const smooth = value => {
    const p = clamp(value);
    return p * p * (3 - 2 * p);
  };
  const between = (time, start, end) => clamp((time - start) / (end - start));
  const easeOut = value => 1 - (1 - value) ** 3;

  let width = 0;
  let height = 0;
  let grain = 1;
  let grid = [];
  let frame;
  let startedAt;
  let finished = false;
  let focusOnFinish = false;
  let playingContinuation = false;
  let playStills = false;
  let lastFrameTime;

  function setPhase(phase) {
    if (intro.dataset.phase !== phase) intro.dataset.phase = phase;
  }

  function paint(color) {
    context.globalAlpha = 1;
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
  }

  function dot(x, y, radius, color = white, alpha = 1) {
    if (alpha <= 0 || radius <= 0) return;
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, turn);
    context.fill();
  }

  function words(text, x, y, color, size, align, alpha = 1) {
    if (alpha <= 0) return;
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.font = `500 ${size}px ${fontFamily}`;
    context.textAlign = align;
    context.textBaseline = 'middle';
    context.fillText(text, x, y);
  }

  function drawSplittingSpokes(cx, cy, radius, progress) {
    const rotation = mix(seedAngle, top + 3 * spokeAngle, smooth(progress));
    const offsets = [0];
    for (const { parent, steps, start, end } of spokeSplits) {
      if (progress <= start) break;
      const separation = smooth(between(progress, start, end));
      offsets.push(mix(offsets[parent], steps * spokeAngle, separation));
    }

    const shade = Math.round(mix(222, 153, smooth(progress)));
    context.strokeStyle = `rgb(${shade}, ${shade}, ${shade})`;
    context.beginPath();
    for (const offset of offsets) {
      const angle = rotation + offset;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      context.moveTo(cx - x, cy - y);
      context.lineTo(cx + x, cy + y);
    }
    context.stroke();
  }

  function drawConnecting(time) {
    const { scan, fill } = phases;
    const cx = width / 2;
    const cy = height / 2;
    const restingRadius = Math.min(208, height * 0.231, width * 0.34);
    const radius = restingRadius * 0.84;
    const strokeWidth = restingRadius * 0.038;
    const labelY = Math.min(height - 30, cy + restingRadius + height * 0.106);
    if (time >= fill) {
      drawPrismReveal(time, cx, cy, radius, strokeWidth, labelY);
      return;
    }

    paint(dark);
    const sweep = (time - scan) / scanTurnDuration;
    const labelAlpha = smooth(between(time, 0.12, 0.68));
    context.lineWidth = strokeWidth;
    context.lineCap = 'round';

    if (time < stretchDuration) {
      const stretch = between(time, 0, stretchDuration);
      const reach = radius * easeOut(stretch);
      const angle = seedAngle;
      const x = Math.cos(angle) * reach;
      const y = Math.sin(angle) * reach;
      context.beginPath();
      if (stretch < 0.42) {
        const halfWidth = mix(centerDotRadius, strokeWidth / 2, stretch / 0.42);
        context.ellipse(cx, cy, halfWidth + reach, halfWidth, angle, 0, turn);
        context.fillStyle = idleDotColor;
        context.fill();
      } else {
        context.strokeStyle = idleDotColor;
        context.moveTo(cx - x, cy - y);
        context.lineTo(cx + x, cy + y);
        context.stroke();
      }
    } else if (time < splitEnd) {
      drawSplittingSpokes(cx, cy, radius, between(time, stretchDuration, splitEnd));
    } else {
      const hubShade = '#999999';
      const hubEdge = (strokeWidth / 2 + 1) / Math.sin(spokeAngle / 2);
      for (let index = 0; index < spokeCount; index++) {
        const angle = top + index * spokeAngle;
        const x = Math.cos(angle);
        const y = Math.sin(angle);
        const distance = (sweep - index / spokeCount + 2) % 1;
        const highlight = Math.max((1 - distance) ** 3, smooth(1 - (1 - distance) * spokeCount / 2));
        const shade = Math.round(mix(96, 255, highlight));
        context.strokeStyle = hubShade;
        if (shade !== 153 && hubEdge < radius) {
          // All of the overlapping spoke bases use the same gray.
          const blend = Math.min(radius, hubEdge + strokeWidth * 1.5);
          const gradient = context.createLinearGradient(cx + x * hubEdge, cy + y * hubEdge,
            cx + x * blend, cy + y * blend);
          gradient.addColorStop(0, hubShade);
          gradient.addColorStop(1, `rgb(${shade}, ${shade}, ${shade})`);
          context.strokeStyle = gradient;
        }
        context.beginPath();
        context.moveTo(cx, cy);
        context.lineTo(cx + x * radius, cy + y * radius);
        context.stroke();
      }
    }
    context.lineCap = 'butt';
    words('CONNECTING', cx, labelY, white, Math.min(46, width * 0.082), 'center', labelAlpha);
  }

  function drawPrismReveal(time, cx, cy, radius, strokeWidth, labelY) {
    paint(white);
    if (time >= fillEnd) return;

    const rotation = between(time, fillStart, revealEnd);
    const angle = top + rotation * turn;
    const edge = Math.hypot(cx, cy);
    const prismClose = smooth(between(rotation, 0.58, 1));
    const prismRadius = mix(edge * 1.12, radius * 0.32, prismClose);
    const prismWidth = mix(edge * 0.62, Math.max(2, strokeWidth * 0.55), prismClose);
    const gradient = context.createLinearGradient(cx - prismRadius * 0.8, cy - prismRadius * 0.6,
      cx + prismRadius * 0.8, cy + prismRadius * 0.6);
    gradient.addColorStop(0, '#9dedff');
    gradient.addColorStop(0.33, '#a3aaff');
    gradient.addColorStop(0.66, '#ff8bcc');
    gradient.addColorStop(1, '#ffe7a0');
    const prismOpacity = 1 - smooth(between(time, revealEnd + 0.10, fillEnd));
    drawRevealSpokes(cx, cy, angle, prismRadius, prismWidth, gradient, prismOpacity, 'square');

    const blackClose = smooth(between(rotation, 0.04, 0.67));
    const symbolRadius = radius * mix(1, 0.32, smooth(rotation));
    const symbolWidth = strokeWidth * mix(1, 0.55, smooth(rotation));
    const blackOpacity = 1 - smooth(between(rotation, 0.56, 0.70));
    drawRevealSpokes(cx, cy, angle, mix(edge * 1.12, symbolRadius, blackClose),
      mix(edge * 0.62, symbolWidth, blackClose), black, blackOpacity, 'square');

    const symbolOpacity = 1 - smooth(between(rotation, 0.68, 0.85));
    const shade = Math.round(mix(188, 248, smooth(between(rotation, 0.45, 0.68))));
    drawRevealSpokes(cx, cy, angle, symbolRadius, symbolWidth, `rgb(${shade}, ${shade}, ${shade})`, symbolOpacity);
    words('CONNECTING', cx, labelY, white,
      Math.min(46, width * 0.082), 'center', 1 - smooth(between(rotation, 0, 0.23)));
  }

  function drawRevealSpokes(cx, cy, angle, radius, width, color, opacity, lineCap = 'round') {
    if (opacity <= 0) return;
    context.globalAlpha = opacity;
    context.lineCap = lineCap;
    context.lineWidth = width;
    context.strokeStyle = color;
    context.beginPath();
    for (let index = 0; index < spokeCount; index++) {
      const direction = angle + index * spokeAngle;
      context.moveTo(cx, cy);
      context.lineTo(cx + Math.cos(direction) * radius, cy + Math.sin(direction) * radius);
    }
    context.stroke();
  }

  function drawStatements(time) {
    const { thoughts, replace, invert, exit, return: returnAt } = phases;
    const cx = width / 2;
    const cy = height / 2;
    const narrow = width <= 600;
    const radius = Math.min(18, width * 0.027);
    const gap = radius + Math.min(52, width * 0.048);
    const preferredSize = narrow ? Math.min(19, width * 0.039) : Math.min(48, width * 0.034);
    const longestSide = narrow ? 'THOUGHTS BECOME' : 'THOUGHTS BECOME ACTIONS';
    context.font = `500 ${preferredSize}px ${fontFamily}`;
    const size = preferredSize * Math.min(1, (cx - gap - 12) / context.measureText(longestSide).width);
    const arriving = easeOut(between(time, thoughts + 0.12, thoughts + 1.38));
    const departing = smooth(between(time, exit, returnAt));
    context.font = `500 ${size}px ${fontFamily}`;
    const actionsWidth = context.measureText('ACTIONS').width;
    const previousWidth = context.measureText(' ACTIONS').width;
    const exitDistance = cx + gap + actionsWidth + radius;
    const x = mix(-radius, cx, arriving) + exitDistance * departing;
    const background = time < invert ? white : black;
    const ink = time < invert ? black : white;
    const faded = 1 - smooth(between(time, returnAt - 0.34, returnAt));
    const prefixOpacity = smooth(between(time, thoughts + 0.35, thoughts + 0.98))
      * (1 - smooth(between(time, replace, invert))) * faded;
    const suffixOpacity = smooth(between(time, replace, invert + 0.24)) * faded;
    paint(background);
    if (arriving > 0) dot(x, cy, radius, ink, faded);

    const textY = narrow ? cy + size * 0.44 : cy;
    const actionsAlpha = smooth(between(time, thoughts + 0.28, thoughts + 0.93)) * faded;
    words('ACTIONS', x - gap, textY, ink, size, 'right', actionsAlpha);
    if (narrow) {
      words('THOUGHTS BECOME', x - gap, cy - size * 0.60, ink, size, 'right', prefixOpacity);
      words('BECOME', x + gap, cy - size * 0.60, ink, size, 'left', suffixOpacity);
      words('CONNECTIONS', x + gap, textY, ink, size, 'left', suffixOpacity);
    } else {
      words('THOUGHTS BECOME', x - gap - previousWidth, cy, ink, size, 'right', prefixOpacity);
      words('BECOME CONNECTIONS', x + gap, cy, ink, size, 'left', suffixOpacity);
    }
  }

  function drawGrid(time) {
    const { return: returnAt, grid: gridAt, swirl, bloom } = phases;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(18, width * 0.033, height * 0.024);
    paint(black);
    if (time < gridAt) {
      const arrival = between(time, returnAt + 0.1, gridAt);
      const x = mix(width + radius, cx, easeOut(arrival));
      dot(x, cy, radius, white, smooth(arrival * 4));
      return;
    }
    for (const point of grid) {
      const opening = easeOut(between(time, gridAt + point.delay, gridAt + point.delay + 0.83));
      const spin = smooth(between(time, swirl + point.delay * 0.74, bloom));
      const orbit = point.angle + spin * turn * (1.23 - point.delay * 1.8);
      const distance = point.radius * opening * (1 - spin);
      const size = radius * (point.radius === 0 ? 1 : smooth(opening * 2));
      dot(cx + Math.cos(orbit) * distance, cy + Math.sin(orbit) * distance,
        size * mix(1, 0.23, spin), white, mix(1, 0.64, spin));
    }
  }

  function makeNeuron() {
    const cells = new Map();
    const palette = [white, '#ffebb8', '#ffbd66', '#f77b55', '#7589e9'];
    function pixel(x, y, delay, color, opacity) {
      const gx = Math.round(x / 4);
      const gy = Math.round(y / 4);
      const key = `${gx},${gy}`;
      const prior = cells.get(key);
      if (!prior || prior.opacity < opacity) cells.set(key, { x: gx * 4, y: gy * 4, delay, color, opacity });
    }

    // A fixed seed makes the pixel texture stay in place while the camera moves.
    let seed = 17;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let y = -26; y <= 18; y += 4) {
      for (let x = -28; x <= 28; x += 4) {
        const distance = Math.hypot(x / 28, (y + 4) / 23);
        if (distance < 0.91 + random() * 0.12) {
          pixel(x, y, distance * 0.36, random() > 0.87 ? palette[1] : white, 0.94);
        }
      }
    }
    for (const [branch, path] of branches.entries()) {
      for (let i = 1; i < path.length; i++) {
        const [ax, ay] = path[i - 1];
        const [bx, by] = path[i];
        const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 2.8);
        for (let step = 0; step <= steps; step++) {
          const t = step / steps;
          const x = mix(ax, bx, t);
          const y = mix(ay, by, t);
          const distance = Math.hypot(x, y);
          const delay = distance * 0.0057 + branch * 0.012;
          pixel(x, y, delay, white, 0.93);
          const thickness = mix(17, 3, clamp(distance / 185));
          for (let side = 0; side < 4; side++) {
            const spread = (random() - 0.5) * thickness * 2;
            const tint = palette[Math.floor(random() * palette.length)];
            pixel(x + spread, y + (random() - 0.5) * thickness, delay + 0.06, tint, 0.38 + random() * 0.46);
          }
          if (random() < 0.38) pixel(x + (random() - 0.5) * 62, y + (random() - 0.5) * 52,
            delay + 0.2, palette[Math.floor(random() * palette.length)], 0.13 + random() * 0.24);
        }
      }
    }
    return Array.from(cells.values());
  }

  const neuron = makeNeuron();

  function drawNeuron(time) {
    const { bloom, follow, ripple, finish } = phases;
    const cx = width / 2;
    const cy = height / 2;
    const flight = smooth(between(time, follow, ripple));
    const passing = between(time, follow, ripple);
    const water = between(time, ripple, finish);
    const closing = smooth(between(time, finish - 0.8, finish));
    const length = height * 1.06;
    const rippleY = mix(height * 0.58, cy, closing);
    const somaY = cy - length * flight + (rippleY - cy) * flight;
    paint(black);

    const fadingCrown = 1 - smooth(between(time, follow + 0.20, ripple - 0.2));
    for (const cell of neuron) {
      const opacity = smooth(between(time, bloom + cell.delay, bloom + cell.delay + 0.3)) * fadingCrown;
      if (opacity <= 0) continue;
      context.globalAlpha = opacity * cell.opacity;
      context.fillStyle = cell.color;
      context.fillRect(cx + cell.x * grain, somaY + cell.y * grain, Math.max(1.3, 3.1 * grain), Math.max(1.3, 3.1 * grain));
    }
    const nodeRadius = Math.min(18, width * 0.03);
    const axon = Math.max(0, flight * length);
    const spacing = Math.max(28, height * 0.11);
    const stemOpacity = 1 - smooth(between(time, ripple + 0.15, finish - 0.36));
    context.globalAlpha = stemOpacity * 0.33;
    context.strokeStyle = white;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(cx, somaY);
    context.lineTo(cx, somaY + axon);
    context.stroke();
    for (let y = 0; y < axon; y += spacing) {
      const lead = smooth((axon - y) / (spacing * 0.65));
      const drift = Math.sin(y / spacing * 0.58) * Math.min(7, width * 0.012);
      dot(cx + drift, somaY + y, mix(3, nodeRadius, passing) * lead, white, stemOpacity);
    }
    const leadingRadius = time < ripple ? mix(6, nodeRadius, passing) : mix(nodeRadius, 3, smooth(water));
    dot(cx, somaY + axon, leadingRadius, white);

    for (let ring = 0; ring < 5; ring++) {
      const elapsed = time - ripple - ring * 0.19;
      if (elapsed <= 0) continue;
      const spread = clamp(elapsed / 1.85);
      const radius = mix(6, width * 0.78, easeOut(spread));
      context.globalAlpha = 0.78 * (1 - smooth(spread)) * (1 - closing);
      context.strokeStyle = white;
      context.lineWidth = 1;
      context.beginPath();
      context.ellipse(cx, rippleY, radius, radius * Math.min(0.32, height / width * 0.50), 0, 0, turn);
      context.stroke();
    }

    if (closing) {
      context.globalAlpha = closing;
      context.fillStyle = dark;
      context.fillRect(0, 0, width, height);
      dot(cx, cy, 3, white, closing);
    }
    context.globalAlpha = 1;
  }

  function finish() {
    cancelAnimationFrame(frame);
    sizeObserver.disconnect();
    finished = true;
    canvas.hidden = true;
    trigger.hidden = true;
    intro.removeAttribute('aria-busy');
    intro.toggleAttribute('data-fade-in', !playStills);
    setPhase('complete');
    links.hidden = false;
    if (focusOnFinish) links.querySelector('a').focus({ preventScroll: true });
  }

  function pauseAtBlack() {
    startedAt = undefined;
    canvas.hidden = true;
    intro.removeAttribute('aria-busy');
    trigger.setAttribute('aria-label', 'START POINT 다음 장면 재생');
    trigger.hidden = false;
    setPhase('paused');
    if (focusOnFinish) trigger.focus({ preventScroll: true });
  }

  function render(time) {
    if (time >= phases.finish) {
      finish();
    } else if (time < phases.thoughts) {
      setPhase(time < phases.scan ? 'spokes' : time < phases.fill ? 'connecting' : 'fill');
      drawConnecting(time);
    } else if (time < phases.return) {
      setPhase(time < phases.invert ? 'thoughts' : 'connections');
      drawStatements(time);
    } else if (time < phases.bloom) {
      setPhase(time < phases.grid ? 'return' : time < phases.swirl ? 'grid' : 'swirl');
      drawGrid(time);
    } else {
      setPhase(time < phases.follow ? 'neuron' : time < phases.ripple ? 'axon' : 'ripple');
      drawNeuron(time);
    }
  }

  function update(now) {
    const elapsed = Math.max(0, (now - startedAt) / 1000);
    if (!playingContinuation && elapsed >= phases.return) {
      paint(black);
      if (elapsed >= phases.return + pauseDelay) pauseAtBlack();
      return;
    }
    const timelineTime = playStills
      ? (stillFrames[Math.floor(elapsed / stillDuration)] ?? phases.finish)
      : elapsed + (playingContinuation ? phases.return : 0);
    if (timelineTime === lastFrameTime) return;
    lastFrameTime = timelineTime;
    render(timelineTime);
  }

  function tick(now) {
    update(now);
    if (!finished && startedAt !== undefined) frame = requestAnimationFrame(tick);
  }

  function resize() {
    const bounds = intro.getBoundingClientRect();
    ({ width, height } = bounds);
    if (!width || !height) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    grain = Math.min(width / 405, height / 450, 1.65);
    const columns = width <= 600 ? 5 : 11;
    const rows = width <= 600 ? 7 : 5;
    grid = Array.from({ length: rows * columns }, (_, index) => {
      const x = (index % columns / (columns - 1) - 0.5) * width * 0.92;
      const y = (Math.floor(index / columns) / (rows - 1) - 0.5) * height * 0.70;
      const radius = Math.hypot(x, y);
      return { angle: Math.atan2(y, x), radius, delay: radius / Math.hypot(width, height) * 0.68 };
    });
    if (startedAt !== undefined && !finished) {
      lastFrameTime = undefined;
      update(performance.now());
    }
  }

  links.hidden = true;
  trigger.hidden = false;
  setPhase('idle');
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(intro);

  document.fonts?.load(`500 48px ${fontFamily}`, 'THOUGHTS BECOME ACTIONS CONNECTIONS').catch(() => {});
  trigger.addEventListener('click', event => {
    if (startedAt !== undefined || finished) return;
    focusOnFinish = event.detail === 0;
    playingContinuation = intro.dataset.phase === 'paused';
    playStills = playingContinuation && motion.matches;
    trigger.hidden = true;
    canvas.hidden = false;
    intro.setAttribute('aria-busy', 'true');
    resize();
    startedAt = performance.now();
    lastFrameTime = undefined;
    update(startedAt);
    frame = requestAnimationFrame(tick);
  });

  motion.addEventListener('change', () => {
    if (motion.matches && playingContinuation && !playStills && startedAt !== undefined && !finished) {
      playStills = true;
      update(performance.now());
    }
  });
})();
