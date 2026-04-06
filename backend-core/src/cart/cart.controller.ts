import { Controller, Get, Post, Put, Delete, Body, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CartService } from './cart.service.js';
import { AddToCartDto } from './dto/add-to-cart.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@ApiTags('Cart')
@Controller('cart')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CartController {
  constructor(private readonly svc: CartService) {}

  @Get()
  @ApiOperation({ summary: 'Получить корзину' })
  getCart(@CurrentUser() user: any) { return this.svc.getCart(user.sub); }

  @Post()
  @ApiOperation({ summary: 'Добавить товар в корзину' })
  addItem(@CurrentUser() user: any, @Body() dto: AddToCartDto) {
    return this.svc.addItem(user.sub, dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Изменить количество' })
  updateItem(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('quantity') quantity: number,
  ) { return this.svc.updateItem(user.sub, id, quantity); }

  @Delete(':id')
  removeItem(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.removeItem(user.sub, id);
  }

  @Delete()
  @ApiOperation({ summary: 'Очистить корзину' })
  clearCart(@CurrentUser() user: any) { return this.svc.clearCart(user.sub); }
}
