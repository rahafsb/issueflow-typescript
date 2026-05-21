import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { MentionsQueryDto } from '../users/dto/mentions-query.dto';
import { CommentsService } from './comments.service';

@Controller('users')
export class UserMentionsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get(':userId/mentions')
  findMentions(
    @Param('userId', ParseIntPipe) userId: number,
    @Query() query: MentionsQueryDto,
  ) {
    return this.commentsService.findMentionsForUser(
      userId,
      query.page ?? 1,
      query.pageSize ?? 20,
    );
  }
}
