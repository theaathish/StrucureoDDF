# Strucureo Account (`StrucureoDDF`) — Implementation Plan

## 1. Visual Theme (`account.apple.com` Inspired)
- **Canvas**: Pure white (`#FFFFFF`), crisp dark ink (`#1D1D1F`), muted metadata (`#6E6E73`), hairline dividers (`#D2D2D7` / `#E8E8ED`), light footer (`#F5F5F7`).
- **Accent**: Apple Blue (`#0071E3`, hover `#0077ED`) for primary actions (`Sign out` pill), active sidebar navigation, and top-right card icons.
- **Typography**: System Apple SF Pro stack (`-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", sans-serif`) with tight display tracking.
- **Branding**: Official Strucureo company logo fetched from `https://www.strucureo.com/apple-icon.png` (`public/strucureo-logo.png` and `app/icon.png`), centered inside an animated concentric rainbow dot-ring emblem on the Sign-In screen.

## 2. Authentication Architecture (Google Sign-In Only)
- **Provider**: Firebase Authentication (`strucureocms`) configured exclusively via `.env` (`NEXT_PUBLIC_FIREBASE_*`).
- **Policy**: Passwordless Google OAuth 2.0 only (`GoogleAuthProvider` with `prompt: "select_account"`). No email/password or third-party forms.
- **Flow**:
  1. Pure white splash screen with 12-spoke Apple spinner while `onAuthStateChanged` resolves.
  2. Unauthenticated state renders `SignInView` with rainbow dotted ring + Strucureo logo + single `Continue with Google` button (`signInWithPopup` with `signInWithRedirect` fallback).
  3. Authenticated state renders `AccountPortal` with Google profile avatar, name, email, sidebar navigation, 2-column elevated card grid, interactive detail modals, and one-click `Sign out`.

## 3. Deployment (PM2 + LAN Network)
- Built with Bun (`bun run build`) and served via PM2 (`strucureo-ddf`) bound to `0.0.0.0:3005`.
- Accessible on the local network at `http://192.168.29.219:3005`.
