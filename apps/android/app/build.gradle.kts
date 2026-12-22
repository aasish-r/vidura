plugins { id("com.android.application") }

// The app's address is set in one place, the vault's settings. Links and passkeys belong to it.
val host = Regex("\"APP_HOST\"\\s*:\\s*\"([^\"]+)\"").find(file("../../../workers/vault/wrangler.jsonc").readText())!!.groupValues[1]
// The number of the CI run, so that every build can be installed over the one before.
val build = providers.environmentVariable("BUILD_NUMBER").orElse("1").get().toInt()

android {
    namespace = "day.vidura.app"
    compileSdk = 37
    defaultConfig {
        applicationId = "day.vidura.app"
        minSdk = 31
        targetSdk = 37
        versionCode = build
        versionName = "0.1.$build"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        manifestPlaceholders["host"] = host
    }
    signingConfigs {
        // The workflow writes the key to a file and names it here. Without one, Android's own debug key is used.
        providers.environmentVariable("KEYSTORE").orNull?.takeIf { it.isNotEmpty() }?.let { path ->
            create("ours") {
                storeFile = file(path)
                storePassword = providers.environmentVariable("KEYSTORE_PASSWORD").get()
                keyAlias = providers.environmentVariable("KEY_ALIAS").get()
                keyPassword = storePassword
            }
        }
    }
    val key = signingConfigs.findByName("ours") ?: signingConfigs.getByName("debug")
    buildFeatures { buildConfig = true }   // for the one line of log that only the debug app writes
    buildTypes {
        debug {
            // A name of its own: it can be read over USB, so it must never be able to replace the app that holds someone's records.
            applicationIdSuffix = ".debug"
            signingConfig = key
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = key
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_21; targetCompatibility = JavaVersion.VERSION_21 }
    lint { abortOnError = true; textReport = true }
}

dependencies {
    implementation(project(":capacitor-android"))
    implementation("androidx.appcompat:appcompat:1.8.0")
    implementation("androidx.webkit:webkit:1.17.1")
    implementation("androidx.credentials:credentials:1.6.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.6.0")   // passkeys on Android 12 and 13
    implementation("androidx.health.connect:connect-client:1.1.0")
    implementation("androidx.work:work-runtime:2.12.0")
    implementation("androidx.javascriptengine:javascriptengine:1.1.1")
    implementation("androidx.concurrent:concurrent-futures:1.3.0")   // the kind of promise the line above answers with
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20250517")
    androidTestImplementation("androidx.test:runner:1.7.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
}
