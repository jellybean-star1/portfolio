(() => {
  const intro = document.querySelector('.portfolio-intro');
  const canvas = intro?.querySelector('.portfolio-intro-canvas');
  const context = canvas?.getContext('2d');
  if (!context) return;

  const trigger = intro.querySelector('.portfolio-intro-trigger');
  const caption = intro.querySelector('.portfolio-intro-caption');
  const glow = intro.querySelector('.portfolio-intro-glow');
  const links = intro.querySelector('.portfolio-intro-links');
  const replay = intro.querySelector('.portfolio-intro-replay');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const visitedKey = 'portfolio-intro-visited';
  const dark = '#161616';
  const connectedDark = '#141414';
  const white = '#fff';
  const turn = Math.PI * 2;
  const top = -Math.PI / 2;
  const seedAngle = top - Math.PI / 6;
  const font = 'Alexandria, sans-serif';
  const dotRadius = 6;
  const scene = {
    stretch: 1.70,
    stretchEnd: 2.04,
    split: 2.41,
    scan: 3.02,
    burst: 4.64,
    white: 5.16,
    dot: 5.33,
    arrival: 5.48,
    settled: 5.94,
    invert: 6.69,
    answer: 6.90,
    exit: 8.03,
    black: 8.50,
    finish: 8.68,
  };
  const connection = {
    white: 1.36, my: 1.40, signal: 1.76, connects: 2.43, to: 3.17, you: 3.91,
    dark: 5.10, connected: 5.58, trace: 6.28, gather: 7.60, finish: 9.40,
  };
  const answerWipeDuration = 0.32;
  const connectedWipeDuration = 0.44;
  const openingRollEnd = 0.70;
  const introDuration = 12;
  // Map elapsed seconds to scene time so transitions can run faster than reading holds.
  const playbackTiming = [
    [0, 0],
    [0.92, scene.stretch * openingRollEnd],
    [1.52, scene.stretch],
    [2.07, scene.scan],
    [2.71, scene.burst],
    [2.98, scene.white],
    [3.52, scene.settled],
    [4.18, scene.invert],
    [4.54, scene.answer + answerWipeDuration],
    [5.24, scene.exit],
    [5.62, scene.finish],
    [6.30, scene.finish + connection.white],
    [6.60, scene.finish + connection.signal],
    [7.08, scene.finish + connection.connects],
    [7.66, scene.finish + connection.to],
    [8.20, scene.finish + connection.you],
    [9.08, scene.finish + connection.dark],
    [9.45, scene.finish + connection.connected],
    [9.84, scene.finish + connection.connected + connectedWipeDuration],
    [10.36, scene.finish + connection.trace],
    [11.05, scene.finish + connection.gather],
    [introDuration, scene.finish + connection.finish],
  ];
  const mix = (a, b, t) => a + (b - a) * t;
  const between = (time, start, end) => Math.max(0, Math.min(1, (time - start) / (end - start)));
  const smooth = t => t * t * (3 - 2 * t);
  const easeOut = t => 1 - (1 - t) ** 3;

  let width = 0;
  let height = 0;
  let startTime;
  let menuLayout;
  let menuStartedAt;
  let menuFrame;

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
    const roll = smooth(between(progress, 0.45, openingRollEnd));
    const size = labelSize();
    context.font = `500 ${size}px ${font}`;
    const signal = context.measureText('SIGNAL').width;
    const thought = context.measureText('THOUGHT').width;
    const shift = (signal - thought) / 2;
    caption.style.setProperty('--prefix-shift', `${shift * smooth(between(progress, 0.02, 0.32))}px`);
    caption.style.setProperty('--word-shift', `${shift * smooth(between(progress, 0.12, 0.44))}px`);
    caption.style.setProperty('--word-roll', `${roll * 100}%`);
    caption.style.opacity = 1 - smooth(between(progress, 0.93, 1));
    glow.style.opacity = 1 - smooth(between(progress, 0.76, 1));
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
      const spread = expanding ** 1.6;
      reach = mix(radius, edge * 1.32, spread);
      thickness = mix(thickness, edge * 0.92, spread);
      angles = Array.from({length: 4}, (_, i) => i * Math.PI / 4 + smooth(expanding) * Math.PI / 12);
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
    paint(light ? white : dark);
    if (time < scene.dot) return;

    const ink = light ? dark : white;
    const narrow = width <= 600;
    const axisCenter = narrow ? height / 2 : cx;
    const radius = Math.min(6, width * 0.018);
    const gap = Math.min(27, width * 0.043);
    const size = Math.min(34, width * (narrow ? 0.048 : 0.024), height * 0.10);
    const arrival = easeOut(between(time, scene.arrival, scene.settled));
    const dotArrival = easeOut(between(time, scene.dot, scene.settled - 0.10));
    const exit = smooth(between(time, scene.exit, scene.black));
    const travel = (axisCenter + radius + size * 4 + gap) * exit;
    const dotShift = Math.max(0, travel - gap);
    const fade = 1 - smooth(between(exit, 0.72, 1));
    const wipe = smooth(between(time, scene.answer, scene.answer + answerWipeDuration));
    const y = narrow ? 0 : cy;

    context.save();
    if (narrow) {
      context.translate(cx, 0);
      context.rotate(Math.PI / 2);
    }
    context.font = `500 ${size}px ${font}`;
    context.textAlign = 'right';
    const actionEdge = axisCenter - radius - gap - context.measureText('ACTION').actualBoundingBoxRight;
    const entrance = mix(-axisCenter - radius, 0, arrival);
    const actionX = actionEdge + entrance + travel;
    const dotX = mix(-radius, axisCenter, dotArrival) + dotShift;
    context.globalAlpha = 1;
    if (fade > 0) circle(dotX, y, radius * fade, ink);

    if (time >= scene.arrival) {
      if (light) {
        const actionWidth = context.measureText(' ACTION').width;
        text('THOUGHT BECOMES', actionX - actionWidth, y, size, ink, 'right');
      }
      text('ACTION', actionX, y, size, ink, 'right', fade);
    }

    if (!light && wipe > 0 && fade > 0) {
      const x = dotX + radius + gap;
      const textWidth = context.measureText('BECOMES CONNECTION').width + 2;
      context.save();
      context.beginPath();
      if (narrow) {
        const clipWidth = textWidth * wipe;
        context.rect(x + textWidth - clipWidth, y - size * 1.3, clipWidth, size * 2.6);
      } else {
        const clipHeight = size * 2.6 * wipe;
        context.rect(x, y + size * 1.3 - clipHeight, textWidth, clipHeight);
      }
      context.clip();
      text('BECOMES CONNECTION', x, y, size, ink, 'left', fade);
      context.restore();
    }
    context.restore();
  }

  function wipeWords(previous, next, x, y, size, color, progress, downward, alpha = 1) {
    const band = size * 1.32;
    const top = y - band / 2;
    const filled = band * progress;
    const cut = downward ? top + filled : top + band - filled;
    const clips = downward
      ? [[previous, cut, band - filled], [next, top, filled]]
      : [[previous, top, band - filled], [next, cut, filled]];
    for (const [word, yStart, amount] of clips) {
      if (!word || amount <= 0) continue;
      context.save();
      context.beginPath();
      context.rect(0, yStart, width, amount);
      context.clip();
      text(word, x, y, size, color, 'left', alpha);
      context.restore();
    }
  }

  function drawConnection(time, cx, cy) {
    const size = Math.min(80, width * 0.119, height * 0.105);
    if (time < connection.white) {
      paint(dark);
      const arriving = easeOut(between(time, 0, 0.53));
      const x = mix(-20, cx, arriving);
      const edge = Math.hypot(cx, cy) + 2;
      const expansion = between(time, 0.56, connection.white);
      const radius = Math.min(20, width * 0.043);
      if (expansion > 0) {
        context.strokeStyle = white;
        context.lineWidth = mix(3, 30, expansion);
        context.globalAlpha = 1 - smooth(between(expansion, 0.71, 1));
        context.beginPath();
        context.arc(cx, cy, mix(radius, edge * 1.38, expansion), 0, turn);
        context.stroke();
      }
      circle(x, cy, mix(radius, edge, expansion ** 1.25), white);
      return;
    }
    if (time < connection.dark) {
      paint(white);
      drawConnectionWords(time, cx, size);
      return;
    }
    paint(connectedDark);
    drawConnected(time, cx, cy, size);
  }

  function connectionX(time, cx) {
    const start = connection.connects;
    const entering = easeOut(between(time, start, start + 0.50));
    const drift = between(time, start, connection.dark);
    const resting = cx + width * mix(0.06, 0, drift);
    return mix(width * 1.22, resting, entering);
  }

  function drawConnectionWords(time, cx, size) {
    const leaving = smooth(between(time, 4.55, connection.dark));
    const alpha = 1 - leaving;
    const drifting = (start, distance) => distance * between(time, start, connection.dark);
    const enter = (start, from, to) => mix(from, to, easeOut(between(time, start, start + 0.5)));
    const myY = enter(connection.my, -size, height * 0.188) + drifting(connection.my, size * 0.20) + height * 0.75 * leaving;
    const signalX = enter(connection.signal, -size * 5.5, cx - size * 3.12) + drifting(connection.signal, size * 0.35) + width * 0.55 * leaving;
    const toX = enter(connection.to, -size * 1.5, cx - size * 0.86) + drifting(connection.to, size * 0.24) + width * 0.55 * leaving;
    const youY = height * 0.816 + drifting(connection.you, size * 0.19) + height * 0.32 * leaving;

    if (time >= connection.my) text('MY', cx + size * 0.5, myY, size, connectedDark, 'center', alpha);
    if (time >= connection.signal) {
      const [old, next, start] = time < connection.to
        ? ['SIGNAL', 'THOUGHT', connection.connects]
        : time < connection.you
          ? ['THOUGHT', 'ACTION', connection.to]
          : ['ACTION', 'SIGNAL', connection.you];
      wipeWords(old, next, signalX, height * 0.335, size, connectedDark,
        smooth(between(time, start, start + 0.39)), true, alpha);
    }
    if (time >= connection.connects) {
      text('CONNECTS', connectionX(time, cx), height / 2, size, connectedDark, 'center');
    }
    if (time >= connection.to) text('TO', toX, height * 0.65, size, connectedDark, 'left', alpha);
    if (time >= connection.you) {
      context.font = `500 ${size}px ${font}`;
      wipeWords('', 'YOU', cx - size * 0.70 - context.measureText('YOU').width / 2,
        youY, size, connectedDark, smooth(between(time, connection.you, connection.you + 0.42)), true, alpha);
    }
  }

  function getMenuLayout(cx, cy) {
    const scale = Math.min(width / 870, height / 900);
    const circles = [[-221, -167, 171], [99, -83, 271], [-40, 143, 260]];
    const labels = [[-285, -190], [196, -172], [52, 44], [-96, 232]];
    return {
      scale,
      circles: circles.map(([x, y, r]) => ({x: cx + x * scale, y: cy + y * scale, r: r * scale})),
      labels: labels.map(([x, y]) => [cx + x * scale, cy + y * scale]),
    };
  }

  function drawConnected(time, cx, cy, size) {
    context.font = `500 ${size}px ${font}`;
    const stemWidth = context.measureText('CONNECT').width;
    const oldWidth = context.measureText('CONNECTS').width;
    const newWidth = context.measureText('CONNECTED.').width;
    const noPeriodWidth = context.measureText('CONNECTED').width;
    const change = smooth(between(time, connection.connected, connection.connected + connectedWipeDuration));
    const trace = connection.trace;
    const periodX = cx - newWidth / 2 + (newWidth + noPeriodWidth) / 2;
    const periodY = cy + size * 0.33;
    const radius = Math.min(width * 0.44, height * 0.35);
    const angle = Math.atan2(periodY - cy, periodX - cx);
    const rimX = cx + Math.cos(angle) * radius;
    const rimY = cy + Math.sin(angle) * radius;
    const morph = smooth(between(time, connection.gather, connection.gather + 0.76));
    const alpha = 1 - morph;
    const x = cx - mix(oldWidth, newWidth, change) / 2;

    if (time < trace) {
      text('CONNECT', x, cy, size, white, 'left');
      wipeWords('S', 'ED.', x + stemWidth, cy, size, white, change, false);
      return;
    }
    text('CONNECTED', mix(x, cx - noPeriodWidth / 2, smooth(between(time, trace, trace + 0.25))),
      cy, size, white, 'left', alpha);

    const menu = getMenuLayout(cx, cy);
    const first = menu.circles[0];
    const circles = [
      {
        x: mix(cx, first.x, morph), y: mix(cy, first.y, morph), r: mix(radius, first.r, morph),
        start: angle, progress: smooth(between(time, trace + 0.18, trace + 1.04)),
      },
      {...menu.circles[1], start: -2.37, progress: smooth(between(time, connection.gather + 0.25, connection.gather + 1.19))},
      {...menu.circles[2], start: -1.86, progress: smooth(between(time, connection.gather + 0.65, connection.gather + 1.66))},
    ];
    drawCircleNetwork(circles, Math.max(1.5, 4 * menu.scale), menu.scale);
    const transferring = smooth(between(time, trace, trace + 0.18));
    const returning = smooth(between(time, trace + 1.04, connection.gather));
    if (transferring < 1 || returning > 0 && returning < 1) {
      const travel = transferring * (1 - returning);
      circle(mix(periodX, rimX, travel), mix(periodY, rimY, travel), Math.max(2, size * 0.053), white);
    }
  }

  function drawCircleNetwork(circles, weight, scale) {
    context.lineCap = 'round';
    context.lineWidth = weight;
    context.strokeStyle = white;
    for (const {x, y, r, start, progress} of circles) {
      if (progress <= 0) continue;
      const tip = start + turn * progress;
      context.beginPath();
      context.arc(x, y, r, start, tip);
      context.stroke();
      if (progress < 1) circle(x + Math.cos(tip) * r, y + Math.sin(tip) * r, weight * 0.73, white);
    }
    for (let i = 0; i < circles.length - 1; i++) {
      for (let j = i + 1; j < circles.length; j++) drawCircleJoins(circles[i], circles[j], scale);
    }
  }

  function drawCircleJoins(a, b, scale) {
    if (a.progress <= 0 || b.progress <= 0) return;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distance = Math.hypot(dx, dy);
    if (distance >= a.r + b.r || distance <= Math.abs(a.r - b.r)) return;
    const along = (a.r ** 2 - b.r ** 2 + distance ** 2) / (2 * distance);
    const height = Math.sqrt(a.r ** 2 - along ** 2);
    const ux = dx / distance;
    const uy = dy / distance;
    for (const side of [-1, 1]) {
      const x = a.x + along * ux - side * height * uy;
      const y = a.y + along * uy + side * height * ux;
      const angleA = Math.atan2(y - a.y, x - a.x);
      const angleB = Math.atan2(y - b.y, x - b.x);
      const reached = (c, angle) => c.progress === 1 ? 1 : (c.progress - ((angle - c.start + turn * 2) % turn) / turn);
      const spread = smooth(between(Math.min(reached(a, angleA), reached(b, angleB)), 0, 0.045));
      if (!spread) continue;

      drawLiquidJoin(x, y, angleA + Math.PI / 2, angleB + Math.PI / 2, Math.max(5, 27 * scale) * spread);
    }
  }

  function drawLiquidJoin(x, y, tangentA, tangentB, reach) {
    const tips = [tangentA, tangentA + Math.PI, tangentB, tangentB + Math.PI]
      .map(angle => (angle + turn) % turn).sort((a, b) => a - b);
    const points = tips.map(angle => [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach]);
    context.fillStyle = white;
    context.beginPath();
    context.moveTo(...points[0]);
    for (const tip of [...points.slice(1), points[0]]) context.quadraticCurveTo(x, y, ...tip);
    context.closePath();
    context.fill();
  }

  const outlineSteps = 120;

  function outlineRadius(ring, angle) {
    const relative = angle - ring.phase;
    return ring.r * (1 + ring.shape * (0.05 * Math.cos(relative * 2) + 0.013 * Math.cos(relative * 4 + 0.82)));
  }

  function outlinePoint(ring, angle) {
    const radius = outlineRadius(ring, angle);
    return [ring.x + Math.cos(angle) * radius, ring.y + Math.sin(angle) * radius];
  }

  function outlineTangent(ring, angle) {
    const before = outlinePoint(ring, angle - 0.001);
    const after = outlinePoint(ring, angle + 0.001);
    return Math.atan2(after[1] - before[1], after[0] - before[0]);
  }

  function joinOutlines(a, b, reach) {
    const isInside = angle => {
      const [x, y] = outlinePoint(a, angle);
      const dx = x - b.x;
      const dy = y - b.y;
      return Math.hypot(dx, dy) <= outlineRadius(b, Math.atan2(dy, dx));
    };
    let previous = 0;
    let inside = isInside(previous);
    for (let step = 1; step <= outlineSteps; step++) {
      const angle = turn * step / outlineSteps;
      const nextInside = isInside(angle);
      if (inside !== nextInside) {
        let start = previous;
        let end = angle;
        for (let i = 0; i < 10; i++) {
          const middle = (start + end) / 2;
          if (isInside(middle) === inside) start = middle;
          else end = middle;
        }
        const crossing = (start + end) / 2;
        const [x, y] = outlinePoint(a, crossing);
        const angleB = Math.atan2(y - b.y, x - b.x);
        drawLiquidJoin(x, y, outlineTangent(a, crossing), outlineTangent(b, angleB), reach);
      }
      previous = angle;
      inside = nextInside;
    }
  }

  function positionMenu() {
    menuLayout = getMenuLayout(width / 2, height / 2);
    for (const [index, link] of [...links.children].entries()) {
      const [x, y] = menuLayout.labels[index];
      link.style.setProperty('--link-x', `${x}px`);
      link.style.setProperty('--link-y', `${y}px`);
    }
    links.style.setProperty('--link-size', `${Math.max(14, 36 * menuLayout.scale)}px`);
  }

  function drawMenu(now) {
    paint(connectedDark);
    const periods = [18000, -21000, 24000];
    const elapsed = (now - menuStartedAt) * (reducedMotion.matches ? 0.55 : 1);
    const rings = menuLayout.circles.map((circle, index) => {
      const phase = index * (turn / 3) + elapsed / periods[index] * turn;
      return {...circle, phase, shape: smooth(between(elapsed, 0, 520))};
    });
    context.strokeStyle = white;
    context.lineWidth = Math.max(1.5, 4 * menuLayout.scale);
    context.lineJoin = 'round';
    for (const ring of rings) {
      context.beginPath();
      context.moveTo(...outlinePoint(ring, 0));
      for (let step = 1; step < outlineSteps; step++) {
        context.lineTo(...outlinePoint(ring, turn * step / outlineSteps));
      }
      context.closePath();
      context.stroke();
    }
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = i + 1; j < rings.length; j++) {
        joinOutlines(rings[i], rings[j], Math.max(5, 27 * menuLayout.scale));
      }
    }
  }

  function animateMenu(now) {
    drawMenu(now);
    menuFrame = requestAnimationFrame(animateMenu);
  }

  function syncMenuMotion() {
    cancelAnimationFrame(menuFrame);
    const now = performance.now();
    drawMenu(now);
    menuFrame = requestAnimationFrame(animateMenu);
  }

  function draw(time) {
    const cx = width / 2;
    const cy = height / 2;
    caption.hidden = time >= scene.stretch;
    glow.hidden = caption.hidden;
    if (time < scene.white) {
      paint(dark);
      if (time < scene.stretch) drawOpening(time, cx, cy);
      else drawLoader(time, cx, cy);
    } else if (time < scene.finish) {
      drawStatements(time, cx, cy);
    } else {
      drawConnection(time - scene.finish, cx, cy);
    }
  }

  function showPortfolio(focus, animateLinks = true) {
    intro.dataset.phase = 'complete';
    intro.removeAttribute('aria-busy');
    intro.toggleAttribute('data-fade-in', animateLinks && !reducedMotion.matches);
    canvas.hidden = false;
    positionMenu();
    menuStartedAt = performance.now();
    syncMenuMotion();
    caption.hidden = true;
    glow.hidden = true;
    trigger.hidden = true;
    links.hidden = false;
    replay.hidden = false;
    if (focus) links.querySelector('a').focus({preventScroll: true});
  }

  let focusOnFinish = false;

  function getSceneTime(elapsed) {
    const index = playbackTiming.findIndex(([at]) => at > elapsed);
    const [begin, start] = playbackTiming[index - 1];
    const [end, finish] = playbackTiming[index];
    return mix(start, finish, between(elapsed, begin, end));
  }

  function tick(now) {
    const elapsed = Math.max(0, (now - startTime) / 1000);
    if (elapsed >= introDuration) {
      startTime = undefined;
      showPortfolio(focusOnFinish);
      return;
    }
    draw(getSceneTime(elapsed));
    requestAnimationFrame(tick);
  }

  function resize() {
    ({width, height} = intro.getBoundingClientRect());
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    if (intro.dataset.phase === 'complete') {
      positionMenu();
      drawMenu(performance.now());
    }
  }

  function hasVisited() {
    try {
      return sessionStorage.getItem(visitedKey) === '1';
    } catch {
      return false;
    }
  }

  function rememberVisit() {
    try {
      sessionStorage.setItem(visitedKey, '1');
    } catch {
      // The INTRO link and reload still work when session storage is unavailable.
    }
  }

  function startIntro(event) {
    if (startTime !== undefined) return;
    rememberVisit();
    focusOnFinish = event.detail === 0;
    if (reducedMotion.matches) {
      resize();
      showPortfolio(focusOnFinish);
      return;
    }
    trigger.hidden = true;
    replay.hidden = true;
    links.hidden = true;
    canvas.hidden = false;
    intro.dataset.phase = 'playing';
    intro.removeAttribute('data-fade-in');
    intro.setAttribute('aria-busy', 'true');
    resize();
    startTime = performance.now();
    draw(0);
    requestAnimationFrame(tick);
  }

  function showOpening(focus = false) {
    cancelAnimationFrame(menuFrame);
    intro.dataset.phase = 'idle';
    intro.removeAttribute('data-fade-in');
    links.hidden = true;
    replay.hidden = true;
    canvas.hidden = true;
    caption.removeAttribute('style');
    glow.removeAttribute('style');
    caption.hidden = false;
    glow.hidden = false;
    trigger.hidden = false;
    if (focus) trigger.focus({preventScroll: true});
  }

  new ResizeObserver(resize).observe(intro);
  reducedMotion.addEventListener('change', () => {
    if (intro.dataset.phase === 'complete') syncMenuMotion();
  });
  trigger.addEventListener('click', startIntro);
  replay.addEventListener('click', event => showOpening(event.detail === 0));

  const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
  if (location.hash === '#intro' || reload || hasVisited()) {
    rememberVisit();
    resize();
    showPortfolio(false, false);
  } else {
    showOpening();
  }
})();
