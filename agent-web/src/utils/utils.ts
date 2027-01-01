import { useAuthStore } from "../store/useAuthStore";

export function isCurrentAuthSession(
    expectedAuthSessionId: string,
): boolean {
    return expectedAuthSessionId === useAuthStore.getState().authSessionId;
}