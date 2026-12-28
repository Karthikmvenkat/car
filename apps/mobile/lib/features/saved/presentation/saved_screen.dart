import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class SavedScreen extends StatelessWidget {
  const SavedScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'Saved Cars',
      wide: true,
      child: StubBody(
        screenId: 'S-13 Saved Cars',
        spec: 'doc 01 FR-13, doc 04 S-13',
        note: 'Local-first saves, merged into the account on sign-in.',
      ),
    );
  }
}
