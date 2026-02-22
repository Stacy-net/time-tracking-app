import {
  Body,
  Controller,
  Post,
  Get,
  Query,
  Res,
  Req,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import type { Request, Response } from 'express';
import { GoogleAuthDto } from './dto/google-auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  private setCookieRefreshToken(res: Response, token: string) {
    res.cookie('refreshToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  @Post('google')
  async googleAuth(
    @Body() googleAuthDto: GoogleAuthDto,
    @Res({ passthrough: true }) res: Response
  ) {
    const oauthUser = await this.authService.validateGoogleToken(googleAuthDto.token);
    const result = await this.authService.handleOAuthLogin(oauthUser);

    if ('error' in result) {
      throw new ForbiddenException(result.error);
    }
    this.setCookieRefreshToken(res, result.refreshToken);
    return { accessToken: result.accessToken, user: result.user };
  }

  @Get('github/redirect')
  githubRedirect(@Res() res: Response) {
    const clientId = process.env.GITHUB_CLIENT_ID;
    const redirectUri = `${process.env.BACKEND_URL}/auth/github/callback`;
    const githubUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=user:email`;
    return res.redirect(githubUrl);
  }

  @Get('github/callback')
  async githubCallback(
    @Query('code') code: string,
    @Query('error') error: string,
    @Res() res: Response
  ) {
    if (error) {
      return res.redirect(`${process.env.FRONTEND_URL}/login?error=oauth_cancelled`);
    }

    const oauthUser = await this.authService.validateGitHubCode(code);
    const result = await this.authService.handleOAuthLogin(oauthUser);

    if ('error' in result) {
      return res.redirect(`${process.env.FRONTEND_URL}/login?error=${result.error}`);
    }

    this.setCookieRefreshToken(res, result.refreshToken);
    return res.redirect(`${process.env.FRONTEND_URL}/dashboard?accessToken=${result.accessToken}`);
  }

  @Post('refresh')
  async refresh(@Req() req: Request, @Res() res: Response) {
    const refreshToken = req.cookies['refreshToken'];
    if (!refreshToken) throw new UnauthorizedException('No refresh token');

    const result = await this.authService.refresh(refreshToken);

    this.setCookieRefreshToken(res, result.refreshToken);

    return res.json({ accessToken: result.accessToken, user: result.user });
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = req.cookies['refreshToken'];
    await this.authService.logout(refreshToken);
    res.clearCookie('refreshToken');
    return { success: true };
  }
}
