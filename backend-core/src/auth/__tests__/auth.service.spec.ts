import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../auth.service';
import { UsersService } from '../../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

const mockUsersService = {
  findByEmail: jest.fn(),
  create: jest.fn(),
};

const mockJwtService = {
  signAsync: jest.fn().mockResolvedValue('mock-token'),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('throws ConflictException if email exists', async () => {
      mockUsersService.findByEmail.mockResolvedValue({
        id: '1',
        email: 'test@test.com',
      });

      await expect(
        service.register({
          email: 'test@test.com',
          password: 'pass123456',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('creates user and returns token', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockUsersService.create.mockResolvedValue({
        id: 'uuid-1',
        email: 'new@test.com',
        name: null,
        role: 'user',
      });

      const result = await service.register({
        email: 'new@test.com',
        password: 'StrongPass1',
      });

      expect(result.access_token).toBe('mock-token');
    });
  });

  describe('login', () => {
    it('throws UnauthorizedException for unknown email', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'x@x.com',
          password: 'pass',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for wrong password', async () => {
      const hash = await bcrypt.hash('correct', 10);

      mockUsersService.findByEmail.mockResolvedValue({
        id: '1',
        email: 'x@x.com',
        password: hash,
        role: 'user',
      });

      await expect(
        service.login({
          email: 'x@x.com',
          password: 'wrong',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('returns token on correct credentials', async () => {
      const hash = await bcrypt.hash('correct', 10);

      mockUsersService.findByEmail.mockResolvedValue({
        id: '1',
        email: 'x@x.com',
        password: hash,
        role: 'user',
      });

      const result = await service.login({
        email: 'x@x.com',
        password: 'correct',
      });

      expect(result.access_token).toBe('mock-token');
    });
  });
});