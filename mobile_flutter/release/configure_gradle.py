"""Preserve the installed Flutter SDK's supported Gradle/Kotlin template."""
from pathlib import Path
p = Path("android/app/build.gradle.kts")
s = p.read_text()
s = 'import java.util.Properties\n' + s
s = s.replace('android {', '''val kbKeys = Properties()
val kbKeyFile = rootProject.file("key.properties")
if (kbKeyFile.exists()) kbKeyFile.inputStream().use { kbKeys.load(it) }
android {
    signingConfigs {
        if (kbKeyFile.exists()) create("release") {
            storeFile = file(kbKeys.getProperty("storeFile"))
            storePassword = kbKeys.getProperty("storePassword")
            keyAlias = kbKeys.getProperty("keyAlias")
            keyPassword = kbKeys.getProperty("keyPassword")
        }
    }''', 1)
debug = 'signingConfig = signingConfigs.getByName("debug")'
if debug not in s:
    raise SystemExit("Flutter template signing line changed; release build stopped.")
s = s.replace(debug, 'signingConfig = if (kbKeyFile.exists()) signingConfigs.getByName("release") else null')
s += '\ndependencies { implementation("androidx.core:core:1.13.1"); implementation("androidx.webkit:webkit:1.12.1") }\n'
p.write_text(s)
