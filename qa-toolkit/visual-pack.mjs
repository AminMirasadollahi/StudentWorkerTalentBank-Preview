export const RELEASE='Pages186';
export const JOBS=[
  {
    "id": "manager-current",
    "title": "مدیر ـ فرم‌های جاری V4 و وضعیت واقعی",
    "file": "qa-toolkit/owner/manager-scenarios.test.mjs",
    "dir": "swtb-owner-focused-synthetic",
    "mode": "production-shaped synthetic OpsApp; fake transport; no native tab switch",
    "marker": "SWTB_OWNER_FOCUSED_MANAGER_SYNTHETIC_PASS",
    "expected": [
      "state-creation-chooser.png",
      "state-batch-draft-open.png",
      "state-batch-no-match-retained-selection.png",
      "state-batch-selection-restored.png",
      "state-batch-reopened.png",
      "state-direct-day-open.png",
      "state-direct-window-open.png",
      "state-direct-day-restored.png",
      "state-opportunity-modal-open.png",
      "state-calendar-inspector-open.png",
      "state-calendar-worker-selected.png",
      "calendar-week-month.png",
      "manager-history.png"
    ]
  },
  {
    "id": "manager-broader",
    "title": "مدیر ـ کارتابل، پرونده، تقویم، سوابق و بازیابی",
    "file": "tests/browser/run-swtb22-manager-smoke.mjs",
    "dir": "swtb22-manager-synthetic",
    "mode": "legacy feature-on component fixtures, not exact published shell",
    "marker": "PASS SWTB22 synthetic Chrome:",
    "expected": [
      "01-empty-general-list-first.png",
      "02-focused-general-editor.png",
      "03-empty-library-desk.png",
      "04-focused-library-editor.png",
      "06-candidate-directory-empty-inspector-1440.png",
      "07-candidate-inspector-selected-1440.png",
      "08-candidate-directory-1920.png",
      "09-task-list-1440.png",
      "10-focused-task-assignment-1440.png",
      "11-task-list-1920.png",
      "12-integrated-manager-week-month-day-1440.png",
      "13-selected-future-day-inspector-1440.png",
      "14-existing-date-edit-dialog-opened-from-person.png",
      "15-integrated-manager-presence-1920.png",
      "16-manager-approval-queue-empty-inspector.png",
      "17-manager-selected-time-approval.png",
      "18-manager-inbox-selected-profile-correction.png",
      "19-manager-worker-profile-review-directory.png",
      "20-manager-term-access-unknown-filter.png",
      "21-manager-term-access-1920.png",
      "22-d6a-history-unselected-1440.png",
      "23-d6a-history-selected-1440.png",
      "24-d6a-history-filtered-1440.png",
      "25-d6a-history-1920.png",
      "26-d6b-manager-whole-term-1440.png",
      "27-d6b-unit-and-week-drilldowns-1440.png",
      "28-d6b-shared-pool-single-unit-readonly-1440.png",
      "29-d6b-inconsistent-source-fail-closed.png",
      "30-d6b-manager-full-term-1920.png",
      "05-sticky-sidebar-after-scroll.png",
      "31-u01-receipt-unknown-native-modal.png",
      "32-u01-confirmed-replay-calendar-modal.png",
      "33-u01-rejected-draft-restored.png",
      "34-v2-reserved-native-dialog.png",
      "35-v2-reload-reserved.png",
      "36-v2-reload-committed.png"
    ]
  },
  {
    "id": "term",
    "title": "نیمسال، سهمیه و تأیید فعال‌سازی",
    "file": "tests/browser/run-manager-term-smoke.mjs",
    "dir": "swtb20-manager-dialogs",
    "mode": "actual component / fake in-memory writes",
    "marker": "PASS SWTB20 native Chrome:",
    "expected": [
      "01-hour-only-shared-pool-modal.png",
      "02-two-pools-511h-overview.png",
      "03-jalali-picker-inside-modal.png",
      "04-explicit-activation-confirmation.png"
    ]
  },
  {
    "id": "desk",
    "title": "نوبت کتابخانه، ظرفیت و لغو",
    "file": "tests/browser/run-manager-desk-smoke.mjs",
    "dir": "swtb17-manager-desk",
    "mode": "actual component / fake in-memory writes; feature availability not established",
    "marker": "PASS browser: SWTB17",
    "expected": [
      "01-library-desk-one-seat-available.png",
      "02-library-desk-3rd-seat-blocked.png",
      "03-library-desk-adjacent-slot.png",
      "04-library-desk-cancel-releases-seat.png"
    ]
  },
  {
    "id": "batch",
    "title": "پیش‌نمایش واگذاری مجموعه‌ای و بازیابی رسید",
    "file": "tests/browser/run-swtb27-day-batch-workspace.mjs",
    "dir": "swtb27-workspace-synthetic",
    "mode": "synthetic owner workspace / fake commit and recovery",
    "marker": "PASS SWTB27_ACTUAL_WORKSPACE_LAUNCHER_SCOPED_READ_TERM_RECEIPT_NO_NETWORK",
    "expected": [
      "01-missing-term-blocks-only-batch.png",
      "02-actual-workspace-batch-dialog.png",
      "03-actual-workspace-recovered-receipt.png"
    ]
  },
  {
    "id": "window-actions",
    "title": "تمدید و بررسی کار پیشین (کامپوننت)",
    "file": "tests/browser/run-window-actions-visual.mjs",
    "dir": "swtb-window-actions-visual",
    "mode": "actual isolated V4 manager component, no submissions",
    "marker": "PASS WINDOW_ACTIONS_VISUAL_NO_WRITES",
    "expected": [
      "1440-extend.png",
      "1440-prior-approve-top.png",
      "1440-prior-extra-reason.png",
      "1440-prior-reject.png",
      "390-extend.png",
      "390-prior-approve-top.png",
      "390-prior-extra-reason.png",
      "390-prior-reject.png"
    ]
  },
  {
    "id": "worker-pages",
    "title": "دانشجوکار ـ صفحات، توقف و بازیابی فرم گزارش",
    "file": "tests/browser/run-swtb65-worker-visual.mjs",
    "dir": "swtb65-worker-visual",
    "mode": "legacy strict V3 WorkerOperations fixture, not hosted Auth/V4",
    "marker": "SWTB65_WORKER_VISUAL_FREEZE_AND_11_CAPTURES_PASS 11",
    "expected": [
      "desktop-report-before.png",
      "desktop-report-frozen.png",
      "desktop-report-restored.png",
      "1440-tasks.png",
      "1440-presence.png",
      "1440-history.png",
      "1440-account.png",
      "390-tasks.png",
      "390-presence.png",
      "390-history.png",
      "390-account.png"
    ]
  },
  {
    "id": "worker-states",
    "title": "دانشجوکار ـ حالت‌ها، فرم‌ها، خطا و موبایل",
    "file": "tests/browser/run-swtb24-worker-mobile-smoke.mjs",
    "dir": "swtb24-worker-state-visual",
    "mode": "legacy strict V3 WorkerOperations fixture, mock settings",
    "marker": "PASS R3_STRICT_V3_NO_DOWNGRADE",
    "strict": true,
    "expected": [
      "desktop-correction-dialog.png",
      "desktop-correction-date-picker.png",
      "desktop-prerequisite-blocked.png",
      "desktop-cancelled-inspector.png",
      "mobile-correction-dialog.png",
      "mobile-correction-submit-visible.png",
      "desktop-history-filter.png",
      "desktop-history-analysis.png",
      "desktop-presence-today.png",
      "mobile-more-menu.png",
      "mobile-opportunity-share.png",
      "mobile-320-opportunity-date-picker.png",
      "mobile-360-opportunity-date-picker.png",
      "mobile-390-opportunity-date-picker.png",
      "mobile-430-opportunity-date-picker.png",
      "mobile-settings-mock.png",
      "desktop-invalid-contract.png"
    ]
  },
{
  "id": "worker-window-v4",
  "title": "دانشجوکار ـ گزارش کار بازه‌ای V4 و وضعیت‌های مرتبط",
  "file": "tests/browser/run-worker-window-visual.mjs",
  "dir": "swtb-worker-window-visual",
  "mode": "actual WorkerOperations with exact V4 projection validator, fake in-memory report receipt, no hosted Auth",
  "marker": "PASS V4_WORKER_VISUAL_REPORT_AND_DRAIN_SYNTHETIC",
  "expected": [
    "desktop-window-inspector.png",
    "desktop-window-final-report.png",
    "desktop-window-extra-time.png",
    "desktop-window-correction.png",
    "desktop-window-correction-date.png",
    "desktop-window-grace.png",
    "desktop-window-expired.png",
    "mobile-window-correction.png",
    "mobile-window-final-report.png",
    "mobile-window-report-receipt.png",
    "mobile-window-pending.png",
    "mobile-profile-change.png",
    "mobile-profile-followup.png",
    "mobile-window-draining.png"
  ]
}
];
export const GAPS=[
  [
    "مدیر",
    "نسخه فعلی همه صفحات داخلی افراد/کارتابل/نیمسال در یک OpsApp کاملاً هماهنگ با پرچم‌های انتشار؛ نه fixtureهای ماژولی"
  ],
  [
    "مدیر",
    "فرم واگذاری مستقیم بازه‌ای تکمیل‌شده، رسید V4، نمایش فیلدهای تاریخ و پیش‌نیازها در همه حالات؛ تأیید/اصلاح گزارش V4"
  ],
  [
    "مدیر",
    "فرصت روزمحور/بازه‌ای و سهم/ظرفیت در پوسته فعلی؛ پیش‌نمایش و انتشار موفق"
  ],
  [
    "مدیر",
    "موبایل پوسته کامل و همه پنجره‌ها؛ حالت های بازیابی و مرورگر واقعی"
  ],
  [
    "دانشجوکار",
    "تکمیل چرخه گزارش V4: اصلاح موفق، رد، تأیید مدیر و بازخوانی ساعت از backend در مرورگر؛ شواهد فعلی fixture فقط"
  ],
  [
    "دانشجوکار",
    "ویرایش حضور هفتگی/استثنا، برنامه همکاران، ثبت واقعی درخواست اصلاح حساب، راهنما و چارچوب همکاری بازشده"
  ],
  [
    "دانشجوکار",
    "ثبت موفق انتخاب فرصت، توالی تأیید و ساعات بازخوانی‌شده در مرورگر واقعی"
  ],
  [
    "مشترک",
    "پذیرش انسانی تصاویر؛ سنجش کنتراست و دسترس‌پذیری جامع، مقایسه بصری baseline تأییدشده، R4 واقعی مستقل"
  ]
];
