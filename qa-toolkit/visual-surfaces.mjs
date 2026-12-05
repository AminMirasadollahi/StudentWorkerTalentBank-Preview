// Declared coverage inventory, not an exhaustive claim about all reachable UI.
import {JOBS} from './visual-pack.mjs';
const row=(id,role,surface,scope,job=null,pattern=null,gap='')=>({id,role,surface,scope,job,pattern,gap});
export const SURFACES=[
 row('public-registration','عمومی','ثبت‌نام، مراحل فرم، خطا و موفقیت','NOT_TESTED',null,null,'فعلاً خارج از دامنه فعال QA؛ فقط برای ردیابی با وضعیت NOT_TESTED حفظ شده است. مستندات و شواهد قبلی حذف نمی‌شوند.'),
 row('auth','مشترک','ورود با رمز و درخواست بازیابی','PARTIAL','manager-current','auth-(admin|worker)-(login|recovery)-(desktop|mobile)','ورود واقعی، ارسال ایمیل بازیابی و کنترل مجوز نقش'),
 row('manager-shell','مدیر','ناوبری و صفحات مدیریت در دسکتاپ و موبایل','PARTIAL','manager-current','(state-creation-chooser|shell-)','زیرصفحه‌ها و چرخه‌های واقعی'),
 row('manager-inbox','مدیر','کارتابل، انتخاب درخواست و تأیید ساعت','PARTIAL','manager-broader','1[678]-manager-','V4 و تمام تصمیم‌ها'),
 row('manager-task-detail','مدیر','فیلتر عنوان، جزئیات، حالت خالی و راهنمای کارها','DECLARED','manager-current','form-.*-task-'),
 row('manager-approval-help','مدیر','راهنمای صف بررسی ساعات','DECLARED','manager-current','form-.*-approval-help'),
 row('manager-review-decision','مدیر','صف بررسی فعلی، انتخاب گزارش و اعتبارسنجی تصمیم','PARTIAL','manager-current','form-.*-approval-(selected-empty-note|selected-ready|over-requested|actions-bottom)','ثبت واقعی و بازخوانی پس از تصمیم؛ V4 تصمیم مستقل'),
 row('manager-direct','مدیر','واگذاری مستقیم روز / بازه و بازگشت فرم','DECLARED','manager-current','(state-direct-|form-.*-direct-)'),
 row('manager-batch','مدیر','واگذاری مجموعه‌ای، جست‌وجو و حفظ انتخاب','DECLARED','manager-current','(state-batch-|form-.*-batch-)'),
 row('manager-opportunity','مدیر','انتشار فرصت و فرم','PARTIAL','manager-current','(state-opportunity-|form-.*-opportunity-)','ثبت موفق و بازخوانی واقعی'),
 row('manager-calendar','مدیر','تقویم و انتخاب دانشجوکار','PARTIAL','manager-current','(calendar|shell-.*-availability)','تمام حالات و ویرایش'),
 row('manager-candidate','مدیر','پرونده داوطلب، انتخاب، فهرست','PARTIAL','manager-current','shell-.*-candidates','جریان اقدام و جزئیات داوطلب'),
 row('manager-history','مدیر','سوابق، تحلیل و فیلتر','PARTIAL','manager-current','(manager-history|shell-.*-history)','حالت‌های V4 و داده مرزی'),
 row('manager-term','مدیر','نیمسال، سهمیه، تقویم و فعال‌سازی','PARTIAL','term','.*','چرخه عملیاتی و موبایل'),
 row('manager-desk','مدیر','میز کتابخانه؛ ظرفیت و لغو','PARTIAL','desk','.*','فعال بودن قابلیت در انتشار جاری نامعلوم'),
 row('manager-recovery','مدیر','رسید، بازیابی و خطای واگذاری','PARTIAL','manager-broader','(u01|v2)','بازیابی V4'),
 row('manager-v4-actions','مدیر','تمدید و بررسی گزارش پیشین','DECLARED','window-actions','.*'),
 row('manager-people-lifecycle','مدیر','چرخه همکاری، صدور مجدد لینک، عضویت و اصلاح پرونده','PARTIAL','manager-broader','(worker-profile|term-access)','تمام مودال‌ها و وضعیت‌ها'),
 row('manager-settings','مدیر','تنظیمات، کنترل‌های واگذاری و خطا','NOT_TESTED'),
 row('manager-reports','مدیر','گزارش‌ها، خروجی و تحلیل مستقل','PARTIAL','manager-broader','d6b','ReportApp و صادرات'),
 row('worker-main','دانشجوکار','کارهای من، وضعیت‌ها، صفحات و موبایل','PARTIAL','worker-pages','(tasks|presence|history|account)','V3 fixture؛ V4 پوشش مجزا'),
 row('worker-v4-window','دانشجوکار','کار بازه‌ای، گزارش، اصلاح، مهلت و نگهداری','DECLARED','worker-window-v4','(window-|report-extra-|correction-bottom)'),
 row('worker-profile','دانشجوکار','اصلاح مشخصات و پیگیری','PARTIAL','worker-window-v4','profile-','ثبت واقعی و پاسخ مدیر'),
 row('worker-dates','دانشجوکار','انتخاب تاریخ، پیش‌نیاز و لغو','PARTIAL','worker-states','(date-picker|prerequisite|cancelled)','V3 fixture'),
 row('worker-pool','دانشجوکار','فرصت‌ها، انتخاب و اشتراک','PARTIAL','worker-help-charter-v4','(pool-|guide-workpool-)','انتخاب موفق و بازخوانی واقعی V4'),
 row('worker-presence','دانشجوکار','برنامه حضور، تقویم، ویرایش و همکاران','PARTIAL','worker-window-v4','presence-','نمایش همکاران و ثبت/بازخوانی واقعی'),
 row('worker-history','دانشجوکار','سوابق، فیلتر و تحلیل','PARTIAL','worker-states','history','V4 و تمام حالات داده'),
 row('worker-settings','دانشجوکار','تنظیمات و منوی موبایل','PARTIAL','worker-states','(settings|more-menu)','تنظیمات واقعی'),
 row('worker-welcome','دانشجوکار','خوش‌آمد، تیک عدم نمایش و ذخیره محلی','DECLARED','worker-help-charter-v4','welcome'),
 row('worker-global-guide','دانشجوکار','راهنمای سراسری، تمام ۱۶ مرحله در دو اندازه','DECLARED','worker-help-charter-v4','guide-all-'),
 row('worker-context-guide','دانشجوکار','راهنمای اختصاصی پنج بخش، ۱۶ مرحله در دو اندازه','DECLARED','worker-help-charter-v4','guide-(tasks|availability|history|profile|workpool)-'),
 row('worker-hints','دانشجوکار','هفت توضیح کوتاه قابل مشاهده و بستن','PARTIAL','worker-help-charter-v4','(hint-|peers-hint)','راهنمای درون فرم‌ها'),
 row('worker-charter','دانشجوکار','چارچوب همکاری، هفت اصل، نمونه سهمیه و پایان متن','PARTIAL','worker-help-charter-v4','charter-','نمونه‌های پیمایش؛ بازبینی انسانی تمام متن'),
 row('worker-charter-consent','دانشجوکار','تیک پذیرش رسمی، ثبت نسخه، رسید و الزام','HELD',null,null,'RC7 فقط برای مطالعه؛ تصویب و اجرای مستقل لازم است'),
 row('cross-panel-lifecycle','مشترک','گردش کار پیوسته مدیر ↔ دانشجوکار ↔ مدیر','PARTIAL',null,null,'آزمون‌های فعلی اجزای پنل‌ها را جداگانه پوشش می‌دهند؛ یک سناریوی کامل مرورگر از واگذاری تا گزارش، تصمیم مدیر و بازتاب نتیجه هنوز اثبات نشده است.'),
 row('shared-a11y','مشترک','دسترسی‌پذیری، RTL، صفحه‌کلید، کنتراست و اندازه‌های میانی','PARTIAL','worker-help-charter-v4','.*','آزمون جامع WCAG و ارزیابی انسانی انجام نشده'),
 row('shared-errors','مشترک','حالت خالی، بارگذاری، خطای شبکه، سطح دسترسی','PARTIAL','worker-states','invalid-contract','ماتریس کامل خطاهای هر صفحه'),
 row('shared-production','مشترک','چرخه عملیاتی واقعی R4، نقش‌ و داده واقعی','NOT_TESTED',null,null,'مستقل از ارزیابی مصنوعی'),
];
export function coverage(rows){
 return SURFACES.map(s=>{
  if(!s.job)return {...s,status:s.scope,evidence:[]};
  const job=JOBS.find(j=>j.id===s.job);
  if(!job)throw Error('UNKNOWN_SURFACE_JOB '+s.id);
  const expected=job.expected.filter(f=>new RegExp(s.pattern).test(f));
  if(!expected.length)throw Error('EMPTY_SURFACE_EVIDENCE '+s.id);
  const result=rows.find(r=>r.id===s.job),evidence=expected.filter(f=>result?.files?.[f]);
  return {...s,status:result?.status==='PASS'&&evidence.length===expected.length?s.scope==='DECLARED'?'EVIDENCE_CAPTURED_FOR_DECLARED_SCOPE':'PARTIAL':'FAILED_OR_MISSING',evidence,expected};
 });
}
