import { IsEmail, IsString, MinLength } from 'class-validator';

export class UpdateAccountDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(3)
  username: string;
}
