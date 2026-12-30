import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/features/content/presentation/content_page.dart';

/// FAQs. Doc 01 FR-13.
class FaqsScreen extends StatelessWidget {
  const FaqsScreen({super.key});

  static const List<(String, String)> _faqs = [
    (
      'Are the prices on-road or ex-showroom?',
      'Ex-showroom, and indicative. Registration, insurance and local '
          'levies are not included and vary by state, so the on-road figure '
          'is typically 10 to 15 percent higher. Confirm with a dealer.',
    ),
    (
      'How often is the catalogue updated?',
      'Prices and variants are reviewed regularly, but manufacturers change '
          'them without notice. Treat anything here as a starting point for '
          'a conversation, not a quote.',
    ),
    (
      'Why can I only compare four cars?',
      'Beyond four the rows get too narrow to read on a phone without '
          'horizontal scrolling that hides the labels. Four fits.',
    ),
    (
      'What does the highlighted cell in a comparison mean?',
      'That car holds the better figure for a spec where better is '
          'well defined, such as more power or a bigger boot. Specs where '
          'better is a matter of preference are never highlighted.',
    ),
    (
      'Why does a specification show a dash?',
      'We do not have a confirmed figure for that car. We would rather show '
          'a gap than guess or borrow a number from a different variant.',
    ),
    (
      'Do you sell cars or arrange finance?',
      'No. We are a catalogue and comparison tool. Enquiries are passed to '
          'dealers, who set their own prices and terms.',
    ),
    (
      'Do I need an account?',
      'No. Browsing, comparing and saving all work without one. An account '
          'only carries your saved cars across devices.',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return ContentPage(
      title: 'FAQs',
      children: [for (final (q, a) in _faqs) FaqItem(question: q, answer: a)],
    );
  }
}
