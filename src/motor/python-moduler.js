// Modulerne json og requests til Python. Skulpt har dem ikke selv. requests taler kun med øvelses-API'en.
Object.assign(Sk.builtinFiles.files, {
  'src/lib/_kodesaga.js': `var $builtinmodule = function () {
  var py = Sk.ffi.remapToPy, js = Sk.ffi.remapToJs;
  return {
    laes: new Sk.builtin.func(function (t) { try { return py([true, JSON.parse(js(t))]); } catch (e) { return py([false, null]); } }),
    kald: new Sk.builtin.func(function (m, u, h, d, s) { var r = pyApi.kald(js(m), js(u), js(h), js(d), js(s)); return py([r.status || 0, r.tekst || '', r.url || '', r.afbrudt || '', !!r.timeout]); }),
    query: new Sk.builtin.func(function (p) { return py(new URLSearchParams(js(p)).toString()); }),
    antal: new Sk.builtin.func(function () { return py(pyApi.log.length); }),
    nulstil: new Sk.builtin.func(function () { pyApi.nulstil(); return Sk.builtin.none.none$; }),
  };
};`,
  'src/lib/json.py': `import _kodesaga

class JSONDecodeError(ValueError):
    pass

def loads(s):
    if not isinstance(s, str):
        raise TypeError("the JSON object must be str, bytes or bytearray, not " + type(s).__name__)
    ok, v = _kodesaga.laes(s)
    if not ok:
        raise JSONDecodeError("Expecting value: teksten er ikke gyldig JSON")
    return v

def _tekst(s, ascii):
    ud = '"'
    for c in s:
        n = ord(c)
        if c == '"':
            ud += '\\\\"'
        elif c == '\\\\':
            ud += '\\\\\\\\'
        elif c == '\\n':
            ud += '\\\\n'
        elif c == '\\t':
            ud += '\\\\t'
        elif ascii and n > 126:
            h = hex(n)[2:]
            ud += '\\\\u' + '0' * (4 - len(h)) + h
        else:
            ud += c
    return ud + '"'

def dumps(obj, indent=None, ensure_ascii=True, sort_keys=False):
    def skriv(v, dyb):
        if v is None:
            return "null"
        if v is True:
            return "true"
        if v is False:
            return "false"
        if isinstance(v, str):
            return _tekst(v, ensure_ascii)
        if isinstance(v, int) or isinstance(v, float):
            return str(v)
        if isinstance(v, dict):
            k = sorted(v.keys()) if sort_keys else list(v.keys())
            dele = [_tekst(n if isinstance(n, str) else skriv(n, 0), ensure_ascii) + ": " + skriv(v[n], dyb + 1) for n in k]
            a, b = "{", "}"
        elif isinstance(v, list) or isinstance(v, tuple):
            dele = [skriv(x, dyb + 1) for x in v]
            a, b = "[", "]"
        else:
            raise TypeError("Object of type " + type(v).__name__ + " is not JSON serializable")
        if indent is None or len(dele) == 0:
            return a + ", ".join(dele) + b
        ny = "\\n" + " " * (indent * (dyb + 1))
        return a + ny + ("," + ny).join(dele) + "\\n" + " " * (indent * dyb) + b
    return skriv(obj, 0)
`,
  'src/lib/requests.py': `import _kodesaga
import json as _json

class RequestException(Exception):
    pass

class HTTPError(RequestException):
    pass

class ConnectionError(RequestException):
    pass

class Timeout(RequestException):
    pass

class JSONDecodeError(RequestException, _json.JSONDecodeError):
    pass

class _Exceptions:
    pass

exceptions = _Exceptions()
exceptions.RequestException = RequestException
exceptions.HTTPError = HTTPError
exceptions.ConnectionError = ConnectionError
exceptions.Timeout = Timeout
exceptions.JSONDecodeError = JSONDecodeError

class Response:
    def __init__(self, status, text, url):
        self.status_code = status
        self.text = text
        self.url = url
        self.ok = status < 400

    def json(self):
        try:
            return _json.loads(self.text)
        except ValueError:
            raise JSONDecodeError("Svaret er ikke gyldig JSON")

    def raise_for_status(self):
        if self.status_code >= 400:
            hvem = "Client" if self.status_code < 500 else "Server"
            raise HTTPError(str(self.status_code) + " " + hvem + " Error for url: " + self.url)

    def __repr__(self):
        return "<Response [" + str(self.status_code) + "]>"

def request(method, url, params=None, json=None, headers=None, timeout=None):
    if params:
        rene = {}
        for k in params:
            if params[k] is not None:
                rene[k] = str(params[k])
        url = url + ("&" if "?" in url else "?") + _kodesaga.query(rene)
    data = "" if json is None else _json.dumps(json)
    status, tekst, adr, afbrudt, for_sent = _kodesaga.kald(method.upper(), url, headers or {}, data, timeout)
    if afbrudt:
        raise ConnectionError(afbrudt)
    if for_sent:
        raise Timeout("Read timed out. (read timeout=" + str(timeout) + ")")
    return Response(status, tekst, adr)

def get(url, params=None, headers=None, timeout=None):
    return request("GET", url, params=params, headers=headers, timeout=timeout)

def post(url, json=None, params=None, headers=None, timeout=None):
    return request("POST", url, params=params, json=json, headers=headers, timeout=timeout)

def put(url, json=None, headers=None, timeout=None):
    return request("PUT", url, json=json, headers=headers, timeout=timeout)

def patch(url, json=None, headers=None, timeout=None):
    return request("PATCH", url, json=json, headers=headers, timeout=timeout)

def delete(url, headers=None, timeout=None):
    return request("DELETE", url, headers=headers, timeout=timeout)
`,
});
