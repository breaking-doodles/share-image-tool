/** 分享圖工具的畫面操作。版面在 share-image.js（來源是 doodle-brand，不要在這裡改）。 */
const { SITES, draw } = window.ShareImage;
const $ = (id) => document.getElementById(id);
const canvas = $("canvas");
const nameInput = $("name");
const descriptionInput = $("description");
const download = $("download");
let turn = 0;

async function render() {
  const mine = ++turn;
  download.disabled = true;
  const name = nameInput.value.trim();
  const description = descriptionInput.value.trim();
  try {
    // 每次畫在新的畫布，打字很快時舊的結果不會蓋掉新的。
    const next = document.createElement("canvas");
    const fit = await draw(next, { name, description, assets: "assets/", isCurrent: () => mine === turn });
    if (!fit || mine !== turn) return;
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

function showNote(input, id, text) {
  $(id).textContent = text;
  input.toggleAttribute("aria-invalid", Boolean(text));
  if (text) input.setAttribute("aria-invalid", "true");
}

function fill(site) {
  nameInput.value = site.name;
  descriptionInput.value = site.description;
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
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }, "image/png");
});

fill(SITES.doodle);
