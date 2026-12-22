# Capacitor brings the rules for plugins with it. Credential Manager finds its Google half by name.
-if class androidx.credentials.CredentialManager
-keep class androidx.credentials.playservices.** { *; }
# Nothing is logged in a release, not even by a library that forgets to ask.
-assumenosideeffects class android.util.Log { public static *** v(...); public static *** d(...); public static *** i(...); }
