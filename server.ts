import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import JSZip from 'jszip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '15mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    nameAr: { type: 'string', description: 'Arabic common local name of the plant.' },
    scientificName: { type: 'string', description: 'Latin scientific name.' },
    confidence: { type: 'integer', description: 'Confidence percentage from 0 to 100.' },
    candidates: {
      type: 'array',
      description: 'Top 3 likely plant candidates ordered by confidence.',
      items: {
        type: 'object',
        properties: {
          nameAr: { type: 'string' },
          scientificName: { type: 'string' },
          confidence: { type: 'integer' },
          reasonAr: { type: 'string' },
        },
        required: ['nameAr', 'scientificName', 'confidence', 'reasonAr'],
      },
    },
    needsExtraPhoto: { type: 'boolean', description: 'True if confidence is under 85% and another photo helps.' },
    extraPhotoHint: {
      type: 'string',
      description: 'One of: leaf, flower, stem, or empty string.',
    },
    extraPhotoMessageAr: { type: 'string', description: 'Arabic tip asking for a clearer leaf/flower/stem photo.' },
    toxicity: {
      type: 'object',
      properties: {
        humans: { type: 'string', description: 'One of: safe, mild, toxic' },
        cats: { type: 'string', description: 'One of: safe, mild, toxic' },
        dogs: { type: 'string', description: 'One of: safe, mild, toxic' },
        noteAr: { type: 'string' },
      },
      required: ['humans', 'cats', 'dogs', 'noteAr'],
    },
    edibility: { type: 'string', description: 'One of: edible, not_edible, uncertain' },
    edibilityNoteAr: { type: 'string' },
    countrySuitability: {
      type: 'object',
      properties: {
        level: { type: 'string', description: 'One of: high, medium, low' },
        summaryAr: { type: 'string' },
      },
      required: ['level', 'summaryAr'],
    },
    watering: {
      type: 'object',
      properties: {
        baseDays: { type: 'integer' },
        method: { type: 'string', description: 'One of: drench_drain, bottom_water, mist, light_surface' },
        timing: { type: 'string', description: 'One of: early_morning, sunset, either' },
        guideAr: { type: 'string' },
      },
      required: ['baseDays', 'method', 'timing', 'guideAr'],
    },
    diagnosis: {
      type: 'object',
      properties: {
        issueTitleAr: { type: 'string' },
        severity: { type: 'string', description: 'One of: none, mild, moderate, urgent' },
        summaryAr: { type: 'string' },
        steps: {
          type: 'array',
          items: { type: 'string' },
          description: 'Numbered practical Arabic treatment steps (1-3 steps).',
        },
      },
      required: ['issueTitleAr', 'severity', 'summaryAr', 'steps'],
    },
  },
  required: [
    'nameAr',
    'scientificName',
    'confidence',
    'candidates',
    'needsExtraPhoto',
    'toxicity',
    'edibility',
    'edibilityNoteAr',
    'countrySuitability',
    'watering',
    'diagnosis',
  ],
};

function sanitizeEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

app.post('/api/analyze-plant', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'خدمة تحليل الصور غير مفعّلة حاليًا لعدم توفر مفتاح الذكاء الاصطناعي على الخادم. يمكنك حفظ الصورة في قائمة الانتظار وتحليلها لاحقًا.',
      });
      return;
    }

    const body = req.body ?? {};
    const mode = body.mode === 'diagnose' ? 'diagnose' : 'identify';
    const images = Array.isArray(body.images) ? body.images.slice(0, 4) : [];
    const country = typeof body.country === 'string' ? body.country : 'السعودية';
    const city = typeof body.city === 'string' ? body.city : 'الرياض';
    const tempC = typeof body.tempC === 'number' ? body.tempC : 30;
    const hasKids = Boolean(body.hasKids);
    const hasPets = Boolean(body.hasPets);
    const note = typeof body.note === 'string' ? body.note.slice(0, 400) : '';

    if (images.length === 0) {
      res.status(400).json({ error: 'يرجى إرفاق صورة واحدة على الأقل للنبتة قبل بدء التحليل.' });
      return;
    }

    const contentBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    for (const img of images) {
      if (img && typeof img.data === 'string' && img.data.length > 0) {
        const mimeType = typeof img.mimeType === 'string' ? img.mimeType : 'image/jpeg';
        const rawBase64 = img.data.includes(',') ? img.data.split(',')[1] : img.data;
        contentBlocks.push({
          type: 'image',
          mime_type: mimeType,
          data: rawBase64,
        });
      }
    }

    if (contentBlocks.length === 0) {
      res.status(400).json({ error: 'بيانات الصورة غير صالحة. يرجى التقاط صورة أخرى.' });
      return;
    }

    const taskPrompt = [
      mode === 'diagnose'
        ? 'المهمة: افحص النبتة في الصورة لتشخيص أي مشكلة (جفاف، اصفرار، تعفن جذور، آفات، نقص ضوء، حرق شمس) وحدد نوعها.'
        : 'المهمة: تعرّف على نوع النبتة في الصورة بدقة واذكر إن كان هناك أي عرض واضح يستدعي الانتباه.',
      `البلد والمدينة المختارة: ${country} - ${city} (متوسط الحرارة اليوم ${tempC}°م).`,
      `حالة المنزل: أطفال = ${hasKids ? 'نعم' : 'لا'}، حيوانات أليفة = ${hasPets ? 'نعم' : 'لا'}.`,
      note ? `ملاحظة المستخدم: ${note}` : '',
      'أجب باللغة العربية الواضحة والودودة فقط (مع إبقاء الاسم العلمي باللاتينية).',
      'إذا كانت الثقة أقل من 85% فاجعل needsExtraPhoto = true واقترح زاوية تصوير إضافية (leaf أو flower أو stem).',
      'أعطِ دائمًا أفضل 3 احتمالات في candidates.',
      'كن حذرًا جدًا في تقييم السمّية (humans, cats, dogs) وصلاحية الأكل (edibility)، ولا تبالغ بالثقة.',
    ]
      .filter(Boolean)
      .join('\n');

    contentBlocks.push({ type: 'text', text: taskPrompt });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'أنت خبير بستنة عربية دقيق ومتحفظ في أمور السلامة. أخرج JSON مطابقًا تمامًا للمخطط المطلوب دون أي نص إضافي.',
      input: contentBlocks,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ANALYSIS_RESPONSE_SCHEMA,
      },
      generation_config: {
        thinking_level: 'low',
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'لم يرجع المحلل نتيجة واضحة لهذه الصورة. حاول التقاط صورة أوضح.' });
      return;
    }

    const parsed = JSON.parse(rawText) as Record<string, any>;
    const normalized = {
      nameAr: String(parsed.nameAr || 'نبتة قيد التحقق'),
      scientificName: String(parsed.scientificName || 'غير محدد'),
      confidence: Math.max(10, Math.min(99, Math.round(Number(parsed.confidence) || 60))),
      candidates: Array.isArray(parsed.candidates)
        ? parsed.candidates.slice(0, 3).map((c: Record<string, any>) => ({
            nameAr: String(c?.nameAr || 'احتمال مشابه'),
            scientificName: String(c?.scientificName || ''),
            confidence: Math.max(5, Math.min(99, Math.round(Number(c?.confidence) || 35))),
            reasonAr: String(c?.reasonAr || ''),
          }))
        : [],
      needsExtraPhoto: Boolean(parsed.needsExtraPhoto || (Number(parsed.confidence) || 0) < 85),
      extraPhotoHint: sanitizeEnum(parsed.extraPhotoHint, ['leaf', 'flower', 'stem'] as const, 'leaf'),
      extraPhotoMessageAr: String(
        parsed.extraPhotoMessageAr || 'لرفع دقة النتيجة، التقط صورة قريبة للورقة أو الزهرة أو الساق.'
      ),
      toxicity: {
        humans: sanitizeEnum(parsed.toxicity?.humans, ['safe', 'mild', 'toxic'] as const, 'mild'),
        cats: sanitizeEnum(parsed.toxicity?.cats, ['safe', 'mild', 'toxic'] as const, 'mild'),
        dogs: sanitizeEnum(parsed.toxicity?.dogs, ['safe', 'mild', 'toxic'] as const, 'mild'),
        noteAr: String(parsed.toxicity?.noteAr || 'تحقق من مختص قبل تعريض الأطفال أو الحيوانات للنبتة.'),
      },
      edibility: sanitizeEnum(parsed.edibility, ['edible', 'not_edible', 'uncertain'] as const, 'uncertain'),
      edibilityNoteAr: String(parsed.edibilityNoteAr || 'لا يُنصح بتذوق أي نبتة بناءً على الكاميرا فقط.'),
      countrySuitability: {
        level: sanitizeEnum(parsed.countrySuitability?.level, ['high', 'medium', 'low'] as const, 'medium'),
        summaryAr: String(parsed.countrySuitability?.summaryAr || `تحتاج مراقبة حرارة الجو في ${city}.`),
      },
      watering: {
        baseDays: Math.max(1, Math.min(21, Math.round(Number(parsed.watering?.baseDays) || 5))),
        method: sanitizeEnum(
          parsed.watering?.method,
          ['drench_drain', 'bottom_water', 'mist', 'light_surface'] as const,
          'drench_drain'
        ),
        timing: sanitizeEnum(parsed.watering?.timing, ['early_morning', 'sunset', 'either'] as const, 'early_morning'),
        guideAr: String(parsed.watering?.guideAr || 'افحص رطوبة التربة قبل الري وتأكد من التصريف الجيد.'),
      },
      diagnosis: {
        issueTitleAr: String(parsed.diagnosis?.issueTitleAr || (mode === 'diagnose' ? 'فحص أولي' : 'حالة مستقرة')),
        severity: sanitizeEnum(
          parsed.diagnosis?.severity,
          ['none', 'mild', 'moderate', 'urgent'] as const,
          'none'
        ),
        summaryAr: String(parsed.diagnosis?.summaryAr || 'لا توجد علامات حرجة واضحة في الصورة.'),
        steps: Array.isArray(parsed.diagnosis?.steps) && parsed.diagnosis.steps.length > 0
          ? parsed.diagnosis.steps.slice(0, 3).map((s: unknown) => String(s))
          : ['افحص سطح التربة وتأكد من اعتدال الري.', 'راقب الإضاءة وتجنب التيار البارد المباشر.', 'أعد التصوير بعد أسبوع لمتابعة التحسن.'],
      },
    };

    res.json(normalized);
  } catch (err: any) {
    console.error('Plant analysis error:', err?.message || err);
    const status = typeof err?.status === 'number' ? err.status : 500;
    const message =
      status === 403 || status === 401
        ? 'تعذر التحقق من مفتاح الخدمة على الخادم. يرجى مراجعة إعدادات الأسرار.'
        : 'حدث خطأ أثناء تحليل الصورة. يرجى المحاولة مجددًا أو حفظها في قائمة الانتظار.';
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
  }
});

function extractSafeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

app.post('/api/search-plant', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'خدمة البحث في الويب غير مفعّلة حاليًا لعدم توفر مفتاح الخدمة على الخادم. يمكنك تصفح الدليل المحلي الذي يعمل دون إنترنت.',
      });
      return;
    }

    const body = req.body ?? {};
    const query = typeof body.query === 'string' ? body.query.trim().slice(0, 120) : '';
    const country = typeof body.country === 'string' ? body.country.trim().slice(0, 60) : 'مصر';
    const city = typeof body.city === 'string' ? body.city.trim().slice(0, 60) : 'القاهرة';
    const tempC = typeof body.tempC === 'number' && Number.isFinite(body.tempC) ? Math.round(body.tempC) : 25;

    if (query.length < 2) {
      res.status(400).json({ error: 'اكتب اسم النبتة (حرفين على الأقل) قبل البحث في الويب.' });
      return;
    }

    const searchPrompt = [
      `ابحث في صفحات الويب الموثوقة عن معلومات العناية المنزلية لنبتة: "${query}".`,
      `البلد والمدينة المستهدفة: ${country} - ${city} (متوسط الحرارة ${tempC}°م).`,
      'قدّم الإجابة باللغة العربية الواضحة في قسمين فقط:',
      '1) فقرة مركزة ومفيدة (3 إلى 5 أسطر) تلخّص خصائص النبتة وأهم نصائح زراعتها وريّها وملاءمتها لمناخ البلد المذكور.',
      '2) كتلة JSON دقيقة في نهاية الرد محاطة بـ ```json ... ``` تحتوي على المفاتيح التالية فقط:',
      '{',
      '  "nameAr": "الاسم العربي الشائع",',
      '  "scientificName": "الاسم العلمي باللاتينية",',
      '  "summaryAr": "وصف مختصر جملة واحدة",',
      '  "countrySuitabilityAr": "مدى ملاءمتها للمناخ المذكور مع نصيحة فصلية",',
      '  "lightNeedsAr": "احتياج الإضاءة",',
      '  "wateringGuideAr": "طريقة وموعد الري المختصر",',
      '  "baseWaterDays": 4,',
      '  "preferredMethod": "drench_drain | bottom_water | mist | light_surface",',
      '  "preferredTiming": "early_morning | sunset | either",',
      '  "heatTolerance": "high | medium | low",',
      '  "acTolerance": "high | medium | low",',
      '  "toxicity": { "humans": "safe | mild | toxic", "cats": "safe | mild | toxic", "dogs": "safe | mild | toxic", "noteAr": "ملاحظة السمية باختصار" },',
      '  "edibility": "edible | not_edible | uncertain",',
      '  "edibilityNoteAr": "توضيح صلاحية الأكل بحذر",',
      '  "commonIssuesTitleAr": "أشهر مشكلة شائعة",',
      '  "commonIssuesSteps": ["خطوة 1", "خطوة 2", "خطوة 3"]',
      '}',
      'تأكد من الحذر التام في تقييم السمّية وصلاحية الأكل ولا تخمّن إذا كانت المعلومة غير مؤكدة.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'أنت باحث بستنة عربي دقيق تستند إلى نتائج البحث في الويب وتُبرز المصادر. حافظ على الإجابة موجزة وموثوقة وودودة باللغة العربية.',
      input: searchPrompt,
      tools: [{ type: 'google_search' }],
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const fullText = (interaction.output_text ?? '').trim();
    if (!fullText) {
      res.status(502).json({ error: 'لم نتمكن من استخراج معلومات واضحة من صفحات الويب لهذا البحث. جرّب اسمًا آخر أو الاسم العلمي.' });
      return;
    }

    // Extract grounded web source URLs from annotations
    const sourcesMap = new Map<string, { title: string; url: string }>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url) {
                const safeUrl = extractSafeHttpUrl(ann.url);
                if (safeUrl && !sourcesMap.has(safeUrl)) {
                  let hostname = safeUrl;
                  try {
                    hostname = new URL(safeUrl).hostname.replace(/^www\./, '');
                  } catch {
                    // keep safeUrl
                  }
                  sourcesMap.set(safeUrl, {
                    title: typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : hostname,
                    url: safeUrl,
                  });
                }
              }
            }
          }
        }
      }
    }

    // Parse fenced JSON block if present and keep clean Arabic narrative outside it
    const jsonMatch = fullText.match(/```json\s*([\s\S]*?)```/i);
    let parsed: Record<string, any> = {};
    if (jsonMatch?.[1]) {
      try {
        parsed = JSON.parse(jsonMatch[1].trim()) as Record<string, any>;
      } catch {
        parsed = {};
      }
    }

    const careDetailsAr = fullText
      .replace(/```json[\s\S]*?```/gi, '')
      .replace(/^#+\s*/gm, '')
      .replace(/\*\*/g, '')
      .trim();

    const commonSteps = Array.isArray(parsed.commonIssuesSteps)
      ? parsed.commonIssuesSteps.slice(0, 3).map((s: unknown) => String(s)).filter(Boolean)
      : [];

    const result = {
      query,
      nameAr: String(parsed.nameAr || query),
      scientificName: String(parsed.scientificName || 'غير محدد'),
      summaryAr: String(parsed.summaryAr || careDetailsAr.slice(0, 180) || `نتائج بحث من صفحات الويب عن ${query}.`),
      countrySuitabilityAr: String(parsed.countrySuitabilityAr || `راجع ظروف الإضاءة والري لتناسب مناخ ${city} في ${country}.`),
      lightNeedsAr: String(parsed.lightNeedsAr || 'ضوء ساطع غير مباشر'),
      wateringGuideAr: String(parsed.wateringGuideAr || 'افحص جفاف سطح التربة قبل الري وتأكد من التصريف الجيد.'),
      baseWaterDays: Math.max(1, Math.min(21, Math.round(Number(parsed.baseWaterDays) || 4))),
      preferredMethod: sanitizeEnum(
        parsed.preferredMethod,
        ['drench_drain', 'bottom_water', 'mist', 'light_surface'] as const,
        'drench_drain'
      ),
      preferredTiming: sanitizeEnum(parsed.preferredTiming, ['early_morning', 'sunset', 'either'] as const, 'early_morning'),
      heatTolerance: sanitizeEnum(parsed.heatTolerance, ['high', 'medium', 'low'] as const, 'medium'),
      acTolerance: sanitizeEnum(parsed.acTolerance, ['high', 'medium', 'low'] as const, 'medium'),
      toxicity: {
        humans: sanitizeEnum(parsed.toxicity?.humans, ['safe', 'mild', 'toxic'] as const, 'mild'),
        cats: sanitizeEnum(parsed.toxicity?.cats, ['safe', 'mild', 'toxic'] as const, 'mild'),
        dogs: sanitizeEnum(parsed.toxicity?.dogs, ['safe', 'mild', 'toxic'] as const, 'mild'),
        noteAr: String(parsed.toxicity?.noteAr || 'تحقق من مصدر مختص قبل تعريض الأطفال أو الحيوانات الأليفة للنبتة.'),
      },
      edibility: sanitizeEnum(parsed.edibility, ['edible', 'not_edible', 'uncertain'] as const, 'uncertain'),
      edibilityNoteAr: String(parsed.edibilityNoteAr || 'لا يُنصح بتذوق أي نبتة بناءً على نتائج البحث فقط دون تحقق مختص.'),
      careDetailsAr,
      commonIssuesAr:
        commonSteps.length > 0
          ? [{ title: String(parsed.commonIssuesTitleAr || 'نصائح العناية السريعة'), steps: commonSteps }]
          : [],
      sources: Array.from(sourcesMap.values()).slice(0, 6),
    };

    res.json(result);
  } catch (err: any) {
    console.error('Web plant search error:', err?.message || err);
    const status = typeof err?.status === 'number' ? err.status : 500;
    const message =
      status === 403 || status === 401
        ? 'تعذر التحقق من مفتاح الخدمة على الخادم. يرجى مراجعة إعدادات الأسرار.'
        : status === 429
          ? 'تم الوصول مؤقتًا إلى حد استخدام خدمة البحث في الويب على المفتاح الحالي. يمكنك المحاولة بعد قليل أو ترقية خطة الاستخدام.'
          : 'تعذر جلب معلومات النبتة من صفحات الويب حاليًا. تحقق من الاتصال وحاول مجددًا.';
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
  }
});

const EXCLUDED_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  '.playwright-cli',
  '.aistudio',
  '.cache',
  'tmp',
]);

const EXCLUDED_FILES = new Set([
  '.env',
  '.env.local',
  '.env.development',
  '.env.production',
  '.env.development.local',
  '.env.production.local',
]);

function addDirectoryToZip(zip: JSZip, rootDir: string, currentDir: string) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');

    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      addDirectoryToZip(zip, rootDir, fullPath);
      continue;
    }

    if (!entry.isFile()) continue;
    if (EXCLUDED_FILES.has(entry.name)) continue;
    if (entry.name.endsWith('.log') || entry.name.endsWith('.zip')) continue;

    zip.file(relPath, fs.readFileSync(fullPath));
  }
}

app.get('/api/download-source-zip', async (_req, res) => {
  try {
    const zip = new JSZip();
    addDirectoryToZip(zip, __dirname, __dirname);

    zip.file(
      'README-تشغيل.txt',
      [
        'نبتتي - My Plant Studio',
        '========================',
        '',
        'خطوات التشغيل على جهاز الكمبيوتر:',
        '1. فك الضغط عن الملف في مجلد على جهازك.',
        '2. تأكد من تثبيت Node.js (الإصدار 20 أو أحدث).',
        '3. افتح الطرفية (Terminal / Command Prompt) داخل المجلد.',
        '4. نفّذ الأمر: npm install',
        '5. لتفعيل ميزات التحليل بالكاميرا والبحث المباشر في الويب (اختياري):',
        '   انسخ ملف .env.example إلى ملف جديد باسم .env وضع قيمة GEMINI_API_KEY.',
        '6. شغّل التطبيق بالأمر: npm run dev',
        '7. افتح المتصفح على الرابط: http://localhost:3000',
        '',
        'ملاحظة: دليل النباتات المحلي والري والوضع الليلي والنهاري ونقل البيانات (ZIP) تعمل كلها دون إنترنت.',
      ].join('\n')
    );

    const buffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="nabtati-my-plant-studio.zip"');
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err: any) {
    console.error('Source zip export error:', err?.message || err);
    res.status(500).json({ error: 'تعذر تجهيز الملف المضغوط حاليًا.' });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'nabtati-server' });
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Nabtati server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
