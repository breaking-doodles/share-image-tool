/**
 * 連結分享預覽圖（1200 × 630）的唯一版面。
 * 指令版（template.html＋render.mjs）和網頁版（share-image-tool 倉庫）共用這支程式：
 * 版面、圖案、顏色固定，只能換網站名稱和說明文字。
 * 不用模組寫法，是為了讓 template.html 用 file:// 也能載入。
 */
(() => {
  const WIDTH = 1200;
  const HEIGHT = 630;
  const COLORS = { teal: "#40c2c2", mist: "#f6f8f7", ink: "#414141", plate: "#006f73", white: "#ffffff" };
  const NAME = { family: '"Sarasa Mono TC"', size: 108, min: 64, max: 520 };
  const DESCRIPTION = { family: '"GenSekiGothic TW"', size: 36, min: 28, max: 590 };

  const SITES = {
    doodle: { name: "塗鴉牆", description: "用手機畫一筆，亂入大螢幕" },
    dashboard: { name: "儀表板", description: "各作品的人次、投稿與瀏覽" },
    portal: { name: "入口網站", description: "工作人員常用網址，一頁找齊" },
  };

  const cache = new Map();
  function loadImage(src) {
    if (!cache.has(src)) {
      cache.set(src, new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => {
          cache.delete(src);
          reject(new Error(`素材載入失敗：${src}`));
        };
        img.src = src;
      }));
    }
    return cache.get(src);
  }

  const font = (style, size = style.size) => `700 ${size}px ${style.family}, "Microsoft JhengHei", sans-serif`;

  /** 太長就縮小字級；縮到最小還放不下時 fits 是 false。 */
  function fitText(ctx, text, style) {
    let size = style.size;
    ctx.font = font(style, size);
    while (size > style.min && ctx.measureText(text).width > style.max) {
      size -= 1;
      ctx.font = font(style, size);
    }
    const width = ctx.measureText(text).width;
    return { size, width, fits: width <= style.max };
  }

  /** 畫到 canvas，回傳兩行字各自放不放得下。assets 是素材資料夾網址，結尾要有 /。 */
  async function draw(canvas, { name, description, assets, isCurrent = () => true }) {
    const files = ["logo/wordmark-zh", "shapes/ring-dotted-pink", "shapes/starburst", "mascots/bezier-sticker", "mascots/clipdrop-sticker"];
    const [images] = await Promise.all([
      Promise.all(files.map((file) => loadImage(`${assets}${file}.svg`))),
      document.fonts.load(font(NAME), name || "亂"),
      document.fonts.load(font(DESCRIPTION), description || "亂"),
    ]);
    if (!isCurrent()) return null;
    const [wordmark, ring, burst, bezier, clipdrop] = images;

    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");
    /** 用寬度等比例放圖；bottom 有值時，y 從底部算。 */
    const place = (img, x, y, width, bottom) => {
      const height = (width * img.naturalHeight) / img.naturalWidth;
      ctx.drawImage(img, x, bottom === undefined ? y : HEIGHT - bottom - height, width, height);
    };

    ctx.fillStyle = COLORS.teal;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    place(ring, -138, 30, 420);
    place(ring, 912, 0, 410, 12);
    ctx.fillStyle = COLORS.mist;
    ctx.beginPath();
    ctx.roundRect(260, 0, 680, HEIGHT, [140, 0, 140, 0]);
    ctx.fill();

    place(wordmark, 373, 99, 454);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const centerText = (text, y) => {
      const box = ctx.measureText("國");
      ctx.fillText(text, WIDTH / 2, y + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
    };

    const nameFit = fitText(ctx, name, NAME);
    if (name) {
      ctx.fillStyle = COLORS.plate;
      ctx.beginPath();
      ctx.roundRect((WIDTH - nameFit.width) / 2 - 40, 295, nameFit.width + 80, 151, 28);
      ctx.fill();
      ctx.fillStyle = COLORS.white;
      centerText(name, 370.5);
    }
    const descriptionFit = fitText(ctx, description, DESCRIPTION);
    ctx.fillStyle = COLORS.ink;
    centerText(description, 503);

    place(bezier, 60, 132, 280);
    place(clipdrop, 875, 0, 265, 106);
    place(burst, 1002, 65, 110);
    place(burst, 100, 0, 68, 80);
    return { nameFits: nameFit.fits, descriptionFits: descriptionFit.fits };
  }

  window.ShareImage = { WIDTH, HEIGHT, SITES, draw };
})();
