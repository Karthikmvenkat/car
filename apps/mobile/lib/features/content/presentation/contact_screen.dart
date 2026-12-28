import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class ContactScreen extends StatelessWidget {
  const ContactScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'Contact Us',
      child: StubBody(
        screenId: 'S-08 Contact Us',
        spec: 'doc 01 FR-08, doc 04 S-08',
        note: 'Validated form with an offline outbox.',
      ),
    );
  }
}
