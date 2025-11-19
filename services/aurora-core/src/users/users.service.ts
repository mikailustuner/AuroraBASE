import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.user.findMany();
  }

  invite(email: string) {
    return this.prisma.userInvite.create({ data: { email } });
  }
}