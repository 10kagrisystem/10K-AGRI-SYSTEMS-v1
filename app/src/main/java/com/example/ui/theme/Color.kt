package com.example.ui.theme

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.graphics.Color

// 10K Agri Feeds – Forest Emerald, Amber & Crisp White / Dark Slate Palette
val ForestEmerald = Color(0xFF164E36)
val ForestEmeraldDark = Color(0xFF0F3826)
val ForestEmeraldBright = Color(0xFF34D399)
val ForestEmeraldContainer = Color(0xFFE5F1EB)
val OnForestEmeraldContainer = Color(0xFF164E36)

val GrainAmber = Color(0xFFC98A1F)
val GrainAmberBright = Color(0xFFC98A1F)
val GrainAmberContainer = Color(0xFFFDF3DF)
val OnGrainAmberContainer = Color(0xFF8F5C07)

val SlateTeal = Color(0xFF2D6A62)
val SlateTealContainer = Color(0xFFE6F2F0)
val OnSlateTealContainer = Color(0xFF1A433E)

val LightBackground = Color(0xFFFFFFFF)
val LightSurface = Color(0xFFFFFFFF)
val LightSurfaceVariant = Color(0xFFF8F9FA)
val LightOutline = Color(0xFFD0D5DD)
val LightOutlineVariant = Color(0xFFE4E7EC)
val LightTextPrimary = Color(0xFF111827)
val LightTextSecondary = Color(0xFF4B5563)

val DarkBackground = Color(0xFF0F1412)
val DarkSurface = Color(0xFF171D1B)
val DarkSurfaceVariant = Color(0xFF202825)
val DarkOutline = Color(0xFF394641)
val DarkOutlineVariant = Color(0xFF2B3531)
val DarkTextPrimary = Color(0xFFF3F4F6)
val DarkTextSecondary = Color(0xFF9CA3AF)

// Operational Status Semantic Colors (Adapt automatically between White Mode and Dark Mode)
val StatusCritical: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFFF87171) else Color(0xFFB42318)

val StatusCriticalContainer: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFF3F1518) else Color(0xFFFEE4E2)

val OnStatusCriticalContainer: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFFFCA5A5) else Color(0xFFB42318)

val StatusWatch: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFFFBBF24) else Color(0xFFC98A1F)

val StatusWatchContainer: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFF3B2B10) else Color(0xFFFDF3DF)

val OnStatusWatchContainer: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFFFDE68A) else Color(0xFF8F5C07)

val StatusHealthy: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFF34D399) else Color(0xFF164E36)

val StatusHealthyContainer: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFF133A29) else Color(0xFFE5F1EB)

val OnStatusHealthyContainer: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFFA7F3D0) else Color(0xFF164E36)

val StatusInProgress: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFF5EEAD4) else Color(0xFF2D6A62)

val StatusInProgressContainer: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFF123633) else Color(0xFFE6F2F0)

val OnStatusInProgressContainer: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFF99F6E4) else Color(0xFF1A433E)

val StatusNeutralContainer: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFF262E2B) else Color(0xFFF2F4F7)

val OnStatusNeutralContainer: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFFD1D5DB) else Color(0xFF344054)

val DarkChartTrack: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFF26302C) else Color(0xFFEAECF0)

val StatusCriticalTextLight = Color(0xFFB42318)
val StatusCriticalTextDark: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFFF87171) else Color(0xFFB42318)

val StatusHealthyTextLight = Color(0xFF164E36)
val StatusHealthyTextDark: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFF34D399) else Color(0xFF164E36)

val StatusWatchTextLight = Color(0xFF8F5C07)
val StatusWatchTextDark: Color
    @Composable
    @ReadOnlyComposable
    get() = if (LocalIsDarkTheme.current) Color(0xFFFBBF24) else Color(0xFF8F5C07)

val MessengerBlue = Color(0xFF0084FF)
val MessengerBlueDark = Color(0xFF0066CC)
