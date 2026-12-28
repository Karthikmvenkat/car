import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class EnquiriesScreen extends StatelessWidget {
  const EnquiriesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'My Enquiries',
      wide: true,
      child: StubBody(
        screenId: 'Profile sub-route',
        spec: 'doc 03 section 2',
        note: 'Auth required.',
      ),
    );
  }
}
