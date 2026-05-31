import fs from "node:fs";
import path from "node:path";

export class FileSystemService {
  constructor(private readonly baseDir: string) {}

  resolvePath(relativePath: string): string {
    return path.resolve(this.baseDir, relativePath);
  }

  ensureDirectory(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  readJson<T>(relativePath: string): T {
    const absolutePath = this.resolvePath(relativePath);
    const raw = fs.readFileSync(absolutePath, "utf-8");
    return JSON.parse(raw) as T;
  }

  writeJson<T>(relativePath: string, payload: T): void {
    const absolutePath = this.resolvePath(relativePath);
    this.ensureDirectory(path.dirname(absolutePath));
    fs.writeFileSync(absolutePath, JSON.stringify(payload, null, 2), "utf-8");
  }

  readText(relativePath: string): string {
    const absolutePath = this.resolvePath(relativePath);
    return fs.readFileSync(absolutePath, "utf-8");
  }

  appendLine(relativePath: string, line: string): void {
    const absolutePath = this.resolvePath(relativePath);
    this.ensureDirectory(path.dirname(absolutePath));
    fs.appendFileSync(absolutePath, `${line}\n`, "utf-8");
  }

  exists(relativePath: string): boolean {
    return fs.existsSync(this.resolvePath(relativePath));
  }
}
