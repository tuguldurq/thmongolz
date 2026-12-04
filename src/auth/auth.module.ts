import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { IdentityService } from './identity.service';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';
import { AuditService } from '../common/audit/audit.service';

@Module({
  controllers: [AuthController],
  providers: [IdentityService, PasswordService, TokenService, AuthGuard, AuditService],
  exports: [AuthGuard, TokenService],
})
export class AuthModule {}
