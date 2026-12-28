import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/features/content/presentation/content_page.dart';

/// About us. Doc 01 FR-13.
class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ContentPage(
      title: 'About Us',
      children: [
        ContentBody(
          'PrimeDrive4U helps people in India choose a car without having to '
          'read ten tabs at once. We put the figures that actually decide a '
          'purchase on one screen, in the same units, so two cars can be '
          'read side by side.',
        ),
        ContentHeading('What we do'),
        ContentBody(
          'We maintain a catalogue of model lines, their variants and their '
          'specifications. Every spec is stored against a defined key, which '
          'is what makes an honest comparison possible: when a figure is '
          'missing we show a dash rather than quietly dropping the row.',
        ),
        ContentHeading('What we do not do'),
        ContentBody(
          'We do not sell cars, take deposits, or arrange finance. We do not '
          'accept payment to move a model up a list. Where a dealer is '
          'involved, the enquiry goes to them and the terms are theirs.',
        ),
        ContentHeading('About our prices'),
        ContentBody(
          'Prices shown are indicative ex-showroom figures. They exclude '
          'registration, insurance and local levies, all of which vary by '
          'state, and they change without notice. Always confirm the '
          'on-road figure with a dealer before you commit.',
        ),
      ],
    );
  }
}
