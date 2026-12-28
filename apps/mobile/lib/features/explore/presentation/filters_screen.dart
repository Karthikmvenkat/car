import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class FiltersScreen extends StatelessWidget {
  const FiltersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ScreenScaffold(
      title: 'Filters',
      child: StubBody(
        screenId: 'S-14 Filters',
        spec: 'doc 01 FR-14, doc 04 S-14',
        note: 'Price slider, fuel, transmission, brand, reset/apply.',
      ),
    );
  }
}
