import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class ComparePickerScreen extends StatelessWidget {
  const ComparePickerScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'Add a car',
      wide: true,
      child: StubBody(
        screenId: 'S-04 Car Picker',
        spec: 'doc 01 FR-04.3',
        note: 'Searchable picker for an empty compare slot.',
      ),
    );
  }
}
