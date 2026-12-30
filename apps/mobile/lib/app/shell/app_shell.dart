import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/nav_destination.dart';
import 'package:primedrive4u/app/shell/app_drawer.dart';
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
      // The drawer belongs to the shell, not to Home. On Home's own
      // Scaffold it would have stopped at the bottom bar; here it covers
      // the screen, which is what a navigation drawer is.
      drawer: const AppDrawer(),
      body: navigationShell,
      bottomNavigationBar: AppBottomBar(
        currentIndex: navigationShell.currentIndex,
        onDestinationSelected: onDestinationSelected,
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
      drawer: const AppDrawer(),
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

/// The navigation bar, drawn rather than taken from NavigationBar.
///
/// Material's indicator wraps the icon alone, so the label always falls
/// outside the pill. The mockup puts both inside one filled block, which
/// is the whole look of the bar, so the row is laid out here instead.
///
/// Public, unlike the rest of the shell's parts, because it is what tells a
/// phone layout from a tablet one and what holds the selected index. The
/// tests read both off it, as they used to read them off NavigationBar.
class AppBottomBar extends StatelessWidget {
  const AppBottomBar({
    required this.currentIndex,
    required this.onDestinationSelected,
    super.key,
  });

  final int currentIndex;
  final ValueChanged<int> onDestinationSelected;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: const BoxDecoration(
        color: AppColors.bgElevated,
        border: Border(top: BorderSide(color: AppColors.border)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.s2,
            vertical: AppSpacing.s2,
          ),
          child: Row(
            children: [
              for (final d in NavDestination.values)
                Expanded(
                  child: _BarItem(
                    destination: d,
                    selected: d.index == currentIndex,
                    onTap: () => onDestinationSelected(d.index),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _BarItem extends StatelessWidget {
  const _BarItem({
    required this.destination,
    required this.selected,
    required this.onTap,
  });

  final NavDestination destination;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    // White on the selected block, not the near-black used on lime: the
    // block is a mid green (6.58:1 with white), which is what the mockup
    // sets. Lime with white would be 1.3:1.
    final colour = selected ? AppColors.textOnDark : AppColors.textSecondary;

    return Semantics(
      button: true,
      selected: selected,
      label: destination.label,
      excludeSemantics: true,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        child: AnimatedContainer(
          duration: AppMotion.base,
          curve: AppMotion.baseCurve,
          padding: const EdgeInsets.symmetric(vertical: 7),
          decoration: BoxDecoration(
            color: selected ? AppColors.navSelected : Colors.transparent,
            borderRadius: BorderRadius.circular(AppRadius.lg),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                selected ? destination.selectedIcon : destination.icon,
                size: 23,
                color: colour,
              ),
              const SizedBox(height: 3),
              Text(
                destination.label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTypography.caption.copyWith(
                  color: colour,
                  fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
