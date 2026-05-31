import { BrowserWindow, dialog } from "electron";
import fs from "fs/promises";
import path from "path";

export interface OpenFileResult {
  canceled: boolean;
  filePath?: string;
  content?: string;
  encoding?: "utf8" | "base64";
}

export interface SaveFileResult {
  canceled: boolean;
  filePath?: string;
}

export class NativeFileSystemService {
  private activeWindow: BrowserWindow | null = null;

  setActiveWindow(window: BrowserWindow | null): void {
    this.activeWindow = window;
  }

  async openFileDialog(filters?: { name: string; extensions: string[] }[]): Promise<OpenFileResult> {
    if (!this.activeWindow) return { canceled: true };
    const result = await dialog.showOpenDialog(this.activeWindow, {
      title: "Ouvrir un fichier",
      filters: filters ?? [
        { name: "Text & Markdown", extensions: ["md", "txt", "json", "ts", "tsx", "js", "jsx", "html", "css", "yaml", "yml", "csv"] },
        { name: "Tous les fichiers", extensions: ["*"] }
      ],
      properties: ["openFile"]
    });
    if (result.canceled || !result.filePaths[0]) return { canceled: true };
    return this.readFile(result.filePaths[0]);
  }

  async saveFileDialog(defaultName?: string, defaultPath?: string): Promise<SaveFileResult> {
    if (!this.activeWindow) return { canceled: true };
    const result = await dialog.showSaveDialog(this.activeWindow, {
      title: "Enregistrer sous",
      defaultPath: defaultPath ?? defaultName,
      filters: [
        { name: "Text & Markdown", extensions: ["md", "txt", "json", "ts", "tsx", "js", "jsx", "html", "css", "yaml", "yml", "csv"] },
        { name: "Tous les fichiers", extensions: ["*"] }
      ]
    });
    if (result.canceled || !result.filePath) return { canceled: true };
    return { canceled: false, filePath: result.filePath };
  }

  async selectFolderDialog(title?: string): Promise<SaveFileResult> {
    if (!this.activeWindow) return { canceled: true };
    const result = await dialog.showOpenDialog(this.activeWindow, {
      title: title ?? "Sélectionner un dossier",
      properties: ["openDirectory", "createDirectory"]
    });
    if (result.canceled || !result.filePaths[0]) return { canceled: true };
    return { canceled: false, filePath: result.filePaths[0] };
  }

  async readFile(filePath: string): Promise<OpenFileResult> {
    try {
      const buffer = await fs.readFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      if (ext === ".pdf") {
        return {
          canceled: false,
          filePath,
          content: buffer.toString("base64"),
          encoding: "base64"
        };
      }
      const detected = buffer.toString("utf-8");
      if (detected.charCodeAt(0) === 0xFEFF || /^[\x00-\x7f]*$/.test(detected)) {
        return {
          canceled: false,
          filePath,
          content: detected.replace(/^\uFEFF/, ""),
          encoding: "utf8"
        };
      }
      return {
        canceled: false,
        filePath,
        content: detected,
        encoding: "utf8"
      };
    } catch (error) {
      throw new Error(`Erreur de lecture: ${error instanceof Error ? error.message : "inconnue"}`);
    }
  }

  async writeFile(filePath: string, content: string, encoding: "utf8" | "base64" = "utf8"): Promise<void> {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    if (encoding === "base64") {
      await fs.writeFile(filePath, Buffer.from(content, "base64"));
    } else {
      await fs.writeFile(filePath, content, "utf-8");
    }
  }

  async stat(filePath: string): Promise<{ size: number; modifiedAt: string }> {
    const stat = await fs.stat(filePath);
    return { size: stat.size, modifiedAt: stat.mtime.toISOString() };
  }
}

export const nativeFileSystemService = new NativeFileSystemService();