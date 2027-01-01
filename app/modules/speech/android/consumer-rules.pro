# ONNX Runtime looks up its Java classes by name from C++, which the shrinker cannot see.
-keep class ai.onnxruntime.** { *; }
