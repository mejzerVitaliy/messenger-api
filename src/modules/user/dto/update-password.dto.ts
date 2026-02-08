import { IsString, MinLength } from 'class-validator';

export class UpdatePasswordDto {
  @IsString()
  password: string;

  @IsString()
  @MinLength(6)
  newPassword: string;

  @IsString()
  @MinLength(6)
  newPasswordConfirmation: string;
}
