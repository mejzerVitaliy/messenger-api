import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserService } from '../user/user.service';
import { TokenService, Tokens } from '../token/token.service';
import { SignUpDto } from './dto/sign-up.dto';
import { SignInDto } from './dto/sign-in.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
  ) {}

  async signUp(dto: SignUpDto): Promise<Tokens> {
    const user = await this.userService.create(
      dto.email,
      dto.username,
      dto.password,
    );

    return this.tokenService.generateTokens({
      sub: user.id,
      email: user.email,
    });
  }

  async signIn(dto: SignInDto): Promise<Tokens> {
    const user = await this.userService.findByEmail(dto.email);

    if (!user) {
      throw new UnauthorizedException('Invalid email');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid password');
    }

    return this.tokenService.generateTokens({
      sub: user.id,
      email: user.email,
    });
  }

  async refresh(refreshToken: string): Promise<Tokens> {
    const payload = await this.tokenService.validateRefreshToken(refreshToken);

    if (!payload) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.userService.findById(payload.sub);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return this.tokenService.generateTokens({
      sub: user.id,
      email: user.email,
    });
  }

  async logout(userId: string): Promise<void> {
    await this.tokenService.deleteRefreshTokensByUserId(userId);
  }
}
