import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { UserRole } from '../users/user.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly repo: Repository<Product>,
  ) {}

  async findAll(query: QueryProductsDto) {
    const qb = this.repo
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.seller', 'seller')
      .leftJoinAndSelect('product.reviews', 'reviews');

    if (query.search) {
      qb.andWhere(
        '(product.name ILIKE :search OR product.description ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    if (query.categoryId !== undefined) {
      qb.andWhere('product.categoryId = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    if (query.minPrice !== undefined) {
      qb.andWhere('product.price >= :minPrice', { minPrice: query.minPrice });
    }

    if (query.maxPrice !== undefined) {
      qb.andWhere('product.price <= :maxPrice', { maxPrice: query.maxPrice });
    }

    const allowedSortFields = new Set(['price', 'rating', 'createdAt']);
    const sortBy = allowedSortFields.has(query.sortBy ?? '')
      ? (query.sortBy as 'price' | 'rating' | 'createdAt')
      : 'createdAt';

    const order = query.order === 'ASC' ? 'ASC' : 'DESC';

    qb.orderBy(`product.${sortBy}`, order);

    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? 20);

    qb.skip((page - 1) * limit).take(limit);

    return qb.getMany();
  }

  async findOne(id: number) {
    const product = await this.repo.findOne({
      where: { id },
      relations: ['category', 'seller', 'reviews'],
    });

    if (!product) {
      throw new NotFoundException('Товар не найден');
    }

    return product;
  }

  async create(dto: CreateProductDto, sellerId: string) {
    const product = this.repo.create({
      ...dto,
      sellerId,
      stock: dto.stock ?? 0,
      images: dto.images ?? [],
      isActive: dto.isActive ?? true,
    });

    return this.repo.save(product);
  }

  async update(
    id: number,
    dto: UpdateProductDto,
    userId: string,
    userRole: UserRole,
  ) {
    const product = await this.findOne(id);

    if (product.sellerId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Нет доступа к изменению этого товара');
    }

    Object.assign(product, dto);

    return this.repo.save(product);
  }

  async remove(
    id: number,
    userId: string,
    userRole: UserRole,
  ) {
    const product = await this.findOne(id);

    if (product.sellerId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Нет доступа к удалению этого товара');
    }

    await this.repo.remove(product);

    return { message: 'Товар удалён' };
  }

  async addImages(id: number, filenames: string[]) {
    const product = await this.findOne(id);
    product.images = [...(product.images ?? []), ...filenames];
    return this.repo.save(product);
  }

  async updateRating(productId: number, rating: number, reviewsCount: number) {
    const product = await this.findOne(productId);
    product.rating = rating;
    product.reviewsCount = reviewsCount;
    return this.repo.save(product);
  }
}