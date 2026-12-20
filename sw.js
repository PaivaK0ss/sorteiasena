var VERSAO = "sorteia-sena-v3";
var LOCAIS = ["./", "index.html", "style.css", "script.js", "manifest.webmanifest",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];
var EXTERNOS = ["https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(VERSAO).then(function(cache){
    return cache.addAll(LOCAIS).then(function(){
      // Biblioteca externa (PDF): guarda uma cópia para uso offline; se falhar, o app continua instalando.
      return Promise.all(EXTERNOS.map(function(u){
        return fetch(u, { mode: "no-cors" }).then(function(r){ return cache.put(u, r); }).catch(function(){});
      }));
    });
  }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k !== VERSAO; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if (req.method !== "GET" || !/^https?:/.test(req.url)) return;
  var mesmo = new URL(req.url).origin === self.location.origin;
  if (mesmo) {
    // Arquivos do app: rede primeiro (pega atualizações), cache como reserva offline.
    e.respondWith(fetch(req).then(function(res){
      if (res && res.ok) { var c = res.clone(); caches.open(VERSAO).then(function(ca){ ca.put(req, c); }); }
      return res;
    }).catch(function(){
      return caches.match(req, { ignoreSearch: true }).then(function(r){
        return r || (req.mode === "navigate" ? caches.match("index.html") : Response.error());
      });
    }));
  } else {
    // Recursos externos (jsPDF, fontes): cache primeiro.
    e.respondWith(caches.match(req).then(function(hit){
      return hit || fetch(req).then(function(res){
        if (res && (res.ok || res.type === "opaque")) { var c = res.clone(); caches.open(VERSAO).then(function(ca){ ca.put(req, c); }); }
        return res;
      });
    }));
  }
});
