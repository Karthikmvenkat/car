import 'package:flutter/widgets.dart';

/// Vertical or horizontal space, sized from `AppSpacing`.
///
/// Use this instead of `SizedBox(height: 16)` so spacing always traces
/// back to a token.
class Gap extends StatelessWidget {
  const Gap(this.size, {super.key}) : _axis = Axis.vertical;
  const Gap.h(this.size, {super.key}) : _axis = Axis.horizontal;

  final double size;
  final Axis _axis;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: _axis == Axis.vertical ? size : null,
    width: _axis == Axis.horizontal ? size : null,
  );
}
