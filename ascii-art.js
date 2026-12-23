(() => {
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
    purplePetal: "#8f67ae",
    purplePetalLight: "#c5a1df",
    purpleBerry: "#68447f",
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

  function randomizeUniquePhrases(phrases) {
    const unique = [...new Map(phrases.map((phrase) => [
      phrase.normalize("NFC").toLocaleLowerCase(),
      phrase
    ])).values()];
    for (let index = unique.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [unique[index], unique[swapIndex]] = [unique[swapIndex], unique[index]];
    }
    return unique;
  }

  function createAsciiArt(canvas, options = {}) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D context is unavailable.");

    const phrases = Array.isArray(options.phrases) && options.phrases.length
      ? options.phrases
      : HEART_PHRASES;
    const config = {
      kind: options.kind ?? canvas.dataset.asciiKind ?? "lilies",
      seed: seedNumber(options.seed ?? canvas.id),
      palette: { ...defaults, ...options.palette },
      featuredPhrase: options.featuredPhrase ?? "",
      featuredSubphrase: options.featuredSubphrase ?? "",
      phrases: randomizeUniquePhrases(phrases)
    };
    let progress = 0;
    let width = 0;
    let height = 0;

    function resize() {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return false;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      return true;
    }

    function cubicPoint(curve, amount) {
      const inverse = 1 - amount;
      return {
        x: inverse ** 3 * curve.start.x + 3 * inverse ** 2 * amount * curve.control1.x
          + 3 * inverse * amount ** 2 * curve.control2.x + amount ** 3 * curve.end.x,
        y: inverse ** 3 * curve.start.y + 3 * inverse ** 2 * amount * curve.control1.y
          + 3 * inverse * amount ** 2 * curve.control2.y + amount ** 3 * curve.end.y
      };
    }

    function drawStem(curve, amount) {
      if (amount <= 0) return;
      context.beginPath();
      const steps = Math.max(2, Math.ceil(amount * 42));
      for (let step = 0; step <= steps; step += 1) {
        const point = cubicPoint(curve, amount * step / steps);
        if (step === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      }
      context.strokeStyle = config.palette.stem;
      context.lineWidth = Math.max(1.5, width * .005);
      context.lineCap = "round";
      context.lineJoin = "round";
      context.stroke();
    }

    function drawLeaf(point, angle, scale) {
      if (scale <= 0) return;
      const length = Math.min(width * .13, height * .14);
      const breadth = length * .31;
      context.save();
      context.translate(point.x, point.y);
      context.rotate(angle);
      context.scale(scale, scale);
      context.beginPath();
      context.moveTo(0, 0);
      context.bezierCurveTo(length * .24, -breadth, length * .74, -breadth * .85, length, 0);
      context.bezierCurveTo(length * .73, breadth * .8, length * .25, breadth, 0, 0);
      context.closePath();
      context.fillStyle = config.palette.leaf;
      context.globalAlpha = .72;
      context.fill();
      context.globalAlpha = .65;
      context.lineWidth = Math.max(1, width * .0025);
      context.strokeStyle = config.palette.stem;
      context.stroke();
      context.beginPath();
      context.moveTo(2, 0);
      context.quadraticCurveTo(length * .52, 0, length * .94, 0);
      context.stroke();
      context.restore();
    }

    function flowerColors(tone) {
      if (tone === "purple") {
        return {
          petal: config.palette.purplePetal,
          petalLight: config.palette.purplePetalLight,
          berry: config.palette.purpleBerry
        };
      }
      return {
        petal: config.palette.petal,
        petalLight: config.palette.petalLight,
        berry: config.palette.berry
      };
    }

    function drawBud(centerX, centerY, amount, size, tone = "pink") {
      if (amount <= 0) return;
      const budHeight = Math.min(width * .17, height * .24) * size;
      const budWidth = budHeight * .42;
      const colors = flowerColors(tone);
      context.save();
      context.translate(centerX, centerY);
      context.scale(amount, amount);
      context.beginPath();
      context.moveTo(0, budHeight * .18);
      context.bezierCurveTo(-budWidth, -budHeight * .08, -budWidth * .72, -budHeight * .78, 0, -budHeight);
      context.bezierCurveTo(budWidth * .72, -budHeight * .78, budWidth, -budHeight * .08, 0, budHeight * .18);
      context.closePath();
      const fill = context.createLinearGradient(-budWidth, -budHeight, budWidth, budHeight * .2);
      fill.addColorStop(0, colors.petalLight);
      fill.addColorStop(1, colors.petal);
      context.fillStyle = fill;
      context.globalAlpha = .92;
      context.fill();
      context.strokeStyle = colors.berry;
      context.lineWidth = Math.max(1, width * .0025);
      context.stroke();
      context.beginPath();
      context.moveTo(-budWidth * .72, budHeight * .1);
      context.quadraticCurveTo(0, -budHeight * .12, budWidth * .72, budHeight * .1);
      context.lineTo(0, budHeight * .37);
      context.closePath();
      context.fillStyle = config.palette.leaf;
      context.globalAlpha = .9;
      context.fill();
      context.restore();
    }

    function drawFlower(centerX, centerY, openness, size, rotation, tone = "pink") {
      if (openness <= 0) return;
      const petalLength = Math.min(width * .19, height * .25) * size;
      const petalWidth = petalLength * .34;
      const growth = .32 + openness * .68;
      const colors = flowerColors(tone);
      context.save();
      context.translate(centerX, centerY);
      context.rotate(rotation);
      context.globalAlpha = .7 + openness * .3;
      [0, 3, 1, 4, 2, 5].forEach((index) => {
        const length = petalLength * (index % 2 ? .88 : 1);
        const halfWidth = petalWidth * (index % 2 ? .9 : 1);
        context.save();
        context.rotate(index * Math.PI / 3);
        context.scale(growth, growth);
        context.beginPath();
        context.moveTo(0, 2);
        context.bezierCurveTo(-halfWidth, -length * .24, -halfWidth * 1.08, -length * .76, 0, -length);
        context.bezierCurveTo(halfWidth * 1.08, -length * .76, halfWidth, -length * .24, 0, 2);
        context.closePath();
        const fill = context.createLinearGradient(-halfWidth, 0, halfWidth, -length);
        fill.addColorStop(0, colors.petalLight);
        fill.addColorStop(.58, index % 2 ? colors.petal : colors.petalLight);
        fill.addColorStop(1, colors.petal);
        context.fillStyle = fill;
        context.fill();
        context.strokeStyle = colors.petalLight;
        context.lineWidth = Math.max(1, width * .002);
        context.stroke();
        context.beginPath();
        context.moveTo(0, -length * .12);
        context.quadraticCurveTo(halfWidth * .1, -length * .48, 0, -length * .83);
        context.strokeStyle = "rgba(255, 240, 238, .62)";
        context.lineWidth = Math.max(1, width * .002);
        context.stroke();
        context.restore();
      });

      context.globalAlpha = 1;
      context.beginPath();
      context.arc(0, 0, petalLength * .11, 0, Math.PI * 2);
      const center = context.createRadialGradient(-petalLength * .03, -petalLength * .04, 0, 0, 0, petalLength * .12);
      center.addColorStop(0, config.palette.sparkle);
      center.addColorStop(1, colors.berry);
      context.fillStyle = center;
      context.fill();
      for (let filament = -1; filament <= 1; filament += 1) {
        context.beginPath();
        context.moveTo(filament * petalLength * .025, 0);
        context.quadraticCurveTo(filament * petalLength * .08, -petalLength * .1, filament * petalLength * .12, -petalLength * .16);
        context.strokeStyle = colors.berry;
        context.lineWidth = Math.max(1, width * .003);
        context.stroke();
        context.beginPath();
        context.arc(filament * petalLength * .12, -petalLength * .16, Math.max(1.5, petalLength * .025), 0, Math.PI * 2);
        context.fillStyle = config.palette.sparkle;
        context.fill();
      }
      context.restore();
    }

    function drawLilies() {
      const stemStart = { x: width * .5, y: height * 1.02 };
      const flowers = [
        { x: width * .5, y: height * .29, size: 1.16, delay: 0, rotation: -.08, bend: -.02, tone: "pink" },
        { x: width * .29, y: height * .37, size: .88, delay: .02, rotation: .13, bend: -.13, tone: "purple" },
        { x: width * .71, y: height * .37, size: .88, delay: .04, rotation: -.12, bend: .13, tone: "pink" },
        { x: width * .13, y: height * .49, size: .7, delay: .06, rotation: .18, bend: -.21, tone: "purple" },
        { x: width * .87, y: height * .49, size: .7, delay: .08, rotation: -.16, bend: .21, tone: "purple" },
        { x: width * .41, y: height * .49, size: .72, delay: .1, rotation: .1, bend: -.08, tone: "pink" },
        { x: width * .59, y: height * .49, size: .72, delay: .12, rotation: -.1, bend: .08, tone: "purple" }
      ];
      const stemProgress = clamp(progress / .36);
      const leafProgress = clamp((progress - .3) / .28);

      flowers.forEach((flower, index) => {
        const curve = {
          start: stemStart,
          control1: { x: stemStart.x + width * flower.bend, y: height * .76 },
          control2: { x: flower.x - width * flower.bend * .3, y: flower.y + height * .22 },
          end: { x: flower.x, y: flower.y + height * .08 }
        };
        drawStem(curve, stemProgress);
        if (index === 0) {
          drawLeaf(cubicPoint(curve, .58), Math.PI * .84, leafProgress);
          drawLeaf(cubicPoint(curve, .78), -.36, leafProgress);
        } else {
          drawLeaf(cubicPoint(curve, .64), index % 2 ? Math.PI * .9 : -.25, leafProgress);
        }

        const budGrowth = clamp((progress - .5 - flower.delay) / .14);
        const bloomOpen = clamp((progress - .62 - flower.delay) / .3);
        drawBud(flower.x, flower.y, budGrowth * (1 - bloomOpen), flower.size, flower.tone);
        drawFlower(flower.x, flower.y, bloomOpen, flower.size, flower.rotation + bloomOpen * .06, flower.tone);
      });
    }

    function drawDaisyBud(centerX, centerY, amount, size, tone) {
      if (amount <= 0) return;
      const budSize = Math.min(width * .055, height * .075) * size;
      const colors = flowerColors(tone);
      context.save();
      context.translate(centerX, centerY);
      context.scale(amount, amount);
      context.beginPath();
      context.ellipse(0, -budSize * .2, budSize * .48, budSize * .62, 0, 0, Math.PI * 2);
      context.fillStyle = colors.petal;
      context.fill();
      context.strokeStyle = colors.berry;
      context.lineWidth = Math.max(1, width * .002);
      context.stroke();
      for (let sepal = 0; sepal < 5; sepal += 1) {
        context.save();
        context.rotate(sepal * Math.PI * 2 / 5);
        context.beginPath();
        context.ellipse(0, budSize * .16, budSize * .12, budSize * .43, 0, 0, Math.PI * 2);
        context.fillStyle = config.palette.leaf;
        context.fill();
        context.restore();
      }
      context.restore();
    }

    function drawDaisy(centerX, centerY, openness, size, rotation, tone) {
      if (openness <= 0) return;
      const petalLength = Math.min(width * .16, height * .2) * size;
      const petalWidth = petalLength * .42;
      const growth = .24 + openness * .76;
      const colors = flowerColors(tone);
      context.save();
      context.translate(centerX, centerY);
      context.rotate(rotation);
      context.globalAlpha = .65 + openness * .35;
      for (let petal = 0; petal < 10; petal += 1) {
        context.save();
        context.rotate(petal * Math.PI * 2 / 10);
        context.scale(growth, growth);
        context.beginPath();
        context.ellipse(0, -petalLength * .48, petalWidth * .5, petalLength * .52, 0, 0, Math.PI * 2);
        const fill = context.createLinearGradient(0, -petalLength * .1, 0, -petalLength);
        fill.addColorStop(0, colors.petalLight);
        fill.addColorStop(1, colors.petal);
        context.fillStyle = fill;
        context.fill();
        context.strokeStyle = colors.petalLight;
        context.lineWidth = Math.max(1, width * .002);
        context.stroke();
        context.restore();
      }

      context.globalAlpha = 1;
      context.beginPath();
      context.arc(0, 0, petalLength * .19, 0, Math.PI * 2);
      const center = context.createRadialGradient(-petalLength * .05, -petalLength * .06, 0, 0, 0, petalLength * .2);
      center.addColorStop(0, config.palette.sparkle);
      center.addColorStop(1, colors.berry);
      context.fillStyle = center;
      context.fill();
      for (let seed = 0; seed < 12; seed += 1) {
        const angle = seed * Math.PI * 2 / 12;
        context.beginPath();
        context.arc(Math.cos(angle) * petalLength * .12, Math.sin(angle) * petalLength * .12, Math.max(1, petalLength * .012), 0, Math.PI * 2);
        context.fillStyle = config.palette.sparkle;
        context.fill();
      }
      context.restore();
    }

    function drawDaisies() {
      const stemStart = { x: width * .5, y: height * 1.02 };
      const flowers = [
        { x: width * .5, y: height * .32, size: 1.12, delay: 0, rotation: -.05, bend: -.02, tone: "purple" },
        { x: width * .28, y: height * .43, size: .9, delay: .04, rotation: .12, bend: -.14, tone: "pink" },
        { x: width * .72, y: height * .43, size: .9, delay: .08, rotation: -.12, bend: .14, tone: "purple" },
        { x: width * .13, y: height * .56, size: .7, delay: .12, rotation: .18, bend: -.22, tone: "pink" },
        { x: width * .87, y: height * .56, size: .7, delay: .16, rotation: -.18, bend: .22, tone: "purple" }
      ];
      const stemProgress = clamp(progress / .34);
      const leafProgress = clamp((progress - .24) / .3);

      flowers.forEach((flower, index) => {
        const curve = {
          start: stemStart,
          control1: { x: stemStart.x + width * flower.bend, y: height * .77 },
          control2: { x: flower.x - width * flower.bend * .3, y: flower.y + height * .2 },
          end: { x: flower.x, y: flower.y + height * .08 }
        };
        drawStem(curve, stemProgress);
        drawLeaf(cubicPoint(curve, index % 2 ? .62 : .7), index % 2 ? Math.PI * .9 : -.3, leafProgress);

        const budGrowth = clamp((progress - .48 - flower.delay) / .16);
        const bloomOpen = clamp((progress - .61 - flower.delay) / .3);
        drawDaisyBud(flower.x, flower.y, budGrowth * (1 - bloomOpen), flower.size, flower.tone);
        drawDaisy(flower.x, flower.y, bloomOpen, flower.size, flower.rotation + bloomOpen * .08, flower.tone);
      });
    }

    function drawHeart() {
      if (progress <= 0) return;
      const centerX = width / 2;
      const centerY = height * .47;
      const heartWidth = Math.min(width * .98, height * .85);
      const heartHeight = Math.min(height * .62, heartWidth * 1.08);
      const scale = .84 + progress * .16;
      const top = centerY - heartHeight * .52;
      const bottom = centerY + heartHeight * .47;
      const leftTop = { x: centerX - heartWidth * .32, y: top + heartHeight * .02 };
      const notch = { x: centerX, y: centerY - heartHeight * .28 };
      const rightTop = { x: centerX + heartWidth * .32, y: top + heartHeight * .02 };
      const heartCurves = [
        {
          start: { x: centerX, y: bottom },
          control1: { x: centerX - heartWidth * .58, y: centerY + heartHeight * .08 },
          control2: { x: centerX - heartWidth * .56, y: centerY - heartHeight * .34 },
          end: leftTop
        },
        {
          start: leftTop,
          control1: { x: centerX - heartWidth * .15, y: top - heartHeight * .12 },
          control2: { x: centerX - heartWidth * .025, y: top + heartHeight * .04 },
          end: notch
        },
        {
          start: notch,
          control1: { x: centerX + heartWidth * .025, y: top + heartHeight * .04 },
          control2: { x: centerX + heartWidth * .15, y: top - heartHeight * .12 },
          end: rightTop
        },
        {
          start: rightTop,
          control1: { x: centerX + heartWidth * .56, y: centerY - heartHeight * .34 },
          control2: { x: centerX + heartWidth * .58, y: centerY + heartHeight * .08 },
          end: { x: centerX, y: bottom }
        }
      ];

      function heartPath() {
        context.beginPath();
        context.moveTo(heartCurves[0].start.x, heartCurves[0].start.y);
        heartCurves.forEach((curve) => {
          context.bezierCurveTo(
            curve.control1.x, curve.control1.y,
            curve.control2.x, curve.control2.y,
            curve.end.x, curve.end.y
          );
        });
        context.closePath();
      }

      function heartIntervalsAt(y, minimumWidth) {
        const intersections = [];
        heartCurves.forEach((curve) => {
          let previous = curve.start;
          for (let step = 1; step <= 64; step += 1) {
            const point = cubicPoint(curve, step / 64);
            if ((previous.y <= y && point.y > y) || (point.y <= y && previous.y > y)) {
              const amount = (y - previous.y) / (point.y - previous.y);
              intersections.push(previous.x + (point.x - previous.x) * amount);
            }
            previous = point;
          }
        });
        intersections.sort((left, right) => left - right);
        const inset = Math.max(2, fontSize * .3);
        const intervals = [];
        for (let index = 0; index + 1 < intersections.length; index += 2) {
          const left = intersections[index] + inset;
          const right = intersections[index + 1] - inset;
          if (right - left >= minimumWidth) intervals.push({ left, right, width: right - left });
        }
        return intervals;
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
      const fontSize = Math.max(10, Math.min(13, width / 25));
      const lineHeight = fontSize * 1.28;
      context.font = `500 ${fontSize}px "JetBrains Mono", "Courier New", monospace`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "#fff6f4";
      const minimumIntervalWidth = fontSize * 4;
      const rows = [];
      for (let y = centerY - heartHeight * .6 + lineHeight / 2; y < centerY + heartHeight * .42; y += lineHeight) {
        const intervals = heartIntervalsAt(y, minimumIntervalWidth);
        const rowWidth = intervals.reduce((total, interval) => total + interval.width, 0);
        if (rowWidth) rows.push({ y, intervals, width: rowWidth });
      }

      const totalRowWidth = rows.reduce((total, row) => total + row.width, 0);
      let phraseIndex = 0;
      let usedWidth = 0;
      rows.forEach((row, rowIndex) => {
        if (rowIndex / rows.length > progress || phraseIndex >= config.phrases.length) return;
        const start = phraseIndex;
        usedWidth += row.width;
        const proportionalEnd = Math.floor(usedWidth / totalRowWidth * config.phrases.length);
        const minimumCount = row.intervals.length > 1 ? row.intervals.length : 1;
        const end = rowIndex === rows.length - 1
          ? config.phrases.length
          : Math.min(config.phrases.length, Math.max(proportionalEnd, start + minimumCount));
        const phrases = config.phrases.slice(start, end);
        phraseIndex = end;

        const intervalGroups = row.intervals.map(() => []);
        if (row.intervals.length > 1 && phrases.length === 1) {
          intervalGroups[rowIndex % row.intervals.length].push(phrases[0]);
        } else {
          let phraseOffset = 0;
          row.intervals.forEach((interval, intervalIndex) => {
            const remaining = phrases.length - phraseOffset;
            const remainingIntervals = row.intervals.length - intervalIndex;
            const proportionalCount = Math.round(phrases.length * interval.width / row.width);
            const count = intervalIndex === row.intervals.length - 1
              ? remaining
              : Math.min(remaining, Math.max(remaining >= remainingIntervals ? 1 : 0, proportionalCount));
            intervalGroups[intervalIndex] = phrases.slice(phraseOffset, phraseOffset + count);
            phraseOffset += count;
          });
          if (phraseOffset < phrases.length) intervalGroups[0].push(...phrases.slice(phraseOffset));
        }

        row.intervals.forEach((interval, intervalIndex) => {
          const group = intervalGroups[intervalIndex];
          if (!group.length) return;
          const items = group.map((phrase) => {
            const text = phrase === "Seni seviyorum"
              ? phrase.toLocaleUpperCase("tr-TR")
              : phrase.toLocaleUpperCase();
            return { text, width: context.measureText(text).width };
          });
          const textWidth = items.reduce((total, item) => total + item.width, 0);
          const gap = items.length > 1
            ? Math.max(fontSize * .3, (interval.width - textWidth) / (items.length - 1))
            : 0;
          const rowWidth = textWidth + gap * (items.length - 1);
          const textScale = Math.min(1, interval.width / rowWidth);
          let x = interval.left + (interval.width - rowWidth * textScale) / 2;
          items.forEach((item, index) => {
            context.direction = /[\u0590-\u08ff]/u.test(item.text) ? "rtl" : "ltr";
            const itemWidth = item.width * textScale;
            context.fillText(item.text, x + itemWidth / 2, row.y, itemWidth);
            x += itemWidth + (index < items.length - 1 ? gap * textScale : 0);
          });
        });
      });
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
      else if (config.kind === "daisies") drawDaisies();
      else drawLilies();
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
