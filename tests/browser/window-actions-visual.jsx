// Synthetic-only, actual component, no backend or user records.
import React from 'react';
import {createRoot} from 'react-dom/client';
import WindowManagerTaskActions from '../../src/components/WindowManagerTaskActions.jsx';
import '../../src/typography.css';
import '../../src/styles.css';
import '../../src/report.css';
import '../../src/ops.css';
import '../../src/operations-workspace.css';
globalThis.__qaWindowWrites=[];
const task={id:'00000000-0000-4000-8000-000000000001',state:'assigned',estimate_minutes:60,window_start:'2026-12-01',window_end:'2026-12-10',window_revision:1};
createRoot(document.getElementById('root')).render(<main className="report-shell report-shell--dashboard ops-root"><section className="report-panel"><h1>کار بازه‌ای ساختگی ـ بررسی رابط</h1><WindowManagerTaskActions task={task} actions={{ready:true,submit:async(action,payload)=>{globalThis.__qaWindowWrites.push({action,payload});return {ok:true}}}} onSaved={async()=>true}/></section></main>);