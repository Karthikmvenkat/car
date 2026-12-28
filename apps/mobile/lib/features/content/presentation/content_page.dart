import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// Shared layout for the static content screens, per doc 04 section 7.14.
///
/// Measure is capped so paragraphs do not run the full width of a tablet.
class ContentPage extends StatelessWidget {
  const ContentPage({required this.title, required this.children, super.key});

  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final gutter = AppBreakpoints.gutter(AppBreakpoints.of(context));
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 640),
            child: ListView(
              padding: EdgeInsets.fromLTRB(
                gutter,
                AppSpacing.s4,
                gutter,
                AppSpacing.s8,
              ),
              children: children,
            ),
          ),
        ),
      ),
    );
  }
}

class ContentHeading extends StatelessWidget {
  const ContentHeading(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: AppSpacing.s5, bottom: AppSpacing.s2),
    child: Text(text, style: AppTypography.h2),
  );
}

class ContentBody extends StatelessWidget {
  const ContentBody(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: AppSpacing.s3),
    child: Text(
      text,
      style: AppTypography.bodyM.copyWith(
        color: AppColors.textSecondary,
        height: 1.6,
      ),
    ),
  );
}

/// Numbered step, used by How It Works.
class ContentStep extends StatelessWidget {
  const ContentStep({
    required this.number,
    required this.title,
    required this.body,
    super.key,
  });

  final int number;
  final String title;
  final String body;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.s4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 30,
            height: 30,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: AppColors.primary.withValues(alpha: 0.14),
              shape: BoxShape.circle,
            ),
            child: Text(
              '$number',
              style: AppTypography.label.copyWith(color: AppColors.primary),
            ),
          ),
          const SizedBox(width: AppSpacing.s3),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: AppTypography.title),
                const SizedBox(height: 4),
                Text(
                  body,
                  style: AppTypography.bodyM.copyWith(
                    color: AppColors.textSecondary,
                    height: 1.5,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Expandable question, used by FAQs.
class FaqItem extends StatefulWidget {
  const FaqItem({required this.question, required this.answer, super.key});

  final String question;
  final String answer;

  @override
  State<FaqItem> createState() => _FaqItemState();
}

class _FaqItemState extends State<FaqItem> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: AppSpacing.s2),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          Semantics(
            button: true,
            expanded: _open,
            label: widget.question,
            excludeSemantics: true,
            child: InkWell(
              onTap: () => setState(() => _open = !_open),
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.s4),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(widget.question, style: AppTypography.title),
                    ),
                    const SizedBox(width: AppSpacing.s2),
                    AnimatedRotation(
                      turns: _open ? 0.5 : 0,
                      duration: AppMotion.fast,
                      child: const Icon(
                        Icons.keyboard_arrow_down_rounded,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          AnimatedCrossFade(
            firstChild: const SizedBox(width: double.infinity),
            secondChild: Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.s4,
                0,
                AppSpacing.s4,
                AppSpacing.s4,
              ),
              child: SizedBox(
                width: double.infinity,
                child: Text(
                  widget.answer,
                  style: AppTypography.bodyM.copyWith(
                    color: AppColors.textSecondary,
                    height: 1.6,
                  ),
                ),
              ),
            ),
            crossFadeState: _open
                ? CrossFadeState.showSecond
                : CrossFadeState.showFirst,
            duration: AppMotion.base,
            sizeCurve: AppMotion.baseCurve,
          ),
        ],
      ),
    );
  }
}
