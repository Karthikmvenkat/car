import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class FaqsScreen extends StatelessWidget {
  const FaqsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'FAQs',
      child: StubBody(
        screenId: 'S-09 FAQs',
        spec: 'doc 01 FR-09, doc 04 S-09',
        note: 'Single-expand accordion from the content API.',
      ),
    );
  }
}
