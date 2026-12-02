export function safeExternalHttpsUrl(value,{allowedHosts=[]}={}){
  const raw=String(value??'').trim();
  if(!raw || raw.length>4096) return '';
  try{
    const u=new URL(raw);
    if(u.protocol!=='https:' || u.username || u.password) return '';
    const host=u.hostname.toLowerCase();
    if(!host) return '';
    if(allowedHosts.length){
      const ok=allowedHosts.some(base=>host===base||host.endsWith('.'+base));
      if(!ok) return '';
    }
    return u.href;
  }catch{return ''}
}

export function safeResearchSourceUrl(value){
  return safeExternalHttpsUrl(value,{allowedHosts:['canlii.org','albertacourts.ca']});
}
