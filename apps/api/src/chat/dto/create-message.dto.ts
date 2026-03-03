import { IsNotEmpty, IsString } from 'class-validator';

export class CreateMessageDto {
  @IsString()
  @IsNotEmpty()
  userMessage: string;

  @IsString()
  @IsNotEmpty()
  chatId: string;
}
