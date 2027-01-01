# ONNX Runtime looks up its Java classes by name from C++, which the shrinker cannot see.
-keep class ai.onnxruntime.** { *; }

# ML Kit creates its parts by name through empty constructors. Its own rules predate the
# stricter shrinker in Android Gradle 9, which drops those constructors.
-keep class * implements com.google.firebase.components.ComponentRegistrar { <init>(); }
-keep class com.google.mlkit.** { *; }
-keep class com.google.android.gms.internal.mlkit_** { *; }
