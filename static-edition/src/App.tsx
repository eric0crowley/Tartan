import { useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { ArrowDown, ArrowUp, ChevronLeft, CornerDownLeft, Gamepad2, MapPin, Maximize, Minimize, Play, Settings, Timer, Volume2, VolumeX, X } from 'lucide-react'
import Logo from './Logo'
import '@fontsource/vazirmatn/arabic-400.css'
import '@fontsource/vazirmatn/arabic-600.css'
import '@fontsource/vazirmatn/arabic-700.css'

function read(key:string){try{return localStorage.getItem(key)}catch{return null}}
function write(key:string,value:string){try{localStorage.setItem(key,value)}catch{/* private mode */}}
function prefs(){try{return JSON.parse(read('tartan_new_dawn_v1')||'{}')||{}}catch{return {}}}
function readQuality(){const value=read('swing-quality');return value==='high'||value==='low'?value:'auto'}
const choices = ['شروع بازی','مسابقهٔ زمان‌دار','راهنما','تنظیمات']
const icons = [Play,Timer,Gamepad2,Settings]
const controls = [
  ['W A S D','Shift','Space','نگه‌داشتن E','Q / Ctrl','کشیدن ماوس','Esc / P','R'],
  ['دستهٔ چپ','LT','A','نگه‌داشتن RT','B','دستهٔ راست','منو','View'],
  ['دستهٔ چپ','فشار بیشتر','پرش','نگه‌داشتن تار','شیرجه','کشیدن سمت راست','مکث','منوی مکث']
]
const actions = ['حرکت','دویدن','پرش / جهش','تاب‌خوردن با تار','شیرجه','نگاه','مکث','بازآغاز']
const qualities = ['auto','high','low']
const qualityLabels:Record<string,string>={auto:'خودکار',high:'زیاد',low:'کم'}
const musicAsset=import.meta.env.VITE_TARTAN_MUSIC||'./game/assets/rooftops-621531c2.mp3'
const motes = Array.from({length:36},(_,i)=>({left:`${(i*73)%99}%`,bottom:`${(i*i*17)%45}%`,animationDelay:`-${i*.63}s`,animationDuration:`${6+i%8}s`}))
export default function App(){
  const [selected,select] = useState(0)
  const nativeApp=Capacitor.isNativePlatform()
  const [panel,setPanel] = useState('')
  const [mode,setMode] = useState(nativeApp?'play':'')
  const [launchId,setLaunchId] = useState(0)
  const [phase,setPhase] = useState(nativeApp?'loading':'menu')
  const [errorReason,setErrorReason] = useState<'webgl'|'load'|'timeout'>('load')
  const [progress,setProgress] = useState(0)
  const [quality,setQuality] = useState(readQuality())
  const [sound,setSound] = useState(prefs().preferSound!==false)
  const [full,setFull] = useState(false)
  const [device,setDevice] = useState(matchMedia('(pointer:coarse)').matches?2:0)
  const frame=useRef<HTMLIFrameElement>(null), music=useRef<HTMLAudioElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  function playMusic(){const a=music.current;if(a){a.volume=.25;void a.play().catch(()=>{})}}
  function mute(){write('tartan_new_dawn_v1',JSON.stringify({...prefs(),preferSound:!sound}));setSound(!sound);if(sound)music.current?.pause();else playMusic()}
  function home(){setMode('');setPhase('menu');setProgress(0);setSound(prefs().preferSound!==false);setQuality(readQuality());if(prefs().preferSound!==false)playMusic()}
  function launch(nextMode:string){
    music.current?.pause()
    if(!document.createElement('canvas').getContext('webgl2')){setErrorReason('webgl');setPhase('error');return}
    setProgress(0);setMode(nextMode);setLaunchId(id=>id+1);setPhase('loading')
  }
  function open(i:number){
    select(i)
    if(i>=2){setPanel(choices[i]);dialog.current?.showModal();if(sound)playMusic();return}
    launch(i?'trial':'play')
  }
  function close(){dialog.current?.close();setPanel('')}
  async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{setPanel('تمام‌صفحه');dialog.current?.showModal()}}
  useEffect(()=>{
    const change=()=>setFull(!!document.fullscreenElement)
    function receive(e:MessageEvent){if(!frame.current || e.origin!==location.origin || e.source!==frame.current.contentWindow)return
      switch(e.data?.tartan){
        case 'progress':setProgress(last=>Math.max(last,Math.min(99,Math.floor(e.data.value*100))));break
        case 'ready': setPhase('playing');frame.current.focus();frame.current.contentWindow?.focus();break
        case 'failed':setErrorReason('load');setPhase('error');break
        case 'home':home();break
      }
    }
    document.addEventListener('fullscreenchange',change);window.addEventListener('message',receive)
    return ()=>{document.removeEventListener('fullscreenchange',change);window.removeEventListener('message',receive)}
  },[])
  useEffect(()=>{
    if(phase!=='loading')return
    const t=setTimeout(()=>{setErrorReason('timeout');setPhase('error')},120000);return ()=>clearTimeout(t)
  },[phase,progress])
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(panel||phase==='playing')return
      if(phase!=='menu'){if(e.key==='Escape')home();return}
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();select((selected+(e.key==='ArrowDown'?1:3))%4);(document.activeElement as HTMLElement)?.blur();if(sound)playMusic()}
      if(e.key==='Enter'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();open(selected)}
    }
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
  })
  return <>
    <audio ref={music} src={musicAsset} loop preload="none"/>
    {mode&&<iframe key={launchId} ref={frame} title="تارتن: طلوعی جدید — تهران" src={`./game/index.html${mode==='trial'?`?launch=trial&quality=${quality}`:''}`} onLoad={()=>{if(mode!=='trial')setPhase('playing')}} allow="fullscreen; autoplay; gamepad"/>}
    {phase!=='playing'&&<main>
      <div className="dust">{motes.map((style,i)=><i key={i} style={style}/>)}</div>
      {phase==='menu'&&<aside>
        <button aria-label={sound?'بی‌صدا':'روشن‌کردن صدا'} title={sound?'بی‌صدا':'روشن‌کردن صدا'} onClick={mute}>{sound?<Volume2/>:<VolumeX/>}</button>
        <button aria-label="تمام‌صفحه" title="تمام‌صفحه" onClick={fullscreen}>{full?<Minimize/>:<Maximize/>}</button>
      </aside>}
      <section><Logo/>
      {phase==='menu'?<nav>{choices.map((text,i)=>{const Icon=icons[i];return <button key={text} className={selected===i?'active':''} onPointerEnter={()=>select(i)} onFocus={()=>select(i)} onClick={()=>open(i)}>
        <Icon fill={i===0?'currentColor':'none'}/>{text}<ChevronLeft className="arrow"/>
      </button>})}</nav>:<div className="load" role="status">
        {phase==='loading'?<><h2>در حال آماده‌سازی تهران <span>{progress}٪</span></h2><progress value={progress} max="100"/><p>برای گرفتن تار آن را نگه دارید؛ نزدیک اوج تاب، رها کنید تا شتاب بگیرید.</p></>:<><h2>{errorReason==='webgl'?'شتاب‌دهی گرافیکی در دسترس نیست':errorReason==='timeout'?'بارگذاری بیش از حد طول کشید':'بازی بارگذاری نشد'}</h2><p>{errorReason==='webgl'?'این بازی به WebGL 2 نیاز دارد. شتاب‌دهی گرافیکی را روشن کنید یا با مرورگر سازگار دوباره امتحان کنید.':errorReason==='timeout'?'بارگذاری پس از دو دقیقه کامل نشد. اتصال را بررسی کنید و دوباره تلاش کنید.':'یکی از فایل‌های بازی بارگذاری نشد. اتصال را بررسی کنید و دوباره تلاش کنید؛ اگر مشکل ماند، بازی را از نو باز کنید.'}</p></>}
        {phase==='error'&&<button onClick={()=>launch(mode||'play')}>تلاش دوباره</button>}
        <button onClick={home}>بازگشت به منو</button>
      </div>}
      </section>
      <footer>{phase==='menu'&&<div className="keys"><kbd><ArrowUp/></kbd><kbd><ArrowDown/></kbd>پیمایش <kbd><CornerDownLeft/></kbd>انتخاب</div>}
        <div className="location"><MapPin/><div>تهران، ایران<small>۳۵٫۶۸۹۲° شمالی &nbsp; ۵۱٫۳۸۹۰° شرقی</small></div></div>
      </footer>
    </main>}
    <dialog ref={dialog} onCancel={()=>setPanel('')} onClick={e=>{if(e.target===dialog.current)close()}}>
      <article><button className="close" aria-label="بستن" onClick={close}><X/></button><h2>{panel}</h2>
      {panel==='راهنما'?<><div className="tabs">{['صفحه‌کلید','دسته','لمس'].map((x,i)=><button key={x} className={device===i?'on':''} onClick={()=>setDevice(i)}>{x}</button>)}</div>
        {actions.map((x,i)=><div key={x} className="row">{x}<b>{controls[device][i]}</b></div>)}</>:panel==='تنظیمات'?<>
        <button className="row" onClick={()=>{const q=qualities[(qualities.indexOf(quality)+1)%3];write('swing-quality',q);setQuality(q)}}>کیفیت گرافیک<b>{qualityLabels[quality]||qualityLabels.auto} <ChevronLeft/></b></button>
        <button className="row" onClick={mute}>صدای بازی<b>{sound?'روشن':'خاموش'} <ChevronLeft/></b></button>
        <button className="row" onClick={fullscreen}>تمام‌صفحه<b>{full?'روشن':'خاموش'} <ChevronLeft/></b></button>
        <p>حالت خودکار کیفیت تصویر را با دستگاه شما هماهنگ می‌کند. برای اجرای روان‌تر، کیفیت پایین را انتخاب کنید.</p></>:<p>تمام‌صفحه در این پنجره در دسترس نیست. بازی را در برگه‌ای جداگانه باز کنید یا از فرمان تمام‌صفحهٔ مرورگر استفاده کنید.</p>}
      </article>
    </dialog>
  </>
}
