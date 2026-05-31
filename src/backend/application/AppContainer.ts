import path from "node:path";
import { app } from "electron";
import { DatabaseService } from "../infrastructure/services/DatabaseService";
import { FileSystemService } from "../infrastructure/services/FileSystemService";
import { FileWatcher } from "../infrastructure/services/FileWatcher";
import { ConfigService } from "../services/ConfigService";
import { ProjectDataService } from "../services/ProjectDataService";

export class AppContainer {
  readonly fileSystemService: FileSystemService;
  readonly fileWatcher: FileWatcher;
  readonly databaseService: DatabaseService;
  readonly configService: ConfigService;
  readonly projectDataService: ProjectDataService;

  constructor(userDataDir: string) {
    this.fileSystemService = new FileSystemService(process.cwd());
    this.fileWatcher = new FileWatcher();
    this.databaseService = new DatabaseService(userDataDir);
    const configPath = app.isPackaged
      ? path.join(userDataDir, "config", "agents.json")
      : path.join(process.cwd(), "src", "config", "agents.json");
    const seedConfigPath = app.isPackaged
      ? path.join(process.resourcesPath, "config", "agents.json")
      : configPath;
    this.configService = new ConfigService(
      configPath,
      seedConfigPath,
      this.fileWatcher
    );
    this.projectDataService = new ProjectDataService(userDataDir);

    this.configService.initialize();
  }

  shutdown(): void {
    this.fileWatcher.stop();
    this.databaseService.close();
  }
}
