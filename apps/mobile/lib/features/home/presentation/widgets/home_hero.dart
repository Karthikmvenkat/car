import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/router/routes.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/haptics/app_haptics.dart';

/// One hero slide.
@immutable
class _Slide {
  const _Slide({
    required this.image,
    required this.headline,
    required this.points,
    required this.cta,
    required this.route,
    this.alignment = Alignment.centerRight,
  });

  final String image;
  final String headline;
  final List<String> points;
  final String cta;
  final String route;

  /// Which part of the photograph to keep when it is cropped to the band.
  final Alignment alignment;
}

/// The S-01 hero: a swipeable band across the top of Home.
///
/// The app bar lives inside it rather than above it - the logo, the menu and
/// the bell sit on the photograph, and the band runs under the status bar.
/// That is why Home has no Scaffold appBar.
///
/// Two photographs is all the site publishes (/images/home/hero.webp and
/// /images/home/electric.webp), so the third slide re-crops the first from
/// the other side rather than inventing imagery.
class HomeHero extends StatefulWidget {
  const HomeHero({super.key});

  @override
  State<HomeHero> createState() => _HomeHeroState();
}

class _HomeHeroState extends State<HomeHero> {
  static const List<_Slide> _slides = [
    _Slide(
      image: 'assets/brand/hero.webp',
      headline: 'Book Your\nPerfect Car',
      points: ['Wide Selection', 'Best Prices', 'Hassle-Free Booking'],
      cta: 'Book a Car',
      route: Routes.explore,
    ),
    _Slide(
      image: 'assets/brand/electric.webp',
      headline: 'Go Electric,\nSpend Less',
      points: ['Longer range', 'Lower running cost'],
      cta: 'Explore EVs',
      route: Routes.evHybrid,
      alignment: Alignment.center,
    ),
    _Slide(
      image: 'assets/brand/hero.webp',
      headline: 'Compare\nBefore You Buy',
      points: ['Side-by-side specs', 'Up to four cars'],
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
    final size = AppBreakpoints.of(context);
    final topInset = MediaQuery.paddingOf(context).top;
    final bandHeight = AppBreakpoints.heroHeight(size) + topInset;

    return ClipPath(
      clipper: const _HeroCurve(),
      child: ColoredBox(
        color: AppColors.brandDark,
        child: SizedBox(
          height: bandHeight,
          child: Stack(
            children: [
              PageView.builder(
                controller: _controller,
                itemCount: _slides.length,
                onPageChanged: (i) {
                  AppHaptics.selection();
                  setState(() => _index = i);
                },
                itemBuilder: (context, i) => _SlideView(
                  slide: _slides[i],
                  topPadding: topInset + AppSizes.appBarHeight,
                ),
              ),
              Positioned(
                top: topInset,
                left: 0,
                right: 0,
                child: const _HeroTopBar(),
              ),
              Positioned(
                left: 0,
                right: 0,
                // Clear of the curve, which dips lowest in the middle.
                bottom: _HeroCurve.depth + AppSpacing.s3,
                child: _Dots(count: _slides.length, active: _index),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// The band's lower edge: a shallow arc bulging down, so the content below
/// reads as a sheet tucked under the photograph.
class _HeroCurve extends CustomClipper<Path> {
  const _HeroCurve();

  static const double depth = 26;

  @override
  Path getClip(Size size) {
    return Path()
      ..lineTo(0, size.height - depth)
      ..quadraticBezierTo(
        size.width / 2,
        size.height + depth,
        size.width,
        size.height - depth,
      )
      ..lineTo(size.width, 0)
      ..close();
  }

  @override
  bool shouldReclip(covariant CustomClipper<Path> oldClipper) => false;
}

class _SlideView extends StatelessWidget {
  const _SlideView({required this.slide, required this.topPadding});

  final _Slide slide;
  final double topPadding;

  @override
  Widget build(BuildContext context) {
    final size = AppBreakpoints.of(context);
    final gutter = AppBreakpoints.gutter(size);
    final headlineSize = size.isCompact ? 28.0 : 36.0;

    return Stack(
      fit: StackFit.expand,
      children: [
        Image.asset(
          slide.image,
          fit: BoxFit.cover,
          alignment: slide.alignment,
          excludeFromSemantics: true,
          errorBuilder: (_, _, _) => const SizedBox.shrink(),
        ),
        // Opaque where the copy sits, clearing to the right so the car
        // stays visible.
        const DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xF20B2E1A), Color(0xC20B2E1A), Color(0x4D0B2E1A)],
              stops: [0, 0.5, 1],
            ),
          ),
        ),
        Padding(
          padding: EdgeInsets.fromLTRB(
            gutter,
            topPadding,
            gutter,
            _HeroCurve.depth + AppSpacing.s7,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.center,
            mainAxisSize: MainAxisSize.min,
            children: [
              Flexible(
                child: Text(
                  slide.headline,
                  style: AppTypography.displayL.copyWith(
                    fontSize: headlineSize,
                    height: 1.1,
                    letterSpacing: -headlineSize * 0.025,
                    color: AppColors.textOnDark,
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              const SizedBox(height: AppSpacing.s3),
              // Wrap, not Row: three ticks do not fit one line on a phone,
              // and they must not overflow when the text scale is raised.
              Wrap(
                spacing: AppSpacing.s4,
                runSpacing: AppSpacing.s1,
                children: [
                  for (final point in slide.points) _Point(label: point),
                ],
              ),
              const SizedBox(height: AppSpacing.s4),
              FilledButton(
                onPressed: () {
                  AppHaptics.commit();
                  context.go(slide.route);
                },
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.lime,
                  foregroundColor: AppColors.brandDark,
                  shape: const StadiumBorder(),
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.s6,
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(slide.cta),
                    const SizedBox(width: AppSpacing.s2),
                    const Icon(Icons.arrow_forward_rounded, size: 18),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _Point extends StatelessWidget {
  const _Point({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Icon(
          Icons.check_circle_outline_rounded,
          size: 16,
          color: AppColors.textOnDark,
        ),
        const SizedBox(width: 6),
        Text(
          label,
          style: AppTypography.label.copyWith(color: AppColors.textOnDark),
        ),
      ],
    );
  }
}

/// Menu, wordmark and notifications, drawn on the photograph.
class _HeroTopBar extends StatelessWidget {
  const _HeroTopBar();

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: AppSizes.appBarHeight,
      child: Row(
        children: [
          Builder(
            builder: (context) => IconButton(
              icon: const Icon(Icons.menu_rounded),
              color: AppColors.textOnDark,
              tooltip: 'Menu',
              onPressed: Scaffold.of(context).openDrawer,
            ),
          ),
          Expanded(
            child: Semantics(
              header: true,
              label: 'PrimeDrive4U',
              excludeSemantics: true,
              child: Image.asset(
                'assets/brand/primedrive-logo-light.png',
                height: 30,
                fit: BoxFit.contain,
                errorBuilder: (context, _, _) => const Text(
                  'PrimeDrive4U',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: AppColors.textOnDark),
                ),
              ),
            ),
          ),
          Stack(
            alignment: Alignment.topRight,
            children: [
              IconButton(
                icon: const Icon(Icons.notifications_none_rounded),
                color: AppColors.textOnDark,
                tooltip: 'Notifications',
                onPressed: () => context.push(Routes.notifications),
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

class _UnreadDot extends StatelessWidget {
  const _UnreadDot();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 8,
      height: 8,
      decoration: const BoxDecoration(
        color: AppColors.lime,
        shape: BoxShape.circle,
      ),
    );
  }
}

class _Dots extends StatelessWidget {
  const _Dots({required this.count, required this.active});

  final int count;
  final int active;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'Slide ${active + 1} of $count',
      excludeSemantics: true,
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          for (var i = 0; i < count; i++)
            AnimatedContainer(
              duration: AppMotion.fast,
              curve: AppMotion.fastCurve,
              margin: const EdgeInsets.symmetric(horizontal: 3),
              width: i == active ? 18 : 7,
              height: 7,
              decoration: BoxDecoration(
                color: i == active
                    ? AppColors.lime
                    : AppColors.textOnDark.withValues(alpha: 0.45),
                borderRadius: BorderRadius.circular(AppRadius.full),
              ),
            ),
        ],
      ),
    );
  }
}
