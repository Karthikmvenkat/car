import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/catalog/sample_catalog.dart';

/// The catalogue.
///
/// Backed by [SampleCatalog] today. When the endpoints in doc 05 section 4
/// exist this becomes a `FutureProvider` over the repository and the screens
/// gain their loading states; nothing else about the widget tree changes.
final carsProvider = Provider<List<Car>>((ref) => SampleCatalog.cars);

final carBySlugProvider = Provider.family<Car, String>(
  (ref, slug) => SampleCatalog.bySlug(slug),
);

/// Saved cars, keyed by slug.
///
/// Local only. Doc 05 section 2.9 adds the `SavedCar` table and doc 02
/// section 6 describes reconciling this set on sign-in.
class SavedCarsNotifier extends StateNotifier<Set<String>> {
  SavedCarsNotifier() : super(const {});

  void toggle(String slug) {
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
    if (state.length >= maxSlots) return false;
    state = [...state, slug];
    return true;
  }

  void remove(String slug) => state = state.where((s) => s != slug).toList();

  bool toggle(String slug) {
    if (state.contains(slug)) {
      remove(slug);
      return true;
    }
    return add(slug);
  }

  void clear() => state = const [];

  bool get isFull => state.length >= maxSlots;
}

final compareProvider = StateNotifierProvider<CompareNotifier, List<String>>(
  (ref) => CompareNotifier(),
);

/// Resolved cars currently in the comparison tray, in insertion order.
final compareCarsProvider = Provider<List<Car>>((ref) {
  final slugs = ref.watch(compareProvider);
  return slugs.map(SampleCatalog.bySlug).toList();
});
