import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppColors {
  static const primary = Color(0xFF259460);
  static const primaryDark = Color(0xFF1D7A4F);
  static const webTeal = Color(0xFF1D6D7A);
  static const coral = Color(0xFFDA5E52);
  static const sunAmber = Color(0xFFE09F18);

  // Light Day Palette
  static const lightBg = Color(0xFFFBF9F4);
  static const lightSurface = Color(0xFFFFFFFF);
  static const lightSurfaceAlt = Color(0xFFF1EFE7);
  static const lightBorder = Color(0xFFDCE5DC);
  static const lightInk = Color(0xFF163024);
  static const lightMuted = Color(0xFF4B6559);

  // Dark Night Palette
  static const darkBg = Color(0xFF0E1914);
  static const darkSurface = Color(0xFF172720);
  static const darkSurfaceAlt = Color(0xFF21362C);
  static const darkBorder = Color(0xFF263D32);
  static const darkInk = Color(0xFFEDF5F0);
  static const darkMuted = Color(0xFFA3BFB1);
}

ThemeData buildLightTheme() {
  final base = ThemeData(
    useMaterial3: true,
    brightness: Brightness.light,
    colorScheme: ColorScheme.fromSeed(
      seedColor: AppColors.primary,
      brightness: Brightness.light,
      surface: AppColors.lightSurface,
    ),
    scaffoldBackgroundColor: AppColors.lightBg,
  );
  return base.copyWith(
    textTheme: GoogleFonts.cairoTextTheme(base.textTheme).apply(
      bodyColor: AppColors.lightInk,
      displayColor: AppColors.lightInk,
    ),
    cardTheme: CardTheme(
      color: AppColors.lightSurface,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: BorderSide(color: AppColors.lightBorder),
      ),
    ),
  );
}

ThemeData buildDarkTheme() {
  final base = ThemeData(
    useMaterial3: true,
    brightness: Brightness.dark,
    colorScheme: ColorScheme.fromSeed(
      seedColor: AppColors.primary,
      brightness: Brightness.dark,
      surface: AppColors.darkSurface,
    ),
    scaffoldBackgroundColor: AppColors.darkBg,
  );
  return base.copyWith(
    textTheme: GoogleFonts.cairoTextTheme(base.textTheme).apply(
      bodyColor: AppColors.darkInk,
      displayColor: AppColors.darkInk,
    ),
    cardTheme: CardTheme(
      color: AppColors.darkSurface,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: BorderSide(color: AppColors.darkBorder),
      ),
    ),
  );
}
