import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatarInitials: string | null;
  approved: boolean;
  status: string;
  locale: string;
};

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService
  ) {}

  private generateToken(user: AuthUser) {
    const payload = { email: user.email, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user
    };
  }

  async login(payload: { email?: string; password?: string }) {
    const { email, password } = payload;

    if (!email || !password) {
      throw new UnauthorizedException('Email and password required');
    }

    const teacherEmail = process.env.TEACHER_EMAIL;
    if (teacherEmail && email === teacherEmail) {
      const isMatch = await bcrypt.compare(password, process.env.TEACHER_PASSWORD_HASH || '');
      if (!isMatch) throw new UnauthorizedException('Invalid credentials');
      
      let user = await this.prisma.user.findUnique({ where: { email } });
      if (!user) {
        user = await this.prisma.user.create({
          data: {
            name: 'Інна',
            email,
            role: Role.TEACHER,
            avatarInitials: 'ІВ',
            approved: true,
            status: 'ACTIVE',
          }
        });
      } else if (!user.approved || user.status !== 'ACTIVE') {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { approved: true, status: 'ACTIVE' },
        });
      }
      return this.generateToken(user);
    }

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('User not found');

    if (!user.passwordHash) {
      throw new UnauthorizedException('Password login is not configured for this user');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    if (user.role === Role.STUDENT && (!user.approved || user.status !== 'ACTIVE')) {
      throw new ForbiddenException('Account is waiting for teacher approval');
    }
    
    return this.generateToken(user);
  }

  async register(payload: { name: string; email: string; password?: string }) {
    const { name, email, password } = payload;
    if (!name || !email || !password) throw new UnauthorizedException('Name, email and password required');
    
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('Email already in use');

    const passwordHash = await bcrypt.hash(password, 10);
    const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

    const user = await this.prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: Role.STUDENT,
        avatarInitials: initials || 'УЧ',
        approved: false,
        status: 'PENDING',
      }
    });

    return {
      status: 'waiting_for_approval',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        approved: user.approved,
        status: user.status,
      }
    };
  }
}
