# dialysis-app-vue

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```

### 打包為離線可執行檔（Electron）

專案已在打包流程中串接後端相依套件的安裝與原生模組重建（透過 `scripts/server-rebuild.js` 自動帶入 Electron 鏡像，Windows 也適用）。準備好程式碼後，直接執行：

```sh
npm run dist
```

指令會先處理 `server` 端相依性並以 Electron 建立安裝檔，可用於無網路環境部署。

> 如 `npm run dist` / `npm run server:rebuild` 在下載 Electron headers 時出現 HTTP 403，代表無法連線到官方 GitHub 儲存空間。專案已預設使用中國大陸可及的鏡像站（`.npmrc` 中的 `electron_mirror`，或於執行時透過環境變數 `ELECTRON_MIRROR` 覆寫），若仍受公司代理或防火牆限制，可事先手動下載對應版本的 Electron headers 至 `~/.cache/electron/` 或使用可外網的環境重新執行打包。

### Lint with [ESLint](https://eslint.org/)

```sh
npm run lint
```
