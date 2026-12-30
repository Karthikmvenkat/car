import 'package:cupertino_ui/cupertino_ui.dart'
    show CupertinoPageTransitionsBuilder;
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:primedrive4u/app/theme/app_colors.dart';
import 'package:primedrive4u/app/theme/app_radius.dart';
import 'package:primedrive4u/app/theme/app_spacing.dart';
import 'package:primedrive4u/app/theme/app_typography.dart';

/// Builds the app ThemeData so Material defaults never leak through.
///
/// Light, as primedrive4u.com is. The dark green bands inside screens draw
/// their own colours from [AppColors.brandDark]; they are not a second
/// theme, so there is still one ThemeData.
abstract final class AppTheme {
  static ThemeData get light {
    const scheme = ColorScheme.light(
      // onPrimary, onSecondary, onError and surface are left to
      // ColorScheme.light, whose defaults are the white these tokens
      // already hold. Only the colours that differ are set here.
      primary: AppColors.primary,
      secondary: AppColors.accent,
      error: AppColors.error,
      outline: AppColors.border,
      outlineVariant: AppColors.borderStrong,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      colorScheme: scheme,
      scaffoldBackgroundColor: AppColors.bg,
      canvasColor: AppColors.bg,
      splashFactory: InkSparkle.splashFactory,
      textTheme: _textTheme,
      appBarTheme: _appBarTheme,
      bottomSheetTheme: _bottomSheetTheme,
      navigationBarTheme: _navigationBarTheme,
      navigationRailTheme: _navigationRailTheme,
      inputDecorationTheme: _inputDecorationTheme,
      filledButtonTheme: _filledButtonTheme,
      outlinedButtonTheme: _outlinedButtonTheme,
      textButtonTheme: _textButtonTheme,
      dividerTheme: const DividerThemeData(
        color: AppColors.border,
        thickness: AppSizes.hairline,
        space: AppSizes.hairline,
      ),
      cardTheme: const CardThemeData(
        color: AppColors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(borderRadius: AppRadius.brMd),
      ),
      chipTheme: _chipTheme,
      sliderTheme: _sliderTheme,
      snackBarTheme: const SnackBarThemeData(
        backgroundColor: AppColors.surfaceAlt,
        contentTextStyle: AppTypography.bodyM,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: AppRadius.brMd),
      ),
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: {
          TargetPlatform.android: ZoomPageTransitionsBuilder(),
          TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
        },
      ),
    );
  }

  /// Dark status-bar icons on the light canvas.
  ///
  /// Both bars are transparent because main() puts the app edge to edge;
  /// a coloured navigation bar would paint a strip over the content the
  /// app is drawing behind it. Contrast enforcement is off for the same
  /// reason - Android would otherwise add its own scrim back.
  static const SystemUiOverlayStyle overlayStyle = SystemUiOverlayStyle(
    statusBarColor: Colors.transparent,
    statusBarIconBrightness: Brightness.dark,
    statusBarBrightness: Brightness.light,
    systemNavigationBarColor: Colors.transparent,
    systemNavigationBarIconBrightness: Brightness.dark,
    systemNavigationBarContrastEnforced: false,
    systemStatusBarContrastEnforced: false,
  );

  /// Home only. Its hero runs under the status bar in brand dark, so the
  /// icons there have to be light; every other screen uses
  /// [overlayStyle].
  static const SystemUiOverlayStyle overlayStyleOnDark = SystemUiOverlayStyle(
    statusBarColor: Colors.transparent,
    statusBarIconBrightness: Brightness.light,
    statusBarBrightness: Brightness.dark,
    systemNavigationBarColor: Colors.transparent,
    systemNavigationBarIconBrightness: Brightness.dark,
    systemNavigationBarContrastEnforced: false,
    systemStatusBarContrastEnforced: false,
  );

  static const TextTheme _textTheme = TextTheme(
    displayLarge: AppTypography.displayL,
    headlineLarge: AppTypography.h1,
    headlineMedium: AppTypography.h2,
    headlineSmall: AppTypography.h3,
    titleMedium: AppTypography.title,
    bodyLarge: AppTypography.bodyL,
    bodyMedium: AppTypography.bodyM,
    labelLarge: AppTypography.label,
    bodySmall: AppTypography.caption,
    labelSmall: AppTypography.overline,
  );

  static const AppBarTheme _appBarTheme = AppBarTheme(
    backgroundColor: AppColors.bg,
    surfaceTintColor: Colors.transparent,
    foregroundColor: AppColors.textPrimary,
    elevation: 0,
    scrolledUnderElevation: 0,
    centerTitle: false,
    toolbarHeight: AppSizes.appBarHeight,
    titleTextStyle: AppTypography.h3,
    systemOverlayStyle: overlayStyle,
  );

  static const BottomSheetThemeData _bottomSheetTheme = BottomSheetThemeData(
    backgroundColor: AppColors.bgElevated,
    surfaceTintColor: Colors.transparent,
    modalBarrierColor: AppColors.scrim,
    shape: RoundedRectangleBorder(borderRadius: AppRadius.brSheet),
    showDragHandle: true,
    dragHandleColor: AppColors.borderStrong,
    dragHandleSize: Size(36, 4),
  );

  static final NavigationBarThemeData _navigationBarTheme =
      NavigationBarThemeData(
        backgroundColor: AppColors.bgElevated,
        surfaceTintColor: Colors.transparent,
        // A filled pill behind the selected icon, as the mockup draws it.
        // Material puts the indicator behind the glyph only, so the label
        // below it stays green rather than sitting inside the pill.
        indicatorColor: AppColors.primary,
        indicatorShape: const StadiumBorder(),
        height: AppSizes.bottomNavHeight,
        elevation: 0,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        labelTextStyle: WidgetStateProperty.resolveWith(
          (states) => states.contains(WidgetState.selected)
              ? AppTypography.overline.copyWith(color: AppColors.primary)
              : AppTypography.overline.copyWith(color: AppColors.textTertiary),
        ),
        iconTheme: WidgetStateProperty.resolveWith(
          (states) => IconThemeData(
            size: AppSizes.iconMd,
            color: states.contains(WidgetState.selected)
                ? AppColors.onPrimary
                : AppColors.textTertiary,
          ),
        ),
      );

  static final NavigationRailThemeData _navigationRailTheme =
      NavigationRailThemeData(
        backgroundColor: AppColors.bgElevated,
        indicatorColor: AppColors.primaryMuted,
        selectedIconTheme: const IconThemeData(
          size: AppSizes.iconMd,
          color: AppColors.primary,
        ),
        unselectedIconTheme: const IconThemeData(
          size: AppSizes.iconMd,
          color: AppColors.textTertiary,
        ),
        selectedLabelTextStyle: AppTypography.label.copyWith(
          color: AppColors.primary,
        ),
        unselectedLabelTextStyle: AppTypography.label.copyWith(
          color: AppColors.textTertiary,
        ),
      );

  static final InputDecorationTheme _inputDecorationTheme =
      InputDecorationTheme(
        filled: true,
        fillColor: AppColors.surface,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.s4,
          vertical: AppSpacing.s4,
        ),
        hintStyle: AppTypography.bodyM.copyWith(color: AppColors.textTertiary),
        errorStyle: AppTypography.caption.copyWith(color: AppColors.error),
        prefixIconColor: AppColors.textSecondary,
        suffixIconColor: AppColors.textSecondary,
        border: _fieldBorder(AppColors.border),
        enabledBorder: _fieldBorder(AppColors.border),
        focusedBorder: _fieldBorder(AppColors.primary, AppSizes.focusRing),
        errorBorder: _fieldBorder(AppColors.error),
        focusedErrorBorder: _fieldBorder(AppColors.error, AppSizes.focusRing),
      );

  static OutlineInputBorder _fieldBorder(
    Color color, [
    double width = AppSizes.hairline,
  ]) => OutlineInputBorder(
    borderRadius: AppRadius.brMd,
    borderSide: BorderSide(color: color, width: width),
  );

  static final FilledButtonThemeData _filledButtonTheme = FilledButtonThemeData(
    style: FilledButton.styleFrom(
      backgroundColor: AppColors.primary,
      foregroundColor: AppColors.onPrimary,
      disabledBackgroundColor: AppColors.primary.withValues(alpha: 0.38),
      disabledForegroundColor: AppColors.onPrimary.withValues(alpha: 0.6),
      minimumSize: const Size(0, AppSizes.buttonForm),
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s6),
      textStyle: AppTypography.button,
      shape: const RoundedRectangleBorder(borderRadius: AppRadius.brMd),
    ),
  );

  static final OutlinedButtonThemeData _outlinedButtonTheme =
      OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.primary,
          minimumSize: const Size(0, AppSizes.buttonSecondary),
          padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s5),
          textStyle: AppTypography.button,
          side: const BorderSide(color: AppColors.primary),
          shape: const RoundedRectangleBorder(borderRadius: AppRadius.brMd),
        ),
      );

  static final TextButtonThemeData _textButtonTheme = TextButtonThemeData(
    style: TextButton.styleFrom(
      foregroundColor: AppColors.textSecondary,
      minimumSize: const Size(0, AppSizes.buttonGhost),
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s4),
      textStyle: AppTypography.button,
      shape: const RoundedRectangleBorder(borderRadius: AppRadius.brMd),
    ),
  );

  static const ChipThemeData _chipTheme = ChipThemeData(
    backgroundColor: AppColors.surfaceAlt,
    selectedColor: AppColors.primary,
    side: BorderSide(color: AppColors.border),
    labelStyle: AppTypography.label,
    padding: EdgeInsets.symmetric(horizontal: AppSpacing.s3),
    shape: RoundedRectangleBorder(borderRadius: AppRadius.brFull),
  );

  static const SliderThemeData _sliderTheme = SliderThemeData(
    activeTrackColor: AppColors.primary,
    inactiveTrackColor: AppColors.surfaceAlt,
    thumbColor: AppColors.primary,
    overlayColor: AppColors.primaryMuted,
    trackHeight: 4,
  );
}
