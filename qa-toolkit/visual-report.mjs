import {createHash} from 'node:crypto';
export const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
export function adjudicate(job,{exitCode,signal,output,files}){
 const marker=output.split(/\r?\n/).some(x=>x===job.marker||x.startsWith(job.marker+' '));
 const states=job.expected.map(file=>({file,status:files[file]?'CAPTURED':'NOT_CAPTURED',sha256:files[file]?.sha256??null}));
 const status=exitCode!==0||signal?'FAIL':!marker||states.some(s=>s.status!=='CAPTURED')?'INCONCLUSIVE':'PASS';
 return {id:job.id,title:job.title,mode:job.mode,status,exitCode,signal,marker,states,files};
}
export function pngInfo(bytes){
 if(bytes.length<24||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||bytes.toString('ascii',12,16)!=='IHDR')throw Error('INVALID_PNG');
 const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
 if(!width||!height)throw Error('INVALID_PNG_SIZE');
 return {width,height,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
}
export function render(report){
 const e=escape;
 const coverage=(report.coverage??[]).map(s=>'<tr><td>'+e(s.role)+'</td><td>'+e(s.surface)+'</td><td>'+e(s.status)+'</td><td>'+s.evidence.length+'</td><td>'+e(s.gap)+'</td></tr>').join('');
 const observations=report.rows.filter(r=>'observations' in r).map(r=>'<section><h2>مشاهدات خودکار راهنما (نه پذیرش بصری)</h2>'+ (r.observations===null?'NOT_RECORDED':r.observations.length?'<ul>'+r.observations.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':'هیچ مورد از قواعد محدود خودکار گزارش نشد.')+'</section>').join('');
 const groups=report.rows.map(r=>'<section><h2>'+e(r.title)+' — '+e(r.status)+'</h2><p>'+e(r.mode)+'</p><div class="grid">'+r.states.map(s=>'<article><h3>'+e(s.file)+'</h3><p>'+e(s.status)+'</p>'+(s.status==='CAPTURED'?'<a href="images/'+e(r.id)+'/'+e(s.file)+'"><img loading="lazy" src="images/'+e(r.id)+'/'+e(s.file)+'" alt="'+e(s.file)+'"></a><small>'+r.files[s.file].width+' × '+r.files[s.file].height+' / '+e(s.sha256.slice(0,12))+'</small>':'')+'</article>').join('')+'</div></section>').join('');
 return '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SWTB Visual QA</title><style>body{font:16px system-ui;background:#f1f6f6;color:#123649;margin:24px}section,article{background:white;border:1px solid #cbdcdd;border-radius:10px;padding:12px;margin:12px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}img{width:100%;max-height:420px;object-fit:contain;border:1px solid #ddd}h3,code,small{overflow-wrap:anywhere}a{color:#127977}table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:7px;border:1px solid #cbdcdd;overflow-wrap:anywhere}</style><h1>گزارش تصویری مصنوعی SWTB — '+e(report.release)+'</h1><p>نتیجه اجرای دامنه: '+e(report.status)+' | '+report.captured+'/'+report.expected+' شواهد مورد انتظار | پذیرش بصری انسانی: انجام نشده</p><p>تصاویر داده‌های ساختگی هستند. پوشش کل محصول یا Production نیست. تکرار هش فقط برابری فایل است، نه بررسی بصری رگرسیون.</p><p dir="ltr">Commit: '+e(report.commit)+'</p><section><h2>ماتریس دامنه اعلام‌شده (نه پوشش کامل محصول)</h2><table><thead><tr><th>نقش</th><th>سطح</th><th>وضعیت</th><th>شواهد</th><th>شکاف</th></tr></thead><tbody>'+coverage+'</tbody></table></section>'+observations+groups+'<section><h2>شکاف‌های باقی‌مانده (NOT TESTED)</h2><ul>'+report.gaps.map(([r,g])=>'<li>'+e(r)+': '+e(g)+'</li>').join('')+'</ul></section></html>';
}
