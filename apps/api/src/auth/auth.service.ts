import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

interface GoogleUser {
  email?: string;
  name?: string;
  picture?: string;
  googleId: string;
}

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService
  ) {}

  async validateGoogleToken(token: string) {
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
        googleId: payload.sub,
      };
    } catch {
      throw new UnauthorizedException('Invalid Google token');
    }
  }

  async login(user: GoogleUser) {
    const accessToken = this.jwtService.sign({
      email: user.email,
      sub: user.googleId,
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
