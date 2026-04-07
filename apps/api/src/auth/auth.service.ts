import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { Response } from 'express';
import { PrismaService } from '@time-tracking-app/database';
import { TokenService } from 'src/token/token.service';
import { ProjectStatus, UserProjectStatus, UserProjectPosition } from '@time-tracking-app/database';

interface OAuthUser {
  email?: string;
  name?: string;
  picture?: string;
  providerId: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private tokensService: TokenService
  ) {}

  private async assignInitialProjects(userId: string) {
    const inProgressProject = await this.prisma.project.findFirst({
      where: { status: ProjectStatus.IN_PROGRESS },
    });

    const otherProjects = await this.prisma.project.findMany({
      where: {
        status: { not: ProjectStatus.IN_PROGRESS },
        ...(inProgressProject ? { id: { not: inProgressProject.id } } : {}),
      },
      take: 2,
    });

    const projectsToAssign = [...(inProgressProject ? [inProgressProject] : []), ...otherProjects];

    for (const project of projectsToAssign) {
      await this.prisma.userProject.upsert({
        where: { userId_projectId: { userId, projectId: project.id } },
        update: {},
        create: {
          userId,
          projectId: project.id,
          status: UserProjectStatus.ACTIVE,
          position: UserProjectPosition.DEVELOPER,
        },
      });
    }
  }

  async validateGoogleToken(token: string): Promise<OAuthUser> {
    try {
      const response = await fetch(`https://www.googleapis.com/oauth2/v3/userinfo`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new UnauthorizedException('Invalid Google token');
      }

      const payload = await response.json();

      return {
        email: payload.email,
        name: payload.name,
        picture: payload.picture,
        providerId: payload.sub,
      };
    } catch {
      throw new UnauthorizedException('Invalid Google token');
    }
  }

  async validateGitHubCode(code: string): Promise<OAuthUser> {
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new UnauthorizedException('GitHub OAuth is not configured');
    }

    const params = new URLSearchParams();
    params.append('client_id', clientId);
    params.append('client_secret', clientSecret);
    params.append('code', code);

    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: params,
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) throw new UnauthorizedException('GitHub OAuth failed');

    const accessToken = tokenData.access_token;

    const userRes = await fetch('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const payload = await userRes.json();

    let email = payload.email;
    if (!email) {
      const emailsRes = await fetch('https://api.github.com/user/emails', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const emails = await emailsRes.json();
      const primary = emails.find((e: { primary: boolean; email: string }) => e.primary);
      email = primary?.email ?? null;
    }

    return {
      email: email,
      name: payload.name || payload.login,
      providerId: String(payload.id),
      picture: payload.avatar_url,
    };
  }

  async handleOAuthLogin(oauthUser: OAuthUser) {
    if (!oauthUser.email) {
      throw new UnauthorizedException('Email is required for authentication');
    }

    let user = await this.prisma.user.findUnique({
      where: { email: oauthUser.email },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email: oauthUser.email,
          realName: oauthUser.name,
          isActive: true,
          status: 'INACTIVE',
          workFormat: 'FULL_TIME',
        },
      });

      await this.assignInitialProjects(user.id);
    }

    if (!user.isActive) {
      return { error: 'moderation_pending' };
    }

    if (!user.email) {
      throw new UnauthorizedException('User email is missing');
    }

    const { accessToken, refreshToken } = await this.tokensService.generateTokens(
      user.id,
      user.email,
      user.role
    );

    await this.tokensService.saveRefreshToken(user.id, refreshToken);

    return { accessToken, refreshToken, user };
  }

  async refresh(refreshToken: string) {
    const tokenRecord = await this.tokensService.findRefreshToken(refreshToken);

    if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (!tokenRecord.user.email) {
      throw new UnauthorizedException('User email is missing');
    }

    const { accessToken, refreshToken: newRefreshToken } =
      await this.tokensService.rotateRefreshToken(
        refreshToken,
        tokenRecord.user.id,
        tokenRecord.user.email,
        tokenRecord.user.role
      );

    return { accessToken, refreshToken: newRefreshToken, user: tokenRecord.user };
  }

  async logout(refreshToken: string, res: Response) {
    if (refreshToken) {
      await this.tokensService.deleteRefreshToken(refreshToken);
    }

    res.clearCookie('refreshToken');
  }
}
