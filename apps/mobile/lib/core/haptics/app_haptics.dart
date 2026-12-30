import 'dart:async';

import 'package:flutter/services.dart';

/// The app's haptic vocabulary.
///
/// Four meanings, so a tap always feels the same for the same kind of
/// action. Calling [HapticFeedback] directly at a call site is how an app
/// ends up buzzing differently in two places for the same gesture.
///
/// Every method is fire-and-forget: a haptic that has not fired yet must
/// never hold up the state change that caused it.
///
/// On a device with no haptic motor, and on web, these are no-ops - the
/// platform channel swallows them, so no call site needs a guard.
abstract final class AppHaptics {
  /// Moving between things: a tab, a chip, a row in a picker. The lightest
  /// tick the platform has.
  static void selection() => unawaited(HapticFeedback.selectionClick());

  /// Turning something on or off that the user can see change: saving a
  /// car, adding one to the comparison tray.
  static void toggle() => unawaited(HapticFeedback.lightImpact());

  /// Committing: sending an enquiry, confirming a sheet.
  static void commit() => unawaited(HapticFeedback.mediumImpact());

  /// Refusing: the comparison tray is full, the form will not submit. Felt
  /// clearly enough to read as "no" without looking.
  static void refuse() => unawaited(HapticFeedback.heavyImpact());
}
