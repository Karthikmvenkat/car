import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/features/content/presentation/content_page.dart';

/// How it works. Doc 01 FR-13.
class HowItWorksScreen extends StatelessWidget {
  const HowItWorksScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const ContentPage(
      title: 'How It Works',
      children: [
        ContentBody('Four steps from browsing to a dealer conversation.'),
        SizedBox(height: 12),
        ContentStep(
          number: 1,
          title: 'Explore',
          body:
              'Filter by body type, fuel, transmission, seating and '
              'budget. Sort by price, rating or mileage.',
        ),
        ContentStep(
          number: 2,
          title: 'Compare',
          body:
              'Add up to four cars. Their specifications line up row by '
              'row, with the stronger figure highlighted where one spec is '
              'objectively better.',
        ),
        ContentStep(
          number: 3,
          title: 'Save',
          body:
              'Keep a shortlist. Signing in carries it across your '
              'devices.',
        ),
        ContentStep(
          number: 4,
          title: 'Enquire',
          body:
              'Send your shortlist to a dealer and get a quote. We pass '
              'the enquiry on; the price and the terms are theirs.',
        ),
      ],
    );
  }
}
