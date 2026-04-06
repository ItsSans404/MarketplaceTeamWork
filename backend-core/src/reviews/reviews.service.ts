import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './review.entity.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { ProductsService } from '../products/products.service.js';
import { UserRole } from '../users/user.entity.js';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private readonly repo: Repository<Review>,
    private readonly productsService: ProductsService,
  ) {}

  async findByProduct(productId: number) {
    return this.repo.find({
      where: { productId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  async create(productId: number, userId: string, dto: CreateReviewDto): Promise<Review> {
    await this.productsService.findOne(productId);

    const existing = await this.repo.findOne({ where: { userId, productId } });
    if (existing) throw new ConflictException('Вы уже оставляли отзыв на этот товар');

    const review = this.repo.create({
      rating: dto.rating,
      text: dto.text ?? null,
      userId,
      productId,
    });
    const saved = await this.repo.save(review);

    await this.recalcRating(productId);
    return saved;
  }

  async remove(id: string, userId: string, userRole: UserRole): Promise<void> {
    const review = await this.repo.findOne({ where: { id } });
    if (!review) throw new NotFoundException('Отзыв не найден');
    if (review.userId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Нет прав на удаление');
    }
    const { productId } = review;
    await this.repo.remove(review);
    await this.recalcRating(productId);
  }

  private async recalcRating(productId: number): Promise<void> {
    const result = await this.repo
      .createQueryBuilder('r')
      .select('AVG(r.rating)', 'avg')
      .addSelect('COUNT(*)', 'count')
      .where('r.productId = :productId', { productId })
      .getRawOne<{ avg: string | null; count: string | null }>();

    const avg = parseFloat(result?.avg ?? '0');
    const count = parseInt(result?.count ?? '0', 10);
    await this.productsService.updateRating(productId, Math.round(avg * 100) / 100, count);
  }

   

}
