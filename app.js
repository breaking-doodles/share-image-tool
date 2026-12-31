/** 分享圖工具的畫面操作。版面在 share-image.js（來源是 doodle-brand，不要在這裡改）。 */
const { SITES, draw } = window.ShareImage;
const $ = (id) => document.getElementById(id);
const canvas = $("canvas");
const nameInput = $("name");
const descriptionInput = $("description");
const download = $("download");
// 每次重畫都換一個編號。等圖片載入後，用編號判斷輸入內容是否又變了。
let turn = 0;
// 乖乖彩蛋：蓋住 share-image.js 右上角星芒（1002, 65, 寬 110），不碰到白底、吉祥物和邊界。
const SNACK = { trigger: "乖乖", src: "assets/mascots/snack-bag.svg", x: 992, y: 43, width: 130 };
// 只在觸發彩蛋時才載入並快取；失敗時清掉快取並回傳 null，讓原圖照常顯示。
let snackImage = null;

function loadSnack() {
  if (!snackImage) {
    snackImage = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => {
        snackImage = null;
        resolve(null);
      };
      img.src = SNACK.src;
    });
  }
  return snackImage;
}

// 重畫期間先停用下載，避免用新檔名下載到上一張圖。
async function render() {
  const mine = ++turn;
  download.disabled = true;
  const name = nameInput.value.trim();
  const description = descriptionInput.value.trim();
  try {
    // 每次畫在新的畫布，打字很快時舊的結果不會蓋掉新的。
    const next = document.createElement("canvas");
    const fit = await draw(next, { name, description, assets: "assets/", isCurrent: () => mine === turn });
    // draw 發現有更新的請求會回傳 null。這裡再核對一次，連提示文字也只用最新結果。
    if (!fit || mine !== turn) return;
    if (name === SNACK.trigger) {
      const snack = await loadSnack();
      // 等彩蛋圖載入期間可能又打字了，核對 turn 避免舊結果蓋掉新結果。
      if (mine !== turn) return;
      if (snack && snack.naturalWidth && snack.naturalHeight) {
        const height = (SNACK.width * snack.naturalHeight) / snack.naturalWidth;
        next.getContext("2d").drawImage(snack, SNACK.x, SNACK.y, SNACK.width, height);
      }
    }
    canvas.getContext("2d").drawImage(next, 0, 0);
    canvas.setAttribute("aria-label", `分享圖預覽：${name}，${description}`);
    showNote(nameInput, "name-note", !name ? "請輸入網站名稱。" : fit.nameFits ? "" : "名稱太長，請縮短後再下載。");
    showNote(descriptionInput, "description-note", fit.descriptionFits ? "" : "說明太長，請縮短後再下載。");
    download.disabled = !name || !fit.nameFits || !fit.descriptionFits;
    $("error").textContent = "";
  } catch {
    if (mine === turn) $("error").textContent = "圖案載入失敗，請重新整理再試。";
  }
}

// 空字串代表欄位通過檢查，要一起清掉提示和螢幕閱讀器用的錯誤標記。
function showNote(input, id, text) {
  $(id).textContent = text;
  input.toggleAttribute("aria-invalid", Boolean(text));
  if (text) input.setAttribute("aria-invalid", "true");
}

function fill(site) {
  nameInput.value = site.name;
  descriptionInput.value = site.description;
  // 直接指定欄位的值不會觸發 input 事件，所以帶入範例後要自己重畫。
  render();
}

for (const site of Object.values(SITES)) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = site.name;
  button.addEventListener("click", () => fill(site));
  $("presets").append(button);
}

nameInput.addEventListener("input", render);
descriptionInput.addEventListener("input", render);
$("share-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (download.disabled) return;
  const filename = `亂入中-${nameInput.value.trim().replace(/[\\/:*?"<>|]/g, "-")}.png`;
  canvas.toBlob((blob) => {
    if (!blob) {
      $("error").textContent = "圖片產生失敗，請重新整理再試。";
      return;
    }
    $("error").textContent = "";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    // 先讓瀏覽器開始下載，再釋放這張圖的暫時網址。
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }, "image/png");
});

fill(SITES.doodle);
