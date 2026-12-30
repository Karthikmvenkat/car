import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// Applies the responsive gutter and caps content width so lines never
/// run edge to edge on a tablet (doc 04 section 2, breakpoints).
class ResponsiveBody extends StatelessWidget {
  /// Prose-width cap - forms, articles, text-led screens.
  const ResponsiveBody({
    required this.child,
    this.maxWidth,
    this.applyGutter = true,
    super.key,
  }) : _wide = false;

  /// Wider cap for list and grid screens, which tolerate more width
  /// than prose does.
  const ResponsiveBody.wide({
    required this.child,
    this.applyGutter = true,
    super.key,
  }) : maxWidth = null,
       _wide = true;

  final Widget child;
  final double? maxWidth;
  final bool applyGutter;
  final bool _wide;

  @override
  Widget build(BuildContext context) {
    final size = AppBreakpoints.of(context);
    final cap =
        maxWidth ??
        (_wide
            ? AppBreakpoints.listMaxWidth(size)
            : AppBreakpoints.contentMaxWidth(size));

    return Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: cap),
        child: Padding(
          padding: EdgeInsets.symmetric(
            horizontal: applyGutter ? AppBreakpoints.gutter(size) : 0,
          ),
          child: child,
        ),
      ),
    );
  }
}
