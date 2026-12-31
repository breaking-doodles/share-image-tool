# 亂入中分享圖工具

輸入網站名稱和說明，下載同風格的連結預覽圖（貼網址到 LINE、Facebook、Discord 時出現的那張圖）。

網址：https://breaking-doodles.github.io/share-image-tool/

## 怎麼用

1. 輸入工作人員密碼。密碼和[入口網站](https://breaking-doodles.github.io/doodle-portal/)相同，在入口網站登入過就不用再輸入。
2. 按「塗鴉牆」、「儀表板」或「入口網站」帶入現有文字，或自己打字。
3. 按「下載 PNG」。字太長時會提醒，縮短後才能下載。

版面、圖案和顏色固定，只能換文字。

## 功能

| 功能 | 說明 |
| --- | --- |
| 快速帶入 | 一鍵帶入「塗鴉牆」、「儀表板」或「入口網站」的名稱與說明。 |
| 即時預覽與檢查 | 輸入文字時即時更新 1200 × 630 預覽圖，字太長會提醒並停用下載。 |
| 下載 PNG | 將目前預覽圖匯出成 1200 × 630 PNG 檔案。 |
| 乖乖彩蛋 | 網站名稱輸入「乖乖」（前後空白會自動去掉）時，分享圖右上角的星芒會換成綠色零食包。 |

## 密碼

這裡不存密碼設定，直接讀入口網站的 `gate-config.js`。換密碼只要在 `doodle-portal` 換，這裡會一起換。

這是公開的靜態網站，密碼只能擋住路人，不要放需要保密的東西。

## 修改

- 版面 `share-image.js` 的來源是 `doodle-brand/tools/share-image/share-image.js`。只改那裡，GitHub 每天 09:27 會自動同步並上線；急的話到 Actions 手動執行「部署到 GitHub Pages」。
- 推送時會檢查素材，和 `doodle-brand` 不一致就不部署。登入頁、404 範本有變時不會自動套用，每日同步會失敗提醒，要手動改。
- 版面改了之後，這個工具自己的預覽圖 `assets/share.png` 不會自動重做，要用工具重新下載一張換上。
- 登入頁與 404 頁沿用 `doodle-brand` 範本。
- 本機預覽：`npm start`，需要同一層有 `doodle-portal/`。
- 檢查：`npm test`。推送 `main` 會自動部署到 GitHub Pages。

字體採 OFL 1.1 授權，授權檔在 `fonts/`。
