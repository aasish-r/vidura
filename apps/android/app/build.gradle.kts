plugins { id("com.android.application") }

// The app's address is set in one place, the vault's settings. Links and passkeys belong to it.
val host = Regex("\"APP_HOST\"\\s*:\\s*\"([^\"]+)\"").find(file("../../../workers/vault/wrangler.jsonc").readText())!!.groupValues[1]
// The web client of the way in, as the page has it. It is public.
val way = Regex("\"way\"\\s*:\\s*\"([^\"]*)\"").find(file("../../front/google.json").readText())!!.groupValues[1]
// The number of the project for mail, with which each of its clients begins. A leave of any other project is neither used nor given back.
val mailProject = Regex("\"mail\"\\s*:\\s*\"(\\d*)-?[^\"]*\"").find(file("../../front/google.json").readText())!!.groupValues[1]
// The names of our project for messages at Google, by which it wakes the app (decision 262). They are public, like every name in an app. Empty: nobody is woken, and Google is asked nothing.
val wake = file("../wake.json").readText().let { text -> listOf("project", "app", "key", "sender").associateWith { Regex("\"$it\"\\s*:\\s*\"([^\"]*)\"").find(text)!!.groupValues[1] } }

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
        buildConfigField("String", "HOST", "\"$host\"")
        buildConfigField("String", "WAY", "\"$way\"")
        buildConfigField("String", "MAIL_PROJECT", "\"$mailProject\"")
    }
    buildFeatures { buildConfig = true }   // for the one line of log that only the debug app writes, and for our address
    buildTypes {
        debug {
            // A name of its own: it can be read over USB, so it must never be able to replace the app that holds someone's records.
            applicationIdSuffix = ".debug"
            for ((name, value) in wake) buildConfigField("String", "WAKE_${name.uppercase()}", "\"$value\"")
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName("debug")   // a stand-in. sign.sh puts the real signature in its place, where no build runs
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
    implementation("com.google.android.gms:play-services-auth:22.0.0")   // Google's own sheet, and the leave to read bank mail. The line above brings it already, at this version
    implementation("androidx.health.connect:connect-client:1.1.0")
    implementation("androidx.work:work-runtime:2.12.0")
    implementation("com.google.android.gms:play-services-location:21.4.0")   // tells of a circle while the app is closed (decision 171)
    implementation("androidx.javascriptengine:javascriptengine:1.1.1")
    implementation("androidx.concurrent:concurrent-futures:1.3.0")   // the kind of promise the line above answers with
    debugImplementation("com.google.firebase:firebase-messaging:26.0.3")   // Google wakes the closed app (decision 262). Switched off for people: in the debug app alone
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20261213")
    androidTestImplementation("androidx.test:runner:1.7.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
}

// What is in the app that people install, by name and version. It is compared with ../shipped.txt, and a release with something new in it is not built.
// After a change that is meant: SHIPPED=write ./gradlew shipped
val shipped = tasks.register("shipped") {
    val list = file("../shipped.txt"); val write = providers.environmentVariable("SHIPPED").orNull == "write"
    val head = "# The libraries in the Android app, beside its page (apps/web/shipped.txt). Made by the build, changed on purpose:\n#   SHIPPED=write ./gradlew shipped\n# A new line needs a decision record (AGENTS.md, \"Least of everything\").\n"
    val names = configurations.named("releaseRuntimeClasspath").flatMap { it.incoming.resolutionResult.rootComponent }.map { root ->
        val seen = linkedSetOf(root); val next = ArrayDeque(seen)
        while (next.isNotEmpty()) for (d in next.removeFirst().dependencies) when (d) {
            is org.gradle.api.artifacts.result.ResolvedDependencyResult -> if (seen.add(d.selected)) next.add(d.selected)
            else -> throw GradleException("cannot tell what ${d.requested} brings")
        }
        seen.map { it.id }.filterIsInstance<org.gradle.api.artifacts.component.ModuleComponentIdentifier>().map { "${it.group}:${it.module} ${it.version}" }.distinct().sorted()
    }
    inputs.property("names", names); inputs.property("list", providers.fileContents(layout.projectDirectory.file("../shipped.txt")).asText.orElse(""))
    doLast {
        val now = names.get()
        if (write) { list.writeText(head + now.joinToString("\n") + "\n"); return@doLast }
        val listed = list.readLines().filter { it.isNotBlank() && !it.startsWith("#") }
        val wrong = (now - listed.toSet()).map { "$it would reach people's phones and is not in shipped.txt" } + (listed - now.toSet()).map { "$it is in shipped.txt and not in the app" }
        if (wrong.isNotEmpty()) throw GradleException(wrong.joinToString("\n") + "\nIf that is meant: SHIPPED=write ./gradlew shipped")
    }
}
tasks.matching { it.name == "preReleaseBuild" }.configureEach { dependsOn(shipped) }
