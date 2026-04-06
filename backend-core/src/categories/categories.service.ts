import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly repo: Repository<Category>,
  ) {}

  async findAll(): Promise<Category[]> {
    return this.repo.find({ relations: ['children', 'parent'] });
  }

  async findRoots(): Promise<Category[]> {
    return this.repo.find({ where: { parentId: null as any }, relations: ['children'] });
  }

  async findOne(id: number): Promise<Category> {
    const cat = await this.repo.findOne({ where: { id }, relations: ['children', 'parent'] });
    if (!cat) throw new NotFoundException('Категория не найдена');
    return cat;
  }

  async create(dto: CreateCategoryDto): Promise<Category> {
    const exists = await this.repo.findOne({ where: { slug: dto.slug } });
    if (exists) throw new ConflictException('Категория с таким slug уже существует');
    const cat = this.repo.create(dto);
    return this.repo.save(cat);
  }

  async update(id: number, dto: Partial<CreateCategoryDto>): Promise<Category> {
    await this.findOne(id);
    await this.repo.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);
    await this.repo.delete(id);
  }
}
