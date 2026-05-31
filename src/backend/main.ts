import path from "node:path";
import { app, BrowserWindow, ipcMain } from "electron";
import { AppContainer } from "./application/AppContainer";
import { registerIpcHandlers } from "./ipc/registerIpc";

let mainWindow: BrowserWindow | null = null;
let appContainer: AppContainer | null = null;
let cleanupIpc: (() => void) | null = null;

const createMainWindow = (): BrowserWindow => {
  const preloadPath = path.join(__dirname, "preload.js");
  const window = new BrowserWindow({
    width: 1500,
    height: 980,
    minWidth: 1200,
    minHeight: 760,
    backgroundColor: "#08111f",
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    void window.loadURL(devServerUrl);
  } else {
    const indexPath = path.resolve(__dirname, "../frontend/index.html");
    void window.loadFile(indexPath);
  }

  return window;
};

const boot = async (): Promise<void> => {
  await app.whenReady();

  if (!ipcMain) {
    throw new Error("ipcMain is unavailable");
  }

  appContainer = new AppContainer(app.getPath("userData"));
  mainWindow = createMainWindow();
  cleanupIpc = registerIpcHandlers(mainWindow, appContainer);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createMainWindow();
      if (appContainer) {
        cleanupIpc?.();
        cleanupIpc = registerIpcHandlers(mainWindow, appContainer);
      }
    }
  });
};

void boot().catch((error) => {
  console.error("Fatal Electron boot error:", error);
  app.exit(1);
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  cleanupIpc?.();
  cleanupIpc = null;
  appContainer?.shutdown();
  appContainer = null;
});
