import { Body, Controller, Post } from '@nestjs/common';
import { AppService } from './app.service';
import { TripAddressRequestDto, TripRequestDto } from './request.dto';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Post('calc')
  calc(@Body() dto: TripRequestDto) {
    return this.appService.calculateTrip(dto);
  }
  @Post('calculate')
  calculate(@Body() dto: TripAddressRequestDto) {
    return this.appService.calculateTripFromAddress(dto);
  }
}
