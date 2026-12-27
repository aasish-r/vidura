// Not a part of Vidura: a small app that only measures (#169). How often does Android let an app look at the network while it is closed, and what does a look cost?
// Five copies, because Android sorts by app, and each can lie in another of its drawers. It is built only with LOOK=1 (settings.gradle.kts).
plugins { id("com.android.application") }
android {
    namespace = "day.vidura.look"; compileSdk = 37
    defaultConfig { applicationId = "day.vidura.look"; minSdk = 31; targetSdk = 37; versionCode = 1; versionName = "1" }
    flavorDimensions += "of"
    productFlavors { for (n in listOf("a", "b", "c", "d", "e")) create(n) { dimension = "of"; applicationIdSuffix = ".$n" } }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_21; targetCompatibility = JavaVersion.VERSION_21 }
}
dependencies {
    implementation("androidx.work:work-runtime:2.12.0")
    implementation("androidx.javascriptengine:javascriptengine:1.1.1")
    implementation("androidx.concurrent:concurrent-futures:1.3.0")
}
