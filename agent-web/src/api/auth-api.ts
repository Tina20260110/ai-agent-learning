import { apiRequest } from "./http-client";

export type LoginCredentials = {
    email: string;
    password: string;
};

export type LoginResponse = {
    accessToken: string;
    tokenType: "Bearer";
    expiresIn: number;
};

export function login(credentials: LoginCredentials) {
    return apiRequest<LoginResponse>("/auth/login", {
        method: "POST",
        json: credentials,
    });
}

export function getCurrentUser(token: string) {
    return apiRequest<unknown>("/auth/me", {
        token,
    });
}