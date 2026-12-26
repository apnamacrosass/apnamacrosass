// WiFi, a small web server and MQTT without any real network. The page plays the browser: machine.visit('/on') opens an
// address, machine.message(topic, text) sends an MQTT message; answers arrive at hardware.page and hardware.mqtt.
import { read, back } from './define.js';
import { toBytes, fromBytes } from '../lex.js';
const net = m => m.net ??= { mode: 'OFF', ssid: '', ready: 0, ap: '', asked: [], server: null, name: 'esp32' }, online = (m, w = net(m)) => (w.mode.includes('STA') && w.ssid && m.now() >= w.ready) || !!w.ap;
const make = (name, table) => read(table).get(name), NETS = [['Home', -48, 3], ['School', -61, 3], ['Cafe', -72, 0]], ip = (...a) => a;
const tell = (m, mode, ssid) => m.hw.wifi?.({ mode, ssid: fromBytes(ssid) });
function ask(m, w, path, more = {}) { const [uri, query = ''] = path.split('?'), args = new Map(); for (const p of `${query}&${more.body ?? ''}`.split('&')) if (p) { const [k, v = ''] = p.split('='); const clean = s => { try { return toBytes(decodeURIComponent(s.replace(/\+/g, ' '))); } catch { return toBytes(s); } }; args.set(clean(k), clean(v)); } for (const [k, v] of Object.entries(more.args ?? {})) args.set(toBytes(k), toBytes(String(v))); w.asked.push({ path: toBytes(path), uri: toBytes(uri), args, method: more.method === 'POST' ? 3 : 1 }); }
function open(m, port) { const w = net(m); w.port = port; m.ask = (path, more) => ask(m, w, String(path), more); if (!w.first) { w.first = true; ask(m, w, '/'); } }

const WiFiClass = {
  name: 'WiFi', from: ['WiFi.h', 'WebServer.h'], board: 'esp32',
  does: read({
    'begin(str ssid=, str password=):int': (m, o, s, p) => { const w = net(m); if (!s) return 6; if (p && p.length < 8) m.note('A WiFi password has at least 8 letters.'); w.ssid = s; w.mode = w.ap ? 'AP_STA' : 'STA'; w.ready = m.now() + 1.5e6; m.at(w.ready, () => { if (w.ssid === s) tell(m, 'STA', s); }); return 6; },
    'status():int': m => { const w = net(m); return w.ssid && m.now() >= w.ready ? 3 : w.ssid ? 6 : 0; }, 'isConnected():bool': m => net(m).ssid && m.now() >= net(m).ready ? 1 : 0, 'waitForConnectResult():int': m => { const w = net(m); m.sleep(w.ready - m.now()); return w.ssid ? 3 : 1; }, 'disconnect(bool off=0):bool': m => { net(m).ssid = ''; tell(m, 'OFF', ''); return 1; }, 'reconnect():bool': () => 1, 'mode(int mode):bool': (m, o, v) => { net(m).mode = ['OFF', 'STA', 'AP', 'AP_STA'][v] ?? 'STA'; return 1; },
    'softAP(str ssid, str password=, int channel=1, int hidden=0, int most=4):bool': (m, o, s, p) => { const w = net(m); if (p && p.length < 8) m.stop('The password of softAP() needs at least 8 letters, or leave it out.'); w.ap = s; w.mode = 'AP'; tell(m, 'AP', s); return 1; }, 'softAPIP():IPAddress': () => ip(192, 168, 4, 1), 'softAPgetStationNum():int': m => net(m).ap ? 1 : 0, 'softAPdisconnect(bool off=0):bool': m => { net(m).ap = ''; return 1; },
    'localIP():IPAddress': m => net(m).ssid && m.now() >= net(m).ready ? ip(192, 168, 1, 50) : ip(0, 0, 0, 0), 'gatewayIP():IPAddress': () => ip(192, 168, 1, 1), 'subnetMask():IPAddress': () => ip(255, 255, 255, 0), 'macAddress():String': () => '24:6F:28:A1:B2:C3',
    'SSID():String': m => net(m).ssid, 'SSID(int number):String': (m, o, i) => NETS[i]?.[0] ?? '', 'RSSI():int': m => net(m).ssid ? -52 : 0, 'RSSI(int number):int': (m, o, i) => NETS[i]?.[1] ?? 0, 'encryptionType(int number):int': (m, o, i) => NETS[i]?.[2] ?? 0, 'scanNetworks():int': m => { m.sleep(2.1e6); return NETS.length; }, 'scanDelete()': () => {}, 'setHostname(str name):bool': (m, o, s) => { net(m).name = s; return 1; }, 'getHostname():text': m => m.keep(net(m).name), 'setSleep(bool on):bool': () => 1, 'setAutoReconnect(bool on):bool': () => 1, 'persistent(bool on)': () => {}, 'config(IPAddress ip, IPAddress gateway, IPAddress mask, IPAddress dns=0):bool': () => 1,
  }, { status: [0, 5] }),
};
const text = o => o.join('.');
const IPAddress = { name: 'IPAddress', from: ['WiFi.h', 'WebServer.h'], make: make('IPAddress', { 'IPAddress(int a, int b, int c, int d)': (m, ...a) => a.map(x => x & 255), 'IPAddress()': () => [0, 0, 0, 0] }), text: { run: (m, o) => text(o) }, at: { get: { run: (m, o, i) => o[i] ?? 0 }, put: { run: (m, o, i, v) => { o[i] = v & 255; } } }, does: read({ 'toString():String': (m, o) => text(o), 'fromString(str text):bool': (m, o, s) => { const p = s.split('.').map(Number); if (p.length !== 4 || p.some(x => !(x >= 0 && x < 256))) return 0; p.forEach((x, i) => { o[i] = x; }); return 1; } }) };

// ---- the class WebServer: functions for addresses ----
const answer = (m, o, code, type, body, bytes = false) => { const q = o.q; if (!q) { m.note('send() works only inside a function that belongs to an address of the server.'); return; } if (q.sent) return; q.sent = true; const go = [...o.head].find(([k]) => k.toLowerCase() === 'location'); o.head = []; m.hw.page?.(fromBytes(body), { path: fromBytes(q.path), code, type: type || 'text/html', bytes }); if (code >= 300 && code < 400 && go && (o.jumps = (o.jumps ?? 0) + 1) < 5) ask(m, net(m), fromBytes(go[1])); };
const route = (m, o, path, f, method = 255) => { o.on.push({ path, f, method }); };
const WebServer = {
  name: 'WebServer', from: ['WebServer.h'], board: 'esp32', make: make('WebServer', { 'WebServer(int port=80)': (m, port) => ({ port, on: [], other: 0, q: null, head: [], started: false }) }),
  does: read({
    'on(str path, fn function)': route, 'on(str path, int method, fn function)': (m, o, p, method, f) => route(m, o, p, f, method), 'onNotFound(fn function)': (m, o, f) => { o.other = f; }, 'begin(int port=80)': (m, o) => { o.started = true; if (!net(m).ap && !net(m).ssid) m.note('The web server runs, but WiFi is not started. Write WiFi.begin(name, password); or WiFi.softAP(name);'); open(m, o.port); }, 'stop()': (m, o) => { o.started = false; }, 'close()': (m, o) => { o.started = false; },
    'handleClient()': back((m, o) => {
      const w = net(m); if (!o.started || !w.asked.length || !online(m)) return 0; const q = o.q = w.asked.shift(); o.jumps = q.jump ?? 0; const hit = o.on.find(r => r.path === q.uri && (r.method === 255 || r.method === q.method)), f = hit?.f || o.other;
      if (!f) { answer(m, o, 404, 'text/plain', `Not found: ${q.uri}`); o.q = null; return 0; } return { f, a: [], done: () => { if (!q.sent) m.note(`The function for “${fromBytes(q.uri)}” sends no answer. Write server.send(200, "text/html", page);`); o.q = null; } };
    }),
    'send(int code)': (m, o, c) => answer(m, o, c, '', ''), 'send(int code, str type, str body)': (m, o, c, t, b) => answer(m, o, c, t, b), 'send_P(int code, str type, str body)': (m, o, c, t, b) => answer(m, o, c, t, b), 'sendHeader(str name, str value, bool first=0)': (m, o, k, v) => { o.head.push([k, v]); },
    'arg(str name):String': (m, o, k) => o.q?.args.get(k) ?? '', 'arg(int number):String': (m, o, i) => [...o.q?.args.values() ?? []][i] ?? '', 'argName(int number):String': (m, o, i) => [...o.q?.args.keys() ?? []][i] ?? '', 'hasArg(str name):bool': (m, o, k) => o.q?.args.has(k) ? 1 : 0, 'args():int': (m, o) => o.q?.args.size ?? 0, 'uri():String': (m, o) => o.q?.uri ?? '', 'method():int': (m, o) => o.q?.method ?? 1,
  }, { handleClient: [0, 20] }),
};

// ---- WiFiServer and WiFiClient: the sketch reads the request letter by letter ----
const WiFiClient = {
  name: 'WiFiClient', from: ['WiFi.h', 'WebServer.h'], board: 'esp32', make: make('WiFiClient', { 'WiFiClient()': () => ({ got: '', out: '', open: false }) }), truth: { run: (m, o) => o.open ? 1 : 0 }, out: { run: (m, o, s) => { o.out += s; return s.length; }, us: [0, 20] },
  does: read({
    'connected():bool': (m, o) => o.open || o.got ? 1 : 0, 'available():int': (m, o) => o.got.length, 'read():int': (m, o) => { if (!o.got) return -1; const c = o.got.charCodeAt(0); o.got = o.got.slice(1); return c; }, 'peek():int': (m, o) => o.got ? o.got.charCodeAt(0) : -1, 'flush()': () => {}, 'setTimeout(ulong ms)': () => {}, 'connect(str host, int port):int': () => 0,
    'readStringUntil(char end):String': (m, o, e) => { const i = o.got.indexOf(String.fromCharCode(e & 255)), s = i < 0 ? o.got : o.got.slice(0, i); o.got = i < 0 ? '' : o.got.slice(i + 1); return s; }, 'readString():String': (m, o) => { const s = o.got; o.got = ''; return s; },
    'stop()': (m, o) => { if (!o.open) return; o.open = false; o.got = ''; const cut = /\r?\n\r?\n/.exec(o.out), body = cut ? o.out.slice(cut.index + cut[0].length) : o.out; m.hw.page?.(fromBytes(body), { path: fromBytes(o.path ?? '/'), code: Number(/HTTP\/1\.\d (\d+)/.exec(o.out)?.[1] ?? 200), type: /content-type: *([^\r\n;]+)/i.exec(o.out)?.[1] ?? 'text/html' }); o.out = ''; },
  }),
};
const WiFiServer = { name: 'WiFiServer', from: ['WiFi.h'], board: 'esp32', make: make('WiFiServer', { 'WiFiServer(int port=80)': (m, port) => ({ port, started: false }) }), does: read({ 'begin(int port=80)': (m, o) => { o.started = true; open(m, o.port); }, 'available():WiFiClient': (m, o) => { const w = net(m), none = { got: '', out: '', open: false }; if (!o.started || !w.asked.length || !online(m)) return none; const q = w.asked.shift(); return { got: `${q.method === 3 ? 'POST' : 'GET'} ${q.path} HTTP/1.1\r\nHost: 192.168.1.50\r\nConnection: close\r\n\r\n`, out: '', open: true, path: q.path }; }, 'accept():WiFiClient': (m, o) => WiFiServer.does.get('available')[0].run(m, o), 'close()': (m, o) => { o.started = false; } }, { available: [0, 20] }) };

// ---- MQTT ----
const fits = (filter, topic) => { const f = filter.split('/'), t = topic.split('/'); for (let i = 0; i < f.length; i++) { if (f[i] === '#') return true; if (t[i] === undefined || (f[i] !== '+' && f[i] !== t[i])) return false; } return f.length === t.length; };
const publish = (m, o, topic, body) => { if (!o.on) { m.note('publish() works only after connect() has worked.'); return 0; } m.hw.mqtt?.(fromBytes(topic), fromBytes(body)); return 1; };
const connect = (m, o) => { if (!net(m).ssid || m.now() < net(m).ready) { o.state = -2; return 0; } if (!o.host) { m.note('PubSubClient needs setServer(address, 1883); first.'); o.state = -2; return 0; } o.on = true; o.state = 0; m.sleep(1e5); return 1; };
const PubSubClient = {
  name: 'PubSubClient', from: ['PubSubClient.h'], board: 'esp32', make: make('PubSubClient', { 'PubSubClient(WiFiClient client)': m => { const o = { host: '', on: false, f: 0, subs: new Set(), got: [], state: -1 }; m.hear = (topic, body) => { const t = toBytes(topic); if (o.on && [...o.subs].some(s => fits(s, t))) o.got.push([t, toBytes(body)]); }; return o; }, 'PubSubClient()': m => PubSubClient.make[0].run(m) }),
  does: read({
    'setServer(str host, int port)': (m, o, h) => { o.host = h; }, 'setServer(IPAddress host, int port)': (m, o, h) => { o.host = h.join('.'); }, 'setClient(WiFiClient client)': () => {}, 'setCallback(fn function)': (m, o, f) => { o.f = f; }, 'setBufferSize(int size):bool': () => 1, 'setKeepAlive(int seconds)': () => {},
    'connect(str id):bool': connect, 'connect(str id, str user, str password):bool': connect, 'connect(str id, str willTopic, int qos, bool retain, str willText):bool': connect, 'connected():bool': (m, o) => o.on && net(m).ssid ? 1 : 0, 'disconnect()': (m, o) => { o.on = false; o.state = -1; }, 'state():int': (m, o) => o.state,
    'publish(str topic, str text):bool': publish, 'publish(str topic, str text, bool retained):bool': publish, 'publish(str topic, ptr data, uint length):bool': (m, o, t, a, n) => publish(m, o, t, m.bytes(a, n)), 'subscribe(str topic, int qos=0):bool': (m, o, t) => { if (!o.on) return 0; o.subs.add(t); return 1; }, 'unsubscribe(str topic):bool': (m, o, t) => o.subs.delete(t) ? 1 : 0,
    'loop():bool': back((m, o) => { if (!o.on) return 0; const g = o.f ? o.got.shift() : null; return g ? { f: o.f, a: [m.keep(g[0]), m.keep(g[1]), g[1].length], v: 1 } : 1; }),
  }, { loop: [0, 10] }),
};
export const classes = { WiFiClass, IPAddress, WebServer, WiFiClient, WiFiServer, PubSubClient };
export const objects = { WiFi: ['WiFiClass', ['WiFi.h', 'WebServer.h'], 'esp32'] };
export const constants = [['WiFi.h', { WL_IDLE_STATUS: 0, WL_NO_SSID_AVAIL: 1, WL_SCAN_COMPLETED: 2, WL_CONNECTED: 3, WL_CONNECT_FAILED: 4, WL_CONNECTION_LOST: 5, WL_DISCONNECTED: 6, WIFI_OFF: 0, WIFI_STA: 1, WIFI_AP: 2, WIFI_AP_STA: 3, WIFI_MODE_STA: 1, WIFI_MODE_AP: 2, WIFI_AUTH_OPEN: 0, WIFI_AUTH_WPA2_PSK: 3 }], ['WebServer.h', { HTTP_GET: 1, HTTP_POST: 3, HTTP_ANY: 255 }]];
