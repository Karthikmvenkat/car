import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';
import 'package:primedrive4u/core/widgets/responsive_body.dart';

/// Standard screen frame: optional large title, responsive gutter,
/// and bottom inset that clears the navigation bar.
class ScreenScaffold extends StatelessWidget {
  const ScreenScaffold({
    required this.child,
    this.title,
    this.actions,
    this.showBackButton = false,
    this.scrollable = true,
    this.wide = false,
    this.bottomBar,
    super.key,
  });

  final Widget child;
  final String? title;
  final List<Widget>? actions;
  final bool showBackButton;
  final bool scrollable;
  final bool wide;
  final Widget? bottomBar;

  @override
  Widget build(BuildContext context) {
    final size = AppBreakpoints.of(context);

    final content = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (title != null) ...[
          Padding(
            padding: const EdgeInsets.only(
              top: AppSpacing.s4,
              bottom: AppSpacing.s2,
            ),
            child: Text(title!, style: AppTypography.h1),
          ),
        ],
        child,
      ],
    );

    final body = wide
        ? ResponsiveBody.wide(child: content)
        : ResponsiveBody(child: content);

    return Scaffold(
      appBar: showBackButton || (actions?.isNotEmpty ?? false)
          ? AppBar(actions: actions)
          : null,
      body: SafeArea(
        child: scrollable
            ? SingleChildScrollView(
                padding: EdgeInsets.only(
                  bottom:
                      AppSpacing.s4 +
                      (size.usesRail ? 0 : AppSizes.bottomNavHeight),
                ),
                child: body,
              )
            : body,
      ),
      bottomNavigationBar: bottomBar,
    );
  }
}
