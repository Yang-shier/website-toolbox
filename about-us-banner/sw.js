const IMAGE_CACHE='about-us-banner-images-v1';
const META_CACHE='about-us-banner-meta-v1';
const scope=self.registration.scope;
const imagesPath=new URL('images/',scope).pathname;
const metaUrl=new URL('__banner_image_manifest__',scope).href;
const imageUrl=file=>new URL('images/'+encodeURIComponent(file),scope).href;

self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));

self.addEventListener('message',event=>{
  if(event.data?.type!=='SYNC_BANNER_IMAGES'||!Array.isArray(event.data.assets))return;
  const port=event.ports[0];
  event.waitUntil((async()=>{
    try{
      const cache=await caches.open(IMAGE_CACHE);
      const metaCache=await caches.open(META_CACHE);
      const previousResponse=await metaCache.match(metaUrl);
      const previous=previousResponse?await previousResponse.json():{};
      const current={};
      let saved=0;
      let failed=0;
      let cursor=0;
      const assets=event.data.assets;
      const worker=async()=>{
        while(cursor<assets.length){
          const asset=assets[cursor++];
          if(!asset.file||!asset.sha256){failed++;continue}
          current[asset.file]=asset.sha256;
          const url=imageUrl(asset.file);
          const cached=await cache.match(url);
          if(cached&&previous[asset.file]===asset.sha256)continue;
          try{
            const response=await fetch(url,{cache:'reload'});
            if(!response.ok)throw new Error('Image request failed');
            await cache.put(url,response.clone());
            saved++;
          }catch{failed++}
        }
      };
      await Promise.all(Array.from({length:Math.min(8,assets.length)},worker));
      if(!failed){
        await metaCache.put(metaUrl,new Response(JSON.stringify(current),{headers:{'Content-Type':'application/json'}}));
        const wanted=new Set(assets.map(asset=>imageUrl(asset.file)));
        for(const request of await cache.keys()){
          const url=new URL(request.url);
          if(url.pathname.startsWith(imagesPath)&&!wanted.has(url.href))await cache.delete(request);
        }
      }
      port?.postMessage({ok:!failed,total:assets.length,cached:assets.length-failed,saved,failed});
    }catch(error){port?.postMessage({ok:false,error:String(error),failed:event.data.assets.length})}
  })());
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(imagesPath))return;
  event.respondWith((async()=>{
    const cache=await caches.open(IMAGE_CACHE);
    const cached=await cache.match(request);
    if(cached)return cached;
    const response=await fetch(request);
    if(response.ok)await cache.put(request,response.clone()).catch(()=>{});
    return response;
  })());
});