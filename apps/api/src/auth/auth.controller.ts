import { Body, Controller, Post, Get, Query, Res } from '@nestjs/common';
import { AuthService } from './auth.service';
import type { Response } from 'express';
import { GoogleAuthDto } from './dto/google-auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('google')
  async googleAuth(@Body() googleAuthDto: GoogleAuthDto) {
    const user = await this.authService.validateGoogleToken(googleAuthDto.token);
    return this.authService.login(user);
  }

  @Get('github/redirect')
  githubRedirect(@Res() res: Response) {
    const clientId = process.env.GITHUB_CLIENT_ID;
    const redirectUri = `${process.env.BACKEND_URL}/auth/github/callback`;
    const githubUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=user:email`;
    return res.redirect(githubUrl);
  }

  @Get('github/callback')
  async githubCallback(@Query('code') code: string, @Res() res: Response) {
    const user = await this.authService.validateGitHubCode(code);

    const { token } = await this.authService.login(user);

    return res.redirect(`${process.env.FRONTEND_URL}/dashboard?token=${token}`);
  }
}
