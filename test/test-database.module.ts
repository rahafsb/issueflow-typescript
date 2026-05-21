import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { newDb } from 'pg-mem';

const memoryDb = newDb();

memoryDb.public.registerFunction({
  name: 'current_database',
  implementation: () => 'issueflow_test',
});

memoryDb.public.registerFunction({
  name: 'version',
  implementation: () => 'PostgreSQL 14.0 (pg-mem)',
});

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        autoLoadEntities: true,
        synchronize: true,
      }),
      dataSourceFactory: async (options) => {
        const dataSource = await memoryDb.adapters.createTypeormDataSource({
          ...options,
          type: 'postgres',
        });
        if (!dataSource.isInitialized) {
          await dataSource.initialize();
        }
        return dataSource;
      },
    }),
  ],
})
export class TestDatabaseModule {}
