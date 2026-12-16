
import { create } from "zustand";

type AuthState = {
    accessToken: string | null;
    authSessionId: string | null;

    setAccessToken: (token: string) => void;
    clearAuth: () => void;
};

export const useAuthStore = create<AuthState>()((set) => ({
    accessToken: null,
    authSessionId: null, // 用于标识当前登录会话的唯一 ID, 仅用于区分前端登录周期，不是后端 Session ID，也不是 JWT。

    setAccessToken: (token) => {
        set({
            accessToken: token,
            authSessionId: crypto.randomUUID(),
        });
    },

    clearAuth: () => {
        set({
            accessToken: null,
            authSessionId: null,
        });
    },
}));
