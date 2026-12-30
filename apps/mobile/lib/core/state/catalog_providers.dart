import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:primedrive4u/core/api/catalog_api.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/haptics/app_haptics.dart';

final catalogApiProvider = Provider<CatalogApi>((ref) => CatalogApi());

/// The catalogue, as the admin publishes it.
///
/// This is the only place the app learns what cars exist. There is no
/// fallback to the sample list: showing cars that are not in the
/// catalogue would be worse than showing that the catalogue could not be
/// reached, because nothing on the screen would say which it was.
class CatalogNotifier extends AsyncNotifier<List<Car>> {
  @override
  Future<List<Car>> build() => ref.read(catalogApiProvider).fetchCars();

  /// Fetch again, keeping what is on screen until the new list arrives.
  Future<void> refresh() async {
    state = await AsyncValue.guard(
      () => ref.read(catalogApiProvider).fetchCars(),
    );
  }
}

final catalogProvider = AsyncNotifierProvider<CatalogNotifier, List<Car>>(
  CatalogNotifier.new,
);

/// The cars, or an empty list while they are still being fetched.
///
/// Screens read this rather than the AsyncValue, and show their loading
/// and error states through CatalogGate, which wraps them. That keeps the
/// filtering and sorting in each screen written against a plain list.
final carsProvider = Provider<List<Car>>(
  (ref) => ref.watch(catalogProvider).valueOrNull ?? const <Car>[],
);

/// One car, or null when the catalogue has not loaded or does not hold it.
///
/// Nullable, unlike the sample catalogue it replaces: that one answered a
/// slug it did not know with the first car on the list, which on a shared
/// link would have shown someone a car they had never asked about.
final carBySlugProvider = Provider.family<Car?, String>((ref, slug) {
  for (final car in ref.watch(carsProvider)) {
    if (car.slug == slug) return car;
  }
  return null;
});

/// Saved cars, keyed by slug.
///
/// Local only. Doc 05 section 2.9 adds the `SavedCar` table and doc 02
/// section 6 describes reconciling this set on sign-in.
class SavedCarsNotifier extends StateNotifier<Set<String>> {
  SavedCarsNotifier() : super(const {});

  /// The haptic lives here rather than at the call sites. Five screens
  /// can save a car; all five must feel identical, and one of them is a
  /// swipe rather than a tap.
  void toggle(String slug) {
    AppHaptics.toggle();
    state = state.contains(slug)
        ? ({...state}..remove(slug))
        : {...state, slug};
  }

  bool contains(String slug) => state.contains(slug);
}

final savedCarsProvider = StateNotifierProvider<SavedCarsNotifier, Set<String>>(
  (ref) => SavedCarsNotifier(),
);

/// The comparison tray.
///
/// Capped at four, which is the widest the matrix stays readable on an
/// expanded layout (doc 04 section 2.1).
class CompareNotifier extends StateNotifier<List<String>> {
  CompareNotifier() : super(const []);

  static const int maxSlots = 4;

  /// Returns false when the tray is already full.
  bool add(String slug) {
    if (state.contains(slug)) return true;
    if (state.length >= maxSlots) {
      // Refusal has its own feel, so a full tray reads as "no" before the
      // snackbar is read.
      AppHaptics.refuse();
      return false;
    }
    AppHaptics.toggle();
    state = [...state, slug];
    return true;
  }

  void remove(String slug) {
    AppHaptics.toggle();
    state = state.where((s) => s != slug).toList();
  }

  bool toggle(String slug) {
    if (state.contains(slug)) {
      remove(slug);
      return true;
    }
    return add(slug);
  }

  void clear() {
    AppHaptics.toggle();
    state = const [];
  }

  bool get isFull => state.length >= maxSlots;
}

final compareProvider = StateNotifierProvider<CompareNotifier, List<String>>(
  (ref) => CompareNotifier(),
);

/// Resolved cars currently in the comparison tray, in insertion order.
///
/// A slug the catalogue no longer holds is dropped rather than resolved to
/// some other car: a model can be withdrawn while it sits in the tray.
final compareCarsProvider = Provider<List<Car>>((ref) {
  final cars = <Car>[];
  for (final slug in ref.watch(compareProvider)) {
    final car = ref.watch(carBySlugProvider(slug));
    if (car != null) cars.add(car);
  }
  return cars;
});
