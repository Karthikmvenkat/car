import { Module } from '@nestjs/common';
import { AdminExportController } from './admin-export.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [AdminExportController],
})
export class AdminExportModule {}
