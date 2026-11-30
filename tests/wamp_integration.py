"""Prueba explícita con mensajes ficticios; no ejecutar contra datos de alumnado.
Uso: python tests/wamp_integration.py http://guia-publicacion-web
No necesita ni imprime contraseñas. Deja hasta diez mensajes QA visibles.
"""
import sys,json,urllib.request,urllib.error,http.cookiejar,concurrent.futures,time
base=sys.argv[1].rstrip('/')
url=base+'/api/messages.php'
def client():
 jar=http.cookiejar.CookieJar(); return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar),urllib.request.ProxyHandler({}))
def req(c,data=None,headers=None):
 r=urllib.request.Request(url,data=None if data is None else json.dumps(data).encode(),headers=headers or {})
 try:
  with c.open(r,timeout=15) as res:return res.status,json.load(res)
 except urllib.error.HTTPError as e:return e.code,json.load(e)
def prepare():
 c=client();status,data=req(c);assert status==200,data
 return c,{'Origin':base,'Content-Type':'application/json','X-CSRF-Token':data['csrf']}
def post(c,h,a,m):return req(c,{'alias':a,'message':m},h)
checks=[]
def ok(label):checks.append(label);print('PASS',label)
c,h=prepare()
assert post(c,h,'','texto')[0]==422
assert post(c,h,'a'*41,'texto')[0]==422
assert post(c,h,'QA','m'*501)[0]==422
assert post(c,h,'   ','  ')[0]==422
ok('Entradas vacías, blancas y excesivas rechazadas')
assert post(c,{**h,'Origin':'https://otro.example'},'QA','cruzada')[0]==403
assert post(c,{**h,'X-CSRF-Token':'incorrecto'},'QA','token')[0]==403
ok('Origen cruzado y token CSRF incorrecto rechazados')
payload='<script>window.QA=true</script> & "comillas" á 😀'
assert post(c,h,'QA seguridad',payload)[0]==201
assert post(c,h,'QA','repetido')[0]==429
ok('Inserción preparada y límite por sesión')
assert any(m['message']==payload for m in req(client())[1]['messages'])
ok('Lectura persistente desde otra sesión, Unicode y HTML conservados como texto')
clients=[prepare() for _ in range(15)]
def write(i):
 c,h=clients[i];return post(c,h,'QA concurrencia',f'Mensaje ficticio {i}')
with concurrent.futures.ThreadPoolExecutor(max_workers=15) as pool:
 results=list(pool.map(write,range(15)))
assert all(status==201 for status,_ in results),results
messages=req(client())[1]['messages']
assert len(messages)==10,messages
ids=[int(m['id']) for m in messages]
assert ids==sorted(ids,reverse=True) and len(set(ids))==10
ok('Quince inserciones concurrentes exitosas y retención de diez en orden por ID')
time.sleep(1)
assert req(client())[1]['messages']==messages
ok('Persistencia al recargar con sesión nueva')
for path in ['/server/config.example.php','/sql/mysql.sql','/.git/config','/docs/pages-workflow.example.yml']:
 try: client().open(base+path);raise AssertionError('Recurso interno accesible '+path)
 except urllib.error.HTTPError as e:assert e.code==403,(path,e.code)
ok('Recursos internos denegados por Apache')
print(json.dumps({'checks':checks,'retained_ids':ids},ensure_ascii=False))
