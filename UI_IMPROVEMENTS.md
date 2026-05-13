# UI Refactor — Modern 2026 Design Standards

This document summarizes the UI/UX improvements applied across the Char Dham Yatra mobile app. **No backend logic, API calls, or business logic were changed.**

---

## 1. Design System (`src/theme/index.ts`)

A single source of truth for the app’s visual language:

- **Colors**: Primary (teal `#0D9488`), neutrals (slate 50–900), semantic (success, warning, error, info), surface and border.
- **Spacing**: `xs` (4) through `4xl` (40) for consistent padding and margins.
- **Radius**: `sm` (8) to `2xl` (24) and `full` for pills — cards and inputs use `lg`/`xl`/`2xl`.
- **Typography**: Sizes 12–26px with weights 400/500/600/700 for clear hierarchy.
- **Shadows**: `sm`, `md`, `lg`, `xl` for subtle depth (shadowColor + elevation).
- **Touch feedback**: `touchOpacity: 0.82` for consistent press states on touchables.
- **Building blocks**: `card`, `input`, `button.primary/secondary/danger` for reuse.

---

## 2. Loading Screen

- Uses theme (background, primary, radius, spacing, typography).
- Slightly larger logo circle and clearer hierarchy for a calmer, more premium feel.

---

## 3. Auth (Login & Register)

- **SafeAreaView** for notches and home indicator.
- **ScrollView** for keyboard and small screens.
- **Hero**: Logo circle, title, subtitle with theme colors and typography.
- **Card**: White surface, `radius['2xl']`, soft shadow (`shadows.lg`).
- **Labels** above inputs; inputs use theme `border`, `neutral[50]` background, `radius.lg`.
- **Primary button**: Teal, 52px height, loading spinner; **footer link** in primary color.
- **activeOpacity**: `touchOpacity` for consistent press feedback.
- **Placeholder color**: `colors.neutral[400]` for accessibility.

---

## 4. Navigation (Tab Bar & Headers)

- **Tab bar**: White background, light top border, primary for active tab, neutral for inactive; larger tap area on iOS.
- **Headers**: White background, dark title text, no heavy shadow for a cleaner look.

---

## 5. Dashboard

- **Background**: `colors.background`.
- **Summary cards**: White surface, `radius.xl`, `shadows.sm`, spacing from theme.
- **Section titles**: Theme typography and color.
- **List cards**: Rounded corners (`radius.xl`), soft shadow, primary-tinted badges for key info; muted badges for secondary.
- **RefreshControl**: Uses primary color for the spinner.
- **Touchables**: `activeOpacity={touchOpacity}` on hotel and taxi cards.

---

## 6. Profile

- **Card layout**: Single centered card with avatar, name, email, meta, role badge, sign-out.
- **Avatar**: Primary color, `radius['2xl']`.
- **Role badge**: Primary muted background and primary text.
- **Sign out**: Semantic error color; card uses `shadows.lg`.
- **Empty state**: Same card style with message.

---

## 7. Bookings & Parking

- **BookingsScreen**: Theme for container, cards, section titles, badges (success/error/info), QR cards, pass cards; semantic status colors; RefreshControl tint.
- **ParkingScreen**: Theme for container, map container, area/slot cards, modal, inputs, primary/secondary buttons; soft shadows on cards; selected area with primary border.

---

## 8. Admin Screens

- **AdminScreen**: Theme for container, stat cards, admin action cards, chips, inputs, buttons (primary/danger/secondary); cards use `shadows.sm`; semantic colors for success/error actions.
- **AdminHourlyPassScreen & AdminParkingScreen**: Theme imported for future consistency; existing layout and behavior unchanged.

---

## 9. Consistency and Conventions

- **Backgrounds**: `colors.background` (#F8FAFC) for screens, `colors.surface` (#FFFFFF) for cards.
- **Cards**: `radius.xl` or `radius['2xl']`, `shadows.sm` or `shadows.md`/`lg`.
- **Buttons**: Primary = teal; secondary = neutral 200; danger = red; height 52 where applicable.
- **Text**: `colors.neutral[900]` for titles, `neutral[500]`/`600` for secondary.
- **Inputs**: 52px height, `radius.lg`, `colors.border`, `colors.neutral[50]` fill.
- **Touch**: `activeOpacity={touchOpacity}` on interactive elements where applied.

---

## 10. What Was Not Done

- **Tailwind**: Not used (React Native; no NativeWind in the project). Same ideas applied via StyleSheet and the theme.
- **Animations**: No new animation libraries added; can be added later (e.g. Reanimated) for micro-interactions.
- **Gradients**: No gradient backgrounds in this pass; theme supports adding them later (e.g. expo-linear-gradient).
- **Per-screen full restyle**: HourlyPassBooking, HotelBooking, TaxiBooking, GroupPortal, AdminHourlyPass, AdminParking have theme imported; some still use local hex values. You can gradually replace those with theme tokens for full consistency.

---

## Summary

The app now has a **unified design system**, **consistent spacing and typography**, **soft shadows and rounded corners**, **semantic colors**, and **clear hierarchy**. Auth, dashboard, profile, bookings, parking, and admin entry screens use the theme for a cleaner, more modern, production-ready look while keeping all behavior and APIs unchanged.
