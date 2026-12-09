import { registerValidateLocale, setValidateLanguage } from '@formily/core';

/**
 * formily 校验提示的多语言。
 *
 * formily 自带 en / zh / en-US / zh-CN / zh-TW / ja 六套文案，没设语言时默认 `en-US`，
 * 所以中文界面里必填项会冒出 “The field value is required”。
 * 这里补上项目支持、但 formily 没带的 pt-BR / id-ID / bn-BD / fa-IR，
 * 并修掉 ja 里拼错的 `cons`（正确键名是 `const`）和写坏的 `maximum` 占位符。
 *
 * 键名是 formily 的校验规则名（required / maxLength ... ），不是页面文案，
 * 所以没有放进 `src/locales/*\/pages.ts`。
 */
const EXTRA_LOCALES: Record<string, Record<string, string>> = {
  'pt-BR': {
    pattern: 'Este campo é inválido',
    invalid: 'Este campo é inválido',
    required: 'Este campo é obrigatório',
    number: 'O valor não é um número',
    integer: 'O valor não é um número inteiro',
    url: 'O valor não é uma URL válida',
    email: 'O valor não está no formato de e-mail',
    ipv6: 'O valor não está no formato IPv6',
    ipv4: 'O valor não está no formato IPv4',
    idcard: 'O valor não está no formato de documento de identidade',
    qq: 'O valor não está no formato de número QQ',
    phone: 'O valor não está no formato de telefone',
    money: 'O valor não está no formato de moeda',
    zh: 'O valor não é um texto em chinês',
    date: 'O valor não está em um formato de data válido',
    zip: 'O valor não está no formato de CEP',
    len: 'O comprimento ou o número de itens deve ser {{len}}',
    min: 'O comprimento ou o número de itens deve ser no mínimo {{min}}',
    minLength: 'O comprimento deve ser no mínimo {{minLength}}',
    minItems: 'O número de itens deve ser no mínimo {{minItems}}',
    max: 'O comprimento ou o número de itens deve ser no máximo {{max}}',
    maxLength: 'O comprimento deve ser no máximo {{maxLength}}',
    maxItems: 'O número de itens deve ser no máximo {{maxItems}}',
    maximum: 'O valor não pode ser maior que {{maximum}}',
    exclusiveMaximum: 'O valor deve ser menor que {{exclusiveMaximum}}',
    minimum: 'O valor não pode ser menor que {{minimum}}',
    exclusiveMinimum: 'O valor deve ser maior que {{exclusiveMinimum}}',
    whitespace: 'O valor não pode conter apenas espaços',
    enum: 'O valor deve ser um de {{enum}}',
    const: 'O valor deve ser igual a {{const}}',
    multipleOf: 'O valor deve ser divisível por {{multipleOf}}',
    maxProperties:
      'O número de propriedades não pode ser maior que {{maxProperties}}',
    minProperties:
      'O número de propriedades não pode ser menor que {{minProperties}}',
    uniqueItems: 'Os itens do array não são únicos',
  },
  'id-ID': {
    pattern: 'Nilai kolom tidak valid',
    invalid: 'Nilai kolom tidak valid',
    required: 'Kolom ini wajib diisi',
    number: 'Nilai harus berupa angka',
    integer: 'Nilai harus berupa bilangan bulat',
    url: 'Nilai bukan URL yang valid',
    email: 'Nilai bukan format email yang valid',
    ipv6: 'Nilai bukan format IPv6',
    ipv4: 'Nilai bukan format IPv4',
    idcard: 'Nilai bukan format KTP',
    qq: 'Nilai bukan format nomor QQ',
    phone: 'Nilai bukan format nomor telepon',
    money: 'Nilai bukan format mata uang',
    zh: 'Nilai bukan teks berbahasa Mandarin',
    date: 'Nilai bukan format tanggal yang valid',
    zip: 'Nilai bukan format kode pos',
    len: 'Panjang atau jumlah isian harus {{len}}',
    min: 'Panjang atau jumlah isian minimal {{min}}',
    minLength: 'Panjang minimal {{minLength}}',
    minItems: 'Jumlah isian minimal {{minItems}}',
    max: 'Panjang atau jumlah isian maksimal {{max}}',
    maxLength: 'Panjang maksimal {{maxLength}}',
    maxItems: 'Jumlah isian maksimal {{maxItems}}',
    maximum: 'Nilai tidak boleh lebih dari {{maximum}}',
    exclusiveMaximum: 'Nilai harus kurang dari {{exclusiveMaximum}}',
    minimum: 'Nilai tidak boleh kurang dari {{minimum}}',
    exclusiveMinimum: 'Nilai harus lebih dari {{exclusiveMinimum}}',
    whitespace: 'Nilai tidak boleh hanya berisi spasi',
    enum: 'Nilai harus salah satu dari {{enum}}',
    const: 'Nilai harus sama dengan {{const}}',
    multipleOf: 'Nilai harus habis dibagi {{multipleOf}}',
    maxProperties: 'Jumlah properti tidak boleh lebih dari {{maxProperties}}',
    minProperties: 'Jumlah properti tidak boleh kurang dari {{minProperties}}',
    uniqueItems: 'Isi array tidak boleh duplikat',
  },
  'bn-BD': {
    pattern: 'ফিল্ডের মান সঠিক নয়',
    invalid: 'ফিল্ডের মান সঠিক নয়',
    required: 'এই ফিল্ডটি পূরণ করা আবশ্যক',
    number: 'মানটি একটি সংখ্যা নয়',
    integer: 'মানটি একটি পূর্ণসংখ্যা নয়',
    url: 'মানটি সঠিক URL নয়',
    email: 'মানটি সঠিক ইমেইল ফরম্যাট নয়',
    ipv6: 'মানটি IPv6 ফরম্যাট নয়',
    ipv4: 'মানটি IPv4 ফরম্যাট নয়',
    idcard: 'মানটি সঠিক পরিচয়পত্র ফরম্যাট নয়',
    qq: 'মানটি সঠিক QQ নম্বর ফরম্যাট নয়',
    phone: 'মানটি সঠিক মোবাইল নম্বর ফরম্যাট নয়',
    money: 'মানটি সঠিক মুদ্রা ফরম্যাট নয়',
    zh: 'মানটি চীনা অক্ষরের লেখা নয়',
    date: 'মানটি সঠিক তারিখ ফরম্যাট নয়',
    zip: 'মানটি সঠিক পোস্ট কোড ফরম্যাট নয়',
    len: 'দৈর্ঘ্য বা আইটেম সংখ্যা {{len}} হতে হবে',
    min: 'দৈর্ঘ্য বা আইটেম সংখ্যা কমপক্ষে {{min}} হতে হবে',
    minLength: 'দৈর্ঘ্য কমপক্ষে {{minLength}} হতে হবে',
    minItems: 'আইটেম সংখ্যা কমপক্ষে {{minItems}} হতে হবে',
    max: 'দৈর্ঘ্য বা আইটেম সংখ্যা সর্বোচ্চ {{max}} হতে হবে',
    maxLength: 'দৈর্ঘ্য সর্বোচ্চ {{maxLength}} হতে হবে',
    maxItems: 'আইটেম সংখ্যা সর্বোচ্চ {{maxItems}} হতে হবে',
    maximum: 'মান {{maximum}} এর বেশি হতে পারবে না',
    exclusiveMaximum: 'মান {{exclusiveMaximum}} এর কম হতে হবে',
    minimum: 'মান {{minimum}} এর কম হতে পারবে না',
    exclusiveMinimum: 'মান {{exclusiveMinimum}} এর বেশি হতে হবে',
    whitespace: 'মান শুধু ফাঁকা অক্ষর হতে পারবে না',
    enum: 'মান {{enum}} এর একটি হতে হবে',
    const: 'মান {{const}} এর সমান হতে হবে',
    multipleOf: 'মান {{multipleOf}} দিয়ে বিভাজ্য হতে হবে',
    maxProperties: 'প্রপার্টি সংখ্যা {{maxProperties}} এর বেশি হতে পারবে না',
    minProperties: 'প্রপার্টি সংখ্যা {{minProperties}} এর কম হতে পারবে না',
    uniqueItems: 'অ্যারের উপাদানগুলো অনন্য নয়',
  },
  'fa-IR': {
    pattern: 'مقدار این فیلد معتبر نیست',
    invalid: 'مقدار این فیلد معتبر نیست',
    required: 'این فیلد الزامی است',
    number: 'مقدار وارد شده عدد نیست',
    integer: 'مقدار وارد شده عدد صحیح نیست',
    url: 'مقدار وارد شده نشانی اینترنتی معتبر نیست',
    email: 'مقدار وارد شده قالب ایمیل معتبر ندارد',
    ipv6: 'مقدار وارد شده قالب IPv6 ندارد',
    ipv4: 'مقدار وارد شده قالب IPv4 ندارد',
    idcard: 'مقدار وارد شده قالب کد ملی ندارد',
    qq: 'مقدار وارد شده قالب شماره QQ ندارد',
    phone: 'مقدار وارد شده قالب شماره تلفن ندارد',
    money: 'مقدار وارد شده قالب مبلغ ندارد',
    zh: 'مقدار وارد شده متن چینی نیست',
    date: 'مقدار وارد شده قالب تاریخ معتبر ندارد',
    zip: 'مقدار وارد شده قالب کد پستی ندارد',
    len: 'طول یا تعداد موارد باید {{len}} باشد',
    min: 'طول یا تعداد موارد نباید کمتر از {{min}} باشد',
    minLength: 'طول نباید کمتر از {{minLength}} باشد',
    minItems: 'تعداد موارد نباید کمتر از {{minItems}} باشد',
    max: 'طول یا تعداد موارد نباید بیشتر از {{max}} باشد',
    maxLength: 'طول نباید بیشتر از {{maxLength}} باشد',
    maxItems: 'تعداد موارد نباید بیشتر از {{maxItems}} باشد',
    maximum: 'مقدار نباید بیشتر از {{maximum}} باشد',
    exclusiveMaximum: 'مقدار باید کمتر از {{exclusiveMaximum}} باشد',
    minimum: 'مقدار نباید کمتر از {{minimum}} باشد',
    exclusiveMinimum: 'مقدار باید بیشتر از {{exclusiveMinimum}} باشد',
    whitespace: 'مقدار نباید فقط فاصله باشد',
    enum: 'مقدار باید یکی از {{enum}} باشد',
    const: 'مقدار باید برابر {{const}} باشد',
    multipleOf: 'مقدار باید بر {{multipleOf}} بخش‌پذیر باشد',
    maxProperties: 'تعداد ویژگی‌ها نباید بیشتر از {{maxProperties}} باشد',
    minProperties: 'تعداد ویژگی‌ها نباید کمتر از {{minProperties}} باشد',
    uniqueItems: 'عناصر آرایه یکتا نیستند',
  },
  // formily 的 ja 文案里 `const` 写成了 `cons`，`maximum` 的占位符也写坏了，这里覆盖回来
  ja: {
    const: 'フィールド値は{{const}}と等しくなければなりません',
    maximum: '値は{{maximum}}を超えることはできません',
  },
};

/**
 * 应用语言 → formily 校验语言。
 *
 * `ja-JP` 映射到 `ja`：formily 只有 `ja` 这一套。
 */
const LOCALE_TO_VALIDATE_LANGUAGE: Record<string, string> = {
  'bn-BD': 'bn-BD',
  'en-US': 'en-US',
  'fa-IR': 'fa-IR',
  'id-ID': 'id-ID',
  'ja-JP': 'ja',
  'pt-BR': 'pt-BR',
  'zh-CN': 'zh-CN',
  'zh-TW': 'zh-TW',
};

/** 只按语言段兜底（`zh` / `en` / `pt` ...），匹配不上的一律用英文 */
const LANGUAGE_TO_VALIDATE_LANGUAGE: Record<string, string> = {
  bn: 'bn-BD',
  en: 'en-US',
  fa: 'fa-IR',
  id: 'id-ID',
  ja: 'ja',
  pt: 'pt-BR',
  zh: 'zh-CN',
};

const FALLBACK = 'en-US';

let registered = false;

/** 补丁只注册一次，重复 register 会把对象反复 deepmerge */
function ensureExtraLocales() {
  if (registered) return;
  registerValidateLocale(EXTRA_LOCALES);
  registered = true;
}

/**
 * 把应用语言规整成 formily 认识的校验语言。
 *
 * formily 内部还会按大小写做一次模糊匹配，这里先收敛一遍，
 * 免得 `zh` / `en-US` / 不认识的 `ko-KR` 各自落到不同分支。
 */
export function resolveValidateLanguage(locale?: string): string {
  const value = (locale ?? '').trim();
  if (!value) return FALLBACK;

  const exact = Object.keys(LOCALE_TO_VALIDATE_LANGUAGE).find(
    (key) => key.toLowerCase() === value.toLowerCase(),
  );
  if (exact) return LOCALE_TO_VALIDATE_LANGUAGE[exact];

  const language = value.split('-')[0].toLowerCase();
  return LANGUAGE_TO_VALIDATE_LANGUAGE[language] ?? FALLBACK;
}

/**
 * 切换 formily 的校验语言。
 *
 * 校验提示是「校验时」才从注册表里取文案的，所以这里改了之后，
 * 已经建好的表单下次校验就会用新语言，不需要重建 form 实例。
 */
export function syncValidateLanguage(locale?: string) {
  ensureExtraLocales();
  setValidateLanguage(resolveValidateLanguage(locale));
}
