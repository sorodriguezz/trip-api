import { IsNumber, IsObject, IsString, Min } from 'class-validator';

export class TripRequestDto {
  @IsObject()
  origin!: { latitud: number; longitud: number };

  @IsObject()
  destination!: { latitud: number; longitud: number };

  @IsNumber()
  @Min(0.1)
  precioPorKm!: number;

  @IsNumber()
  @Min(0)
  precioBase!: number;
}

export class AddressDto {
  @IsString()
  street!: string;

  @IsString()
  commune!: string;

  @IsString()
  region!: string;
}

export class TripAddressRequestDto {
  @IsObject()
  origen!: AddressDto;

  @IsObject()
  destino!: AddressDto;

  @IsNumber()
  precioPorKm!: number;

  @IsNumber()
  precioBase!: number;
}
