import { IsObject, IsString, IsOptional, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class ShippingAddressDto {
  @IsString() city!: string;
  @IsString() street!: string;
  @IsString() zip!: string;
  @IsString() phone!: string;
}

export class CreateOrderDto {
  @ApiProperty()
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress!: ShippingAddressDto;
}
