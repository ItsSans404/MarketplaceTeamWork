import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CartItem } from './cart-item.entity.js';
import { AddToCartDto } from './dto/add-to-cart.dto.js';
import { ProductsService } from '../products/products.service.js';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartItem)
    private readonly repo: Repository<CartItem>,
    private readonly productsService: ProductsService,
  ) {}

  async getCart(userId: string) {
    const items = await this.repo.find({ where: { userId }, relations: ['product', 'product.category'] });
    const total = items.reduce((sum, i) => sum + Number(i.product.price) * i.quantity, 0);
    return { items, total, count: items.length };
  }

  async addItem(userId: string, dto: AddToCartDto) {
    const product = await this.productsService.findOne(dto.productId);
    if (!product.isActive) throw new BadRequestException('Товар недоступен');
    if (product.stock < dto.quantity) throw new BadRequestException('Недостаточно товара на складе');

    let item = await this.repo.findOne({ where: { userId, productId: dto.productId } });
    if (item) {
      item.quantity += dto.quantity;
    } else {
      item = this.repo.create({ userId, productId: dto.productId, quantity: dto.quantity });
    }
    return this.repo.save(item);
  }

  async updateItem(userId: string, itemId: string, quantity: number) {
    const item = await this.repo.findOne({ where: { id: itemId, userId } });
    if (!item) throw new NotFoundException('Позиция не найдена в корзине');
    if (quantity <= 0) {
      await this.repo.remove(item);
      return { removed: true };
    }
    item.quantity = quantity;
    return this.repo.save(item);
  }

  async removeItem(userId: string, itemId: string) {
    const item = await this.repo.findOne({ where: { id: itemId, userId } });
    if (!item) throw new NotFoundException('Позиция не найдена');
    await this.repo.remove(item);
    return { success: true };
  }

  async clearCart(userId: string) {
    await this.repo.delete({ userId });
    return { success: true };
  }
}
