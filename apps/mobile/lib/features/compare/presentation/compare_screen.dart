import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class CompareScreen extends StatelessWidget {
  const CompareScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'Compare Cars',
      wide: true,
      child: StubBody(
        screenId: 'S-04 Compare Cars',
        spec: 'doc 01 FR-04, doc 04 S-04',
        note: '2-4 slots, aligned key-spec table, best-value highlight.',
      ),
    );
  }
}
