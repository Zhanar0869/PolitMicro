var CACHE_NAME='politmicro-v2';
var CORE_ASSETS=['./','./index.html','./styles.css','./app.js','./manifest.webmanifest'];

self.addEventListener('install',function(event){
  event.waitUntil(caches.open(CACHE_NAME).then(function(cache){return cache.addAll(CORE_ASSETS)}));
  self.skipWaiting();
});

self.addEventListener('activate',function(event){
  event.waitUntil(
    caches.keys().then(function(names){
      return Promise.all(names.filter(function(name){return name!==CACHE_NAME}).map(function(name){return caches.delete(name)}));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch',function(event){
  if(event.request.method!=='GET')return;
  var url=new URL(event.request.url);
  var coreAsset=url.pathname.endsWith('/')||
    url.pathname.endsWith('/index.html')||
    url.pathname.endsWith('/app.js')||
    url.pathname.endsWith('/styles.css')||
    url.pathname.endsWith('/manifest.webmanifest');
  if(coreAsset){
    event.respondWith(
      fetch(event.request).then(function(response){
        if(response&&response.ok&&response.type==='basic'){
          var copy=response.clone();
          caches.open(CACHE_NAME).then(function(cache){cache.put(event.request,copy)});
        }
        return response;
      }).catch(function(){return caches.match(event.request).then(function(cached){return cached||caches.match('./index.html')})})
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then(function(cached){
      return cached||fetch(event.request).then(function(response){
        if(response&&response.ok&&response.type==='basic'){
          var copy=response.clone();
          caches.open(CACHE_NAME).then(function(cache){cache.put(event.request,copy)});
        }
        return response;
      }).catch(function(){return caches.match('./index.html')});
    })
  );
});
