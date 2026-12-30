import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/nav_destination.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/haptics/app_haptics.dart';

/// Adaptive navigation shell.
///
/// Compact (phones, < 600dp): bottom navigation bar.
/// Medium (600-904dp): collapsed navigation rail.
/// Expanded (>= 905dp): extended navigation rail with labels.
///
/// Each destination keeps its own navigation stack, preserved across
/// switches (doc 03 section 1).
class AppShell extends StatelessWidget {
  const AppShell({required this.navigationShell, super.key});

  final StatefulNavigationShell navigationShell;

  void _onDestinationSelected(int index) {
    AppHaptics.selection();
    // Tapping the active destination pops that branch to its root.
    navigationShell.goBranch(
      index,
      initialLocation: index == navigationShell.currentIndex,
    );
  }

  @override
  Widget build(BuildContext context) {
    final size = AppBreakpoints.of(context);

    if (size.usesRail) {
      return _RailScaffold(
        navigationShell: navigationShell,
        extended: size.isExpanded,
        onDestinationSelected: _onDestinationSelected,
      );
    }

    return _BottomBarScaffold(
      navigationShell: navigationShell,
      onDestinationSelected: _onDestinationSelected,
    );
  }
}

class _BottomBarScaffold extends StatelessWidget {
  const _BottomBarScaffold({
    required this.navigationShell,
    required this.onDestinationSelected,
  });

  final StatefulNavigationShell navigationShell;
  final ValueChanged<int> onDestinationSelected;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: navigationShell,
      bottomNavigationBar: DecoratedBox(
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: AppColors.border)),
        ),
        child: NavigationBar(
          selectedIndex: navigationShell.currentIndex,
          onDestinationSelected: onDestinationSelected,
          destinations: [
            for (final d in NavDestination.values)
              NavigationDestination(
                icon: Icon(d.icon),
                // No colour here. The selected glyph sits inside the
                // filled indicator pill, so its colour has to come from
                // the theme, which knows to use onPrimary there; a hard
                // -coded primary painted green on green and vanished.
                selectedIcon: Icon(d.selectedIcon),
                label: d.label,
                tooltip: d.label,
              ),
          ],
        ),
      ),
    );
  }
}

class _RailScaffold extends StatelessWidget {
  const _RailScaffold({
    required this.navigationShell,
    required this.extended,
    required this.onDestinationSelected,
  });

  final StatefulNavigationShell navigationShell;
  final bool extended;
  final ValueChanged<int> onDestinationSelected;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Row(
        children: [
          SafeArea(
            right: false,
            child: NavigationRail(
              extended: extended,
              minWidth: 72,
              minExtendedWidth: 200,
              selectedIndex: navigationShell.currentIndex,
              onDestinationSelected: onDestinationSelected,
              labelType: extended
                  ? NavigationRailLabelType.none
                  : NavigationRailLabelType.all,
              leading: _RailLeading(extended: extended),
              destinations: [
                for (final d in NavDestination.values)
                  NavigationRailDestination(
                    icon: Icon(d.icon),
                    selectedIcon: Icon(d.selectedIcon),
                    label: Text(d.label),
                  ),
              ],
            ),
          ),
          const VerticalDivider(width: AppSizes.hairline),
          Expanded(
            // The rail has taken its width off the window, so a screen in
            // the body has less than MediaQuery.sizeOf reports. Hand it
            // the width it really has, or it picks a layout sized for the
            // whole window and overflows the body.
            child: LayoutBuilder(
              builder: (context, constraints) => MediaQuery(
                data: MediaQuery.of(context).copyWith(
                  size: Size(constraints.maxWidth, constraints.maxHeight),
                ),
                child: navigationShell,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _RailLeading extends StatelessWidget {
  const _RailLeading({required this.extended});

  final bool extended;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: AppSpacing.s5),
      child: extended
          ? const Text('PRIMEDRIVE4U', style: AppTypography.overline)
          : const Icon(
              Icons.directions_car_filled_rounded,
              color: AppColors.primary,
              size: AppSizes.iconLg,
            ),
    );
  }
}
