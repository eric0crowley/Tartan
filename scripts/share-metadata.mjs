// Static social cards need an explicit, owned HTTPS origin. Never default to upstream.
const esc = v => String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')
export function originForBuild(value) {
  if (!value) throw Error('Set TARTAN_SITE_ORIGIN to the HTTPS origin of this deployment')
  let url
  try { url = new URL(value) } catch { throw Error('TARTAN_SITE_ORIGIN must be an HTTPS origin') }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash)
    throw Error('TARTAN_SITE_ORIGIN must be an HTTPS origin without path, credentials, query or fragment')
  return url.origin
}
export function shareMetadata({origin,title,description,imageAlt,version,handle}) {
  origin = originForBuild(origin)
  if (handle && !/^@[A-Za-z0-9_]{1,15}$/.test(handle)) throw Error('Invalid TARTAN_TWITTER_HANDLE')
  const home=origin+'/', image=origin+'/share.jpg?v='+encodeURIComponent(version)
  const lines=[['property','og:url',home],['property','og:title',title],['property','og:description',description],
    ['property','og:type','website'],['property','og:image',image],['property','og:image:width','1200'],
    ['property','og:image:height','630'],['property','og:image:alt',imageAlt],['name','twitter:title',title],
    ['name','twitter:description',description],['name','twitter:image',image],['name','twitter:image:alt',imageAlt],
    ['name','twitter:card',handle?'player':'summary_large_image']]
  if(handle)lines.push(['name','twitter:site',handle],['name','twitter:creator',handle],['name','twitter:player',home],['name','twitter:player:width','1200'],['name','twitter:player:height','630'])
  return `<link rel="canonical" href="${esc(home)}">\n`+lines.map(([type,key,value])=>`<meta ${type}="${esc(key)}" content="${esc(value)}">`).join('\n')
}
