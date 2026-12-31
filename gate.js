/**
 * 密碼畫面：和入口網站用同一組密碼，同一台裝置記住 30 天。
 * 密碼設定直接讀線上入口網站的 gate-config.js（兩站都在 breaking-doodles.github.io），
 * 所以在入口網站換密碼後這裡會一起換；在入口網站登入過，這裡也不用再登入。
 */
import { checkPassword, isRemembered, remember, forget } from "./gate-core.js";

let config;
const root = document.documentElement;
const gateEl = document.getElementById("gate");

function unlock() {
  root.classList.remove("gate-locked");
  gateEl?.remove();
  document.getElementById("brand-defs-gate")?.remove();
  addLockButton();
}

/** 頁尾加一個「鎖定這台裝置」按鈕，借別人用電腦後可以馬上鎖回去。 */
function addLockButton() {
  const footer = document.querySelector(".portal-footer .footer-inner") || document.querySelector(".portal-footer");
  if (!footer || document.getElementById("gate-lock")) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "gate-lock";
  btn.className = "gate-lock-btn";
  btn.textContent = "鎖定這台裝置";
  btn.addEventListener("click", () => {
    forget();
    location.reload();
  });
  footer.append(btn);
}

function showGate() {
  const form = document.getElementById("gate-form");
  const input = document.getElementById("gate-password");
  const toggle = document.getElementById("gate-toggle");
  const error = document.getElementById("gate-error");
  const submit = document.getElementById("gate-submit");
  const label = submit.textContent;
  input.focus();

  toggle.addEventListener("click", () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    toggle.setAttribute("aria-pressed", String(show));
    toggle.setAttribute("aria-label", show ? "隱藏密碼" : "顯示密碼");
    input.focus();
  });

  input.addEventListener("input", () => {
    error.textContent = "";
    input.removeAttribute("aria-invalid");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!input.value) {
      error.textContent = "請先輸入密碼。";
      input.focus();
      return;
    }
    submit.disabled = true;
    submit.textContent = "確認中…";
    let matched;
    try {
      matched = await checkPassword(input.value, config);
    } catch {
      // 瀏覽器只在 https 或 localhost 開放加密功能，用區網網址開啟時會走到這裡。
      submit.disabled = false;
      submit.textContent = label;
      error.textContent = "這個網址不能確認密碼，請改用 https 的網址開啟。";
      return;
    }
    if (matched) {
      remember(config, matched);
      unlock();
      return;
    }
    submit.disabled = false;
    submit.textContent = label;
    error.textContent = "密碼不對，請再試一次。";
    input.setAttribute("aria-invalid", "true");
    input.select();
  });
}

try {
  ({ gate: config } = await import("/doodle-portal/gate-config.js"));
  if (isRemembered(config)) unlock();
  else showGate();
} catch {
  // 讀不到密碼設定就保持鎖定。
  document.getElementById("gate-submit").disabled = true;
  document.getElementById("gate-error").textContent = "讀不到入口網站的密碼設定，請重新整理再試。";
}
