import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { AuditLogService } from '../audit-log/audit-log.service';
import {
  AuditAction,
  AuditEntityType,
} from '../audit-log/entities/audit-log.entity';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PublicUser, toPublicUser } from './user.mapper';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly auditLogService: AuditLogService,
  ) {}

  async findAll(): Promise<PublicUser[]> {
    const users = await this.usersRepository.find({
      order: { id: 'ASC' },
    });
    return users.map(toPublicUser);
  }

  async findOne(id: number): Promise<PublicUser> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }
    return toPublicUser(user);
  }

  async findByUsernameForAuth(username: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { username },
      select: ['id', 'username', 'email', 'fullName', 'role', 'password'],
    });
  }

  async findByUsernames(usernames: string[]): Promise<User[]> {
    if (usernames.length === 0) {
      return [];
    }
    return this.usersRepository
      .createQueryBuilder('user')
      .where('LOWER(user.username) IN (:...usernames)', { usernames })
      .getMany();
  }

  async findEntityById(id: number): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async create(dto: CreateUserDto, performedBy: number): Promise<PublicUser> {
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = this.usersRepository.create({
      username: dto.username,
      email: dto.email,
      fullName: dto.fullName,
      role: dto.role,
      password: passwordHash,
    });
    try {
      const saved = await this.usersRepository.save(user);
      await this.auditLogService.log({
        action: AuditAction.CREATE,
        entityType: AuditEntityType.USER,
        entityId: saved.id,
        performedBy,
      });
      return toPublicUser(saved);
    } catch (err) {
      if (this.isUniqueViolation(err)) {
        throw new ConflictException(
          'A user with this username or email already exists',
        );
      }
      throw err;
    }
  }

  async update(
    id: number,
    dto: UpdateUserDto,
    performedBy: number,
  ): Promise<void> {
    if (dto.fullName === undefined && dto.role === undefined) {
      throw new BadRequestException(
        'At least one of fullName or role must be provided',
      );
    }
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }
    if (dto.fullName !== undefined) {
      user.fullName = dto.fullName;
    }
    if (dto.role !== undefined) {
      user.role = dto.role;
    }
    try {
      await this.usersRepository.save(user);
      await this.auditLogService.log({
        action: AuditAction.UPDATE,
        entityType: AuditEntityType.USER,
        entityId: id,
        performedBy,
      });
    } catch (err) {
      if (this.isUniqueViolation(err)) {
        throw new ConflictException(
          'A user with this username or email already exists',
        );
      }
      throw err;
    }
  }

  async remove(id: number, performedBy: number): Promise<void> {
    const result = await this.usersRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`User with id ${id} not found`);
    }
    await this.auditLogService.log({
      action: AuditAction.DELETE,
      entityType: AuditEntityType.USER,
      entityId: id,
      performedBy,
    });
  }

  private isUniqueViolation(err: unknown): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code: string }).code === '23505'
    );
  }
}
