import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/haptics/app_haptics.dart';

/// Home's own bar: drawer, wordmark, notifications.
///
/// Not an AppBar. It sits on the page rather than over the hero, which is
/// how the approved mockup draws it, and it has no elevation or scroll
/// tint, so the wordmark stays put as the list moves under it.
class HomeTopBar extends StatelessWidget {
  const HomeTopBar({super.key});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.s2,
        AppSpacing.s2,
        AppSpacing.s2,
        AppSpacing.s3,
      ),
      child: Row(
        children: [
          Builder(
            builder: (context) => IconButton(
              onPressed: () {
                AppHaptics.selection();
                Scaffold.of(context).openDrawer();
              },
              icon: const Icon(Icons.menu_rounded, size: 26),
              color: AppColors.textPrimary,
              tooltip: 'Menu',
            ),
          ),
          Expanded(
            child: Center(
              child: Image.asset(
                'assets/brand/primedrive-logo-light.png',
                height: 30,
                fit: BoxFit.contain,
                semanticLabel: 'PrimeDrive4U, your automotive partner',
                // The wordmark is the one asset with no drawn fallback, so
                // the name is spelled out if it cannot be decoded.
                errorBuilder: (_, _, _) =>
                    const Text('PrimeDrive4U', style: AppTypography.h2),
              ),
            ),
          ),
          Stack(
            alignment: Alignment.topRight,
            children: [
              IconButton(
                onPressed: () {
                  AppHaptics.selection();
                  context.push(Routes.notifications);
                },
                icon: const Icon(Icons.notifications_none_rounded, size: 26),
                color: AppColors.textPrimary,
                tooltip: 'Notifications',
              ),
              const Positioned(
                top: 10,
                right: 10,
                child: IgnorePointer(child: _UnreadDot()),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// The lime bead on the bell.
///
/// Decoration: the count is on the notifications screen, and a dot with no
/// number would be read out as noise, so it is hidden from semantics.
class _UnreadDot extends StatelessWidget {
  const _UnreadDot();

  @override
  Widget build(BuildContext context) {
    return ExcludeSemantics(
      child: Container(
        width: 9,
        height: 9,
        decoration: const BoxDecoration(
          color: AppColors.lime,
          shape: BoxShape.circle,
        ),
      ),
    );
  }
}
