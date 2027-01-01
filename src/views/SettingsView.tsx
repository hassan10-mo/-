import React, { useRef, useState } from 'react';
import {
  Archive,
  Upload,
  Bell,
  MapPin,
  ShieldCheck,
  Smartphone,
  LocateFixed,
  Baby,
  PawPrint,
  Sun,
  Moon,
  Share2,
} from 'lucide-react';
import type {
  AppSettings,
  BackupPayload,
  ClimateProfile,
  MyPlantRecord,
  PendingAnalysisItem,
  WateringLogEntry,
} from '../types';
import { ARAB_CITIES, findNearestCity } from '../data/countries';
import {
  buildBackupPayload,
  exportBackupZip,
  importBackupZip,
  shareOrDownloadBlob,
} from '../utils/backup';
import { formatDateArabic, formatNum, formatTemp, formatTimeArabic } from '../utils/numerals';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { SafetyDisclaimer } from '../components/SafetyDisclaimer';

interface SettingsViewProps {
  settings: AppSettings;
  climate: ClimateProfile;
  plants: MyPlantRecord[];
  wateringLogs: WateringLogEntry[];
  pendingQueue: PendingAnalysisItem[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRestoreBackup: (payload: BackupPayload) => void;
}

export function SettingsView({
  settings,
  climate,
  plants,
  wateringLogs,
  pendingQueue,
  onUpdateSettings,
  onRestoreBackup,
}: SettingsViewProps) {
  const [backupStatus, setBackupStatus] = useState('');
  const [backupError, setBackupError] = useState('');
  const [busyBackup, setBusyBackup] = useState(false);
  const [notifMessage, setNotifMessage] = useState('');
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const useEastern = settings.useEasternNumerals;

  const totalPhotosCount =
    plants.reduce((sum, p) => sum + p.timeline.length, 0) +
    pendingQueue.reduce((sum, q) => sum + q.images.length, 0);

  const handleExportZip = async () => {
    setBusyBackup(true);
    setBackupError('');
    setBackupStatus('');
    try {
      const payload = buildBackupPayload({
        settings,
        myPlants: plants,
        wateringLogs,
        pendingQueue,
      });
      const { blob, filename, thumbCount } = await exportBackupZip(payload);
      const mode = await shareOrDownloadBlob(blob, filename);
      onUpdateSettings({ lastBackupAt: payload.exportedAt });
      setBackupStatus(
        `${mode === 'shared' ? 'تمت مشاركة' : 'تم تنزيل'} النسخة الاحتياطية (${filename}) وتحتوي على ${formatNum(
          plants.length,
          useEastern
        )} نبتة، ${formatNum(wateringLogs.length, useEastern)} سجل ري، و${formatNum(thumbCount, useEastern)} صورة مصغّرة.`
      );
    } catch (err: any) {
      setBackupError(err?.message || 'تعذر إنشاء ملف النسخة الاحتياطية.');
    } finally {
      setBusyBackup(false);
    }
  };

  const handleImportZip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusyBackup(true);
    setBackupError('');
    setBackupStatus('');
    try {
      const { payload, thumbFilesCount } = await importBackupZip(file);
      onRestoreBackup(payload);
      setBackupStatus(
        `تمت استعادة النسخة الاحتياطية بأمان: ${formatNum(payload.myPlants.length, useEastern)} نبتة، ${formatNum(
          payload.wateringLogs.length,
          useEastern
        )} سجل ري، و${formatNum(thumbFilesCount, useEastern)} صورة مصغّرة.`
      );
    } catch (err: any) {
      setBackupError(err?.message || 'تعذر استيراد ملف النسخة الاحتياطية.');
    } finally {
      setBusyBackup(false);
    }
  };

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setNotifMessage('الإشعارات المحلية غير مدعومة في هذا المتصفح، ولكن الملخص اليومي داخل التطبيق يعمل دون إنترنت.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      onUpdateSettings({ notificationsEnabled: true, digestEnabled: true });
      setNotifMessage('تم تفعيل الإشعارات المجمّعة بنجاح.');
    } else {
      setNotifMessage('لم تُمنح صلاحية الإشعارات — سيظل الملخص اليومي ظاهرًا داخل التطبيق.');
    }
  };

  const handleLocateGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestCity(pos.coords.latitude, pos.coords.longitude);
        onUpdateSettings({ cityId: nearest.id, locationPermissionGranted: true });
      },
      () => {
        setBackupError('تعذر الوصول للموقع الجغرافي حاليًا، اختر مدينتك يدويًا.');
      }
    );
  };

  return (
    <div className="space-y-6 pb-8 animate-rise">
      <input
        ref={importInputRef}
        type="file"
        accept=".zip,application/zip"
        className="hidden"
        onChange={handleImportZip}
      />

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#163024] dark:text-[#EDF5F0]">
          الإعدادات والنسخ الاحتياطي
        </h1>
        <p className="text-sm text-[#4B6559] dark:text-[#A3BFB1] mt-0.5">
          تُخزّن بياناتك محليًا أولًا دون الحاجة لتسجيل دخول سحابي.
        </p>
      </div>

      {/* Appearance: Day / Night Mode Switch */}
      <section className="bg-gradient-to-l from-white to-[#FFF9E8] dark:from-[#172720] dark:to-[#1C2A22] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FFF3C4] dark:bg-[#233B30] text-[#B87B00] dark:text-[#FCD34D] flex items-center justify-center shrink-0">
            {settings.themeMode === 'dark' ? (
              <Moon className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Sun className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div>
            <h2 className="font-display font-bold text-lg text-[#163024] dark:text-[#EDF5F0]">
              مظهر التطبيق (نهاري / ليلي)
            </h2>
            <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1]">
              بدّل بين الألوان المشرقة المبهجة نهارًا والوضع الهادئ المريح للعين ليلًا.
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="اختيار وضع المظهر"
          className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#F1EFE7] dark:bg-[#101D17] shrink-0"
        >
          <button
            type="button"
            aria-pressed={settings.themeMode === 'light'}
            onClick={() => onUpdateSettings({ themeMode: 'light' })}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              settings.themeMode === 'light'
                ? 'bg-white text-[#926000] shadow-xs'
                : 'text-[#4B6559] dark:text-[#9BB5A8] hover:text-[#163024] dark:hover:text-[#EDF5F0]'
            }`}
          >
            <Sun className="w-4 h-4" aria-hidden="true" />
            نهاري مشرق
          </button>
          <button
            type="button"
            aria-pressed={settings.themeMode === 'dark'}
            onClick={() => onUpdateSettings({ themeMode: 'dark' })}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              settings.themeMode === 'dark'
                ? 'bg-[#233B30] text-[#FCD34D] shadow-xs'
                : 'text-[#4B6559] dark:text-[#9BB5A8] hover:text-[#163024] dark:hover:text-[#EDF5F0]'
            }`}
          >
            <Moon className="w-4 h-4" aria-hidden="true" />
            ليلي هادئ
          </button>
        </div>
      </section>

      {/* Phone-to-Phone Transfer / Offline ZIP Backup & Import */}
      <section className="bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-6 space-y-4 shadow-xs transition-colors">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#E5F7EC] dark:bg-[#1B3A2C] text-[#259460] dark:text-[#6EE7B0] flex items-center justify-center shrink-0">
              <Archive className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display font-bold text-xl text-[#163024] dark:text-[#EDF5F0]">
                نقل وتصدير بياناتك لهاتف آخر (ZIP)
              </h2>
              <p className="text-xs text-[#4B6559] dark:text-[#A3BFB1] leading-relaxed">
                صدّر كل بيانات نباتاتك وإعداداتك وصورك في ملف مضغوط واحد لنقله إلى هاتفك الجديد عبر المشاركة أو حفظه محليًا.
              </p>
            </div>
          </div>
          {settings.lastBackupAt && (
            <span className="text-xs text-[#4B6559] dark:text-[#A3BFB1]">
              آخر تصدير: {formatDateArabic(settings.lastBackupAt, useEastern)}
            </span>
          )}
        </div>

        {/* Live transfer summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          <div className="rounded-2xl bg-[#FBF9F4] dark:bg-[#101D17] p-3">
            <p className="font-display font-extrabold text-lg text-[#1D7A4F] dark:text-[#7CEAB7] tabular-nums">
              {formatNum(plants.length, useEastern)}
            </p>
            <p className="text-[11px] font-medium text-[#4B6559] dark:text-[#A3BFB1]">نباتات محفوظة</p>
          </div>
          <div className="rounded-2xl bg-[#FBF9F4] dark:bg-[#101D17] p-3">
            <p className="font-display font-extrabold text-lg text-[#196B78] dark:text-[#7DD3E0] tabular-nums">
              {formatNum(wateringLogs.length, useEastern)}
            </p>
            <p className="text-[11px] font-medium text-[#4B6559] dark:text-[#A3BFB1]">سجلات الري</p>
          </div>
          <div className="rounded-2xl bg-[#FBF9F4] dark:bg-[#101D17] p-3">
            <p className="font-display font-extrabold text-lg text-[#926000] dark:text-[#FCD34D] tabular-nums">
              {formatNum(totalPhotosCount, useEastern)}
            </p>
            <p className="text-[11px] font-medium text-[#4B6559] dark:text-[#A3BFB1]">صور مصغّرة</p>
          </div>
          <div className="rounded-2xl bg-[#FBF9F4] dark:bg-[#101D17] p-3">
            <p className="font-display font-extrabold text-lg text-[#5A4891] dark:text-[#C4B5FD] tabular-nums">
              {formatNum(pendingQueue.length, useEastern)}
            </p>
            <p className="text-[11px] font-medium text-[#4B6559] dark:text-[#A3BFB1]">صور بالانتظار</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleExportZip}
            disabled={busyBackup}
            className="min-h-[50px] px-5 rounded-xl bg-[#259460] hover:bg-[#1D7A4F] disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            تصدير ومشاركة لهاتف آخر (ZIP)
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            disabled={busyBackup}
            className="min-h-[50px] px-5 rounded-xl bg-[#F4F1EA] hover:bg-[#EAE5DA] dark:bg-[#21362C] dark:hover:bg-[#2A4437] disabled:opacity-60 text-[#163024] dark:text-[#EDF5F0] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            استيراد البيانات على الهاتف الجديد (ZIP)
          </button>
        </div>

        <div className="rounded-2xl bg-[#FBF9F4] dark:bg-[#101D17] p-4 space-y-1.5 text-xs text-[#4B6559] dark:text-[#A3BFB1] leading-relaxed">
          <p className="font-bold text-[#163024] dark:text-[#EDF5F0]">خطوات النقل عند تغيير الهاتف:</p>
          <ol className="list-decimal pr-4 space-y-1">
            <li>اضغط «تصدير ومشاركة لهاتف آخر» لإرسال ملف ZIP أو تنزيله على جهازك الحالي.</li>
            <li>أرسل الملف إلى هاتفك الجديد عبر المشاركة، واتساب، Google Drive، أو كابل USB.</li>
            <li>افتح «نبتتي» على الهاتف الجديد ثم من الإعدادات اضغط «استيراد البيانات على الهاتف الجديد» واختر ملف ZIP.</li>
          </ol>
        </div>

        {backupStatus && (
          <div role="status" className="rounded-xl bg-[#E5F7EC] dark:bg-[#1B3A2C] text-[#1D7A4F] dark:text-[#7CEAB7] px-4 py-3 text-sm font-medium">
            {backupStatus}
          </div>
        )}
        {backupError && (
          <div role="alert" className="rounded-xl bg-[#FDEAE6] dark:bg-[#3A1B18] text-[#B93C31] dark:text-[#FCA59D] px-4 py-3 text-sm font-medium">
            {backupError}
          </div>
        )}
      </section>

      {/* Preferences Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Climate & Household */}
        <section className="bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-6 space-y-4 shadow-xs transition-colors">
          <h2 className="font-display font-bold text-lg text-[#163024] dark:text-[#EDF5F0] flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#259460] dark:text-[#6EE7B0]" aria-hidden="true" />
            المناخ والمنزل
          </h2>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="settings-city" className="text-xs font-semibold text-[#163024] dark:text-[#EDF5F0]">
                الدولة والمدينة
              </label>
              <button
                type="button"
                onClick={handleLocateGps}
                className="text-xs font-semibold text-[#259460] dark:text-[#6EE7B0] inline-flex items-center gap-1 hover:underline"
              >
                <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                GPS عند الطلب
              </button>
            </div>
            <select
              id="settings-city"
              value={settings.cityId}
              onChange={(e) => onUpdateSettings({ cityId: e.target.value })}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#FBF9F4] dark:bg-[#101D17] border border-[#DCE5DC] dark:border-[#2B4639] text-sm text-[#163024] dark:text-[#EDF5F0]"
            >
              {ARAB_CITIES.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.cityAr}، {city.countryAr} ({formatTemp(city.avgTempC, useEastern)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="settings-temp" className="block text-xs font-semibold text-[#163024] dark:text-[#EDF5F0] mb-1">
              تعديل حرارة اليوم يدويًا (اختياري) — الافتراضي: {formatTemp(climate.avgTempC, useEastern)}
            </label>
            <input
              id="settings-temp"
              type="number"
              min={-5}
              max={55}
              value={settings.customTempC ?? ''}
              placeholder={String(climate.avgTempC)}
              onChange={(e) =>
                onUpdateSettings({
                  customTempC: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#FBF9F4] dark:bg-[#101D17] border border-[#DCE5DC] dark:border-[#2B4639] text-sm text-[#163024] dark:text-[#EDF5F0] tabular-nums"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              aria-pressed={settings.hasKids}
              onClick={() => onUpdateSettings({ hasKids: !settings.hasKids })}
              className={`min-h-[46px] rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                settings.hasKids
                  ? 'bg-[#E5F7EC] dark:bg-[#1B3A2C] border-[#259460] dark:border-[#4FD194] text-[#1D7A4F] dark:text-[#7CEAB7]'
                  : 'bg-[#FBF9F4] dark:bg-[#101D17] border-[#DCE5DC] dark:border-[#2B4639] text-[#4B6559] dark:text-[#A3BFB1]'
              }`}
            >
              <Baby className="w-4 h-4" aria-hidden="true" />
              أطفال في البيت
            </button>
            <button
              type="button"
              aria-pressed={settings.hasPets}
              onClick={() => onUpdateSettings({ hasPets: !settings.hasPets })}
              className={`min-h-[46px] rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                settings.hasPets
                  ? 'bg-[#E5F7EC] dark:bg-[#1B3A2C] border-[#259460] dark:border-[#4FD194] text-[#1D7A4F] dark:text-[#7CEAB7]'
                  : 'bg-[#FBF9F4] dark:bg-[#101D17] border-[#DCE5DC] dark:border-[#2B4639] text-[#4B6559] dark:text-[#A3BFB1]'
              }`}
            >
              <PawPrint className="w-4 h-4" aria-hidden="true" />
              حيوانات أليفة
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#EDF1EC] dark:border-[#243B30]">
            <span className="text-sm font-semibold text-[#163024] dark:text-[#EDF5F0]">الأرقام العربية الشرقية</span>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F1EA] dark:bg-[#101D17]">
              <button
                type="button"
                onClick={() => onUpdateSettings({ useEasternNumerals: true })}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  settings.useEasternNumerals ? 'bg-white dark:bg-[#233B30] text-[#163024] dark:text-[#EDF5F0] shadow-xs' : 'text-[#4B6559] dark:text-[#9BB5A8]'
                }`}
              >
                ٠١٢٣٤٥
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ useEasternNumerals: false })}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  !settings.useEasternNumerals ? 'bg-white dark:bg-[#233B30] text-[#163024] dark:text-[#EDF5F0] shadow-xs' : 'text-[#4B6559] dark:text-[#9BB5A8]'
                }`}
              >
                012345
              </button>
            </div>
          </div>
        </section>

        {/* Smart Digest Notifications & PWA Install */}
        <section className="bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-6 space-y-4 shadow-xs transition-colors">
          <h2 className="font-display font-bold text-lg text-[#163024] dark:text-[#EDF5F0] flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#259460] dark:text-[#6EE7B0]" aria-hidden="true" />
            التنبيهات الذكية للري والتثبيت
          </h2>

          <div>
            <label htmlFor="digest-time" className="block text-xs font-semibold text-[#163024] dark:text-[#EDF5F0] mb-1">
              وقت التذكير المجمّع اليومي (Digest)
            </label>
            <select
              id="digest-time"
              value={settings.digestTime}
              onChange={(e) =>
                onUpdateSettings({ digestTime: e.target.value as AppSettings['digestTime'] })
              }
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#FBF9F4] dark:bg-[#101D17] border border-[#DCE5DC] dark:border-[#2B4639] text-sm text-[#163024] dark:text-[#EDF5F0] tabular-nums"
            >
              <option value="06:30">{formatTimeArabic('06:30', useEastern)} — صباح باكر (مثالي للحر)</option>
              <option value="07:30">{formatTimeArabic('07:30', useEastern)} — صباح لطيف</option>
              <option value="18:00">{formatTimeArabic('18:00', useEastern)} — عند الغروب</option>
              <option value="19:00">{formatTimeArabic('19:00', useEastern)} — مساء هادئ</option>
            </select>
          </div>

          <button
            type="button"
            aria-pressed={settings.respectPeakHeat}
            onClick={() => onUpdateSettings({ respectPeakHeat: !settings.respectPeakHeat })}
            className={`w-full min-h-[44px] px-4 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors ${
              settings.respectPeakHeat
                ? 'bg-[#E5F7EC] dark:bg-[#1B3A2C] border-[#259460] dark:border-[#4FD194] text-[#1D7A4F] dark:text-[#7CEAB7]'
                : 'bg-[#FBF9F4] dark:bg-[#101D17] border-[#DCE5DC] dark:border-[#2B4639] text-[#4B6559] dark:text-[#A3BFB1]'
            }`}
          >
            <span>تجنب إرسال تذكير الري في أوقات ذروة الحرارة</span>
            <span>{settings.respectPeakHeat ? 'مفعّل' : 'متوقف'}</span>
          </button>

          <button
            type="button"
            onClick={handleEnableNotifications}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#F4F1EA] hover:bg-[#EAE5DA] dark:bg-[#21362C] dark:hover:bg-[#2A4437] text-[#163024] dark:text-[#EDF5F0] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            {settings.notificationsEnabled ? 'الإشعارات المحلية مفعّلة' : 'طلب إذن الإشعارات المحلية'}
          </button>
          {notifMessage && <p className="text-xs text-[#259460] dark:text-[#6EE7B0] font-medium">{notifMessage}</p>}

          <div className="pt-3 border-t border-[#EDF1EC] dark:border-[#243B30] space-y-2">
            <p className="text-xs font-semibold text-[#163024] dark:text-[#EDF5F0] flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#259460] dark:text-[#6EE7B0]" aria-hidden="true" />
              تثبيت التطبيق على الشاشة الرئيسية
            </p>
            <PWAInstallButton />
          </div>
        </section>
      </div>

      {/* Privacy Policy & Disclaimer */}
      <section className="bg-white dark:bg-[#172720] rounded-3xl border border-[#DCE5DC] dark:border-[#263D32] p-6 space-y-4 shadow-xs transition-colors">
        <h2 className="font-display font-bold text-xl text-[#163024] dark:text-[#EDF5F0] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#259460] dark:text-[#6EE7B0]" aria-hidden="true" />
          سياسة الخصوصية وإخلاء المسؤولية
        </h2>
        <div className="text-sm text-[#4B6559] dark:text-[#A3BFB1] leading-relaxed space-y-2">
          <p>
            <strong className="text-[#163024] dark:text-[#EDF5F0]">التخزين المحلي أولًا:</strong> يحتفظ تطبيق «نبتتي» بجميع بيانات حديقتك، سجل الري، الصور الزمنية، وقائمة انتظار التحليل داخل جهازك فقط. لا نبيع بياناتك ولا نفرض عليك إنشاء حساب سحابي.
          </p>
          <p>
            <strong className="text-[#163024] dark:text-[#EDF5F0]">الصلاحيات عند الحاجة:</strong> لا يطلب التطبيق صلاحية الكاميرا إلا عند فتح شاشة المسح أو إضافة صورة، ولا يطلب الموقع الجغرافي إلا عند الضغط على زر GPS لتحديد أقرب مدينة، ولا تُرسل الصورة للخادم إلا عند طلب التحليل مع حذفها بعد إرجاع النتيجة دون الاحتفاظ بها.
          </p>
        </div>
        <SafetyDisclaimer />
      </section>
    </div>
  );
}
