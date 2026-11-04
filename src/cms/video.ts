export type VideoProvider = 'vimeo' | 'youtube';

const DEFAULT_VIDEO_PROVIDERS:readonly VideoProvider[]=['youtube','vimeo'];

export function videoEmbed(value:string, providers:readonly VideoProvider[]=DEFAULT_VIDEO_PROVIDERS):string {
  try {
    const url=new URL(value);
    if(url.protocol!=='https:' || url.username || url.password) return '';
    const host=url.hostname.toLowerCase();
    if(providers.includes('youtube')&&['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com','youtu.be'].includes(host)) {
      const id=host==='youtu.be'?url.pathname.split('/')[1]:url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1];
      return id && /^[\w-]{11}$/.test(id)?`https://www.youtube-nocookie.com/embed/${id}?rel=0`:'';
    }
    if(providers.includes('vimeo')&&['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(host)) {
      const match=url.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/);
      if(!match) return '';
      const params=new URLSearchParams({dnt:'1',title:'0',byline:'0',portrait:'0'});
      const hash=url.searchParams.get('h') || match[2];
      if(hash && /^[a-zA-Z0-9]+$/.test(hash)) params.set('h',hash);
      return `https://player.vimeo.com/video/${match[1]}?${params}`;
    }
  } catch { /* Invalid provider URLs are displayed without an embedded player. */ }
  return '';
}
