import type { PersistedAgentSnapshotV1 } from "./agent-snapshot";

import { serializeSnapshot } from "./agent-snapshot";

export interface StoragePort {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
}
export const AGENT_SNAPSHOT_KEY = "agent-workbench:snapshot:v1";


export type SaveResult =
    | { ok: true }
    | { ok: false; error: "save_failed" };

export type LoadResult =
    | { ok: true; raw: string | null }
    | { ok: false; error: "read_failed" };

export function saveAgentSnapshot(
    storage: StoragePort,
    snapshot: PersistedAgentSnapshotV1
): SaveResult {
    try {
        storage.setItem(AGENT_SNAPSHOT_KEY,serializeSnapshot(snapshot));
        return { ok: true };
    } catch {
        return { ok: false, error: "save_failed" };
    }
}

export function loadAgentSnapshotText(
    storage: StoragePort
): LoadResult {
    try {
        const result = storage.getItem(AGENT_SNAPSHOT_KEY);
        return {ok: true, raw: result}
    } catch {
        return {ok: false, error: "read_failed" };
    }
}



