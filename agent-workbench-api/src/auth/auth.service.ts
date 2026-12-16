import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { JwtService } from "@nestjs/jwt";
import { LoginDto } from "./dto/login.dto.js";
import { compare } from "bcrypt";


@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly jwtService: JwtService,
    ) { }

    async login(dto: LoginDto) {
        const user = await this.prisma.user.findUnique({
            where: {
                email: dto.email,
            },
        });
        if (!user) {
            throw new UnauthorizedException("邮箱或密码错误");
        }

        const isPasswordValid = await compare(dto.password, user.passwordHash);
        if (!isPasswordValid) {
            throw new UnauthorizedException("邮箱或密码错误");
        }

        const accessToken = await this.jwtService.signAsync({
            sub: user.id,
        });

        return {
            accessToken,
            tokenType: "Bearer",
            expiresIn: 900,
        };
    }
}