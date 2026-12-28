import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/core/widgets/widgets.dart';

class CarDetailsScreen extends StatelessWidget {
  const CarDetailsScreen({required this.slug, super.key});

  final String slug;

  @override
  Widget build(BuildContext context) {
    return ScreenScaffold(
      showBackButton: true,
      child: StubBody(
        screenId: 'S-03 Car Details',
        spec: 'doc 01 FR-03, doc 04 S-03',
        note:
            'slug: $slug\n'
            'Gallery, tabs, key specs, sticky compare/save bar.\n'
            'Two-pane on expanded screens.',
      ),
    );
  }
}
