import { config } from 'dotenv';
import { resolve } from 'path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import * as request from 'supertest';
import { Repository } from 'typeorm';

config({ path: resolve(__dirname, '../.env') });

import { AppModule } from '../src/app.module';
import { DatabaseModule } from '../src/database/database.module';
import { Project } from '../src/projects/entities/project.entity';
import {
  Ticket,
  TicketPriority,
  TicketStatus,
  TicketType,
} from '../src/tickets/entities/ticket.entity';
import { User, UserRole } from '../src/users/entities/user.entity';
import { TestDatabaseModule } from './test-database.module';

describe('IssueFlow (e2e)', () => {
  let app: INestApplication;
  let usersRepository: Repository<User>;
  let projectsRepository: Repository<Project>;
  let ticketsRepository: Repository<Ticket>;

  const testPassword = 'password123';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideModule(DatabaseModule)
      .useModule(TestDatabaseModule)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();

    usersRepository = moduleFixture.get(getRepositoryToken(User));
    projectsRepository = moduleFixture.get(getRepositoryToken(Project));
    ticketsRepository = moduleFixture.get(getRepositoryToken(Ticket));

    const passwordHash = await bcrypt.hash(testPassword, 10);
    const admin = await usersRepository.save({
      username: 'e2e-admin',
      email: 'e2e-admin@test.com',
      fullName: 'E2E Admin',
      role: UserRole.ADMIN,
      password: passwordHash,
    });

    await usersRepository.save({
      username: 'e2e-dev',
      email: 'e2e-dev@test.com',
      fullName: 'E2E Developer',
      role: UserRole.DEVELOPER,
      password: passwordHash,
    });

    const project = await projectsRepository.save({
      name: 'E2E Project',
      description: 'Test project',
      ownerId: admin.id,
    });

    await ticketsRepository.save({
      title: 'In review ticket',
      description: 'For backward transition test',
      status: TicketStatus.IN_REVIEW,
      priority: TicketPriority.MEDIUM,
      type: TicketType.BUG,
      projectId: project.id,
      assigneeId: null,
      dueDate: null,
      isOverdueFlag: false,
    });

    await ticketsRepository.save({
      title: 'Done ticket',
      description: 'For DONE update guard test',
      status: TicketStatus.DONE,
      priority: TicketPriority.LOW,
      type: TicketType.FEATURE,
      projectId: project.id,
      assigneeId: null,
      dueDate: null,
      isOverdueFlag: false,
    });
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  async function login(username: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username, password: testPassword })
      .expect(200);

    return response.body.accessToken as string;
  }

  it('POST /auth/login with valid credentials returns a JWT', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'e2e-admin', password: testPassword })
      .expect(200);

    expect(response.body.accessToken).toBeDefined();
    expect(response.body.tokenType).toBe('Bearer');
    expect(response.body.expiresIn).toBeGreaterThan(0);
  });

  it('POST /auth/login with wrong password returns 401', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'e2e-admin', password: 'wrong-password' })
      .expect(401);
  });

  it('GET /auth/me with a valid token returns the current user profile', async () => {
    const token = await login('e2e-admin');

    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(response.body).toMatchObject({
      username: 'e2e-admin',
      email: 'e2e-admin@test.com',
      fullName: 'E2E Admin',
      role: UserRole.ADMIN,
    });
    expect(response.body.password).toBeUndefined();
  });

  it('POST /tickets with a valid JWT creates a ticket and returns it', async () => {
    const token = await login('e2e-admin');
    const project = await projectsRepository.findOne({
      where: { name: 'E2E Project' },
    });

    const response = await request(app.getHttpServer())
      .post('/tickets')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'New e2e ticket',
        description: 'Created via e2e test',
        status: TicketStatus.TODO,
        priority: TicketPriority.HIGH,
        type: TicketType.BUG,
        projectId: project!.id,
      })
      .expect(200);

    expect(response.body).toMatchObject({
      title: 'New e2e ticket',
      description: 'Created via e2e test',
      status: TicketStatus.TODO,
      priority: TicketPriority.HIGH,
      type: TicketType.BUG,
      projectId: project!.id,
    });
    expect(response.body.id).toBeDefined();
  });

  it('PATCH /tickets/:id with an invalid backward status transition returns 400', async () => {
    const token = await login('e2e-admin');
    const ticket = await ticketsRepository.findOne({
      where: { title: 'In review ticket' },
    });

    await request(app.getHttpServer())
      .patch(`/tickets/${ticket!.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        version: ticket!.version,
        status: TicketStatus.IN_PROGRESS,
      })
      .expect(400);
  });

  it('PATCH /tickets/:id when status is already DONE returns 400', async () => {
    const token = await login('e2e-admin');
    const ticket = await ticketsRepository.findOne({
      where: { title: 'Done ticket' },
    });

    await request(app.getHttpServer())
      .patch(`/tickets/${ticket!.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        version: ticket!.version,
        title: 'Attempted rename',
      })
      .expect(400);
  });
});
