import fs, { FSWatcher } from "node:fs";

export class FileWatcher {
  private watcher: FSWatcher | null = null;

  watch(filePath: string, onChange: () => void): void {
    this.stop();
    let timeout: NodeJS.Timeout | null = null;

    this.watcher = fs.watch(filePath, () => {
      if (timeout) {
        clearTimeout(timeout);
      }
      timeout = setTimeout(() => onChange(), 150);
    });
  }

  stop(): void {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
  }
}
