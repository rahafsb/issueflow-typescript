import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PublicUser } from './user.mapper';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':userId')
  findOne(@Param('userId', ParseIntPipe) userId: number) {
    return this.usersService.findOne(userId);
  }

  @Patch(':userId')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: UpdateUserDto,
    @CurrentUser() user: PublicUser,
  ): Promise<void> {
    await this.usersService.update(userId, dto, user.id);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body() dto: CreateUserDto, @CurrentUser() user: PublicUser) {
    return this.usersService.create(dto, user.id);
  }

  @Delete(':userId')
  @HttpCode(HttpStatus.OK)
  async remove(
    @Param('userId', ParseIntPipe) userId: number,
    @CurrentUser() user: PublicUser,
  ): Promise<void> {
    await this.usersService.remove(userId, user.id);
  }
}
