import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      child: StubBody(
        screenId: 'S-07 About Us',
        spec: 'doc 01 FR-07, doc 04 S-07',
        note: 'Brand statement and three value pillars.',
      ),
    );
  }
}
