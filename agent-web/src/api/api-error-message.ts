
import { ApiError } from "./http-client";

// 把技术错误转换为用户能理解的提示
export function getApiErrorMessage(error: unknown): string {
    if (error instanceof ApiError) {
        switch (error.status) {
            case 400:
                return error.message;

            case 401:
                return "身份认证失败，请检查账号密码或重新登录";

            case 403:
                return "当前用户没有操作权限";

            case 404:
                return "资源不存在或当前用户无法访问";

            case 409:
                return "当前资源状态不允许执行此操作";

            case 429:
                return "请求过于频繁，请稍后再试";

            case 503:
                return "服务暂时不可用，请稍后再试";

            default:
                return `请求失败（HTTP ${error.status}）`;
        }
    }

    if (
        error instanceof DOMException &&
        error.name === "AbortError"
    ) {
        return "请求已取消";
    }

    return "网络请求失败，请检查网络连接或跨域配置";
}
