/* Mapbox proxy SW - forwards requests with qic.online referrer */
self.addEventListener('install',function(){self.skipWaiting();});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim());});
self.addEventListener('fetch',function(e){
  var u; try{u=new URL(e.request.url);}catch(err){return;}
  if(u.hostname!=='api.mapbox.com')return;
  e.respondWith(
    fetch(e.request,{referrer:'https://qic.online/',referrerPolicy:'unsafe-url',credentials:'omit'})
      .then(function(r){
        if(r&&r.status!==403&&r.status!==401)return r;
        return fetch(e.request).then(function(r2){return r2;}).catch(function(){return r;});
      })
      .catch(function(){return fetch(e.request);})
  );
});