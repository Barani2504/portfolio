# Barani S — Interactive Developer Portfolio

A modern, interactive, single-page developer portfolio for **Barani S** — Mobile Application Developer specializing in native **iOS (Swift, SwiftUI, TensorFlow Lite)**, **Android (Kotlin, Jetpack Compose, Hilt, Room, CameraX)**, **Flutter**, and **Full-Stack Systems**.

---

## Profile Summary

- **Education:** B.E. Computer Science & Engineering, SIMATS Engineering (2022–2026, Completed) · **CGPA: 8.0**
- **Experience:** iOS & Android App Developer Intern — **SIMATS Engineering, Chennai** *(Nov 17, 2025 – Present)*
  - Shipped **3+ healthcare iOS apps** to the Apple App Store
  - Built native Android applications and optimized **PHP/MySQL** REST APIs
  - Mentored & code-reviewed **100+ student projects** across iOS, Android, Flutter, React Native, and web
- **Contact:** [barani2504s@gmail.com](mailto:barani2504s@gmail.com) · +91 7207360597
- **Links:** [GitHub (`Barani2504`)](https://github.com/Barani2504) · [LinkedIn](https://www.linkedin.com/in/barani-s-4a479930b) · [Apple App Store Developer Page](https://apps.apple.com/in/developer/saveetha-institute-of-medical-and-technical-sciences/id1800660344)

---

## Featured Projects

| Category | Project | Stack & Highlights |
| --- | --- | --- |
| **iOS (App Store)** | **SIMATS Renal Calculi** | SwiftUI, On-Device YOLOv8 TensorFlow Lite, Swift NMS, CT Aspect/Grayscale Validation |
| **iOS & Android** | **CoreCare: Cardiac & PPG** | SwiftUI (`AVFoundation`), Kotlin (`CameraX` PPG DSP: FIR, Savitzky–Golay, FFT), 19 PHP/MySQL APIs, PDFKit / PdfDocument |
| **iOS (App Store)** | **Hair Journey Tracker** | SwiftUI MVVM, Dual Patient–Doctor Workflows, Draggable Progress Comparison Slider, `UserNotifications`, PHP/MySQL |
| **Android + Spring Boot** | **AshCrypt (Codeingo)** | 290+ Kotlin files, Jetpack Compose (M3), Hilt, Room, WorkManager outbox, Tink AES-256-GCM, 30 Unit Tests, Macrobenchmark |
| **Flutter + Web** | **VoxBuds** | Flutter (`android/` + `ios/`) mobile app paired with Vite/TypeScript web frontend |
| **Full-Stack Web & AI** | **CodeGoAI** | React/Vite platform, NestJS API, NGINX load balancer, Redis, PostgreSQL, Judge0 sandboxes & RAG assistant |
| **Voice AI** | **NOVA (`skiba`)** | `nova-assistant/` web client + `nova-backend/` service |

---

## Key Interactive Features

- **Hero Stage & Autoplay Intro Reel:** Instant-playing hero video (`assets/hero-video.mp4`) with inline sound toggle, full-screen theater player, and interactive **24K Gold Developer Holo Card**.
- **3D Architectural Portal Doors:** Four tactile solid-wood & glass discipline portals (**iOS & SwiftUI**, **Android & Flutter**, **Full-Stack & RAG**, **On-Device ML**) that swing open into project gallery rooms.
- **Production App & Architecture Studio:** Switch between **iPhone 15 Pro** and **iPad Air 13"** frames, inspect full App Store sheets, filter GitHub builds by platform (`All`, `Android`, `Flutter`, `Web & Backend`), and browse live syntax-highlighted Swift/Kotlin code snippets.
- **Verified Journey Timeline & ASCII Portrait:** Scroll-driven timeline covering the SIMATS internship and B.E. degree alongside a responsive framed ASCII portrait in the footer.
- **Light & Dark Studio Modes:** Toggle via the interactive physics pull-cord switch or the header theme button.
- **Working Contact Modal:** Pre-fills Gmail Web, system `mailto:`, or one-click clipboard copy without losing message state.

---

## Project Structure

```text
Barani-Portfolio/
├── index.html          # Main semantic markup, loader, hero, doors, studio, timeline & modals
├── css/
│   └── style.css       # Light/dark themes, 3D door architecture, animations & responsive layouts
├── js/
│   └── main.js         # Lenis smooth scroll, 3D doors, Verlet pull-cord, code tabs & modal logic
├── assets/             # Portrait renders, intro video, resume PDF & App Store screenshots
├── fonts/              # Local Onest woff2 fonts
└── vendor/             # Bundled Lenis smooth-scroll ES module
```

---

## Running Locally

Because `js/main.js` uses ES modules (`import Lenis from 'lenis'`), serve the folder over HTTP rather than opening via `file://`:

```bash
python -m http.server 4173 --bind 127.0.0.1
```

Then open [http://127.0.0.1:4173/](http://127.0.0.1:4173/) in your browser.
