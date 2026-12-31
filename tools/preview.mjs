/**
 * 本機預覽：node tools/preview.mjs，然後開 http://127.0.0.1:4186/share-image-tool/
 * 同時提供同一層入口網站的 gate-config.js，密碼才讀得到。只開給這台電腦，也不提供其他資料夾。
 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const gateConfig = resolve(root, "../doodle-portal/gate-config.js");
// 瀏覽器會檢查模組的媒體類型，gate.js 和它載入的設定檔都要以 JavaScript 回傳。
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };

export const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://local").pathname);
  let file = null;
  if (path === "/doodle-portal/gate-config.js") file = gateConfig;
  else if (path.startsWith("/share-image-tool/")) {
    const target = resolve(root, path.slice("/share-image-tool/".length) || "index.html");
    // 先整理路徑，再連同目錄分隔符號一起比對，避免把名稱開頭相同的隔壁資料夾也算進來。
    if (target.startsWith(resolve(root) + sep)) file = target;
  }
  try {
    if (!file) throw new Error("not found");
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("找不到檔案");
  }
});

// 只有直接執行這個檔案才會監聽 4186。其他程式匯入 server 時可以自行指定連接埠。
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  server.listen(4186, "127.0.0.1", () => console.log("http://127.0.0.1:4186/share-image-tool/"));
}
