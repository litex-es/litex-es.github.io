(async function () {
  const list = document.getElementById('lista-librerias');
  const mapEl = document.getElementById('mapa-librerias');
  const notice = document.getElementById('mapa-aviso');
  function contactLinks(store) {
    const block = document.createElement('div');
    const fields = [
      [store.telefono, store.telefono && 'tel:+34' + store.telefono.replace(/\D/g, ''), 'Teléfono: ' + store.telefono],
      [store.movil, store.movil && 'tel:+34' + store.movil.replace(/\D/g, ''), 'Móvil: ' + store.movil],
      [store.email, store.email && 'mailto:' + store.email, store.email],
      [store.instagram, store.instagram, 'Instagram'],
      [store.web, store.web, 'Web del establecimiento']
    ];
    for (const [value, href, label] of fields) {
      if (!value) continue;
      const p = document.createElement('p');
      const a = document.createElement('a'); a.href = href; a.textContent = label; a.className = 'link';
      if (href.startsWith('https://')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      p.append(a); block.append(p);
    }
    return block;
  }
  try {
    const response = await fetch('librerias.json', {cache: 'no-cache'});
    if (!response.ok) throw new Error('No se pudo cargar el listado');
    const stores = await response.json();
    if (!Array.isArray(stores) || !stores.length) return;
    const items = stores.map(store => {
      const li = document.createElement('li');
      const h = document.createElement('h3'); h.textContent = store.nombre;
      const p = document.createElement('p'); p.append(store.direccion, document.createElement('br'), store.codigoPostal + ' ' + store.localidad + ' (' + store.provincia + ')');
      const links = document.createElement('p');
      const link = document.createElement('a'); link.className = 'link'; link.href = store.maps; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'Cómo llegar';
      links.append(link); li.append(h,p,contactLinks(store),links); return li;
    });
    list.replaceChildren(...items);
    if (!window.L) {notice.textContent = 'El mapa no está disponible. Puedes usar los enlaces de ubicación.'; return;}
    const located = stores.filter(s => Number.isFinite(s.lat) && Number.isFinite(s.lon));
    if (!located.length) return;
    mapEl.hidden = false;
    const map = L.map(mapEl, {scrollWheelZoom:false});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
    const markers = located.map(s => {
      const popup = document.createElement('div');
      const name = document.createElement('strong'); name.textContent = s.nombre;
      popup.append(name, document.createElement('br'), s.direccion, document.createElement('br'), s.localidad);
      popup.append(contactLinks(s));
      return L.marker([s.lat,s.lon]).addTo(map).bindPopup(popup);
    });
    if (markers.length === 1) map.setView(markers[0].getLatLng(), 15);
    else map.fitBounds(L.featureGroup(markers).getBounds(), {padding:[30,30],maxZoom:15});
  } catch (error) {
    notice.textContent = 'No se ha podido cargar el mapa o actualizar el listado. Consulta los puntos de venta que aparecen a continuación.';
    mapEl.hidden = true;
  }
})();
