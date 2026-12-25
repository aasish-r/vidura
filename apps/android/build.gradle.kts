buildscript {
    repositories { google(); mavenCentral() }
    dependencies { classpath("com.android.tools.build:gradle:9.4.1") }   // the version Capacitor 9.2 builds with. It brings Kotlin with it
}
// Capacitor's own module reads these.
extra["minSdkVersion"] = 31
extra["compileSdkVersion"] = 37

allprojects { repositories { google(); mavenCentral() } }
