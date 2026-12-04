// Exact Pages186 UI contract. No business submission, no identity values in receipts.
const need=(ok,code)=>{if(!ok)throw Error(code)};
const button=(p,name)=>p.getByRole('button',{name,exact:true});
export async function managerScenarios(page,step,{tabCheck=true,windowCheck=true,evidence=async()=>{}}={}){
 const route=id=>page.locator('[data-swtb22-route="'+id+'"]');
 const modal=page.getByRole('dialog',{name:'واگذاری مجموعه‌ای کارها'});
 const title=modal.getByLabel('عنوان کار ۱',{exact:true});
 const picker=modal.getByRole('group',{name:'انتخاب دانشجوکاران',exact:true});
 const checks=picker.getByRole('checkbox');
 const value='QA UNSENT — DO NOT SUBMIT';
 let launcherCaptured=false;
 const open=async choice=>{
  await button(page,'+ تعریف کار').click({timeout:10000});
  const launcher=page.getByRole('dialog',{name:'تعریف کار جدید',exact:true});
  if(!launcherCaptured){await evidence('creation-chooser',launcher);launcherCaptured=true;}
  await launcher.getByRole('group',{name:'روش تخصیص کار'}).getByRole('button',{name:choice}).click({timeout:10000});
 };
 const idle=()=>page.locator('[aria-label="مالک مشترک واگذاری"][data-state="idle"]').waitFor({state:'visible',timeout:15000});
 const close=async dialog=>{await button(dialog,'بستن و حفظ پیش‌نویس').click();await dialog.waitFor({state:'hidden'});};
 let chosen=false;
 await step('batch-draft',async()=>{
  await route('tasks').click();await idle();await open(/واگذاری مجموعه‌ای/);await modal.waitFor({state:'visible'});await title.fill(value);
  need(await title.inputValue()===value,'DRAFT_VALUE');await evidence('batch-draft-open',modal);
 });
 await step('batch-filter-selection',async()=>{
  const search=picker.getByRole('searchbox',{name:'جست‌وجوی دانشجوکار'});
  await search.fill('');await checks.first().waitFor({state:'visible',timeout:5000});
  const before=await checks.count();need(before>0,'NO_ELIGIBLE_WORKER');
  await checks.first().check();chosen=true;
  await search.fill('QA_NO_MATCH_9284_ZZZ');await picker.getByText('دانشجوکار فعالی مطابق جست‌وجو یافت نشد.',{exact:true}).waitFor({state:'visible'});
  need(await checks.count()===0,'FILTER_NOT_EMPTY');
  need(await picker.locator('.swtb78-selected button').count()>0,'HIDDEN_SELECTION_LOST');
  await evidence('batch-no-match-retained-selection',picker);
  await search.fill('');await checks.first().waitFor({state:'visible'});need(await checks.count()===before&&await checks.first().isChecked(),'FILTER_RESTORE');await evidence('batch-selection-restored',picker);
 });
 if(tabCheck)await step('batch-real-tab-return',async()=>{
  need(chosen,'NO_SELECTION');const other=await page.context().newPage();
  try{await other.bringToFront();await page.waitForFunction(()=>document.visibilityState==='hidden',{},{timeout:5000});await other.waitForTimeout(350);}
  finally{await other.close();await page.bringToFront();}
  await page.waitForFunction(()=>document.visibilityState==='visible'&&document.hasFocus(),{},{timeout:10000});await idle();await modal.waitFor({state:'visible'});
  need(await title.inputValue()===value&&await checks.first().isChecked(),'TAB_DRAFT_LOST');
 });
 await step('draft-close-reopen',async()=>{
  need(chosen,'NO_SELECTION');await close(modal);await open(/واگذاری مجموعه‌ای/);await modal.waitFor({state:'visible'});
  need(await title.inputValue()===value&&await checks.first().isChecked(),'REOPEN_DRAFT_LOST');await evidence('batch-reopened',modal);await close(modal);
 });

 if(windowCheck)await step('direct-window-draft',async()=>{
  await open(/واگذاری مستقیم/);
  const dialog=page.getByRole('dialog',{name:'واگذاری مستقیم کار جدید',exact:true});
  await dialog.waitFor({state:'visible'});
  const schedule=dialog.locator('select:has(option[value="single_report_window"])');
  await schedule.waitFor({state:'visible',timeout:10000});
  need(await schedule.locator('option[value="single_report_window"]').textContent()==='کار بازه‌ای مستقل (یک گزارش نهایی)','WINDOW_LABEL');
  need(await schedule.inputValue()==='legacy_day','DAY_DEFAULT');await evidence('direct-day-open',dialog);
  await schedule.selectOption('single_report_window');
  await dialog.getByLabel('پایان بازه کار',{exact:true}).waitFor({state:'visible'});await evidence('direct-window-open',dialog);
 });
 if(windowCheck)await step('direct-day-restore',async()=>{
  const dialog=page.getByRole('dialog',{name:'واگذاری مستقیم کار جدید',exact:true});
  await dialog.locator('select:has(option[value="single_report_window"])').selectOption('legacy_day');
  need(await dialog.getByLabel('پایان بازه کار',{exact:true}).count()===0,'DAY_RESTORE');await evidence('direct-day-restored',dialog);
  await close(dialog);
 });
 await step('opportunity-modal',async()=>{
  await open(/انتشار فرصت کاری/);
  const dialog=page.getByRole('dialog',{name:'انتشار فرصت کاری',exact:true});
  await dialog.waitFor({state:'visible',timeout:12000});need(await dialog.evaluate(e=>e.matches(':modal')),'OPPORTUNITY_NOT_MODAL');await evidence('opportunity-modal-open',dialog);
 });
 await step('opportunity-close',async()=>{await close(page.getByRole('dialog',{name:'انتشار فرصت کاری',exact:true}));});
 await step('calendar-week-month',async()=>{
  await route('availability').click();const select=page.getByLabel('انتخاب دانشجوکار برای برنامه حضور',{exact:true});await select.selectOption('');
  const week=page.locator('.ow-teamcal-week'),month=page.locator('.ow-teamcal-month');await week.waitFor({state:'visible'});await month.waitFor({state:'visible'});
  const row=week.locator('.ow-teamcal-week-row').first();const old=await row.getAttribute('aria-label');need(Boolean(old),'WEEK_ID');
  await button(week,'هفته بعد').click();need(await row.getAttribute('aria-label')!==old,'WEEK_UNCHANGED');
  const heading=month.locator('h3');const previous=await heading.textContent();await button(month,'ماه بعد').click();need(await heading.textContent()!==previous,'MONTH_UNCHANGED');
 });
 await step('calendar-inspector',async()=>{
  const day=page.locator('.ow-teamcal-week .ow-teamcal-week-row').first();await day.click();
  const inspector=page.getByRole('region',{name:'جزئیات روز و اشخاص انتخاب‌شده'});await inspector.locator('#ow-teamcal-day-title').waitFor({state:'visible'});need(await day.getAttribute('aria-pressed')==='true','DAY_NOT_SELECTED');await evidence('calendar-inspector-open',inspector.locator('#ow-teamcal-day-title'));
 });
 await step('calendar-worker-filter',async()=>{
  await button(page,'بستن جزئیات').click();const select=page.getByLabel('انتخاب دانشجوکار برای برنامه حضور',{exact:true});need(await select.locator('option').count()>1,'NO_ELIGIBLE_WORKER');
  await select.selectOption({index:1});await page.getByRole('region',{name:'برنامه ثابت هفتگی'}).waitFor({state:'visible',timeout:10000});
  need(await select.evaluate(e=>e.selectedIndex)===1,'WORKER_FILTER_NOT_SELECTED');await evidence('calendar-worker-selected',select);await select.selectOption('');await page.locator('.ow-teamcal-week').waitFor({state:'visible'});
 });
 if(windowCheck)await step('manager-history',async()=>{await route('history').click();await page.locator('.swtb22-history-focused').waitFor({state:'visible'});});
}
