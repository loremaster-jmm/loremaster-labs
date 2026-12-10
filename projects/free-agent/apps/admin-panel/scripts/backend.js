/*
  scripts/backend.js
  What this file is: where the admin panel reads and saves.
  What it does: two interchangeable backends with the same calls (load,
  saveShared, exportAll, feedbackLog, summarizeNote, and the backup tools:
  listBackups, backupNow, readBackup, restore, reset):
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
    /** Server's record of each note: email status and summary (long notes). */
    async feedbackLog() {
      return (await api("/feedback-log")).notes;
    },
    /** Make or remake one long note's summary. */
    async summarizeNote(note) {
      return api("/feedback-summary", { method: "POST", body: JSON.stringify({ note }) });
    },
    async listBackups() {
      return (await api("/backups")).backups;
    },
    async backupNow() {
      return (await api("/backups", { method: "POST" })).backup;
    },
    async readBackup(id) {
      return api(`/backups/${id}`);
    },
    /** body: { id } for a saved backup, or { backup } for a file */
    async restore(body) {
      return api("/restore", { method: "POST", body: JSON.stringify(body) });
    },
    async reset({ taps, settings }) {
      return api("/reset", {
        method: "POST",
        body: JSON.stringify({ confirm: "RESET", taps, settings }),
      });
    },
  };
}

const DEMO_SUMMARY = `**Gist**
- DEMO summary: not made by the AI service, nothing was sent.

**Requests and ideas**
- Sort the map list nearest first.`;

export function demoBackend(scenario) {
  const state = withDefaults(structuredClone(scenario.state));
  let shared = { ...emptyShared(), ...structuredClone(scenario.shared ?? {}) };
  // Fake backup list so the Tools section can be tried out. Nothing is real.
  const backups = [
    { id: 2, createdAt: `${scenario.now.slice(0, 10)}T10:00:00Z`, reason: "weekly", bytes: 5120 },
    { id: 1, createdAt: "2027-01-01T10:00:00Z", reason: "manual", bytes: 3072 },
  ];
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
    // Demo: long notes get a canned summary so the Feedback section can be tried out.
    async feedbackLog() {
      return (state.feedback ?? []).map((note) => ({
        at: note.at,
        text: note.text,
        emailedAt: note.at,
        summary: (note.text ?? "").length > 1000 ? DEMO_SUMMARY : null,
        summaryModel: (note.text ?? "").length > 1000 ? "demo" : null,
      }));
    },
    async summarizeNote() {
      return { summary: DEMO_SUMMARY, model: "demo" };
    },
    async listBackups() {
      return backups;
    },
    async backupNow() {
      const made = {
        id: backups.length + 1,
        createdAt: new Date().toISOString(),
        reason: "manual",
        bytes: 4096,
      };
      backups.unshift(made);
      return made;
    },
    async readBackup(id) {
      return { id, demo: true, state, shared };
    },
    async restore() {
      return { demo: true };
    },
    async reset() {
      return { demo: true };
    },
  };
}
