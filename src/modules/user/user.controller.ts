import {
  Body,
  Controller,
  Get,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserService } from './user.service';
import { UpdateAccountDto } from './dto/update-account.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('user')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me')
  getMe(@Req() req: { user: { id: string } }) {
    return this.userService.getMe(req.user.id);
  }

  @Get('find-by-email-or-username')
  findByEmailOrUsername(
    @Req() req: { user: { id: string } },
    @Query() query: { email: string; username: string },
  ) {
    return this.userService.findByEmailOrUsername(
      req.user.id,
      query.email,
      query.username,
    );
  }

  @Put('update-account')
  updateAccount(
    @Body() dto: UpdateAccountDto,
    @Req() req: { user: { id: string } },
  ) {
    return this.userService.updateAccount(req.user.id, dto);
  }

  @Put('update-password')
  updatePassword(
    @Body() dto: UpdatePasswordDto,
    @Req() req: { user: { id: string } },
  ) {
    return this.userService.updatePassword(req.user.id, dto);
  }
}
