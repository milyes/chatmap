plugins {
    id("com.android.application") version "8.2.2"
    id("org.jetbrains.kotlin.android") version "1.9.22"
}
android {
    namespace = "ca.netsecurepro.mapchat"
    compileSdk = 34
    defaultConfig {
        applicationId = "ca.netsecurepro.mapchat"
        minSdk = 24
        targetSdk = 34
        versionCode = 207
        versionName = "20.7-PRO-FINAL"
        buildConfigField("String", "APP_PASSCODE", "\"1776\"")
    }
    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}
dependencies {
    implementation("androidx.appcompat:appcompat:1.6.1")
    implementation("androidx.core:core-ktx:1.12.0")
}
