(() => {
  const canvas = document.querySelector('.portfolio-cover-canvas');
  const context = canvas?.getContext('2d');
  if (!context) return;

  const glyphs = {
    P: [[[0, 8], [0, 0], [4, 0], [5, 1], [5, 3], [4, 4], [0, 4]]],
    O: [[[1, 0], [4, 0], [5, 2], [5, 6], [4, 8], [1, 8], [0, 6], [0, 2], [1, 0]]],
    R: [[[0, 8], [0, 0], [4, 0], [5, 1], [5, 3], [4, 4], [0, 4]], [[2, 4], [5, 8]]],
    T: [[[0, 0], [2.5, 0], [5, 0]], [[2.5, 0], [2.5, 8]]],
    F: [[[5, 0], [0, 0], [0, 4], [0, 8]], [[0, 4], [4, 4]]],
    L: [[[0, 0], [0, 8], [5, 8]]],
    I: [[[2.5, 0], [2.5, 8]]],
  };
  const title = 'PORTFOLIO';
  // Each letter is placed as [column, row, width in cells, height in cells].
  const wideLayout = [
    [3, 3, 5, 7], [5, 12, 3, 3], [12, 8, 3, 4],
    [14, 15, 4, 4], [24, 6, 3, 4], [26, 12, 4, 5],
    [31, 2, 2, 4], [34, 9, 1, 3], [36, 15, 3, 3],
  ];
  const narrowLayout = [
    [1, 4, 5, 5], [9, 6, 4, 3], [17, 4, 4, 4],
    [2, 12, 4, 4], [9, 10, 4, 4], [17, 13, 5, 5],
    [2, 20, 3, 4], [9, 22, 1, 3], [17, 21, 4, 4],
  ];
  const color = '#f7f4ee';
  const spinStart = 1250;
  const lockTime = 2400;
  const duration = 4600;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (from, to, fraction) => from + (to - from) * fraction;
  const ease = value => value * value * (3 - 2 * value);
  const random = seed => {
    const wave = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return wave - Math.floor(wave);
  };

  let width = 0;
  let height = 0;
  let elapsed = 0;
  let frame;
  let points = [];
  let segments = [];

  function buildGrid() {
    const narrow = width <= 600;
    const columns = narrow ? 24 : 40;
    const rows = narrow ? 28 : 25;
    const layout = narrow ? narrowLayout : wideLayout;
    const stepX = width / columns;
    const stepY = height / rows;
    const cellSize = Math.min(stepX, stepY);

    points = Array.from({ length: columns * rows }, (_, index) => ({
      x: (index % columns + 0.5) * stepX,
      y: (Math.floor(index / columns) + 0.5) * stepY,
      twinkle: random(index + 90) < 0.12,
      phase: random(index + 300),
      period: mix(850, 1700, random(index + 520)),
      connectionTime: Infinity,
    }));
    segments = [];

    for (const [index, letter] of Array.from(title).entries()) {
      const [left, top, letterWidth, letterHeight] = layout[index];
      const weight = Math.max(2, Math.min(16, cellSize * (0.16 + letterHeight * 0.027)));
      for (const path of glyphs[letter]) {
        const vertices = path.map(([x, y]) => {
          const column = left + Math.round(x * letterWidth / 5);
          const row = top + Math.round(y * letterHeight / 8);
          return points[row * columns + column];
        });
        for (let step = 1; step < vertices.length; step++) {
          const from = vertices[step - 1];
          const to = vertices[step];
          if (from === to) continue;
          const start = random(segments.length + 200) * 1180;
          from.connectionTime = Math.min(from.connectionTime, start);
          to.connectionTime = Math.min(to.connectionTime, start + 600);
          segments.push({ from, to, start, weight });
        }
      }
    }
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
    const rotation = ease(clamp((time - spinStart) / (lockTime - spinStart))) * 2 * Math.PI;
    const lock = ease(clamp((time - lockTime) / 320));
    const beam = ease(clamp((time - lockTime - 240) / 970));

    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.shadowColor = color;
    context.shadowBlur = 10 + 3 * Math.sin(Math.min(time, lockTime) / 340);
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

  function draw(time) {
    if (!width || !height) return;
    const centerX = width / 2;
    const centerY = height / 2;
    const formationTime = time - lockTime - 240;
    const twinkleStrength = 1 - clamp((time - lockTime) / 640);

    context.clearRect(0, 0, width, height);
    context.fillStyle = color;
    context.strokeStyle = color;
    context.globalAlpha = 0.39;
    context.beginPath();
    for (const { x, y } of points) {
      context.rect(x - 0.65, y - 0.65, 1.3, 1.3);
    }
    context.fill();

    for (const point of points) {
      if (!point.twinkle || twinkleStrength === 0) continue;
      const phase = (time / point.period + point.phase) % 1;
      const blink = Math.max(0, 1 - Math.abs(phase - 0.5) * 6) * twinkleStrength;
      if (blink === 0) continue;
      context.globalAlpha = blink * 0.65;
      square(point.x, point.y, mix(1.3, 3.4, blink));
    }

    context.lineCap = 'square';
    for (const { from, to, start, weight } of segments) {
      const progress = ease(clamp((formationTime - start) / 600));
      if (progress === 0) continue;
      context.lineWidth = weight;
      context.globalAlpha = 0.94;
      line(from.x, from.y, mix(from.x, to.x, progress), mix(from.y, to.y, progress));
    }

    for (const { x, y, connectionTime } of points) {
      const glow = ease(clamp((formationTime - connectionTime) / 160));
      if (glow === 0) continue;
      context.globalAlpha = glow;
      square(x, y, width <= 600 ? 2.6 : 3.6);
    }

    context.lineCap = 'butt';
    context.globalAlpha = 1;
    drawCenter(centerX, centerY, time);
    context.globalAlpha = 1;
  }

  function resize() {
    ({ width, height } = canvas.getBoundingClientRect());
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    buildGrid();
    draw(elapsed);
  }

  function play() {
    cancelAnimationFrame(frame);
    elapsed = motion.matches ? duration : 0;
    draw(elapsed);
    if (motion.matches) return;

    const start = performance.now();
    function tick(now) {
      elapsed = Math.min(duration, now - start);
      draw(elapsed);
      if (elapsed < duration) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  canvas.hidden = false;
  resize();
  canvas.parentElement.dataset.animated = '';
  new ResizeObserver(resize).observe(canvas);
  motion.addEventListener('change', play);
  play();
})();
