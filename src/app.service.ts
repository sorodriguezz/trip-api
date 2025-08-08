import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TripAddressRequestDto, TripRequestDto } from './request.dto';

interface MapboxDirectionsResponse {
  routes: {
    weight_name: string;
    weight: number;
    duration: number;
    distance: number;
    legs: [];
  }[];
  waypoints: [
    { distance: number; name: string; location: [] },
    { distance: number; name: string; location: [] },
  ];
  code: string;
  uuid: string;
}

interface GeoCodeAddress {
  type: string;
  query: string[];
  features: {
    id: string;
    type: string;
    place_type: string[];
    relevance: number;
    properties: { accuracy: 'street' };
    text: string;
    place_name: string;
    center: number[];
    geometry: { type: 'Point'; coordinates: [] };
    context: [[], [], [], [], []];
  }[];
  attribution: string;
}

interface MapboxGeocodeResponse {
  routes: {
    weight_name: string;
    weight: number;
    duration: number;
    distance: number;
    legs: [];
  }[];
  waypoints: { distance: number; name: string; location: [] }[];
  code: string;
  uuid: string;
}

@Injectable()
export class AppService {
  private readonly token: string;

  constructor(
    private readonly _configService: ConfigService,
    private readonly http: HttpService,
  ) {
    this.token = String(this._configService.get('MAPBOX_ACCESS_TOKEN'));
  }

  async calculateTrip(dto: TripRequestDto) {
    const directionOrigin = `${dto.origin.longitud},${dto.origin.latitud}`;
    const directionDestination = `${dto.destination.longitud},${dto.destination.latitud}`;

    const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${directionOrigin};${directionDestination}`;

    const response = await this.http.axiosRef.get(url, {
      params: {
        access_token: this.token,
        alternatives: false,
        overview: 'false',
        steps: 'false',
        language: 'es',
      },
    });

    const data = response.data as MapboxDirectionsResponse;
    const route = data.routes[0];

    const distanceMeters: number = route.distance;
    const distanceKm = distanceMeters / 1_000;

    const baseCost = distanceKm * dto.precioPorKm;
    const total = baseCost + dto.precioBase;

    const durationSec = Math.round(route.duration ?? 0);
    const horas = Math.floor(durationSec / 3_600);
    const minutos = Math.floor((durationSec % 3_600) / 60);
    const segundos = durationSec % 60;
    const duration_hhmmss = [horas, minutos, segundos]
      .map((n) => String(n).padStart(2, '0'))
      .join(':');

    return {
      distanciaKm: +distanceKm.toFixed(2),
      costoCombustiblePorLitro: +baseCost.toFixed(0),
      precioBase: +dto.precioBase,
      total: +total.toFixed(0),
      duracionViaje: duration_hhmmss,
    };
  }

  private async geocodeAddress(
    street: string,
    commune: string,
    region: string,
  ) {
    const query = encodeURIComponent(`${street}, ${commune}, ${region}, Chile`);

    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${query}.json`;

    const resp = await this.http.axiosRef.get(url, {
      params: {
        country: 'CL',
        limit: 1,
        access_token: this.token,
        language: 'es',
      },
    });

    const data = resp.data as GeoCodeAddress;
    const features = data.features;

    const [lng, lat] = features[0].center;
    return { latitud: lat, longitud: lng };
  }

  async calculateTripFromAddress(dto: TripAddressRequestDto) {
    const coordenadasOrigen = await this.geocodeAddress(
      dto.origen.street,
      dto.origen.commune,
      dto.origen.region,
    );
    const coordenadasDestino = await this.geocodeAddress(
      dto.destino.street,
      dto.destino.commune,
      dto.destino.region,
    );

    const originStr = `${coordenadasOrigen.longitud},${coordenadasOrigen.latitud}`;
    const destStr = `${coordenadasDestino.longitud},${coordenadasDestino.latitud}`;
    const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${originStr};${destStr}`;

    const resp = await this.http.axiosRef.get(url, {
      params: {
        alternatives: false,
        overview: false,
        steps: false,
        access_token: this.token,
      },
    });

    const data = resp.data as MapboxGeocodeResponse;
    const routes = data.routes;

    const distanceMeters: number = routes[0].distance;
    const distanceKm = distanceMeters / 1_000;

    const baseCost = distanceKm * dto.precioPorKm;
    const total = baseCost + dto.precioBase;

    const durationSec = Math.round(routes[0].duration ?? 0);
    const horas = Math.floor(durationSec / 3_600);
    const minutos = Math.floor((durationSec % 3_600) / 60);
    const segundos = durationSec % 60;
    const duration_hhmmss = [horas, minutos, segundos]
      .map((n) => String(n).padStart(2, '0'))
      .join(':');

    return {
      distanciaKm: +distanceKm.toFixed(2),
      costoCombustiblePorLitro: +baseCost.toFixed(0),
      precioBase: +dto.precioBase,
      total: +total.toFixed(0),
      duracionViaje: duration_hhmmss,
    };
  }
}
