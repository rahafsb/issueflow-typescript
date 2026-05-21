import { Type } from 'class-transformer';
import { IsInt } from 'class-validator';

export class ListTicketsQueryDto {
  @Type(() => Number)
  @IsInt()
  projectId: number;
}
