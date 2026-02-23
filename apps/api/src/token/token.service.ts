import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '@time-tracking-app/database/index';
import { randomBytes } from 'crypto';

@Injectable()
export class TokenService {
  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService
  ) {}

  async generateTokens(userId: string, email: string, role: string) {
    const accessToken = this.jwtService.sign({ sub: userId, email, role }, { expiresIn: '15m' });
    const refreshToken = randomBytes(64).toString('hex');
    return { accessToken, refreshToken };
  }

  async saveRefreshToken(userId: string, token: string) {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.prisma.refreshToken.create({
      data: { token, userId, expiresAt },
    });
  }

  async rotateRefreshToken(oldToken: string, userId: string, email: string, role: string) {
    const { accessToken, refreshToken } = await this.generateTokens(userId, email, role);
    await this.prisma.refreshToken.delete({ where: { token: oldToken } });
    await this.saveRefreshToken(userId, refreshToken);

    return { accessToken, refreshToken };
  }

  async deleteRefreshToken(token: string) {
    await this.prisma.refreshToken.deleteMany({ where: { token } });
  }

  async findRefreshToken(token: string) {
    return this.prisma.refreshToken.findUnique({
      where: { token },
      include: { user: true },
    });
  }
}
