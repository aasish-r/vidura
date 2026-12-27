include(":app", ":capacitor-android")
if (System.getenv("LOOK") == "1") include(":look")   // only measures, and is no part of what people get (look/build.gradle.kts)
// Capacitor comes from npm, at the exact version in package.json. Its command-line tool is not used: build.ts does the little that is left of it.
project(":capacitor-android").projectDir = file("../../node_modules/@capacitor/android/capacitor")
