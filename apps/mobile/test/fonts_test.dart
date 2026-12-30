import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:primedrive4u/app/theme/theme.dart';

/// A font declared in pubspec.yaml but missing from disk does not fail the
/// build: Flutter falls back to the platform font and the app merely looks
/// wrong. These tests turn that into a failure.
void main() {
  final pubspec = File('pubspec.yaml').readAsStringSync();

  test('every font asset pubspec declares is present', () {
    final declared = RegExp(r'-\s+asset:\s+(assets/fonts/\S+)')
        .allMatches(pubspec)
        .map((m) => m.group(1)!)
        .toList();

    expect(declared, isNotEmpty, reason: 'no font assets are declared');

    for (final path in declared) {
      expect(
        File(path).existsSync(),
        isTrue,
        reason: '$path is declared in pubspec.yaml but not on disk',
      );
    }
  });

  test('the weights the type scale uses are all declared', () {
    final weights = RegExp(r'weight:\s+(\d+)')
        .allMatches(pubspec)
        .map((m) => int.parse(m.group(1)!))
        .toSet();

    // AppTypography and the widgets reach for these.
    for (final w in [400, 500, 600, 700, 800]) {
      expect(weights, contains(w), reason: 'weight $w is not declared');
    }
  });

  test('the type scale asks for the bundled family', () {
    final family = RegExp(r'family:\s+(\S+)').firstMatch(pubspec)?.group(1);
    expect(AppTypography.fontFamily, family);
  });

  test('the licence travels with the font files', () {
    expect(File('assets/fonts/Inter-LICENSE.txt').existsSync(), isTrue);
  });
}
