include(":app", ":capacitor-android")
// Capacitor comes from npm, at the exact version in package.json. Its command-line tool is not used: build.ts does the little that is left of it.
project(":capacitor-android").projectDir = file("../../node_modules/@capacitor/android/capacitor")
