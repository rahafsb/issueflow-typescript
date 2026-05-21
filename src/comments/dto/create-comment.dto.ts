import { IsInt, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateCommentDto {
  @IsInt()
  authorId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  content: string;
}
