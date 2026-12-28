import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      child: StubBody(
        screenId: 'S-01 Home',
        spec: 'doc 01 FR-01, doc 04 S-01',
        note: 'Hero, quick actions, popular carousel, drawer.',
      ),
    );
  }
}
