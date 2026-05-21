import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  TicketPriority,
  TicketStatus,
  TicketType,
} from '../entities/ticket.entity';

export class UpdateTicketDto {
  @IsInt()
  version: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(255)
  title?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  description?: string;

  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;

  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

  @IsOptional()
  @IsEnum(TicketType)
  type?: TicketType;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  assigneeId?: number | null;

  @IsOptional()
  @IsDateString()
  dueDate?: string | null;
}
