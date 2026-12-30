import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/app.dart';
import 'package:primedrive4u/app/router/app_router.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/shell/app_shell.dart';

import 'fake_catalog.dart';

Future<void> _pumpAt(WidgetTester tester, Size size) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1.0;
  addTearDown(tester.view.reset);

  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        ...catalogOverrides,
        routerProvider.overrideWithValue(createRouter()),
      ],
      child: const PrimeDrive4UApp(),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('phone width uses the bottom navigation bar', (tester) async {
    await _pumpAt(tester, const Size(390, 844));

    expect(find.byType(AppBottomBar), findsOneWidget);
    expect(find.byType(NavigationRail), findsNothing);
  });

  testWidgets('tablet width uses a navigation rail', (tester) async {
    await _pumpAt(tester, const Size(834, 1112));

    expect(find.byType(NavigationRail), findsOneWidget);
    expect(find.byType(AppBottomBar), findsNothing);
  });

  testWidgets('large tablet extends the rail', (tester) async {
    await _pumpAt(tester, const Size(1280, 900));

    final rail = tester.widget<NavigationRail>(find.byType(NavigationRail));
    expect(rail.extended, isTrue);
  });

  testWidgets('all five destinations are present on the phone layout', (
    tester,
  ) async {
    await _pumpAt(tester, const Size(390, 844));
    for (final label in ['Home', 'Explore', 'Compare', 'Saved', 'Profile']) {
      expect(find.text(label), findsWidgets, reason: '$label on phone');
    }
  });

  testWidgets('all five destinations are present on the tablet layout', (
    tester,
  ) async {
    await _pumpAt(tester, const Size(834, 1112));
    for (final label in ['Home', 'Explore', 'Compare', 'Saved', 'Profile']) {
      expect(find.text(label), findsWidgets, reason: '$label on tablet');
    }
  });

  testWidgets('switching tabs changes the visible screen', (tester) async {
    await _pumpAt(tester, const Size(390, 844));

    int selectedIndex() =>
        tester.widget<AppBottomBar>(find.byType(AppBottomBar)).currentIndex;

    expect(selectedIndex(), 0);

    await tester.tap(find.text('Explore').last);
    await tester.pumpAndSettle();
    expect(selectedIndex(), 1);

    await tester.tap(find.text('Saved').last);
    await tester.pumpAndSettle();
    expect(selectedIndex(), 3);
  });

  testWidgets('unknown route falls back rather than erroring', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          ...catalogOverrides,
          routerProvider.overrideWithValue(
            createRouter(initialLocation: '/does-not-exist'),
          ),
        ],
        child: const PrimeDrive4UApp(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Go home'), findsOneWidget);
  });

  test('route constants compose car detail paths correctly', () {
    expect(Routes.carDetails('hyundai-creta'), '/car/hyundai-creta');
  });
}
