// js/config.js
// Configuración del despliegue. Es el único fichero que cambia de un entorno a otro.
//
// apiBaseUrl: dirección de la API. Por defecto es relativa, así que la web habla
// con el mismo servidor que la ha servido. Si la API está en otro servidor, se
// pone aquí su dirección completa (protocolo, servidor y la ruta de la API).

window.EVIN_CONFIG = {
  apiBaseUrl: '/api/v1'
};
