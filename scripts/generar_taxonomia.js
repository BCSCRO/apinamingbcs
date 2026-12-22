// Genera taxonomia.json a partir del catálogo (CATALOGO) de index.html.
// Uso: node scripts/generar_taxonomia.js   (lo corre solo GitHub Actions cuando cambia index.html)
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');

// Extrae un objeto literal JS que empieza en "const NOMBRE = {"
function extraer(nombre) {
    const inicio = html.indexOf(`const ${nombre} = {`);
    if (inicio < 0) throw new Error(`No se encontró ${nombre} en index.html`);
    let i = html.indexOf('{', inicio), nivel = 0, fin = -1;
    for (let j = i; j < html.length; j++) {
        if (html[j] === '{') nivel++;
        if (html[j] === '}') { nivel--; if (nivel === 0) { fin = j; break; } }
    }
    return new Function(`return (${html.slice(i, fin + 1)});`)();
}

const CATALOGO = extraer('CATALOGO');
const grupoSegmentos = extraer('grupoSegmentos');

// [['cad', 'CAD - Cuentamiga'], ...] -> { cad: 'Cuentamiga', ... }
const aMapa = lista => Object.fromEntries(lista.map(([c, l]) => [c, l.includes(' - ') ? l.split(' - ').slice(1).join(' - ') : l]));

const subsegmentos = {};
for (const [grupo, lista] of Object.entries(CATALOGO.segmentos)) Object.assign(subsegmentos, aMapa(lista));

const taxonomia = {
    fuente: 'https://bcscro.github.io/apinamingbcs/ (index.html, objeto CATALOGO)',
    generado: new Date().toISOString(),
    estructura: {
        journey: {
            formula: 'j#_segmento_linea_producto[-accion]_tipobase_campana_ddmmaa',
            posiciones: ['journey', 'segmento', 'linea', 'producto_accion', 'tipo_base', 'campana', 'fecha']
        },
        content: {
            formula: 'segmento_linea_campana_subcontenido_producto[-accion][_subsegmento]_medioN',
            posiciones: ['segmento', 'linea', 'campana', 'subcontenido', 'producto_accion', 'subsegmento (opcional)', 'medio_impacto'],
            nota: 'El subsegmento es opcional: el último bloque siempre es medio+número (email1, whatsapp2, sms1).'
        },
        separadores: { entre_posiciones: '_', producto_accion: '-' },
        gen: 'gen = no aplica'
    },
    catalogo: {
        segmento: aMapa(CATALOGO.tribu),
        linea: aMapa(CATALOGO.linea),
        producto: aMapa(CATALOGO.producto),
        accion: aMapa([...CATALOGO.accion, ...(CATALOGO.accionSoloJourney || [])]),
        tipo_base: aMapa(CATALOGO.tipo_base),
        campana: aMapa(CATALOGO.campana),
        subcontenido: aMapa(CATALOGO.subcontenido),
        subsegmento: subsegmentos,
        medio: { email: 'Email', whatsapp: 'WhatsApp', sms: 'SMS' }
    },
    subsegmentos_por_campana: Object.fromEntries(
        Object.entries(grupoSegmentos).map(([c, g]) => [c, Object.keys(aMapa(CATALOGO.segmentos[g]))])
    ),
    subsegmentos_siempre: Object.keys(aMapa(CATALOGO.segmentos.siempre || []))
};

fs.writeFileSync(path.join(raiz, 'taxonomia.json'), JSON.stringify(taxonomia, null, 2) + '\n');
console.log('taxonomia.json actualizado:', Object.entries(taxonomia.catalogo).map(([k, v]) => `${k}=${Object.keys(v).length}`).join(' '));
