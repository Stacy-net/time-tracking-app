import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

interface OAuthUser {
  email?: string;
  name?: string;
  picture?: string;
  providerId: string;
}

@Injectable()
export class AuthService {
  constructor(private jwtService: JwtService) {}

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

  async login(user: OAuthUser) {
    const accessToken = this.jwtService.sign({
      email: user.email,
      sub: user.providerId,
      name: user.name,
    });

    return {
      token: accessToken,
      user: {
        email: user.email,
        name: user.name,
        picture: user.picture,
      },
    };
  }
}
