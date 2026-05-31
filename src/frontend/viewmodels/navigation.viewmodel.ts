import type { NavigateFunction } from "react-router-dom";
import { create } from "zustand";

export type NavigationPage = "dashboard" | "agents" | "missions" | "projectData" | "settings";

const PAGE_TO_ROUTE: Record<NavigationPage, string> = {
  dashboard: "/",
  agents: "/agents",
  missions: "/missions",
  projectData: "/project-data",
  settings: "/settings"
};

const ROUTE_TO_PAGE: Record<string, NavigationPage> = {
  "/": "dashboard",
  "/agents": "agents",
  "/missions": "missions",
  "/projects": "projectData",
  "/project-data": "projectData",
  "/settings": "settings"
};

interface NavigationViewModel {
  currentPage: NavigationPage;
  syncWithRoute: (path: string) => void;
  navigateToPage: (page: NavigationPage, navigate: NavigateFunction) => void;
}

export const useNavigationViewModel = create<NavigationViewModel>((set) => ({
  currentPage: "dashboard",
  syncWithRoute: (path: string) => {
    const nextPage = ROUTE_TO_PAGE[path] ?? "dashboard";
    set({ currentPage: nextPage });
  },
  navigateToPage: (page: NavigationPage, navigate: NavigateFunction) => {
    set({ currentPage: page });
    navigate(PAGE_TO_ROUTE[page]);
  }
}));
