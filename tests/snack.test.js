// 測試乖乖彩蛋：靜態規格、觸發與未觸發行為、快取、失敗容錯和快速打字競態。
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const exists = (name) => existsSync(new URL(`../${name}`, import.meta.url));

/** 建立假的瀏覽器環境，載入一份全新的 app.js 來測試畫面操作。 */
async function setupApp({ drawImpl, onImage } = {}) {
  let seq = 0;
  const makeElement = (tag) => {
    const listeners = new Map();
    const attrs = new Map();
    const draws = [];
    const ctx = {
      drawImage: (...args) => draws.push(args),
    };
    return {
      tag,
      value: "",
      textContent: "",
      disabled: false,
      children: [],
      draws,
      append(...nodes) {
        this.children.push(...nodes);
      },
      addEventListener(type, fn) {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
      dispatch(type, event = { preventDefault() {} }) {
        for (const fn of listeners.get(type) ?? []) fn(event);
      },
      setAttribute(name, value) {
        attrs.set(name, String(value));
      },
      getAttribute(name) {
        return attrs.get(name);
      },
      toggleAttribute(name, force) {
        if (force) attrs.set(name, "");
        else attrs.delete(name);
      },
      getContext() {
        return ctx;
      },
    };
  };

  const elements = {
    canvas: makeElement("canvas"),
    name: makeElement("input"),
    description: makeElement("input"),
    download: makeElement("button"),
    "name-note": makeElement("p"),
    "description-note": makeElement("p"),
    error: makeElement("p"),
    presets: makeElement("div"),
    "share-form": makeElement("form"),
  };
  const createdCanvases = [];
  const imageRequests = [];

  class MockImage {
    constructor() {
      this.naturalWidth = 168;
      this.naturalHeight = 208;
    }
    set src(value) {
      this._src = value;
      imageRequests.push({ img: this, src: value });
      if (onImage) {
        onImage(this, value);
      } else {
        queueMicrotask(() => this.onload?.());
      }
    }
    get src() {
      return this._src;
    }
  }

  const SITES = {
    doodle: { name: "塗鴉牆", description: "用手機畫一筆，亂入大螢幕" },
    dashboard: { name: "儀表板", description: "各作品的人次、投稿與瀏覽" },
    portal: { name: "入口網站", description: "工作人員常用網址，一頁找齊" },
  };

  globalThis.window = {
    ShareImage: {
      SITES,
      draw: drawImpl ?? (async (next, opts) => {
        next.tagName = `next-${++seq}:${opts.name}`;
        if (!opts.isCurrent()) return null;
        return { nameFits: true, descriptionFits: true };
      }),
    },
  };
  globalThis.document = {
    getElementById: (id) => elements[id],
    createElement: (tag) => {
      const el = makeElement(tag);
      if (tag === "canvas") createdCanvases.push(el);
      return el;
    },
  };
  globalThis.Image = MockImage;

  const nonce = `${Date.now()}-${Math.random()}`;
  await import(`../app.js?test=${nonce}`);
  // 等初始 fill(SITES.doodle) 畫完。
  await new Promise((r) => setTimeout(r, 0));

  return { elements, createdCanvases, imageRequests };
}

test("乖乖彩蛋圖檔與說明到位，網頁不洩漏觸發方式", () => {
  assert.ok(exists("assets/mascots/snack-bag.svg"));
  assert.match(read("assets/mascots/snack-bag.svg"), /viewBox="0 0 168 208"/);
  assert.doesNotMatch(read("index.html"), /乖乖|snack-bag/);
  assert.match(read("README.md"), /乖乖彩蛋/);
  assert.match(read("README.md"), /乖乖/);
});

test("沒觸發彩蛋時不會載入零食包，也不會在 next 上多畫東西", async () => {
  const { elements, createdCanvases, imageRequests } = await setupApp();
  assert.equal(imageRequests.length, 0);
  assert.equal(createdCanvases.at(-1).draws.length, 0);

  elements.name.value = "乖乖牌";
  elements.name.dispatch("input");
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(imageRequests.length, 0);
  assert.equal(createdCanvases.at(-1).draws.length, 0);
});

test("網站名稱去掉空白後是「乖乖」時疊上零食包，位置蓋住星芒且不碰邊界與其他元素", async () => {
  const { elements, createdCanvases, imageRequests } = await setupApp();

  elements.name.value = "  乖乖  ";
  elements.name.dispatch("input");
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(imageRequests.length, 1);
  assert.equal(imageRequests[0].src, "assets/mascots/snack-bag.svg");

  const next = createdCanvases.at(-1);
  assert.equal(next.draws.length, 1);
  const [img, x, y, width, height] = next.draws[0];
  assert.equal(img, imageRequests[0].img);
  assert.equal(width, 130);
  assert.ok(Math.abs(height - (130 * 208) / 168) < 0.01, "要保持 168:208 比例");

  // 完全蓋住 share-image.js 的右上角星芒（1002, 65, 寬 110, 高 110 * 190 / 178）
  const burstHeight = (110 * 190) / 178;
  assert.ok(x <= 1002 && x + width >= 1002 + 110, "橫向要完全蓋住星芒");
  assert.ok(y <= 65 && y + height >= 65 + burstHeight, "縱向要完全蓋住星芒");

  // 不碰到中間白底（右邊界 940）、畫布邊界（1200 × 630）和右下角吉祥物（頂端約 405）
  assert.ok(x > 940, "不能碰到中間白底");
  assert.ok(x + width < 1200 && y > 0, "不能碰到畫布邊界");
  assert.ok(y + height < 405, "不能碰到右下角吉祥物");

  // 最後把畫好的 next 畫到預覽畫布，確保預覽與下載一致
  assert.equal(elements.canvas.draws.at(-1)[0], next);
  assert.equal(elements.download.disabled, false);
});

test("重複觸發彩蛋時只載入一次零食包（快取有效）", async () => {
  const { elements, imageRequests } = await setupApp();

  elements.name.value = "乖乖";
  elements.name.dispatch("input");
  await new Promise((r) => setTimeout(r, 0));

  elements.description.value = "機器乖乖不當機";
  elements.description.dispatch("input");
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(imageRequests.length, 1);
});

test("零食包載入失敗時照常顯示原圖，不報錯也不鎖下載", async () => {
  let attempts = 0;
  const { elements, createdCanvases } = await setupApp({
    onImage(img) {
      attempts += 1;
      queueMicrotask(() => {
        if (attempts === 1) img.onerror?.();
        else img.onload?.();
      });
    },
  });

  elements.name.value = "乖乖";
  elements.name.dispatch("input");
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(attempts, 1);
  assert.equal(createdCanvases.at(-1).draws.length, 0);
  assert.equal(elements.canvas.draws.at(-1)[0], createdCanvases.at(-1));
  assert.equal(elements.error.textContent, "");
  assert.equal(elements.download.disabled, false);

  // 失敗不會鎖死快取，下次觸發可以重試並成功
  elements.description.value = "再試一次";
  elements.description.dispatch("input");
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(attempts, 2);
  assert.equal(createdCanvases.at(-1).draws.length, 1);
});

test("打字很快時，舊的彩蛋載入完成不能蓋掉較新的結果", async () => {
  let finishSnack;
  const { elements, createdCanvases } = await setupApp({
    onImage(img) {
      finishSnack = () => img.onload?.();
    },
  });

  // 先輸入「乖乖」，等零食包載入中
  elements.name.value = "乖乖";
  elements.name.dispatch("input");
  await new Promise((r) => setTimeout(r, 0));
  assert.ok(finishSnack, "此時零食包應該正在載入");
  const staleNext = createdCanvases.at(-1);

  // 還沒載完就立刻改成「儀表板」
  elements.name.value = "儀表板";
  elements.name.dispatch("input");
  await new Promise((r) => setTimeout(r, 0));
  const latestNext = createdCanvases.at(-1);
  assert.equal(elements.canvas.draws.at(-1)[0], latestNext);

  // 舊的零食包這時才載入完成，不應把舊結果畫上預覽畫布
  finishSnack();
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(staleNext.draws.length, 0);
  assert.equal(elements.canvas.draws.at(-1)[0], latestNext);
  assert.match(elements.canvas.getAttribute("aria-label"), /儀表板/);
});
