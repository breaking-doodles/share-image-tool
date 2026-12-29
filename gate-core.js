/**
 * 密碼畫面的核心邏輯（不碰畫面，方便測試）。
 *
 * 注意：這是放在 GitHub Pages 的靜態網站，密碼只能擋住「打開網頁的路人」。
 * 倉庫是公開的，懂技術的人還是能在原始碼裡看到網址；真正的保護是各後台自己的密碼。
 */

const STORAGE_KEY = "doodle-portal:unlock";

/** 把密碼用 PBKDF2-SHA256 算成 16 進位字串（瀏覽器和 Node 20 都能用）。 */
export async function derive(password, saltHex, iterations) {
  const enc = new TextEncoder();
  const salt = Uint8Array.from(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** 設定裡的雜湊值清單（支援多組密碼）。 */
function hashesOf(config) {
  return config.hashes || (config.hash ? [config.hash] : []);
}

/**
 * 檢查密碼：任一組對就通過。
 * 對的話回傳那組密碼的雜湊值（給 remember 用），不對回傳空字串。
 */
export async function checkPassword(password, config) {
  const derived = await derive(password, config.salt, config.iterations);
  return hashesOf(config).includes(derived) ? derived : "";
}

/** 這台裝置是不是還在「記住 N 天」的期限內（那組密碼被拿掉後會自動失效）。 */
export function isRemembered(config, storage = globalThis.localStorage, now = Date.now()) {
  try {
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) || "null");
    return Boolean(saved && hashesOf(config).includes(saved.hash) && saved.until > now);
  } catch {
    return false;
  }
}

/** 記住這台裝置（記下是用哪一組密碼進來的）。 */
export function remember(config, hash, storage = globalThis.localStorage, now = Date.now()) {
  const until = now + config.rememberDays * 24 * 60 * 60 * 1000;
  storage.setItem(STORAGE_KEY, JSON.stringify({ hash, until }));
}

/** 忘記這台裝置（鎖定）。 */
export function forget(storage = globalThis.localStorage) {
  storage.removeItem(STORAGE_KEY);
}
