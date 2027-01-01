# نبتتي - My Plant Studio (نسخة Flutter / Dart للموبايل)

هذه نسخة **Flutter (Dart)** أصلية مطابقة لتطبيق **نبتتي - My Plant Studio** بجميع المزايا والصور والشاشات باللغة العربية الكاملة (`RTL`):

- **التخزين المحلي أولًا (Offline-First):** حفظ الإعدادات، ركن «نباتاتي»، سجل الري، قائمة انتظار الصور، والصور المرفقة داخل الهاتف.
- **الوضع النهاري والليلي:** `نهاري مشرق` و`ليلي هادئ` مع أرقام عربية شرقية (`٠١٢٣٤٥٦٧٨٩`) اختيارية.
- **١٨ نبتة عربية ومصرية شهيرة بصورها المرفقة:** بما فيها البوتس (اللبلاب الذهبي)، نبتة العنكبوت، القرنفل، الورد البلدي (الجوري المصري)، الجارونيا، مسك الليل، الهيبسكس، اللافندر، الفل العربي، ألوفيرا، إكليل الجبل، نخلة الأريكا، والمزيد.
- **بحث عربي ذكي + بحث الويب:** تطبيع الهمزات و`ى/ي` و`ة/ه` و`ال`، مع ربط بواجهة البحث المباشر في الويب وروابط مباشرة للمتصفح وويكيبيديا العربية.
- **الكاميرا والتشخيص:** التقاط صور من الكاميرا أو المعرض، صورة إضافية (ورقة/زهرة/ساق)، قائمة انتظار دون إنترنت، وبطاقة نتيجة موحّدة مع خطوات علاج مرقمة وتنبيه أمان إلزامي.
- **نقل البيانات لهاتف آخر (ZIP):** تصدير ومشاركة ملف مضغوط (`nabtati-backup-YYYY-MM-DD.zip`) عبر Share Sheet واستيراده بأمان على الهاتف الجديد.

## خطوات التشغيل وبناء ملف APK

> ملاحظة: أُنشئت ملفات Dart هنا دون تشغيل `flutter build` لأن بيئة السحابة لا تحتوي على Flutter SDK.

1. تأكد من تثبيت **Flutter SDK** (الإصدار 3.22 أو أحدث) و**Android Studio**.
2. افتح الطرفية داخل مجلد `flutter_app/` ونفّذ:
   ```bash
   flutter create --org com.nabtati.studio --platforms=android,ios .
   flutter pub get
   ```
3. أضف صلاحيات Android في `android/app/src/main/AndroidManifest.xml` (عند الحاجة فقط):
   ```xml
   <uses-permission android:name="android.permission.INTERNET" />
   <uses-permission android:name="android.permission.CAMERA" />
   <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
   ```
4. لتشغيل التطبيق على هاتفك أو المحاكي:
   ```bash
   flutter run
   ```
   ولربطه بخادم التحليل بالكاميرا وبحث الويب (اختياري):
   ```bash
   flutter run --dart-define=API_BASE_URL=https://YOUR_SERVER_URL
   ```
5. لبناء ملف التثبيت لهاتف Android (**APK**):
   ```bash
   flutter build apk --release
   ```
   ستجد الملف الناتج في: `build/app/outputs/flutter-apk/app-release.apk`.
