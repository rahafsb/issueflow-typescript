import { config } from 'dotenv';
import { join, resolve } from 'path';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

config({ path: resolve(__dirname, '..', '..', '.env') });

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.POSTGRES_HOST ?? 'localhost',
      port: parseInt(process.env.POSTGRES_PORT ?? '5433', 10),
      username: process.env.POSTGRES_USER ?? 'issueflow',
      password: process.env.POSTGRES_PASSWORD ?? 'issueflow',
      database: process.env.POSTGRES_DB ?? 'issueflow',
      autoLoadEntities: true,
      synchronize: process.env.TYPEORM_SYNCHRONIZE === 'true',
      migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
      migrationsRun: process.env.TYPEORM_MIGRATIONS_RUN === 'true',
    }),
  ],
})
export class DatabaseModule {}
