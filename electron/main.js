/**
 * Electron 主程式
 * 負責啟動應用程式視窗和後端伺服器
 */

const { app, BrowserWindow, Menu, dialog, shell } = require('electron')
const path = require('path')
const { spawn, fork } = require('child_process')
const fs = require('fs')

// 保持對視窗的引用，避免被垃圾回收
let mainWindow = null
let serverProcess = null

// 判斷是否為開發模式
const isDev = !app.isPackaged

// 取得資源路徑
function getResourcePath(...segments) {
  if (isDev) {
    return path.join(__dirname, '..', ...segments)
  }
  return path.join(process.resourcesPath, ...segments)
}

// 取得使用者資料路徑（用於存放資料庫）
function getUserDataPath(...segments) {
  return path.join(app.getPath('userData'), ...segments)
}

// 確保資料目錄存在
function ensureDataDirectory() {
  const dataDir = getUserDataPath('data')
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }
  return dataDir
}

// 啟動後端伺服器
function startServer() {
  return new Promise((resolve, reject) => {
    const serverPath = getResourcePath('server', 'src', 'index.js')
    const dataDir = ensureDataDirectory()

    console.log('啟動伺服器...', serverPath)
    console.log('資料目錄:', dataDir)

    // 設定環境變數
    const env = {
      ...process.env,
      NODE_ENV: 'production',
      DB_PATH: path.join(dataDir, 'dialysis.db'),
      PORT: '3000'
    }

    // 使用 fork 啟動伺服器
    serverProcess = fork(serverPath, [], {
      env,
      cwd: getResourcePath('server'),
      stdio: ['pipe', 'pipe', 'pipe', 'ipc']
    })

    serverProcess.stdout.on('data', (data) => {
      console.log(`[Server] ${data}`)
    })

    serverProcess.stderr.on('data', (data) => {
      console.error(`[Server Error] ${data}`)
    })

    serverProcess.on('error', (err) => {
      console.error('伺服器啟動失敗:', err)
      reject(err)
    })

    // 等待伺服器啟動
    setTimeout(() => {
      resolve()
    }, 2000)
  })
}

// 停止後端伺服器
function stopServer() {
  if (serverProcess) {
    console.log('停止伺服器...')
    serverProcess.kill()
    serverProcess = null
  }
}

// 建立主視窗
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    title: '透析排程管理系統',
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    },
    show: false // 先隱藏，載入完成後再顯示
  })

  // 載入應用程式
  if (isDev) {
    // 開發模式：載入 Vite 開發伺服器
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    // 生產模式：載入本地伺服器
    mainWindow.loadURL('http://localhost:3000')
  }

  // 視窗準備好後顯示
  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
  })

  // 視窗關閉時清理
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // 設定選單
  const menuTemplate = [
    {
      label: '檔案',
      submenu: [
        {
          label: '重新整理',
          accelerator: 'CmdOrCtrl+R',
          click: () => mainWindow.reload()
        },
        { type: 'separator' },
        {
          label: '開啟資料目錄',
          click: () => shell.openPath(getUserDataPath())
        },
        { type: 'separator' },
        {
          label: '結束',
          accelerator: 'CmdOrCtrl+Q',
          click: () => app.quit()
        }
      ]
    },
    {
      label: '檢視',
      submenu: [
        {
          label: '放大',
          accelerator: 'CmdOrCtrl+Plus',
          click: () => {
            const zoomLevel = mainWindow.webContents.getZoomLevel()
            mainWindow.webContents.setZoomLevel(zoomLevel + 0.5)
          }
        },
        {
          label: '縮小',
          accelerator: 'CmdOrCtrl+-',
          click: () => {
            const zoomLevel = mainWindow.webContents.getZoomLevel()
            mainWindow.webContents.setZoomLevel(zoomLevel - 0.5)
          }
        },
        {
          label: '重設縮放',
          accelerator: 'CmdOrCtrl+0',
          click: () => mainWindow.webContents.setZoomLevel(0)
        },
        { type: 'separator' },
        {
          label: '全螢幕',
          accelerator: 'F11',
          click: () => mainWindow.setFullScreen(!mainWindow.isFullScreen())
        }
      ]
    },
    {
      label: '說明',
      submenu: [
        {
          label: '關於',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: '關於',
              message: '透析排程管理系統',
              detail: `版本: 1.0.0\n\n單機版透析排程管理系統`
            })
          }
        }
      ]
    }
  ]

  const menu = Menu.buildFromTemplate(menuTemplate)
  Menu.setApplicationMenu(menu)
}

// 應用程式準備就緒
app.whenReady().then(async () => {
  try {
    // 啟動伺服器
    await startServer()

    // 建立視窗
    createWindow()
  } catch (error) {
    console.error('應用程式啟動失敗:', error)
    dialog.showErrorBox('啟動失敗', `無法啟動應用程式: ${error.message}`)
    app.quit()
  }
})

// 所有視窗關閉時
app.on('window-all-closed', () => {
  stopServer()
  app.quit()
})

// macOS 點擊 dock 圖示時
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

// 應用程式退出前
app.on('before-quit', () => {
  stopServer()
})

// 處理未捕獲的錯誤
process.on('uncaughtException', (error) => {
  console.error('未捕獲的錯誤:', error)
  dialog.showErrorBox('錯誤', error.message)
})
