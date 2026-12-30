import 'package:material_ui/material_ui.dart';

/// Powertrain, mirroring the FuelType enum in doc 05 section 2.1.
enum FuelType {
  petrol('Petrol'),
  diesel('Diesel'),
  cng('CNG'),
  electric('Electric'),
  hybrid('Hybrid');

  const FuelType(this.label);
  final String label;

  bool get isElectrified => this == electric || this == hybrid;
}

enum TransmissionType {
  manual('Manual', 'MT'),
  automatic('Automatic', 'AT');

  const TransmissionType(this.label, this.short);
  final String label;
  final String short;
}

enum BodyType {
  suv('SUV'),
  hatchback('Hatchback'),
  sedan('Sedan'),
  muv('MUV'),
  coupe('Coupe'),
  convertible('Convertible');

  const BodyType(this.label);
  final String label;
}

enum LaunchStatus {
  onSale('On sale'),
  newLaunch('New Launch'),
  upcoming('Upcoming');

  const LaunchStatus(this.label);
  final String label;
}

/// A variant of a model line.
@immutable
class CarVariant {
  const CarVariant({
    required this.name,
    required this.pricePaise,
    required this.fuelType,
    required this.transmission,
    this.highlight,
  });

  final String name;
  final int pricePaise;
  final FuelType fuelType;
  final TransmissionType transmission;

  /// The one thing that distinguishes this variant, for the Variants tab.
  final String? highlight;
}

/// One row of the comparison matrix. Values are index-aligned with the cars
/// being compared; [higherIsBetter] drives the winning-cell highlight.
@immutable
class SpecRow {
  const SpecRow({
    required this.key,
    required this.label,
    required this.value,
    this.unit,
    this.numeric,
    this.higherIsBetter,
  });

  final String key;
  final String label;
  final String value;
  final String? unit;
  final double? numeric;
  final bool? higherIsBetter;
}

@immutable
class SpecGroup {
  const SpecGroup({required this.name, required this.rows});
  final String name;
  final List<SpecRow> rows;
}

/// One photograph of a model, in one of its factory colours.
///
/// Mirrors the ModelMedia row of doc 05 section 2.4, minus the fields no
/// screen reads yet.
@immutable
class CarImage {
  const CarImage({required this.url, required this.colour});

  final String url;

  /// The manufacturer's name for the paint, shown under the gallery.
  final String colour;
}

/// A model line — what the app browses. Not an individual car for sale.
@immutable
class Car {
  const Car({
    required this.slug,
    required this.brand,
    required this.name,
    required this.bodyType,
    required this.priceMinPaise,
    required this.priceMaxPaise,
    required this.rating,
    required this.ratingCount,
    required this.fuelTypes,
    required this.transmissions,
    required this.engine,
    required this.mileage,
    required this.seating,
    required this.bootSpaceL,
    required this.safetyRating,
    required this.powerPs,
    required this.accent,
    required this.variants,
    required this.specGroups,
    this.launchStatus = LaunchStatus.onSale,
    this.popularity = 0,
    this.rangeKm,
    this.batteryKwh,
    this.description = '',
    this.photos = const [],
  });

  final String slug;
  final String brand;
  final String name;
  final BodyType bodyType;
  final int priceMinPaise;
  final int priceMaxPaise;
  final double rating;
  final int ratingCount;
  final List<FuelType> fuelTypes;
  final List<TransmissionType> transmissions;
  final String engine;
  final String mileage;
  final int seating;
  final int bootSpaceL;
  final int safetyRating;
  final int powerPs;
  final LaunchStatus launchStatus;
  final int popularity;
  final String description;

  /// Photography, hero first. Empty when no photograph has been cleared for
  /// this model, which every call site has to cope with.
  final List<CarImage> photos;

  /// Electric and hybrid only.
  final int? rangeKm;
  final double? batteryKwh;

  /// Stand-in for photography: the body colour used by the placeholder
  /// renderer until licensed imagery is cleared (doc 01 risk R2).
  final Color accent;

  final List<CarVariant> variants;
  final List<SpecGroup> specGroups;

  String get displayName => '$brand $name';

  /// The hero shot, or null when this model has no photography.
  CarImage? get heroImage => photos.isEmpty ? null : photos.first;

  bool get isElectrified => fuelTypes.any((f) => f.isElectrified);

  String get transmissionLabel => transmissions.map((t) => t.short).join(' / ');

  String get fuelLabel => fuelTypes.map((f) => f.label).join(' / ');
}
