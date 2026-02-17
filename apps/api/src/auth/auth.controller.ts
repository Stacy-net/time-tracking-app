import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { GoogleAuthDto } from './dto/google-auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('google')
  async googleAuth(@Body() googleAuthDto: GoogleAuthDto) {
    const user = await this.authService.validateGoogleToken(googleAuthDto.token);
    return this.authService.login(user);
  }
}
