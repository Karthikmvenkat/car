@Tags(['screenshots'])
library;

import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/services.dart' show FontLoader;

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/features/body_type/presentation/body_types_screen.dart';
import 'package:primedrive4u/features/car_details/presentation/car_details_screen.dart';
import 'package:primedrive4u/features/compare/presentation/compare_screen.dart';
import 'package:primedrive4u/features/content/presentation/about_screen.dart';
import 'package:primedrive4u/features/content/presentation/faqs_screen.dart';
import 'package:primedrive4u/features/content/presentation/how_it_works_screen.dart';
import 'package:primedrive4u/features/ev_hybrid/presentation/ev_hybrid_screen.dart';
import 'package:primedrive4u/features/explore/presentation/explore_screen.dart';
import 'package:primedrive4u/features/explore/presentation/filters_screen.dart';
import 'package:primedrive4u/features/home/presentation/home_screen.dart';
import 'package:primedrive4u/features/profile/presentation/profile_screen.dart';
import 'package:primedrive4u/features/profile/presentation/settings_screen.dart';
import 'package:primedrive4u/features/saved/presentation/saved_screen.dart';

import 'fake_catalog.dart';

/// Renders every screen to a PNG so the interface can be looked at without a
/// device. Run with `flutter test --update-goldens --tags screenshots`; the
/// images land in test/screenshots and CI uploads them.
///
/// These assert nothing. They exist to produce pictures.

/// Without this the test font is Ahem and every glyph is a filled box, which
/// would make the screenshots useless.
Future<void> _loadInter(String weight) async {
  final loader = FontLoader('Inter');
  final bytes = await File('assets/fonts/Inter-$weight.ttf').readAsBytes();
  loader.addFont(Future.value(ByteData.view(bytes.buffer)));
  await loader.load();
}

Future<void> _loadFonts() async {
  for (final w in ['Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold']) {
    await _loadInter(w);
  }
}

Future<void> _shoot(
  WidgetTester tester,
  String name,
  Widget screen, {
  Size logical = const Size(390, 844),
}) async {
  const dpr = 2.0;
  tester.view.physicalSize = logical * dpr;
  tester.view.devicePixelRatio = dpr;
  addTearDown(tester.view.reset);

  await tester.pumpWidget(
    ProviderScope(
      overrides: catalogOverrides,
      child: MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: AppTheme.dark,
        home: screen,
      ),
    ),
  );
  await tester.pumpAndSettle();

  await expectLater(
    find.byType(MaterialApp),
    matchesGoldenFile('screenshots/$name.png'),
  );
}

void main() {
  setUpAll(_loadFonts);

  final screens = <String, Widget Function()>{
    // Home has no Scaffold of its own; the shell provides it.
    '01-home': () => const Scaffold(body: HomeScreen()),
    '02-explore': ExploreScreen.new,
    '03-filters': FiltersScreen.new,
    '04-car-details': () => const CarDetailsScreen(slug: 'hyundai-creta'),
    '05-compare': CompareScreen.new,
    '06-saved': SavedScreen.new,
    '07-body-types': BodyTypesScreen.new,
    '08-ev-hybrid': EvHybridScreen.new,
    '09-profile': ProfileScreen.new,
    '10-settings': SettingsScreen.new,
    '11-about': AboutScreen.new,
    '12-how-it-works': HowItWorksScreen.new,
    '13-faqs': FaqsScreen.new,
  };

  for (final s in screens.entries) {
    testWidgets('shoot ${s.key}', (tester) async {
      await _shoot(tester, s.key, s.value());
    });
  }

  testWidgets('shoot 14-home-tablet', (tester) async {
    await _shoot(
      tester,
      '14-home-tablet',
      const Scaffold(body: HomeScreen()),
      logical: const Size(834, 1112),
    );
  });
}
