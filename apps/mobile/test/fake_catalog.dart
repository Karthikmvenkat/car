import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:primedrive4u/core/api/catalog_api.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/catalog/sample_catalog.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';

/// The catalogue, without the network.
///
/// [SampleCatalog] is test data now that the app reads the real catalogue
/// over HTTP. It is a wider spread of cars than the live catalogue holds -
/// electric, hybrid, every body type - which is what layout tests want: it
/// exercises the cases the screens have to survive rather than whichever
/// cars happen to be published today.
class FakeCatalogApi implements CatalogApi {
  @override
  Future<List<Car>> fetchCars() async => SampleCatalog.cars;
}

/// Pass to a ProviderScope so screens render without a request.
List<Override> get catalogOverrides => [
  catalogApiProvider.overrideWithValue(FakeCatalogApi()),
];
