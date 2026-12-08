/*
  scripts/backend.js
  What this file is: where the admin panel reads and saves.
  What it does: two interchangeable backends with the same three calls
  (load, saveShared, exportAll):
    - live: the Free Agent API (Cliff's real taps, John's real settings)
    - demo: a fake scenario held in memory; nothing is ever saved
  Why one shape for both: every section works the same in demo and live.
*/

import { emptyShared } from "../../cliff-app/scripts/shared.js";
import { withDefaults } from "../../cliff-app/scripts/state-defaults.js";

const API = "/api/free-agent";

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    credentials: "same-origin",
    headers: options.body ? { "content-type": "application/json" } : {},
    ...options,
  });
  if (!response.ok) {
    const error = new Error(`${path} answered ${response.status}`);
    error.status = response.status;
    // The server says why sign-in failed (no keys or emails in it)
    error.reason = (await response.json().catch(() => ({}))).reason;
    throw error;
  }
  return response.json();
}

export function liveBackend() {
  return {
    isDemo: false,
    async load() {
      const { role } = await api("/me");
      if (role !== "admin") {
        const error = new Error("Not an admin");
        error.status = 403;
        throw error;
      }
      const [{ state, updatedAt }, { shared }] = await Promise.all([api("/state"), api("/shared")]);
      return {
        state: state ? withDefaults(state) : null,
        stateUpdatedAt: updatedAt,
        shared: { ...emptyShared(), ...(shared ?? {}) },
      };
    },
    async saveShared(shared) {
      await api("/shared", { method: "PUT", body: JSON.stringify({ shared }) });
    },
    async exportAll() {
      return api("/export");
    },
  };
}

export function demoBackend(scenario) {
  const state = withDefaults(structuredClone(scenario.state));
  let shared = { ...emptyShared(), ...structuredClone(scenario.shared ?? {}) };
  return {
    isDemo: true,
    async load() {
      return { state, stateUpdatedAt: `${scenario.now}:00`, shared };
    },
    async saveShared(next) {
      // Demo: keep it in memory only, so the panel behaves like the real one
      shared = next;
    },
    async exportAll() {
      return { exportedAt: new Date().toISOString(), demo: true, current: { state }, shared };
    },
  };
}
