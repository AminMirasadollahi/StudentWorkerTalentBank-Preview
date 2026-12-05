import {useEffect,useRef} from 'react'

/** On-demand explanatory text. Native details keeps click/keyboard semantics.
 * Clamp the floating box itself, not the whole document: RTL absolute
 * placement can spill past the left edge without changing scrollWidth.
 */
export default function WorkerInfoHint({text,label='توضیح بیشتر'}){
 const ref=useRef(null)
 useEffect(()=>{
  const details=ref.current,content=details?.querySelector('.ow-worker-info-content')
  if(!details||!content)return
  let frame=0
  const measure=()=>{
   if(!details.open)return
   content.style.translate='none'
   const box=content.getBoundingClientRect(),pad=8
   const width=document.documentElement.clientWidth,height=window.innerHeight
   const x=Math.max(pad,Math.min(box.left,width-pad-box.width))-box.left
   const y=Math.max(pad,Math.min(box.top,height-pad-box.height))-box.top
   content.style.translate=x+'px '+y+'px'
  }
  const schedule=()=>{cancelAnimationFrame(frame);if(details.open)frame=requestAnimationFrame(measure)}
  details.addEventListener('toggle',schedule)
  window.addEventListener('resize',schedule)
  window.addEventListener('scroll',schedule,true)
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null
  observer?.observe(content)
  schedule()
  return()=>{cancelAnimationFrame(frame);observer?.disconnect();details.removeEventListener('toggle',schedule);window.removeEventListener('resize',schedule);window.removeEventListener('scroll',schedule,true)}
 },[text])
 return <details ref={ref} className="ow-worker-info-hint"
  onKeyDown={event=>{
   if(event.key==='Escape'&&event.currentTarget.open){
    event.currentTarget.open=false
    event.stopPropagation()
   }
  }}>
  <summary aria-label={label} title={text}>
   <span aria-hidden="true">i</span>
  </summary>
  <span className="ow-worker-info-content">{text}</span>
 </details>
}
