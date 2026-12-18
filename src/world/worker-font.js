import regular from '@fontsource/vazirmatn/files/vazirmatn-arabic-400-normal.woff2'
import semi from '@fontsource/vazirmatn/files/vazirmatn-arabic-600-normal.woff2'
import bold from '@fontsource/vazirmatn/files/vazirmatn-arabic-700-normal.woff2'
import extra from '@fontsource/vazirmatn/files/vazirmatn-arabic-800-normal.woff2'
import black from '@fontsource/vazirmatn/files/vazirmatn-arabic-900-normal.woff2'

export function workerPersianFont(scope) {
  if(!scope.fonts || typeof FontFace!=='function')return Promise.resolve(false)
  return Promise.all([regular,semi,bold,extra,black].map(async(url,i)=>{
    const face=new FontFace('Vazirmatn',`url(${url})`,{weight:['400','600','700','800','900'][i]})
    scope.fonts.add(await face.load())
  })).then(()=>true,()=>false)
}
