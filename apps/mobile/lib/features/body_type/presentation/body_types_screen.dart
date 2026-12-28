import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class BodyTypesScreen extends StatelessWidget {
  const BodyTypesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'Explore by Body Type',
      wide: true,
      child: StubBody(
        screenId: 'S-05 Body Type',
        spec: 'doc 01 FR-05, doc 04 S-05',
        note: 'Responsive grid: 2 up on phone, 3-4 on tablet.',
      ),
    );
  }
}
