// Szyfrowanie strony hasłem (AES-256-GCM, klucz z hasła: PBKDF2-SHA256).
//   HASLO=... node narzedzia/haslo.mjs odszyfruj index.html zrodlo.html
//   HASLO=... node narzedzia/haslo.mjs zaszyfruj zrodlo.html index.html
// zrodlo.html jest jawne: nie dodawać do repo (jest w .gitignore).
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {pbkdf2Sync,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';
const ITER=600000,[,,co,we,wy]=process.argv,H=process.env.HASLO;
if(!H||!we||!wy||!['zaszyfruj','odszyfruj'].includes(co)){console.error('Użycie: HASLO=... node narzedzia/haslo.mjs zaszyfruj|odszyfruj WEJŚCIE WYJŚCIE');process.exit(1)}
const klucz=s=>pbkdf2Sync(H,s,ITER,32,'sha256'),b=x=>Buffer.from(x,'base64');
const paczka=p=>{const m=readFileSync(p,'utf8').match(/<script id="dane" type="application\/json">(.*?)<\/script>/s);return m&&JSON.parse(m[1])};
const otworz=d=>{const c=b(d.ct),x=createDecipheriv('aes-256-gcm',klucz(b(d.salt)),b(d.iv));x.setAuthTag(c.subarray(-16));return Buffer.concat([x.update(c.subarray(0,-16)),x.final()])};
if(co==='odszyfruj'){
  let t;try{t=otworz(paczka(we))}catch(e){console.error('Złe hasło albo plik nie jest zaszyfrowany');process.exit(1)}
  writeFileSync(wy,t);
}else{
  const t=readFileSync(we,'utf8'),ver=t.match(/name="ver" content="(\d+)"/)[1];
  // To samo hasło = ta sama sól, żeby telefony nie pytały o hasło po każdej aktualizacji. Nowe hasło = nowa sól.
  let salt=randomBytes(16);
  if(existsSync(wy)){const d=paczka(wy);if(d)try{otworz(d);salt=b(d.salt)}catch(e){}}
  const iv=randomBytes(12),x=createCipheriv('aes-256-gcm',klucz(salt),iv);
  const ct=Buffer.concat([x.update(t,'utf8'),x.final(),x.getAuthTag()]);
  const d={iter:ITER,salt:salt.toString('base64'),iv:iv.toString('base64'),ct:ct.toString('base64')};
  writeFileSync(wy,readFileSync(new URL('./logowanie.html',import.meta.url),'utf8').replace('__VER__',()=>ver).replace('__DANE__',()=>JSON.stringify(d)));
}
