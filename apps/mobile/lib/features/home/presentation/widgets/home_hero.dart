import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// The S-01 hero, built to match the hero on primedrive4u.com.
///
/// The site's version is a dark green band over a photograph of a car, with
/// a lime eyebrow, a white headline whose last run is lime, a lime primary
/// button and a ghost secondary. This is that, at phone and tablet width.
///
/// The banner height is a floor, not a fixed size: the content column is the
/// Stack's only unpositioned child, so the banner grows if the headline wraps
/// further at a large text scale. A fixed height overflowed at the default
/// scale, which failed every widget test that pumped Home.
class HomeHero extends StatelessWidget {
  const HomeHero({super.key});

  @override
  Widget build(BuildContext context) {
    final size = AppBreakpoints.of(context);
    final minHeight = AppBreakpoints.heroHeight(size);
    final headlineSize = size.isCompact ? 28.0 : 36.0;

    final headline = AppTypography.displayL.copyWith(
      fontSize: headlineSize,
      height: 1.12,
      letterSpacing: -headlineSize * 0.025,
      color: AppColors.textOnDark,
    );

    return Padding(
      padding: EdgeInsets.symmetric(
        horizontal: AppBreakpoints.gutter(size),
        vertical: AppSpacing.s2,
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        child: ConstrainedBox(
          constraints: BoxConstraints(minHeight: minHeight),
          child: ColoredBox(
            color: AppColors.brandDark,
            child: Stack(
              children: [
                // The site's own hero photograph. It is decoration behind
                // text, so it carries no semantics and failing to load
                // leaves the brand-dark fill underneath.
                Positioned.fill(
                  child: Image.asset(
                    'assets/brand/hero.webp',
                    fit: BoxFit.cover,
                    alignment: Alignment.centerRight,
                    excludeFromSemantics: true,
                    errorBuilder: (_, _, _) => const SizedBox.shrink(),
                  ),
                ),
                // Legibility wash. Opaque at the left where the copy sits,
                // clearing to the right so the car stays visible.
                const Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      // LinearGradient runs left to right by default.
                      gradient: LinearGradient(
                        colors: [
                          Color(0xF20B2E1A),
                          Color(0xC70B2E1A),
                          Color(0x4D0B2E1A),
                        ],
                        stops: [0, 0.55, 1],
                      ),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(AppSpacing.s5),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'FIND · COMPARE · DRIVE',
                        style: AppTypography.overline.copyWith(
                          color: AppColors.lime,
                          letterSpacing: 1.6,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: AppSpacing.s3),
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 320),
                        child: Text.rich(
                          TextSpan(
                            style: headline,
                            children: [
                              const TextSpan(text: 'Find the Perfect\nCar '),
                              TextSpan(
                                text: 'for You',
                                style: headline.copyWith(color: AppColors.lime),
                              ),
                            ],
                          ),
                          semanticsLabel: 'Find the perfect car for you',
                        ),
                      ),
                      const SizedBox(height: AppSpacing.s3),
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 320),
                        child: Text(
                          'Explore a curated range of new and pre-owned '
                          'cars. Compare, shortlist, and choose with '
                          'confidence.',
                          style: AppTypography.bodyM.copyWith(
                            color: AppColors.textOnDarkMuted,
                          ),
                          maxLines: 3,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      const SizedBox(height: AppSpacing.s4),
                      // Wrap, not Row: at a large text scale on a narrow
                      // phone the two buttons do not fit side by side, and a
                      // Row would overflow rather than stack them.
                      Wrap(
                        spacing: AppSpacing.s3,
                        runSpacing: AppSpacing.s2,
                        children: [
                          FilledButton(
                            onPressed: () => context.go(Routes.explore),
                            style: FilledButton.styleFrom(
                              backgroundColor: AppColors.lime,
                              foregroundColor: AppColors.brandDark,
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text('Explore Cars'),
                                SizedBox(width: 6),
                                Icon(Icons.arrow_forward_rounded, size: 16),
                              ],
                            ),
                          ),
                          OutlinedButton(
                            onPressed: () => context.go(Routes.compare),
                            style: OutlinedButton.styleFrom(
                              foregroundColor: AppColors.textOnDark,
                              side: const BorderSide(
                                color: AppColors.textOnDarkMuted,
                              ),
                            ),
                            child: const Text('Compare Cars'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
