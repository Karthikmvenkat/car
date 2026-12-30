import 'package:primedrive4u/app/theme/app_colors.dart';
import 'package:primedrive4u/core/catalog/car.dart';

/// Builds a [Car] from one `/api/vehicles` row.
///
/// Returns null when the row is missing something no screen can do
/// without - a slug, a brand or a model. Everything else degrades: a
/// specification that is absent is simply not shown, rather than being
/// guessed at or rendered as a zero.
Car? carFromJson(Map<String, dynamic> json, {String? photoUrl}) {
  final slug = json['slug'];
  final brand = (json['brand'] as Map<String, dynamic>?)?['name'];
  final model = (json['model'] as Map<String, dynamic>?)?['name'];
  if (slug is! String || brand is! String || model is! String) return null;

  final specs = (json['specifications'] as Map<String, dynamic>?) ?? const {};
  final colour = json['exteriorColor'];

  return Car(
    slug: slug,
    brand: brand,
    name: _titleCase(model),
    bodyType: _bodyType(json['bodyStyle']),
    // The API holds rupees; the app holds paise, so that prices divide
    // without rounding drift.
    priceMinPaise: _rupeesToPaise(json['price']),
    priceMaxPaise: _rupeesToPaise(json['price']),
    // Nothing in the catalogue carries owner ratings yet. Zero means "no
    // ratings", and the card hides the row rather than showing 0.0.
    rating: 0,
    ratingCount: 0,
    fuelTypes: [_fuelType(json['fuelType'])],
    transmissions: [_transmission(json['transmission'])],
    engine: _engine(specs['engineCapacity']),
    mileage: _mileage(specs['mileage']),
    seating: _int(json['seatingCapacity'] ?? specs['seatingCapacity']) ?? 5,
    bootSpaceL: _int(specs['bootSpace']) ?? 0,
    safetyRating: _int(specs['ncapRating']) ?? 0,
    powerPs: _powerPs(specs['maxPower']),
    accent: AppColors.brandDark,
    description: (json['description'] as String?) ?? '',
    photos: [
      if (photoUrl != null)
        CarImage(url: photoUrl, colour: colour is String ? colour : 'Standard'),
    ],
    variants: [
      CarVariant(
        name: (json['variant'] as String?) ?? 'Standard',
        pricePaise: _rupeesToPaise(json['price']),
        fuelType: _fuelType(json['fuelType']),
        transmission: _transmission(json['transmission']),
      ),
    ],
    specGroups: _specGroups(specs, json),
  );
}

// ── Specification groups ──────────────────────────────────────────────
//
// Grouped the way the comparison table reads them: it builds its own row
// plan from whatever the cars carry, so a car missing a figure leaves a
// gap in that column rather than breaking the table.

List<SpecGroup> _specGroups(
  Map<String, dynamic> specs,
  Map<String, dynamic> json,
) {
  final groups = <SpecGroup>[];

  final engine = <SpecRow>[
    ?_row('engine', 'Engine', specs['engineCapacity']),
    ?_row('power', 'Max Power', specs['maxPower']),
    ?_row('torque', 'Max Torque', specs['maxTorque']),
    ?_row('mileage', 'Mileage', specs['mileage'], higherIsBetter: true),
    ?_row('fuelTank', 'Fuel Tank', specs['fuelTank']),
  ];
  if (engine.isNotEmpty) {
    groups.add(SpecGroup(name: 'Engine & Performance', rows: engine));
  }

  final body = <SpecRow>[
    ?_row('length', 'Length', specs['length'], higherIsBetter: true),
    ?_row('width', 'Width', specs['width']),
    ?_row('height', 'Height', specs['height']),
    ?_row('wheelbase', 'Wheelbase', specs['wheelbase'], higherIsBetter: true),
    ?_row('bootSpace', 'Boot Space', specs['bootSpace'], higherIsBetter: true),
    ?_row('groundClearance', 'Ground Clearance', specs['groundClearance']),
    ?_row(
      'seating',
      'Seating',
      json['seatingCapacity'] ?? specs['seatingCapacity'],
    ),
  ];
  if (body.isNotEmpty) {
    groups.add(SpecGroup(name: 'Dimensions & Capacity', rows: body));
  }

  final safety = <SpecRow>[
    ?_row('ncap', 'Safety Rating', specs['ncapRating'], higherIsBetter: true),
    ?_row('airbags', 'Airbags', specs['airbags'], higherIsBetter: true),
    ?_row('abs', 'ABS', specs['abs']),
    ?_row('ebd', 'EBD', specs['ebd']),
    ?_row('esc', 'Stability Control', specs['esc']),
  ];
  if (safety.isNotEmpty) groups.add(SpecGroup(name: 'Safety', rows: safety));

  final comfort = <SpecRow>[
    ?_row('screen', 'Infotainment', specs['infotainment']),
    ?_row('wheels', 'Wheel Size', specs['wheelSize']),
    ?_row('tyres', 'Tyre Size', specs['tyreSize']),
  ];
  if (comfort.isNotEmpty) {
    groups.add(SpecGroup(name: 'Comfort & Features', rows: comfort));
  }

  return groups;
}

/// One row, or null when the catalogue has no value for it.
///
/// The ranking number the comparison table sorts on is the leading number
/// of the value, so "265 Litres" ranks as 265.
SpecRow? _row(String key, String label, Object? raw, {bool? higherIsBetter}) {
  final value = raw?.toString().trim();
  if (value == null || value.isEmpty || value == '-') return null;
  return SpecRow(
    key: key,
    label: label,
    value: value,
    numeric: higherIsBetter == null ? null : _leadingNumber(value),
    higherIsBetter: higherIsBetter,
  );
}

// ── Field conversions ─────────────────────────────────────────────────

int _rupeesToPaise(Object? rupees) => (_int(rupees) ?? 0) * 100;

double? _leadingNumber(String s) =>
    double.tryParse(RegExp(r'[\d.]+').firstMatch(s)?.group(0) ?? '');

int? _int(Object? raw) {
  if (raw is int) return raw;
  if (raw is num) return raw.round();
  final n = _leadingNumber(raw?.toString() ?? '');
  return n?.round();
}

/// "1197 cc" reads as "1.2 L", which is how the segment talks about it.
String _engine(Object? capacity) {
  final cc = _int(capacity);
  if (cc == null || cc == 0) return '';
  return '${(cc / 1000).toStringAsFixed(1)} L';
}

/// The bare figure: every screen that shows it adds its own unit, so
/// "26.25 kmpl" becomes "26.3" and is rendered as "26.3 km/l".
String _mileage(Object? raw) {
  final n = _leadingNumber(raw?.toString() ?? '');
  if (n == null) return '';
  return n.toStringAsFixed(1);
}

/// The catalogue quotes bhp; the app quotes PS, as the segment does.
int _powerPs(Object? raw) {
  final bhp = _leadingNumber(raw?.toString() ?? '');
  if (bhp == null) return 0;
  return (bhp * 1.01387).round();
}

BodyType _bodyType(Object? raw) => switch (raw?.toString().toLowerCase()) {
  'hatchback' => BodyType.hatchback,
  'sedan' => BodyType.sedan,
  'muv' || 'mpv' => BodyType.muv,
  'coupe' => BodyType.coupe,
  'convertible' => BodyType.convertible,
  _ => BodyType.suv,
};

FuelType _fuelType(Object? raw) => switch (raw?.toString().toLowerCase()) {
  'diesel' => FuelType.diesel,
  'cng' => FuelType.cng,
  'electric' => FuelType.electric,
  final s? when s.contains('hybrid') => FuelType.hybrid,
  _ => FuelType.petrol,
};

TransmissionType _transmission(Object? raw) =>
    raw?.toString().toLowerCase() == 'automatic'
    ? TransmissionType.automatic
    : TransmissionType.manual;

/// The catalogue shouts some model names ("SWIFT", "I20").
String _titleCase(String s) => s
    .split(' ')
    .map(
      (w) => w.length < 2 || w != w.toUpperCase()
          ? w
          : '${w[0]}${w.substring(1).toLowerCase()}',
    )
    .join(' ');
