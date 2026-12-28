import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';

/// The five root destinations of the app shell (doc 03 section 1).
enum NavDestination {
  home(
    label: 'Home',
    icon: Icons.home_outlined,
    selectedIcon: Icons.home_rounded,
    path: Routes.home,
  ),
  explore(
    label: 'Explore',
    icon: Icons.search_outlined,
    selectedIcon: Icons.search_rounded,
    path: Routes.explore,
  ),
  compare(
    label: 'Compare',
    icon: Icons.compare_arrows_outlined,
    selectedIcon: Icons.compare_arrows_rounded,
    path: Routes.compare,
  ),
  saved(
    label: 'Saved',
    icon: Icons.favorite_outline_rounded,
    selectedIcon: Icons.favorite_rounded,
    path: Routes.saved,
  ),
  profile(
    label: 'Profile',
    icon: Icons.person_outline_rounded,
    selectedIcon: Icons.person_rounded,
    path: Routes.profile,
  );

  const NavDestination({
    required this.label,
    required this.icon,
    required this.selectedIcon,
    required this.path,
  });

  final String label;
  final IconData icon;
  final IconData selectedIcon;
  final String path;
}
