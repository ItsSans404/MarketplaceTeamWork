import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderItem, OrderStatus } from './order.entity.js';
import { CartService } from '../cart/cart.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { UserRole } from '../users/user.entity.js';



// Допустимые переходы статусов (стейт-машина)
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.PAID, OrderStatus.CANCELLED],
  [OrderStatus.PAID]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly itemRepo: Repository<OrderItem>,
    private readonly cartService: CartService,
    @InjectRepository(Order)
    private readonly repo: Repository<Order>,
  ) { }

  async createFromCart(userId: string, dto: CreateOrderDto): Promise<Order> {
    const cart = await this.cartService.getCart(userId);
    if (cart.items.length === 0) throw new BadRequestException('Корзина пуста');

    const order = this.orderRepo.create({
      userId,
      status: OrderStatus.PENDING,
      total: cart.total,
      shippingAddress: dto.shippingAddress,
      paymentId: `MOCK-${Date.now()}`,
    });
    const saved = await this.orderRepo.save(order);

    const orderItems = cart.items.map((ci) =>
      this.itemRepo.create({
        orderId: saved.id,
        productId: ci.productId,
        productName: ci.product.name,
        price: ci.product.price,
        quantity: ci.quantity,
      }),
    );
    await this.itemRepo.save(orderItems);
    await this.cartService.clearCart(userId);

    return this.findOne(saved.id, userId, UserRole.USER);
  }

  async findAll(userId: string, userRole: UserRole) {
    const where = userRole === UserRole.ADMIN ? {} : { userId };
    return this.orderRepo.find({
      where,
      relations: ['items'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, userId: string, userRole: UserRole): Promise<Order> {
    const order = await this.orderRepo.findOne({ where: { id }, relations: ['items'] });
    if (!order) throw new NotFoundException('Заказ не найден');
    if (order.userId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Нет доступа к этому заказу');
    }
    return order;
  }

  async remove(id: string, userRole: UserRole) {
    if (userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Только админ может удалять заказы');
    }

    const order = await this.orderRepo.findOne({
      where: { id },
      relations: ['items'],
    });

    if (!order) {
      throw new NotFoundException('Заказ не найден');
    }

    await this.orderRepo.remove(order);

    return { message: 'Заказ удалён' };
  }

  async updateStatus(id: string, dto: UpdateStatusDto, userRole: UserRole): Promise<Order> {
    if (userRole !== UserRole.ADMIN) throw new ForbiddenException('Только для администраторов');
    const order = await this.orderRepo.findOne({ where: { id } });
    if (!order) throw new NotFoundException('Заказ не найден');

    const allowed = TRANSITIONS[order.status];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `Нельзя перевести заказ из "${order.status}" в "${dto.status}"`,
      );
    }
    order.status = dto.status;
    return this.orderRepo.save(order);
  }
}
