import { defineStore } from "pinia";
import { authApi } from "../services/api.js";

export const useAuthStore = defineStore("auth", {
  state: () => ({ user: null, initialized: false, busy: false }),
  getters: {
    isAuthenticated: (state) => Boolean(state.user),
    displayName: (state) => state.user?.firstName || state.user?.username || "Usuário",
  },
  actions: {
    async loadUser() {
      if (this.initialized) return this.user;
      try {
        const result = await authApi.me();
        this.user = result.user;
      } catch {
        this.user = null;
      } finally {
        this.initialized = true;
      }
      return this.user;
    },
    async login(username, password) {
      this.busy = true;
      try {
        const result = await authApi.login(username, password);
        this.user = result.user;
        this.initialized = true;
        return this.user;
      } finally {
        this.busy = false;
      }
    },
    async logout() {
      try { await authApi.logout(); }
      finally { this.user = null; this.initialized = true; }
    },
  },
});
