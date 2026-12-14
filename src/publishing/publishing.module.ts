import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AuthModule } from '../auth/auth.module';
import { AuditService } from '../common/audit/audit.service';
import { Environment } from '../config/env';
import { StudioModule } from '../studios/studio.module';
import { PackageScannerService } from './package-scanner.service';
import { PackageStorageService } from './package-storage.service';
import { CatalogController, PublishingController } from './publishing.controller';
import { PublishingService } from './publishing.service';
import { CategoryCatalogController, AdminCategoryController } from './category.controller';
import { CategoryService } from './category.service';

@Module({
  imports: [
    AuthModule,
    StudioModule,
    MulterModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>) => ({
        storage: memoryStorage(),
        limits: {
          fileSize: config.get('PACKAGE_MAX_SIZE_BYTES', { infer: true }),
          files: 1,
          fields: 2,
        },
      }),
    }),
  ],
  controllers: [
    PublishingController,
    CatalogController,
    CategoryCatalogController,
    AdminCategoryController,
  ],
  providers: [
    PublishingService,
    PackageStorageService,
    PackageScannerService,
    AuditService,
    CategoryService,
  ],
  exports: [PackageStorageService],
})
export class PublishingModule {}
