import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService
  ) {}

  private generateToken(user: any) {
    const payload = { email: user.email, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user
    };
  }

  async login(payload: { email?: string; password?: string; role?: string }) {
    const { email, password, role } = payload;
    
    // BACKWARD COMPATIBILITY (for prototyping / old login form toggles)
    if (role && !email && !password) {
      let dbRole: Role = Role.STUDENT;
      if (role === 'teacher') dbRole = Role.TEACHER;
      let user = await this.prisma.user.findFirst({ where: { role: dbRole } });
      if (!user) {
        user = await this.prisma.user.create({
          data: {
            name: dbRole === Role.TEACHER ? 'Інна' : 'Маша К.',
            email: dbRole === Role.TEACHER ? 'teacher@skillforge.com' : 'masha@skillforge.com',
            role: dbRole,
            avatarInitials: dbRole === Role.TEACHER ? 'ІВ' : 'МК',
          }
        });
      }
      return this.generateToken(user);
    }

    // REAL AUTHENTICATION
    if (!email || !password) {
      throw new UnauthorizedException('Email and password required');
    }

    // Teacher check from .env
    const teacherEmail = process.env.TEACHER_EMAIL;
    if (teacherEmail && email === teacherEmail) {
      const isMatch = await bcrypt.compare(password, process.env.TEACHER_PASSWORD_HASH || '');
      if (!isMatch) throw new UnauthorizedException('Invalid credentials');
      
      let user = await this.prisma.user.findUnique({ where: { email } });
      if (!user) {
        // Create teacher if missing
        user = await this.prisma.user.create({
          data: {
            name: 'Teacher',
            email,
            role: Role.TEACHER,
            avatarInitials: 'TH'
          }
        });
      }
      return this.generateToken(user);
    }

    // For students, check DB for passwordHash
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('User not found');
    
    // If the student has a password set, verify it
    if (user.passwordHash) {
      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) throw new UnauthorizedException('Invalid credentials');
    }
    
    return this.generateToken(user);
  }

  async register(payload: { name: string; email: string; password?: string }) {
    const { name, email, password } = payload;
    if (!name || !email) throw new UnauthorizedException('Name and email required');
    
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new UnauthorizedException('Email already in use');

    let passwordHash = null;
    if (password) {
      passwordHash = await bcrypt.hash(password, 10);
    }

    const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

    const user = await this.prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: Role.STUDENT,
        avatarInitials: initials || 'УЧ'
      }
    });
    return this.generateToken(user);
  }
}

