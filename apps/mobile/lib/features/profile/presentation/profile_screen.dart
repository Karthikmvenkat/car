import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/state/catalog_providers.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

/// S-11 Profile. Doc 01 FR-11.
///
/// Signed out is the only state the app can reach today; the signed-in
/// variant arrives with the auth endpoints in doc 05 section 4.6.
class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final savedCount = ref.watch(savedCarsProvider).length;
    final compareCount = ref.watch(compareProvider).length;
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));

    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: SafeArea(
        top: false,
        child: ResponsiveBody(
          child: ListView(
            padding: EdgeInsets.fromLTRB(
              gutter,
              AppSpacing.s4,
              gutter,
              AppSpacing.s8,
            ),
            children: [
              const _SignedOutCard(),
              const SizedBox(height: AppSpacing.s5),
              Row(
                children: [
                  Expanded(
                    child: _StatTile(
                      label: 'Saved',
                      value: '$savedCount',
                      icon: Icons.favorite_rounded,
                      onTap: () => context.go(Routes.saved),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.s3),
                  Expanded(
                    child: _StatTile(
                      label: 'In compare',
                      value: '$compareCount',
                      icon: Icons.balance_rounded,
                      onTap: () => context.go(Routes.compare),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: AppSpacing.s6),
              const _MenuGroup(
                title: 'Activity',
                items: [
                  (
                    Icons.mail_outline_rounded,
                    'My Enquiries',
                    Routes.enquiries,
                  ),
                  (
                    Icons.notifications_none_rounded,
                    'Notifications',
                    Routes.notifications,
                  ),
                ],
              ),
              const _MenuGroup(
                title: 'Browse',
                items: [
                  (Icons.category_rounded, 'Body Types', Routes.bodyTypes),
                  (Icons.bolt_rounded, 'EV & Hybrid', Routes.evHybrid),
                ],
              ),
              const _MenuGroup(
                title: 'About',
                items: [
                  (
                    Icons.help_outline_rounded,
                    'How It Works',
                    Routes.howItWorks,
                  ),
                  (Icons.info_outline_rounded, 'About Us', Routes.about),
                  (Icons.mail_outline_rounded, 'Contact Us', Routes.contact),
                  (Icons.quiz_outlined, 'FAQs', Routes.faqs),
                  (Icons.settings_outlined, 'Settings', Routes.settings),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SignedOutCard extends StatelessWidget {
  const _SignedOutCard();

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.s4),
        child: Row(
          children: [
            Container(
              width: 48,
              height: 48,
              decoration: const BoxDecoration(
                color: AppColors.surfaceAlt,
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.person_outline_rounded,
                color: AppColors.textTertiary,
              ),
            ),
            const SizedBox(width: AppSpacing.s3),
            const Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'You are browsing as a guest',
                    style: AppTypography.title,
                  ),
                  SizedBox(height: 2),
                  Text(
                    'Sign in to keep saved cars across devices.',
                    style: AppTypography.caption,
                  ),
                ],
              ),
            ),
            const SizedBox(width: AppSpacing.s2),
            FilledButton(
              onPressed: () => context.push(Routes.login),
              child: const Text('Sign in'),
            ),
          ],
        ),
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  const _StatTile({
    required this.label,
    required this.value,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final String value;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.s4),
          child: Row(
            children: [
              Icon(icon, size: 18, color: AppColors.primary),
              const SizedBox(width: AppSpacing.s3),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(value, style: AppTypography.h3),
                    Text(
                      label,
                      style: AppTypography.caption.copyWith(
                        color: AppColors.textTertiary,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MenuGroup extends StatelessWidget {
  const _MenuGroup({required this.title, required this.items});

  final String title;
  final List<(IconData, String, String)> items;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(
            bottom: AppSpacing.s2,
            top: AppSpacing.s2,
          ),
          child: Text(title, style: AppTypography.overline),
        ),
        Card(
          margin: const EdgeInsets.only(bottom: AppSpacing.s4),
          clipBehavior: Clip.antiAlias,
          child: Column(
            children: [
              for (final (i, item) in items.indexed) ...[
                if (i > 0) const Divider(height: 1, indent: 52),
                ListTile(
                  leading: Icon(
                    item.$1,
                    size: AppSizes.iconSm,
                    color: AppColors.textSecondary,
                  ),
                  title: Text(item.$2, style: AppTypography.bodyM),
                  trailing: const Icon(
                    Icons.chevron_right_rounded,
                    size: 18,
                    color: AppColors.textTertiary,
                  ),
                  onTap: () => context.push(item.$3),
                  minLeadingWidth: 24,
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}
