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
    const filters = document.getElementById('filtros-librerias');
    const search = document.getElementById('buscar-libreria');
    const province = document.getElementById('provincia-libreria');
    const count = document.getElementById('resultados-librerias');
    const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    for (const name of [...new Set(stores.map(s => s.provincia).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'))) {
      province.add(new Option(name, name));
    }
    let map, layer;
    if (window.L) {
      mapEl.hidden = false;
      map = L.map(mapEl, {scrollWheelZoom:false}).setView([40.4,-3.7], 6);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
      layer = L.featureGroup().addTo(map);
    } else notice.textContent = 'El mapa no está disponible. Puedes usar los enlaces de ubicación.';
    function render() {
      const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
      const shown = stores.filter(s => (!province.value || s.provincia === province.value) && terms.every(t => normalize([s.nombre,s.localidad,s.provincia,s.direccion,s.codigoPostal].join(' ')).includes(t)));
      count.textContent = shown.length === 1 ? '1 librería encontrada' : shown.length + ' librerías encontradas';
      const items = shown.map(store => {
      const li = document.createElement('li');
      const h = document.createElement('h3'); h.textContent = store.nombre;
      const p = document.createElement('p'); p.append(store.direccion, document.createElement('br'), store.codigoPostal + ' ' + store.localidad + ' (' + store.provincia + ')');
      const links = document.createElement('p');
      const link = document.createElement('a'); link.className = 'link'; link.href = store.maps; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'Cómo llegar';
      links.append(link); li.append(h,p,contactLinks(store),links); return li;
    });
    list.replaceChildren(...items);
    if (!shown.length) {
      const empty = document.createElement('li');
      empty.textContent = 'No hay librerías que coincidan con estos filtros.';
      list.append(empty);
    }
    if (!map) return;
    layer.clearLayers();
    const located = shown.filter(s => Number.isFinite(s.lat) && Number.isFinite(s.lon));
    const markers = located.map(s => {
      const popup = document.createElement('div');
      const name = document.createElement('strong'); name.textContent = s.nombre;
      popup.append(name, document.createElement('br'), s.direccion, document.createElement('br'), s.localidad);
      popup.append(contactLinks(s));
      return L.marker([s.lat,s.lon]).addTo(layer).bindPopup(popup);
    });
    if (markers.length === 1) map.setView(markers[0].getLatLng(), 15);
    else if (markers.length) map.fitBounds(layer.getBounds(), {padding:[30,30],maxZoom:15});
    else map.setView([40.4,-3.7], 6);
    }
    search.addEventListener('input', render);
    province.addEventListener('change', render);
    document.getElementById('limpiar-filtros').addEventListener('click', () => {
      search.value = ''; province.value = ''; render();
    });
    render();
    filters.hidden = false;
  } catch (error) {
    notice.textContent = 'No se ha podido cargar el mapa o actualizar el listado. Consulta los puntos de venta que aparecen a continuación.';
    mapEl.hidden = true;
  }
})();
