import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class EvHybridScreen extends StatelessWidget {
  const EvHybridScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'Electric & Hybrid Cars',
      wide: true,
      child: StubBody(
        screenId: 'S-06 EV & Hybrid',
        spec: 'doc 01 FR-06, doc 04 S-06',
        note: 'All/EV/Hybrid segmented control, range in km.',
      ),
    );
  }
}
