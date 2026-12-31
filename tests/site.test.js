// 直接讀取 index.html、gate.js、樣式和分享圖相關檔案，檢查登入設定、資源路徑和預覽圖。
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const exists = (name) => existsSync(new URL(`../${name}`, import.meta.url));

test("頁面一開始是鎖定狀態，密碼設定只從入口網站讀", () => {
  assert.match(read("index.html"), /<html[^>]*class="gate-locked"/);
  assert.match(read("gate.js"), /import\("\/doodle-portal\/gate-config\.js"\)/);
  assert.ok(!exists("gate-config.js"), "不要在這裡另存一份密碼設定");
});

test("頁面、樣式和版面程式引用的檔案都存在，沒有外部資源", () => {
  // 這裡用正規表示式掃描原始碼，註解裡的範例也可能被當成真的檔案路徑。
  const refs = [...read("index.html").matchAll(/\b(?:href|src)="([^"#][^"]*)"/g)].map((m) => m[1]);
  for (const ref of refs) {
    assert.doesNotMatch(ref, /^https?:/);
    if (!ref.startsWith("/doodle-portal/")) assert.ok(exists(ref), ref);
  }
  const fonts = [...read("styles/fonts.css").matchAll(/url\(([^)]+)\)/g)].map((m) => m[1].replace(/['"]/g, ""));
  assert.ok(fonts.length > 100);
  for (const ref of fonts) {
    assert.match(ref, /^\.\.\/fonts\//, `字檔要用相對路徑：${ref}`);
    // 字型路徑從 styles 資料夾出發。exists 從專案根目錄找，所以要去掉開頭的三個字元。
    assert.ok(exists(ref.slice(3)), ref);
  }
  for (const [, ref] of read("share-image.js").matchAll(/"((?:logo|shapes|mascots)\/[\w-]+)"/g)) assert.ok(exists(`assets/${ref}.svg`), ref);
});

test("分享標籤和 1200 × 630 預覽圖都在", () => {
  assert.match(read("index.html"), /property="og:image" content="https:\/\/breaking-doodles\.github\.io\/share-image-tool\/assets\/share\.png"/);
  const png = readFileSync(new URL("../assets/share.png", import.meta.url));
  assert.equal(png.toString("ascii", 1, 4), "PNG");
  // PNG 檔頭從第 16 和 20 個位元組開始（從 0 算），分別用 4 個位元組記錄寬和高，高位在前。
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
});

// 共用樣式每天自動同步並上線，新版多用一張圖而這裡沒有時，要在部署前擋下來。
test("樣式引用的圖片和字體都存在", () => {
  for (const css of ["styles/kit.css", "styles/tool.css"]) {
    const base = new URL(`../${css}`, import.meta.url);
    for (const [, ref] of readFileSync(base, "utf8").matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      if (ref.startsWith("data:") || ref.startsWith("%23")) continue; // 寫在樣式裡的圖
      assert.ok(existsSync(new URL(ref, base)), `${css}：${ref}`);
    }
  }
});
