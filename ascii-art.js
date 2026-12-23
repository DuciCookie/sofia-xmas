(() => {
  const ramp = " .,:;+*#@";
  const HEART_PHRASES = [
    "Te iubesc", // Moldawisch / Rumänisch
    "Ich hab dich lieb", // Deutsch
    "I love you", // Englisch
    "Te quiero", // Spanisch
    "Je t'aime", // Französisch
    "Ti amo", // Italienisch
    "Eu te amo", // Portugiesisch
    "Seni seviyorum", // Türkisch
    "Ik hou van jou", // Niederländisch
    "Kocham cię", // Polnisch
    "Я тебя люблю", // Russisch
    "Я тебе кохаю", // Ukrainisch
    "愛してる", // Japanisch
    "사랑해", // Koreanisch
    "我爱你", // Chinesisch
    "Σ' αγαπώ", // Griechisch
    "Të dua", // Albanisch
    "أحبك", // Arabisch
    "אני אוהב אותך", // Hebräisch
    "मैं तुमसे प्यार करता हूँ", // Hindi
    "Jag älskar dig", // Schwedisch
    "Jeg elsker deg", // Norwegisch
    "Jeg elsker dig", // Dänisch
    "Minä rakastan sinua", // Finnisch
    "Ég elska þig", // Isländisch
    "Miluji tě", // Tschechisch
    "Ľúbim ťa", // Slowakisch
    "Szeretlek", // Ungarisch
    "Обичам те", // Bulgarisch
    "Волим те", // Serbisch
    "Volim te", // Kroatisch
    "Ljubim te", // Slowenisch
    "Volim te", // Bosnisch
    "Aš tave myliu", // Litauisch
    "Es tevi mīlu", // Lettisch
    "Ma armastan sind", // Estnisch
    "T'estimo", // Katalanisch
    "Maite zaitut", // Baskisch
    "Gráim thú", // Irisch
    "Rwy'n dy garu di", // Walisisch
    "Anh yêu em", // Vietnamesisch
    "ฉันรักคุณ", // Thailändisch
    "Aku cinta kamu", // Indonesisch
    "Mahal kita", // Tagalog / Philippinisch
    "Nakupenda" // Swahili
  ];
  const defaults = {
    stem: "#71806d",
    leaf: "#839077",
    petal: "#bd6579",
    petalLight: "#d18b98",
    berry: "#8f3d53",
    heart: "#97384f",
    heartFill: "#c46b7d",
    heartSide: "#762c40",
    sparkle: "#c5a15e",
    quiet: "#76676b"
  };

  function seedNumber(seed) {
    const text = String(seed ?? "sofia");
    let value = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      value ^= text.charCodeAt(index);
      value = Math.imul(value, 16777619);
    }
    return value >>> 0;
  }

  function noise(x, y, seed) {
    let value = Math.imul(x + seed, 374761393) + Math.imul(y - seed, 668265263);
    value = Math.imul(value ^ (value >>> 13), 1274126177);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
  }

  function clamp(value, min = 0, max = 1) {
    return Math.max(min, Math.min(max, value));
  }

  function createAsciiArt(canvas, options = {}) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D context is unavailable.");

    const config = {
      kind: options.kind ?? canvas.dataset.asciiKind ?? "lilies",
      seed: seedNumber(options.seed ?? canvas.id),
      density: clamp(options.density ?? .9, .15, 1),
      palette: { ...defaults, ...options.palette },
      featuredPhrase: options.featuredPhrase ?? "",
      featuredSubphrase: options.featuredSubphrase ?? "",
      phrases: Array.isArray(options.phrases) && options.phrases.length
        ? options.phrases
        : HEART_PHRASES
    };
    let progress = 0;
    let width = 0;
    let height = 0;
    let fontSize = 12;
    let cellWidth = 7.2;
    let columns = 0;
    let rows = 0;
    let cells = [];

    function resize() {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return false;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      fontSize = Math.max(9, Math.min(13, width / 42));
      context.font = `${fontSize}px "JetBrains Mono", "Courier New", monospace`;
      cellWidth = context.measureText("M").width;
      columns = Math.max(12, Math.floor(width / cellWidth));
      rows = Math.max(10, Math.floor(height / fontSize));
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.font = `${fontSize}px "JetBrains Mono", "Courier New", monospace`;
      context.textBaseline = "top";
      cells = Array.from({ length: rows }, () => Array(columns).fill(null));
      return true;
    }

    function place(x, y, character, color, priority = 1) {
      const column = Math.round(x);
      const row = Math.round(y);
      if (column < 0 || column >= columns || row < 0 || row >= rows) return;
      const current = cells[row][column];
      if (!current || priority >= current.priority) cells[row][column] = { character, color, priority };
    }

    function glyph(intensity) {
      const index = Math.round(clamp(intensity) * (ramp.length - 1));
      return ramp[Math.max(1, index)];
    }

    function stemPoint(startX, endX, endY, bend, amount) {
      return {
        x: startX + (endX - startX) * amount + Math.sin(amount * Math.PI) * bend,
        y: rows - 3 + (endY - (rows - 3)) * amount
      };
    }

    function drawStem(startX, endX, endY, bend, stemProgress) {
      const limit = clamp(stemProgress);
      for (let amount = 0; amount <= limit; amount += .035) {
        const point = stemPoint(startX, endX, endY, bend, amount);
        const next = stemPoint(startX, endX, endY, bend, Math.min(limit, amount + .02));
        const mark = Math.abs(next.x - point.x) < .16 ? "|" : next.x < point.x ? "/" : "\\";
        place(point.x, point.y, mark, config.palette.stem, 2);
      }
    }

    function drawLeaf(startX, endX, endY, bend, amount, side, index) {
      const point = stemPoint(startX, endX, endY, bend, amount);
      const length = 2 + clamp((progress - .38 - index * .035) / .23) * 3;
      for (let step = 0; step <= length; step += .5) {
        const along = step / length;
        const x = point.x + side * step;
        const axisY = point.y - along * .65;
        const widthAtPoint = Math.sin(along * Math.PI) * 1.1;
        const upper = side < 0 ? "/" : "\\";
        const lower = side < 0 ? "\\" : "/";
        place(x, axisY - widthAtPoint, upper, config.palette.leaf, 3);
        place(x, axisY + widthAtPoint, lower, config.palette.leaf, 3);
      }
      place(point.x, point.y, side < 0 ? "<" : ">", config.palette.leaf, 4);
    }

    function drawLily(centerX, centerY, openness, size, rotation = 0) {
      if (openness <= 0) return;
      const radiusX = Math.min(14, columns * .25) * size;
      const radiusY = Math.min(8.5, rows * .14) * size;
      const firstColumn = Math.max(0, Math.floor(centerX - radiusX - 1));
      const lastColumn = Math.min(columns - 1, Math.ceil(centerX + radiusX + 1));
      const firstRow = Math.max(0, Math.floor(centerY - radiusY - 1));
      const lastRow = Math.min(rows - 1, Math.ceil(centerY + radiusY + 1));

      for (let row = firstRow; row <= lastRow; row += 1) {
        for (let column = firstColumn; column <= lastColumn; column += 1) {
          const x = (column - centerX) / radiusX;
          const y = (row - centerY) / radiusY;
          const angle = Math.atan2(y, x) - rotation;
          const lobe = Math.pow(Math.abs(Math.cos(angle * 3)), .72);
          const boundary = .43 + .57 * lobe;
          const grownRadius = boundary * clamp(openness);
          const radius = Math.hypot(x, y);
          if (radius > grownRadius) continue;

          const petal = ((Math.round(angle / (Math.PI / 3)) % 6) + 6) % 6;
          const fullness = 1 - radius / grownRadius;
          const centerline = Math.abs(Math.sin(angle - petal * Math.PI / 3)) < .055
            && radius > .2 && radius < grownRadius * .78;
          const tip = radius > grownRadius * .9 && lobe > .9;
          const character = tip ? "'" : centerline ? ":" : glyph(.22 + fullness * .72 + lobe * .06);
          const petalColor = petal % 2 === 0 ? config.palette.petal : config.palette.petalLight;
          place(column, row, character, petalColor, 5);
        }
      }

      for (let filament = 0; filament < 5; filament += 1) {
        const angle = rotation + (filament / 5) * Math.PI * 2;
        const tipX = centerX + Math.cos(angle) * 2.4;
        const tipY = centerY + Math.sin(angle) * 1.8;
        for (let step = .25; step < 1; step += .16) {
          const mark = Math.abs(Math.cos(angle)) < .35 ? "|" : Math.sin(angle) * Math.cos(angle) > 0 ? "\\" : "/";
          place(centerX + (tipX - centerX) * step, centerY + (tipY - centerY) * step, mark, config.palette.berry, 6);
        }
        place(tipX, tipY, "o", config.palette.berry, 7);
      }
      place(centerX, centerY, "@", config.palette.berry, 8);
    }

    function drawBud(centerX, centerY, openness) {
      const visible = clamp(openness);
      if (!visible) return;
      const halfWidth = .45 + visible * 1.2;
      const height = .65 + visible * 1.5;
      for (let row = -height; row <= height; row += .5) {
        const widthAtRow = halfWidth * Math.sqrt(Math.max(0, 1 - (row / (height + .4)) ** 2));
        const left = centerX - widthAtRow;
        const right = centerX + widthAtRow;
        place(left, centerY + row, row < 0 ? "/" : "\\", config.palette.petal, 5);
        place(right, centerY + row, row < 0 ? "\\" : "/", config.palette.petal, 5);
        if (row === 0) place(centerX, centerY, ":", config.palette.petal, 5);
      }
      place(centerX, centerY - height, "*", config.palette.petal, 6);
    }

    function drawLilies() {
      const baseX = columns * .6;
      const flowers = [
        { x: columns * .53, y: rows * .59 / 1.92, bend: -.75, size: 1, delay: 0, rotation: -.22 },
        { x: columns * .29, y: rows * 1.13 / 1.92, bend: -.2, size: .92, delay: .03, rotation: .16 },
        { x: columns * .69, y: rows * 1.31 / 1.92, bend: .45, size: .72, delay: .06, rotation: -.08 }
      ];
      const stemProgress = clamp(progress / .36);

      flowers.forEach((flower, index) => {
        drawStem(baseX, flower.x, flower.y + 1, flower.bend, stemProgress);
        [.48, .68, .82].forEach((amount, leafIndex) => {
          const revealAt = .38 + index * .015 + leafIndex * .02;
          if (progress < revealAt) return;
          drawLeaf(baseX, flower.x, flower.y + 1, flower.bend, amount, (leafIndex + index) % 2 ? 1 : -1, leafIndex);
        });

        const budGrowth = clamp((progress - .55 - flower.delay) / .1);
        const bloomOpen = clamp((progress - .65 - flower.delay) / .28);
        drawBud(flower.x, flower.y, budGrowth * (1 - bloomOpen));
        drawLily(
          flower.x,
          flower.y,
          bloomOpen,
          flower.size * (.92 + bloomOpen * .08),
          flower.rotation + (1 - bloomOpen) * .05
        );
      });
    }

    function drawHeart() {
      if (progress <= 0) return;
      const centerX = width / 2;
      const centerY = height * .47;
      const heartWidth = Math.min(width * .92, height * .78);
      const heartHeight = Math.min(height * .56, heartWidth * 1.08);
      const scale = .84 + progress * .16;
      const top = centerY - heartHeight * .52;
      const bottom = centerY + heartHeight * .47;

      function heartPath() {
        context.beginPath();
        context.moveTo(centerX, bottom);
        context.bezierCurveTo(centerX - heartWidth * .58, centerY + heartHeight * .08, centerX - heartWidth * .56, centerY - heartHeight * .34, centerX - heartWidth * .32, top + heartHeight * .02);
        context.bezierCurveTo(centerX - heartWidth * .15, top - heartHeight * .12, centerX - heartWidth * .025, top + heartHeight * .04, centerX, centerY - heartHeight * .28);
        context.bezierCurveTo(centerX + heartWidth * .025, top + heartHeight * .04, centerX + heartWidth * .15, top - heartHeight * .12, centerX + heartWidth * .32, top + heartHeight * .02);
        context.bezierCurveTo(centerX + heartWidth * .56, centerY - heartHeight * .34, centerX + heartWidth * .58, centerY + heartHeight * .08, centerX, bottom);
        context.closePath();
      }

      context.save();
      context.translate(centerX, centerY);
      context.scale(scale, scale);
      context.translate(-centerX, -centerY);
      context.globalAlpha = clamp(progress * 1.4);
      heartPath();
      context.save();
      context.translate(5, 7);
      context.fillStyle = config.palette.heartSide;
      context.fill();
      context.restore();

      heartPath();
      const fill = context.createLinearGradient(centerX - heartWidth / 2, top, centerX + heartWidth / 2, bottom);
      fill.addColorStop(0, config.palette.heart);
      fill.addColorStop(1, config.palette.heartFill);
      context.fillStyle = fill;
      context.fill();

      context.save();
      heartPath();
      context.clip();
      const fontSize = Math.max(8, Math.min(12, width / 38));
      const lineHeight = fontSize * 1.2;
      context.font = `${fontSize}px "JetBrains Mono", "Courier New", monospace`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "#fff6f4";
      const firstLine = centerY - heartHeight * .4;
      const lineCount = Math.ceil((heartHeight * .78) / lineHeight);
      for (let row = 0; row < lineCount; row += 1) {
        if (row / lineCount > progress) break;
        const start = Math.floor(row * config.phrases.length / lineCount);
        const end = Math.floor((row + 1) * config.phrases.length / lineCount);
        const phrases = config.phrases.slice(start, Math.max(start + 1, end));
        if (!phrases.length) phrases.push(config.phrases[row % config.phrases.length]);

        const displayPhrase = (phrase) => phrase === "Seni seviyorum"
          ? phrase.toLocaleUpperCase("tr-TR")
          : phrase.toLocaleUpperCase();
        const gap = fontSize * .85;
        const items = phrases.map((phrase) => {
          const text = displayPhrase(phrase);
          return { text, width: context.measureText(text).width };
        });
        const availableWidth = heartWidth * .92;
        let rowWidth = items.reduce((total, item) => total + item.width, 0) + gap * (items.length - 1);
        let repeatIndex = 0;
        while (rowWidth < availableWidth * .78 && repeatIndex < phrases.length * 2) {
          const phrase = items[repeatIndex % items.length];
          const nextWidth = rowWidth + gap + phrase.width;
          if (nextWidth > availableWidth * .96) break;
          items.push(phrase);
          rowWidth = nextWidth;
          repeatIndex += 1;
        }

        const scale = Math.min(1, availableWidth / rowWidth);
        let x = centerX - rowWidth * scale / 2;
        items.forEach((item, index) => {
          context.direction = /[\u0590-\u08ff]/u.test(item.text) ? "rtl" : "ltr";
          const itemWidth = item.width * scale;
          context.fillText(item.text, x + itemWidth / 2, firstLine + row * lineHeight, itemWidth);
          x += itemWidth + (index < items.length - 1 ? gap * scale : 0);
        });
      }
      context.restore();

      heartPath();
      context.lineWidth = Math.max(1, fontSize * .12);
      context.strokeStyle = config.palette.heartSide;
      context.stroke();
      context.restore();

      context.font = `${fontSize}px "JetBrains Mono", "Courier New", monospace`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      for (let index = 0; index < 30; index += 1) {
        const angle = index * 2.399;
        const radius = .55 + noise(index, 9, config.seed) * .2;
        const x = centerX + Math.cos(angle) * heartWidth * radius;
        const y = centerY + Math.sin(angle) * heartHeight * radius;
        if (x < 0 || x > width || y < 0 || y > height || progress < .24 + noise(index, 3, config.seed) * .55) continue;
        context.fillStyle = config.palette.sparkle;
        context.globalAlpha = .45 + noise(index, 7, config.seed) * .4;
        context.fillText(index % 4 === 0 ? "*" : index % 2 ? "." : "+", x, y);
      }
      context.globalAlpha = 1;

      if (config.featuredPhrase) {
        const featuredSize = Math.max(15, Math.min(20, width / 17));
        const featuredY = Math.min(height - featuredSize * 2.2, bottom + featuredSize * 1.25);
        context.direction = "ltr";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = config.palette.heart;
        context.font = `600 ${featuredSize}px "Shantell Sans", "Comic Sans MS", cursive`;
        context.fillText(config.featuredPhrase, centerX, featuredY, width * .92);
        if (config.featuredSubphrase) {
          context.fillStyle = config.palette.quiet;
          context.font = `${fontSize}px "JetBrains Mono", "Courier New", monospace`;
          context.fillText(config.featuredSubphrase, centerX, featuredY + featuredSize * 1.2, width * .98);
        }
      }
    }

    function draw(nextProgress = progress) {
      progress = clamp(nextProgress);
      if (!resize()) return;
      context.clearRect(0, 0, width, height);
      if (config.kind === "heart") drawHeart();
      else drawLilies();
      cells.forEach((row, y) => row.forEach((cell, x) => {
        if (!cell || cell.character === " ") return;
        context.fillStyle = cell.color;
        context.fillText(cell.character, x * cellWidth, y * fontSize);
      }));
    }

    const resizeObserver = new ResizeObserver(() => draw(progress));
    resizeObserver.observe(canvas);
    draw(0);
    document.fonts?.ready.then(() => draw(progress));

    return {
      render: draw,
      destroy() {
        resizeObserver.disconnect();
        context.clearRect(0, 0, width, height);
      }
    };
  }

  window.AsciiArt = { createAsciiArt };
})();
