import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// Secondary navigation, per doc 03 section 1.3.
///
/// Holds what does not earn a tab: the content pages, settings and the
/// sign-in entry point.
class AppDrawer extends StatelessWidget {
  const AppDrawer({super.key});

  @override
  Widget build(BuildContext context) {
    return Drawer(
      backgroundColor: AppColors.bgElevated,
      child: SafeArea(
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.s5,
                AppSpacing.s6,
                AppSpacing.s5,
                AppSpacing.s5,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // The logo artwork already carries the tagline, so there
                  // is no separate line of text under it.
                  // The -light file is the white wordmark, for a dark
                  // ground. The drawer kept the -dark one from when the
                  // app was light-themed, and it read as black on black.
                  Semantics(
                    header: true,
                    label: 'PrimeDrive4U, your automotive partner',
                    excludeSemantics: true,
                    child: Image.asset(
                      'assets/brand/primedrive-logo-light.png',
                      height: 34,
                      fit: BoxFit.contain,
                      alignment: Alignment.centerLeft,
                      errorBuilder: (context, _, _) =>
                          const Text('PrimeDrive4U', style: AppTypography.h2),
                    ),
                  ),
                ],
              ),
            ),
            const Divider(height: 1),
            _DrawerItem(
              icon: Icons.category_rounded,
              label: 'Browse by Body Type',
              onTap: () => _go(context, Routes.bodyTypes),
            ),
            _DrawerItem(
              icon: Icons.bolt_rounded,
              label: 'EV & Hybrid',
              onTap: () => _go(context, Routes.evHybrid),
            ),
            _DrawerItem(
              icon: Icons.directions_car_filled_rounded,
              label: 'Demo Cars',
              onTap: () => _go(context, Routes.demoCars),
            ),
            _DrawerItem(
              icon: Icons.local_offer_rounded,
              label: 'Deals & Offers',
              onTap: () => _go(context, Routes.deals),
            ),
            _DrawerItem(
              icon: Icons.help_outline_rounded,
              label: 'How It Works',
              onTap: () => _go(context, Routes.howItWorks),
            ),
            const Divider(height: 1),
            _DrawerItem(
              icon: Icons.info_outline_rounded,
              label: 'About Us',
              onTap: () => _go(context, Routes.about),
            ),
            _DrawerItem(
              icon: Icons.mail_outline_rounded,
              label: 'Contact Us',
              onTap: () => _go(context, Routes.contact),
            ),
            _DrawerItem(
              icon: Icons.quiz_outlined,
              label: 'FAQs',
              onTap: () => _go(context, Routes.faqs),
            ),
            const Divider(height: 1),
            _DrawerItem(
              icon: Icons.settings_outlined,
              label: 'Settings',
              onTap: () => _go(context, Routes.settings),
            ),
            _DrawerItem(
              icon: Icons.login_rounded,
              label: 'Sign In',
              onTap: () => _go(context, Routes.login),
            ),
          ],
        ),
      ),
    );
  }

  /// Closes the drawer before navigating, so returning does not reveal it
  /// still open underneath.
  static void _go(BuildContext context, String route) {
    Navigator.of(context).pop();
    context.push(route);
  }
}

class _DrawerItem extends StatelessWidget {
  const _DrawerItem({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Icon(
        icon,
        size: AppSizes.iconSm,
        color: AppColors.textSecondary,
      ),
      title: Text(label, style: AppTypography.bodyM),
      onTap: onTap,
      minLeadingWidth: 24,
      visualDensity: VisualDensity.compact,
    );
  }
}
