import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { PlatformRoles } from '../auth/auth.decorators';
import { AuthGuard } from '../auth/auth.guard';
import { CategoryDto } from './category.dto';
import { CategoryService } from './category.service';

@Controller({ path: 'catalog/categories', version: '1' })
export class CategoryCatalogController {
  constructor(private readonly categories: CategoryService) {}

  @Get()
  list() {
    return this.categories.list();
  }
}

@Controller({ path: 'admin/categories', version: '1' })
@UseGuards(AuthGuard)
@PlatformRoles('PLATFORM_ADMIN')
export class AdminCategoryController {
  constructor(private readonly categories: CategoryService) {}

  @Get()
  list() {
    return this.categories.list(true);
  }

  @Post()
  create(@Body() dto: CategoryDto) {
    return this.categories.create(dto);
  }

  @Patch(':categoryId')
  update(@Param('categoryId', ParseUUIDPipe) categoryId: string, @Body() dto: CategoryDto) {
    return this.categories.update(categoryId, dto);
  }
}
