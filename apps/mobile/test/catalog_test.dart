import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:primedrive4u/core/catalog/car.dart';
import 'package:primedrive4u/core/catalog/sample_catalog.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/state/filter_state.dart';

import 'fake_catalog.dart';

void main() {
  // SavedCarsNotifier and CompareNotifier fire a haptic when they change,
  // which goes out over a platform channel. These are plain unit tests, so
  // without a binding ServicesBinding.instance is null and every one of
  // them throws before it reaches its assertion. The binding makes the
  // channel a no-op rather than an error.
  TestWidgetsFlutterBinding.ensureInitialized();

  group('sample catalogue', () {
    test('every slug is unique', () {
      final slugs = SampleCatalog.cars.map((c) => c.slug).toList();
      expect(slugs.toSet().length, slugs.length);
    });

    test('price ranges are ordered and positive', () {
      for (final c in SampleCatalog.cars) {
        expect(c.priceMinPaise, greaterThan(0), reason: c.slug);
        expect(
          c.priceMaxPaise,
          greaterThanOrEqualTo(c.priceMinPaise),
          reason: c.slug,
        );
      }
    });

    test('variant prices sit inside the model range', () {
      for (final c in SampleCatalog.cars) {
        for (final v in c.variants) {
          expect(
            v.pricePaise,
            inInclusiveRange(c.priceMinPaise, c.priceMaxPaise),
            reason: '${c.slug} / ${v.name}',
          );
        }
      }
    });

    test('ratings are within range', () {
      for (final c in SampleCatalog.cars) {
        expect(c.rating, inInclusiveRange(0, 5), reason: c.slug);
      }
    });

    test('electric cars declare range and battery', () {
      for (final c in SampleCatalog.cars) {
        if (c.fuelTypes.contains(FuelType.electric)) {
          expect(c.rangeKm, isNotNull, reason: c.slug);
          expect(c.batteryKwh, isNotNull, reason: c.slug);
        }
      }
    });

    test('every body type has at least one model', () {
      for (final t in BodyType.values) {
        expect(SampleCatalog.countFor(t), greaterThan(0), reason: t.label);
      }
    });

    test('bySlug falls back rather than throwing', () {
      expect(SampleCatalog.bySlug('does-not-exist'), isNotNull);
    });
  });

  group('filters', () {
    late ProviderContainer container;

    // The catalogue is fetched now, so the container is given the fake
    // and waited on: read synchronously it would be empty, which is what
    // a screen sees for the first frame but not what these assert about.
    setUp(() async {
      container = ProviderContainer(overrides: catalogOverrides);
      await container.read(catalogProvider.future);
    });
    tearDown(() => container.dispose());

    test('no filters returns every car', () {
      expect(
        container.read(filteredCarsProvider).length,
        SampleCatalog.cars.length,
      );
    });

    test('body type narrows the list', () {
      container
          .read(carFiltersProvider.notifier)
          .toggleBodyType(BodyType.hatchback);
      final out = container.read(filteredCarsProvider);
      expect(out, isNotEmpty);
      expect(out.every((c) => c.bodyType == BodyType.hatchback), isTrue);
    });

    test('fuel filter matches cars offering that fuel', () {
      container.read(carFiltersProvider.notifier).toggleFuel(FuelType.electric);
      final out = container.read(filteredCarsProvider);
      expect(out, isNotEmpty);
      expect(out.every((c) => c.fuelTypes.contains(FuelType.electric)), isTrue);
    });

    test('query matches brand and model', () {
      container.read(carFiltersProvider.notifier).setQuery('creta');
      final out = container.read(filteredCarsProvider);
      expect(out.length, 1);
      expect(out.first.slug, 'hyundai-creta');
    });

    test('query is case insensitive', () {
      container.read(carFiltersProvider.notifier).setQuery('HYUNDAI');
      expect(container.read(filteredCarsProvider), isNotEmpty);
    });

    test('price filter uses range overlap, not just the floor', () {
      // A car whose range straddles the ceiling must still match.
      container
          .read(carFiltersProvider.notifier)
          .setPriceRange(0, 9 * 10000000);
      final out = container.read(filteredCarsProvider);
      expect(out, isNotEmpty);
      expect(out.every((c) => c.priceMinPaise <= 9 * 10000000), isTrue);
    });

    test('seating filter keeps only larger cars', () {
      container.read(carFiltersProvider.notifier).setMinSeating(7);
      final out = container.read(filteredCarsProvider);
      expect(out, isNotEmpty);
      expect(out.every((c) => c.seating >= 7), isTrue);
    });

    test('activeCount counts filters but not the query', () {
      final n = container.read(carFiltersProvider.notifier)..setQuery('creta');
      expect(container.read(carFiltersProvider).activeCount, 0);
      n.toggleBodyType(BodyType.suv);
      expect(container.read(carFiltersProvider).activeCount, 1);
    });

    test('clearAll keeps the query', () {
      container.read(carFiltersProvider.notifier)
        ..setQuery('nexon')
        ..toggleBodyType(BodyType.suv)
        ..clearAll();
      expect(container.read(carFiltersProvider).query, 'nexon');
      expect(container.read(carFiltersProvider).activeCount, 0);
    });

    test('sorting by price ascends', () {
      container.read(carFiltersProvider.notifier).setSort(CarSort.priceLowHigh);
      final out = container.read(filteredCarsProvider);
      for (var i = 1; i < out.length; i++) {
        expect(
          out[i].priceMinPaise,
          greaterThanOrEqualTo(out[i - 1].priceMinPaise),
        );
      }
    });

    test('contradictory filters yield an empty list, not an error', () {
      container.read(carFiltersProvider.notifier)
        ..toggleBodyType(BodyType.convertible)
        ..toggleFuel(FuelType.electric);
      expect(container.read(filteredCarsProvider), isEmpty);
    });
  });

  group('compare tray', () {
    late ProviderContainer container;

    // The catalogue is fetched now, so the container is given the fake
    // and waited on: read synchronously it would be empty, which is what
    // a screen sees for the first frame but not what these assert about.
    setUp(() async {
      container = ProviderContainer(overrides: catalogOverrides);
      await container.read(catalogProvider.future);
    });
    tearDown(() => container.dispose());

    test('caps at four and reports refusal', () {
      final n = container.read(compareProvider.notifier);
      for (final slug in SampleCatalog.cars.take(4).map((c) => c.slug)) {
        expect(n.add(slug), isTrue);
      }
      expect(n.isFull, isTrue);
      expect(n.add(SampleCatalog.cars[5].slug), isFalse);
      expect(container.read(compareProvider).length, 4);
    });

    test('adding a car already present is a no-op that succeeds', () {
      final n = container.read(compareProvider.notifier);
      expect(n.add('hyundai-creta'), isTrue);
      expect(n.add('hyundai-creta'), isTrue);
      expect(container.read(compareProvider).length, 1);
    });

    test('toggle removes', () {
      container.read(compareProvider.notifier)
        ..add('tata-nexon')
        ..toggle('tata-nexon');
      expect(container.read(compareProvider), isEmpty);
    });

    test('preserves insertion order', () {
      container.read(compareProvider.notifier)
        ..add('tata-nexon')
        ..add('hyundai-creta');
      expect(container.read(compareCarsProvider).map((c) => c.slug).toList(), [
        'tata-nexon',
        'hyundai-creta',
      ]);
    });
  });

  group('saved cars', () {
    test('toggle adds then removes', () {
      final container = ProviderContainer();
      addTearDown(container.dispose);
      final n = container.read(savedCarsProvider.notifier)
        ..toggle('hyundai-creta');
      expect(container.read(savedCarsProvider), contains('hyundai-creta'));
      n.toggle('hyundai-creta');
      expect(container.read(savedCarsProvider), isEmpty);
    });
  });
}
