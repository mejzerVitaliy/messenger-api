import { Injectable } from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { TokenType } from '@prisma/client';

export interface TokenPayload {
  sub: string;
  email: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async generateTokens(payload: TokenPayload): Promise<Tokens> {
    const accessOptions: JwtSignOptions = {
      secret: this.config.getOrThrow('JWT_SECRET'),
      expiresIn: this.config.getOrThrow('JWT_ACCESS_EXPIRATION'),
    };

    const refreshOptions: JwtSignOptions = {
      secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
      expiresIn: this.config.getOrThrow('JWT_REFRESH_EXPIRATION'),
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync({ ...payload }, accessOptions),
      this.jwt.signAsync({ ...payload }, refreshOptions),
    ]);

    await this.saveRefreshToken(payload.sub, refreshToken);

    return { accessToken, refreshToken };
  }

  async validateRefreshToken(token: string): Promise<TokenPayload | null> {
    try {
      return await this.jwt.verifyAsync<TokenPayload>(token, {
        secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
      });
    } catch {
      return null;
    }
  }

  async deleteRefreshTokensByUserId(userId: string): Promise<void> {
    await this.prisma.token.deleteMany({
      where: { userId, type: TokenType.REFRESH },
    });
  }

  private async saveRefreshToken(userId: string, value: string): Promise<void> {
    await this.prisma.token.deleteMany({
      where: { userId, type: TokenType.REFRESH },
    });

    await this.prisma.token.create({
      data: { userId, type: TokenType.REFRESH, value },
    });
  }
}
