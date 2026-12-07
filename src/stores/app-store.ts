import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AppStoreState {
  activeWorkspaceId: string | null;
  setActiveWorkspaceId: (id: string | null) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  commandSearchOpen: boolean;
  setCommandSearchOpen: (open: boolean) => void;
  activeTaskId: string | null;
  setActiveTaskId: (taskId: string | null) => void;
}

export const useAppStore = create<AppStoreState>()(
  persist(
    (set) => ({
      activeWorkspaceId: null,
      setActiveWorkspaceId: (id) => set({ activeWorkspaceId: id }),
      sidebarCollapsed: false,
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      mobileNavOpen: false,
      setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
      commandSearchOpen: false,
      setCommandSearchOpen: (open) => set({ commandSearchOpen: open }),
      activeTaskId: null,
      setActiveTaskId: (taskId) => set({ activeTaskId: taskId }),
    }),
    {
      name: "projectflow-ui-state",
      partialize: (state) => ({
        activeWorkspaceId: state.activeWorkspaceId,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
