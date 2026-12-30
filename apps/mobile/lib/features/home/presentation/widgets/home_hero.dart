import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/haptics/app_haptics.dart';

/// The rounded hero card at the top of Home.
///
/// A card with gutters, not a full-bleed band: the mockup keeps the page
/// background visible all the way round it, and the bar sits above rather
/// than on it.
///
/// Three slides, swiped by hand only. There is no timer: a panel that moves
/// on its own steals the reader's place, and a car someone is looking at is
/// worth more than a rotation.
class HomeHero extends StatefulWidget {
  const HomeHero({super.key});

  @override
  State<HomeHero> createState() => _HomeHeroState();
}

/// One hero panel.
class _Slide {
  const _Slide({
    required this.image,
    required this.lead,
    required this.highlight,
    required this.body,
    required this.cta,
    required this.route,
    this.alignment = Alignment.centerRight,
  });

  final String image;

  /// The headline, split so the second half can take the brand lime.
  final String lead;
  final String highlight;

  final String body;
  final String cta;
  final String route;

  /// Which part of the photograph to keep as the card crops it.
  final Alignment alignment;
}

class _HomeHeroState extends State<HomeHero> {
  // The site publishes exactly two photographs. The third slide re-crops the
  // first from the other side rather than inventing imagery the owner has
  // not licensed.
  static const List<_Slide> _slides = [
    _Slide(
      image: 'assets/brand/hero.webp',
      lead: 'Find the Perfect Car',
      highlight: 'for You',
      body: 'Discover, compare and choose from a wide range of cars.',
      cta: 'Explore Cars',
      route: Routes.explore,
    ),
    _Slide(
      image: 'assets/brand/electric.webp',
      lead: 'Go Electric,',
      highlight: 'Spend Less',
      body: 'Lower running costs and a quieter drive, every day.',
      cta: 'See EV Cars',
      route: Routes.evHybrid,
    ),
    _Slide(
      image: 'assets/brand/hero.webp',
      lead: 'Compare Before',
      highlight: 'You Buy',
      body: 'Put up to four cars side by side on specs and on price.',
      cta: 'Compare Cars',
      route: Routes.compare,
      alignment: Alignment.centerLeft,
    ),
  ];

  final PageController _controller = PageController();
  int _index = 0;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final height = AppBreakpoints.heroHeight(AppBreakpoints.of(context));

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.homeGutter),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        child: SizedBox(
          height: height,
          child: Stack(
            children: [
              PageView.builder(
                controller: _controller,
                itemCount: _slides.length,
                onPageChanged: (i) {
                  AppHaptics.selection();
                  setState(() => _index = i);
                },
                itemBuilder: (context, i) => _Panel(slide: _slides[i]),
              ),
              Positioned(
                left: 0,
                right: 0,
                bottom: AppSpacing.s2,
                child: IgnorePointer(
                  child: _Dots(count: _slides.length, active: _index),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Panel extends StatelessWidget {
  const _Panel({required this.slide});

  final _Slide slide;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: const BoxDecoration(color: AppColors.brandDark),
      child: Stack(
        fit: StackFit.expand,
        children: [
          Image.asset(
            slide.image,
            fit: BoxFit.cover,
            alignment: slide.alignment,
            excludeFromSemantics: true,
            errorBuilder: (_, _, _) =>
                const ColoredBox(color: AppColors.brandDark),
          ),
          // Dark on the left, clear on the right, so the headline has a
          // field to sit on while the car stays visible.
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [Color(0xF2050D0A), Color(0x1A050D0A)],
                stops: [0.1, 0.95],
              ),
            ),
          ),
          Padding(
            // Bottom padding clears the dots, which are drawn over the
            // panel rather than inside this column.
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.s4,
              AppSpacing.s3,
              AppSpacing.s4,
              AppSpacing.s6,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                // Held to just over half the card so the headline breaks
                // into three lines and the car keeps the right-hand side,
                // as the mockup has it.
                ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 152),
                  child: Text.rich(
                    TextSpan(
                      children: [
                        TextSpan(text: '${slide.lead}\n'),
                        TextSpan(
                          text: slide.highlight,
                          style: const TextStyle(color: AppColors.lime),
                        ),
                      ],
                    ),
                    style: AppTypography.h1.copyWith(
                      color: AppColors.textOnDark,
                      fontSize: 25,
                      height: 1.16,
                    ),
                    semanticsLabel: '${slide.lead} ${slide.highlight}',
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                const SizedBox(height: AppSpacing.s2),
                ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 200),
                  child: Text(
                    slide.body,
                    style: AppTypography.caption.copyWith(
                      color: AppColors.textOnDarkMuted,
                    ),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                const SizedBox(height: AppSpacing.s3),
                _Cta(label: slide.cta, route: slide.route),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Cta extends StatelessWidget {
  const _Cta({required this.label, required this.route});

  final String label;
  final String route;

  @override
  Widget build(BuildContext context) {
    return FilledButton(
      onPressed: () {
        AppHaptics.selection();
        context.go(route);
      },
      style: FilledButton.styleFrom(
        backgroundColor: AppColors.primary,
        foregroundColor: AppColors.onPrimary,
        shape: const StadiumBorder(),
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.s4,
          vertical: AppSpacing.s2,
        ),
        textStyle: AppTypography.label,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(label),
          const SizedBox(width: AppSpacing.s2),
          const Icon(Icons.arrow_forward_rounded, size: 16),
        ],
      ),
    );
  }
}

/// Page indicator. The active bead is a pill so that position is readable
/// without relying on the lime alone.
class _Dots extends StatelessWidget {
  const _Dots({required this.count, required this.active});

  final int count;
  final int active;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        for (var i = 0; i < count; i++)
          AnimatedContainer(
            duration: AppMotion.base,
            curve: AppMotion.baseCurve,
            margin: const EdgeInsets.symmetric(horizontal: 3),
            width: i == active ? 18 : 7,
            height: 7,
            decoration: BoxDecoration(
              color: i == active ? AppColors.lime : AppColors.textOnDarkMuted,
              borderRadius: BorderRadius.circular(4),
            ),
          ),
      ],
    );
  }
}
