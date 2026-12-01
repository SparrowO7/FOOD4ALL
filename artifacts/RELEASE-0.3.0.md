# Food4All India 0.3.0 — private admin pilot

- Dark appearance by default, with Light and Phone setting options persisted locally.
- Updated typography, cards, line icons, navigation and native system-bar appearance.
- APK login exposes Admin, Lawn/donor and NGO choices. Only accounts whose server profile has role `admin` can open this client. Non-admin choices show `You are not verified by the COMPANY` and do not submit credentials. Restored non-admin sessions are blocked too.
- Public signup removed from this APK. Existing admin credentials are unchanged.
- This is a client restriction: existing website, old APKs and Supabase Auth configuration have not been disabled. It is not a server-wide allowlist or auth shutdown.
- Android version code 3, package org.food4all.pilot. Debug-signed pilot build, not a Play Store release.

Verification: TypeScript/Vite build and Android Gradle build passed; APK v2 signature, package name, version and bundled assets verified. Physical-device appearance/scanner testing remains pending.
