import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService) {}

  async login(role: string) {
    // We are mocking a login by just fetching the first user of the given role.
    // If they don't exist, we seed them on the fly for prototype purposes.

    let dbRole: Role = Role.STUDENT;
    if (role === 'teacher') dbRole = Role.TEACHER;

    let user = await this.prisma.user.findFirst({
      where: { role: dbRole }
    });

    if (!user) {
      // Seed a user
      user = await this.prisma.user.create({
        data: {
          name: dbRole === Role.TEACHER ? 'Інна' : 'Маша К.',
          email: dbRole === Role.TEACHER ? 'teacher@skillforge.com' : 'masha@skillforge.com',
          role: dbRole,
          avatarInitials: dbRole === Role.TEACHER ? 'ІВ' : 'МК',
        }
      });
    }

    return user;
  }
}
