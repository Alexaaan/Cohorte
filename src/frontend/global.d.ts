import { ControlTowerAPI } from "../shared/types";

declare global {
  interface Window {
    controlTower: ControlTowerAPI;
  }
}

export {};
