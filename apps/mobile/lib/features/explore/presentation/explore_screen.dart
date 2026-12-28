import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class ExploreScreen extends StatelessWidget {
  const ExploreScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'Explore Cars',
      wide: true,
      child: StubBody(
        screenId: 'S-02 Explore Cars',
        spec: 'doc 01 FR-02, doc 04 S-02',
        note: 'Search, filter chips, sort, infinite scroll.',
      ),
    );
  }
}
