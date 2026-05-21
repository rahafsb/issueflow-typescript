import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { UsersService } from '../users/users.service';
import { PublicUser } from '../users/user.mapper';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { TokenBlacklistService } from './token-blacklist.service';

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

@Injectable()
export class AuthService {
  private readonly expiresInSeconds = parseInt(
    process.env.JWT_EXPIRES_IN ?? '3600',
    10,
  );

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly tokenBlacklist: TokenBlacklistService,
  ) {}

  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = await this.usersService.findByUsernameForAuth(dto.username);
    if (!user) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const jti = randomUUID();
    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      jti,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: this.expiresInSeconds,
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.expiresInSeconds,
    };
  }

  async logout(bearerToken: string | undefined): Promise<void> {
    if (!bearerToken) {
      throw new UnauthorizedException(
        'Authorization header with Bearer token is required',
      );
    }

    try {
      const payload =
        await this.jwtService.verifyAsync<JwtPayload>(bearerToken);
      this.tokenBlacklist.revoke(payload.jti);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  getProfile(user: PublicUser): PublicUser {
    return user;
  }
}
