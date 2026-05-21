import { config } from 'dotenv';
import { join, resolve } from 'path';
import { DataSource } from 'typeorm';
import { Attachment } from './attachments/entities/attachment.entity';
import { AuditLog } from './audit-log/entities/audit-log.entity';
import { CommentMention } from './comments/entities/comment-mention.entity';
import { Comment } from './comments/entities/comment.entity';
import { Project } from './projects/entities/project.entity';
import { TicketDependency } from './tickets/entities/ticket-dependency.entity';
import { Ticket } from './tickets/entities/ticket.entity';
import { User } from './users/entities/user.entity';

config({ path: resolve(__dirname, '..', '.env') });

export default new DataSource({
  type: 'postgres',
  host: process.env.POSTGRES_HOST ?? 'localhost',
  port: parseInt(process.env.POSTGRES_PORT ?? '5433', 10),
  username: process.env.POSTGRES_USER ?? 'issueflow',
  password: process.env.POSTGRES_PASSWORD ?? 'issueflow',
  database: process.env.POSTGRES_DB ?? 'issueflow',
  entities: [
    User,
    Project,
    Ticket,
    TicketDependency,
    Attachment,
    Comment,
    CommentMention,
    AuditLog,
  ],
  migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
  synchronize: false,
});
