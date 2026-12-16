import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";

type AuthenticatedRequest = Request & {
    user?: {
        id: string;
    };
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(
        private readonly jwtService: JwtService,
    ) { }

    // 身份认证 authorization
    async canActivate(
        context: ExecutionContext,
    ): Promise<boolean> {
        const request = context
            .switchToHttp()
            .getRequest<AuthenticatedRequest>();

        const authorization = request.headers.authorization;

        if (!authorization?.startsWith("Bearer ")) {
            throw new UnauthorizedException("缺少访问令牌");
        }

        const token = authorization.slice(7);

        if (!token) {
            throw new UnauthorizedException("缺少访问令牌");
        }

        try {
            const payload = await this.jwtService.verifyAsync<{
                sub?: unknown;
            }>(token, {
                algorithms: ["HS256"],
                issuer: "agent-workbench-api",
            });

            if (typeof payload.sub !== "string" || !payload.sub) {
                throw new UnauthorizedException("无效的用户身份");
            }

            request.user = {
                id: payload.sub,
            };

            return true;
        } catch {
            throw new UnauthorizedException("无效或过期的访问令牌");
        }
    }
}