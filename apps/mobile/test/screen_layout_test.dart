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

/// Each screen on its own, at three widths.
///
/// The shell test pumps all five branches at once, so an overflow anywhere
/// surfaces as an unattributed exception. These cases name the screen and the
/// width, which is what makes a layout failure actionable.
// The window widths, and the body widths those leave once the navigation
// rail has taken its 80dp. A screen never gets the whole window on a tablet,
// and testing only the window widths left that gap uncovered.
const _widths = <String, Size>{
  'phone 390': Size(390, 844),
  'tablet 834': Size(834, 1112),
  'tablet body 754': Size(754, 1112),
  'large 1280': Size(1280, 900),
  'large body 1200': Size(1200, 900),
};

Future<void> _pump(WidgetTester tester, Size size, Widget screen) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1.0;
  addTearDown(tester.view.reset);

  await tester.pumpWidget(
    ProviderScope(
      overrides: catalogOverrides,
      child: MaterialApp(theme: AppTheme.dark, home: screen),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  final screens = <String, Widget Function()>{
    // Home carries no Scaffold of its own: the shell provides it, and
    // the drawer hangs off that one. Pumped bare it would have no
    // Material ancestor, so it is given the Scaffold it has in the app.
    'Home': () => const Scaffold(body: HomeScreen()),
    'Explore': ExploreScreen.new,
    'Filters': FiltersScreen.new,
    'Compare': CompareScreen.new,
    'Saved': SavedScreen.new,
    'Profile': ProfileScreen.new,
    'Settings': SettingsScreen.new,
    'BodyTypes': BodyTypesScreen.new,
    'EvHybrid': EvHybridScreen.new,
    'About': AboutScreen.new,
    'HowItWorks': HowItWorksScreen.new,
    'Faqs': FaqsScreen.new,
    'CarDetails': () => const CarDetailsScreen(slug: 'hyundai-creta'),
  };

  for (final screen in screens.entries) {
    for (final width in _widths.entries) {
      testWidgets('${screen.key} lays out at ${width.key}', (tester) async {
        await _pump(tester, width.value, screen.value());
        expect(tester.takeException(), isNull);
      });
    }
  }
}
