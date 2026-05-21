import { IsInt, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UpdateCommentDto {
  @IsInt()
  version: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  content: string;
}
