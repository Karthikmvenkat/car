import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/catalog/sample_catalog.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';

enum CarSort {
  popularity('Popularity'),
  priceLowHigh('Price: low to high'),
  priceHighLow('Price: high to low'),
  rating('Rating'),
  mileage('Mileage');

  const CarSort(this.label);
  final String label;
}

/// Everything the Explore list filters on, per doc 01 FR-03.
class CarFilters {
  const CarFilters({
    this.query = '',
    this.bodyTypes = const {},
    this.fuelTypes = const {},
    this.transmissions = const {},
    this.brands = const {},
    this.minPricePaise,
    this.maxPricePaise,
    this.minSeating,
    this.sort = CarSort.popularity,
  });

  final String query;
  final Set<BodyType> bodyTypes;
  final Set<FuelType> fuelTypes;
  final Set<TransmissionType> transmissions;
  final Set<String> brands;
  final int? minPricePaise;
  final int? maxPricePaise;
  final int? minSeating;
  final CarSort sort;

  /// Count shown on the Filters button badge. Sort is not a filter.
  int get activeCount =>
      bodyTypes.length +
      fuelTypes.length +
      transmissions.length +
      brands.length +
      (minPricePaise != null || maxPricePaise != null ? 1 : 0) +
      (minSeating != null ? 1 : 0);

  bool get isEmpty => activeCount == 0 && query.isEmpty;

  CarFilters copyWith({
    String? query,
    Set<BodyType>? bodyTypes,
    Set<FuelType>? fuelTypes,
    Set<TransmissionType>? transmissions,
    Set<String>? brands,
    int? minPricePaise,
    int? maxPricePaise,
    int? minSeating,
    CarSort? sort,
    bool clearPrice = false,
    bool clearSeating = false,
  }) {
    return CarFilters(
      query: query ?? this.query,
      bodyTypes: bodyTypes ?? this.bodyTypes,
      fuelTypes: fuelTypes ?? this.fuelTypes,
      transmissions: transmissions ?? this.transmissions,
      brands: brands ?? this.brands,
      minPricePaise: clearPrice ? null : (minPricePaise ?? this.minPricePaise),
      maxPricePaise: clearPrice ? null : (maxPricePaise ?? this.maxPricePaise),
      minSeating: clearSeating ? null : (minSeating ?? this.minSeating),
      sort: sort ?? this.sort,
    );
  }
}

class CarFiltersNotifier extends StateNotifier<CarFilters> {
  CarFiltersNotifier() : super(const CarFilters());

  void setQuery(String q) => state = state.copyWith(query: q);
  void setSort(CarSort s) => state = state.copyWith(sort: s);

  void toggleBodyType(BodyType t) =>
      state = state.copyWith(bodyTypes: _toggled(state.bodyTypes, t));

  void toggleFuel(FuelType t) =>
      state = state.copyWith(fuelTypes: _toggled(state.fuelTypes, t));

  void toggleTransmission(TransmissionType t) =>
      state = state.copyWith(transmissions: _toggled(state.transmissions, t));

  void toggleBrand(String b) =>
      state = state.copyWith(brands: _toggled(state.brands, b));

  void setPriceRange(int? min, int? max) {
    state = min == null && max == null
        ? state.copyWith(clearPrice: true)
        : state.copyWith(minPricePaise: min, maxPricePaise: max);
  }

  void setMinSeating(int? seats) {
    state = seats == null
        ? state.copyWith(clearSeating: true)
        : state.copyWith(minSeating: seats);
  }

  /// Clears filters but keeps the query, which lives in the search field.
  void clearAll() => state = CarFilters(query: state.query);

  static Set<T> _toggled<T>(Set<T> current, T value) => current.contains(value)
      ? ({...current}..remove(value))
      : {...current, value};
}

final carFiltersProvider =
    StateNotifierProvider<CarFiltersNotifier, CarFilters>(
      (ref) => CarFiltersNotifier(),
    );

/// Explore's result list: filter, then sort.
/// Explore's result list: filter, then sort.
final filteredCarsProvider = Provider<List<Car>>((ref) {
  final f = ref.watch(carFiltersProvider);
  final cars = ref.watch(carsProvider);
  final q = f.query.trim().toLowerCase();

  bool matches(Car c) {
    if (q.isNotEmpty) {
      final haystack = '${c.brand} ${c.name} ${c.bodyType.label} ${c.fuelLabel}'
          .toLowerCase();
      if (!haystack.contains(q)) return false;
    }
    if (f.bodyTypes.isNotEmpty && !f.bodyTypes.contains(c.bodyType)) {
      return false;
    }
    if (f.fuelTypes.isNotEmpty && !c.fuelTypes.any(f.fuelTypes.contains)) {
      return false;
    }
    if (f.transmissions.isNotEmpty &&
        !c.transmissions.any(f.transmissions.contains)) {
      return false;
    }
    if (f.brands.isNotEmpty && !f.brands.contains(c.brand)) return false;
    if (f.minPricePaise != null && c.priceMaxPaise < f.minPricePaise!) {
      return false;
    }
    if (f.maxPricePaise != null && c.priceMinPaise > f.maxPricePaise!) {
      return false;
    }
    if (f.minSeating != null && c.seating < f.minSeating!) return false;
    return true;
  }

  int Function(Car, Car) comparator() => switch (f.sort) {
    CarSort.popularity => (a, b) => b.popularity.compareTo(a.popularity),
    CarSort.priceLowHigh => (a, b) => a.priceMinPaise.compareTo(
      b.priceMinPaise,
    ),
    CarSort.priceHighLow => (a, b) => b.priceMinPaise.compareTo(
      a.priceMinPaise,
    ),
    CarSort.rating => (a, b) => b.rating.compareTo(a.rating),
    CarSort.mileage => (a, b) => (double.tryParse(b.mileage) ?? 0).compareTo(
      double.tryParse(a.mileage) ?? 0,
    ),
  };

  return cars.where(matches).toList()..sort(comparator());
});

/// Brands that appear in the catalogue, for the Filters sheet.
final brandsProvider = Provider<List<String>>((ref) {
  final set = SampleCatalog.cars.map((c) => c.brand).toSet().toList()..sort();
  return set;
});
