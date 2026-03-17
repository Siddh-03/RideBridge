# RideBridge – Grand Overhaul

## Phase 1: Bug Fixes & Stability
- [ ] Fix double [AuthProvider](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/contexts/AuthContext.jsx#18-121) wrapping ([main.jsx](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/main.jsx) + [App.jsx](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/App.jsx))
- [ ] Fix duplicate `theme` key in [tailwind.config.js](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/tailwind.config.js) (overrides colors/animations)
- [ ] Fix duplicate date filtering logic in [searchRides](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Backend/controllers/rideController.js#83-167) controller
- [ ] Re-enable duplicate booking check in [rideController.js](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Backend/controllers/rideController.js)
- [ ] Fix [auth/AuthModal.jsx](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/components/auth/AuthModal.jsx) referencing non-existent context methods

## Phase 2: OTP Login (Firebase Phone Auth)
- [ ] Add [sendOTP](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/components/auth/OtpForm.jsx#14-17) / `verifyOTP` to AuthContext with Firebase `RecaptchaVerifier` + `signInWithPhoneNumber`
- [ ] Integrate OTP flow into LoginForm (Phone login → OTP verify → backend JWT auth)
- [ ] Add backend endpoint for OTP-verified login (phone-only, no password)

## Phase 3: Complete UI Overhaul
- [ ] Redesign [index.css](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/index.css) – new premium color system, glassmorphism, animations
- [ ] Redesign [HomePage](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/pages/HomePage.jsx#8-116) – hero with animated elements, how-it-works section, testimonials, CTA
- [ ] Redesign [Header](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/components/Header.jsx#21-182) – modern sticky navbar with glassmorphism
- [ ] Redesign [Footer](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/components/Footer.jsx#6-50) – richer footer with newsletter, social, app download CTA
- [ ] Redesign [LoginForm](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/components/auth/LoginForm.jsx#10-83) & [SignupForm](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/components/auth/SignupForm.jsx#17-266) – split-screen auth with premium styling
- [ ] Redesign [SearchPage](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/pages/SearchPage.jsx#34-457) – refined search bar, improved ride cards, better filters
- [ ] Redesign [Dashboard](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/pages/Dashboard.jsx#16-114) – modern dashboard with tabs, sidebar nav, stats cards
- [ ] Redesign [AboutPage](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/pages/AboutPage.jsx#11-138) – timeline, team section, improved impact stats
- [ ] Redesign [ContactPage](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/pages/ContactPage.jsx#28-412) – improved layout consistency
- [ ] Redesign [ChatBox](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/components/chat/chatBox.jsx#9-176) & [Inbox](file:///d:/RideBridge/RideBridge/RideBridge/New%20folder%20%282%29/Frontend/src/components/chat/Inbox.jsx#7-105) – modern chat UI

## Phase 4: New Features
- [ ] Add Ride Ratings & Reviews system (backend model + frontend UI)
- [ ] Add Notifications system (ride confirmations, booking updates)
- [ ] Add "How It Works" section on HomePage
- [ ] Add User profile avatars/photos
- [ ] Add Ride tracking status page
- [ ] Add Emergency SOS feature
- [ ] Add Ride fare calculator/estimator

## Phase 5: Verification
- [ ] Start backend server and verify no crashes
- [ ] Start frontend dev server and verify no build errors
- [ ] Browser test: navigate all pages, verify UI renders correctly
- [ ] Browser test: signup, login, OTP flows
- [ ] Browser test: search rides, book a ride, chat functionality
