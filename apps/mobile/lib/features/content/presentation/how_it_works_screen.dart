import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class HowItWorksScreen extends StatelessWidget {
  const HowItWorksScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'How It Works',
      child: StubBody(
        screenId: 'S-10 How It Works',
        spec: 'doc 01 FR-10, doc 04 S-10',
        note: 'Four numbered steps with a connecting rule.',
      ),
    );
  }
}
