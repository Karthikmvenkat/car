import 'package:dio/dio.dart';
import 'package:primedrive4u/core/api/car_json.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/env/app_env.dart';

/// Reads the catalogue the admin publishes.
///
/// Two calls, not one. `/vehicles` carries the specifications and nothing
/// else carries them; `/configurator/vehicles` carries the photograph and
/// nothing else carries that. They are joined on the slug.
class CatalogApi {
  CatalogApi({Dio? dio})
    : _dio =
          dio ??
          Dio(
            BaseOptions(
              baseUrl: AppEnv.apiBaseUrl,
              // A free host sleeps and takes most of a minute to wake, so
              // the usual few seconds would fail every first request of
              // the day.
              connectTimeout: const Duration(seconds: 60),
              receiveTimeout: const Duration(seconds: 30),
            ),
          );

  final Dio _dio;

  /// Every published car, newest first.
  Future<List<Car>> fetchCars() async {
    // Both at once: one is useless without the other, and a sleeping
    // host makes the wait worth halving.
    final listing = _dio.get<Map<String, dynamic>>('/vehicles');
    final images = _dio.get<List<dynamic>>('/configurator/vehicles');

    final vehicles =
        ((await listing).data?['vehicles'] as List<dynamic>? ?? <dynamic>[])
            .whereType<Map<String, dynamic>>()
            .toList();

    // Photographs, by slug. A car without one keeps the painted stand-in
    // rather than showing a gap.
    final photos = <String, String>{};
    for (final entry
        in ((await images).data ?? <dynamic>[])
            .whereType<Map<String, dynamic>>()) {
      final slug = entry['slug'];
      final url = entry['imageUrl'];
      if (slug is String && url is String && url.isNotEmpty) photos[slug] = url;
    }

    final cars = <Car>[];
    for (final vehicle in vehicles) {
      final car = carFromJson(vehicle, photoUrl: photos[vehicle['slug']]);
      if (car != null) cars.add(car);
    }
    return cars;
  }
}
