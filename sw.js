var CACHE_NAME='politmicro-v1';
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
