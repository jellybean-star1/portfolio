(() => {
  const canvas = document.querySelector('.portfolio-cover-canvas');
  const context = canvas?.getContext('2d');
  if (!context) return;

  const glyphs = {
    P: [[[0, 8], [0, 0], [4, 0], [5, 1], [5, 3], [4, 4], [0, 4]]],
    O: [[[1, 0], [4, 0], [5, 1], [5, 7], [4, 8], [1, 8], [0, 7], [0, 1], [1, 0]]],
    R: [[[0, 8], [0, 0], [4, 0], [5, 1], [5, 3], [4, 4], [0, 4]], [[2, 4], [5, 8]]],
    T: [[[0, 0], [2.5, 0], [5, 0]], [[2.5, 0], [2.5, 8]]],
    F: [[[5, 0], [0, 0], [0, 4], [0, 8]], [[0, 4], [4, 4]]],
    L: [[[0, 0], [0, 8], [5, 8]]],
    I: [[[0, 0], [2.5, 0], [5, 0]], [[2.5, 0], [2.5, 8]], [[0, 8], [2.5, 8], [5, 8]]],
  };
  const title = 'PORTFOLIO';
  const letterAdvance = 7;
  const titleWidth = (title.length - 1) * letterAdvance + 5;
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

  const nodes = new Map();
  const segments = [];
  function getNode(x, y) {
    const key = `${x},${y}`;
    if (!nodes.has(key)) {
      const seed = nodes.size + 1;
      nodes.set(key, { x, y, seed, start: random(seed + 90) * 780 });
    }
    return nodes.get(key);
  }

  for (const [letterIndex, letter] of Array.from(title).entries()) {
    for (const path of glyphs[letter]) {
      const points = path.map(([x, y]) => getNode(letterIndex * letterAdvance + x, y));
      for (let index = 1; index < points.length; index++) {
        const from = points[index - 1];
        const to = points[index];
        const start = Math.max(from.start, to.start) + random(segments.length + 200) * 630;
        segments.push({ from, to, start });
      }
    }
  }

  let width = 0;
  let height = 0;
  let elapsed = 0;
  let frame;

  function square(x, y, size) {
    context.fillRect(x - size / 2, y - size / 2, size, size);
  }

  function line(x1, y1, x2, y2) {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  function drawCenter(x, y, titleTop, time) {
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
      line(x, y + 6, x, mix(y + 6, titleTop - 9, beam));
    }
  }

  function draw(time) {
    if (!width || !height) return;
    const centerX = width / 2;
    const centerY = height / 2;
    const unit = Math.min((width * 0.84) / titleWidth, height / 28, 15);
    const titleLeft = centerX - titleWidth * unit / 2;
    const titleTop = centerY + Math.min(height * 0.15, 108);
    const formationTime = time - lockTime;

    context.clearRect(0, 0, width, height);
    context.fillStyle = color;
    context.strokeStyle = color;
    context.globalAlpha = 1;
    drawCenter(centerX, centerY, titleTop, time);

    const positions = new Map();
    for (const node of nodes.values()) {
      const progress = ease(clamp((formationTime - node.start) / 640));
      const x = mix(width * (0.08 + random(node.seed) * 0.84), titleLeft + node.x * unit, progress);
      const y = mix(height * (0.14 + random(node.seed + 310) * 0.72), titleTop + node.y * unit, progress);
      const phase = (time / mix(850, 1700, random(node.seed + 430)) + random(node.seed + 520)) % 1;
      const blink = Math.max(0, 1 - Math.abs(phase - 0.5) * 6);
      positions.set(node, { x, y, opacity: mix(blink * 0.62, 1, progress), progress });
    }

    context.lineWidth = Math.max(1, unit * 0.15);
    for (const segment of segments) {
      const progress = ease(clamp((formationTime - segment.start) / 650));
      if (progress === 0) continue;
      const from = positions.get(segment.from);
      const to = positions.get(segment.to);
      context.globalAlpha = progress * 0.84;
      line(from.x, from.y, mix(from.x, to.x, progress), mix(from.y, to.y, progress));
    }

    for (const { x, y, opacity, progress } of positions.values()) {
      context.globalAlpha = opacity;
      square(x, y, mix(2, Math.max(2.2, unit * 0.22), progress));
    }
    context.globalAlpha = 1;
  }

  function resize() {
    ({ width, height } = canvas.getBoundingClientRect());
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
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
