import {firebaseConfig as config} from './firebase-config.js';
const $=id=>document.getElementById(id), bridge=window.studyBridge;
const status=t=>$('cloudStatus').textContent=t;
if(config.apiKey&&config.projectId&&config.authDomain&&config.appId){
try{
const [{initializeApp},authMod,dbMod]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js')]);
const {getAuth,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,onAuthStateChanged,signOut}=authMod;
const {getFirestore,collection,doc,onSnapshot,setDoc}=dbMod;
const app=initializeApp(config),auth=getAuth(app),db=getFirestore(app);let uid=null,stop=null,baseline=bridge.get(),ready=false,first=true,localBackup=null;
const entries=s=>({...Object.fromEntries(Object.entries(s.done).map(([k,v])=>['done_'+k,!!v])),...Object.fromEntries(Object.entries(s.notes).map(([k,v])=>['note_'+k,String(v)]))});
function writeChanges(all=false){if(!uid||!ready)return;const now=entries(bridge.get()),old=entries(baseline),user=uid;baseline=bridge.get();for(const k of new Set([...Object.keys(now),...Object.keys(old)])){const value=now[k]??(k.startsWith('done_')?false:'');if(all||value!==old[k])setDoc(doc(db,'studyUsers',user,'entries',k),{value}).catch(e=>{status('Error de sincronización');console.error(e)})}}
window.cloudChanged=()=>writeChanges();
$('login').disabled=false;$('cloudHelp').textContent='Accede con la misma cuenta en todos tus dispositivos.';
$('login').onclick=async()=>{try{await signInWithPopup(auth,new GoogleAuthProvider())}catch(e){if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment'){await signInWithRedirect(auth,new GoogleAuthProvider()).catch(()=>status('No se pudo iniciar sesión'))}else status('No se pudo iniciar sesión: '+e.code)}};
$('logout').onclick=()=>signOut(auth).catch(()=>status('No se pudo cerrar sesión'));
$('upload').onclick=()=>{if(localBackup&&confirm('¿Combinar el progreso local previo con tu cuenta? Los datos locales prevalecerán cuando coincidan.')){const current=bridge.get();bridge.apply({done:{...current.done,...localBackup.done},notes:{...current.notes,...localBackup.notes}});writeChanges(true);localBackup=null;$('upload').hidden=true}};
getRedirectResult(auth).catch(e=>status('Error de acceso: '+e.code));
onAuthStateChanged(auth,user=>{stop?.();stop=null;ready=false;uid=user?.uid??null;$('login').hidden=!!user;$('logout').hidden=!user;$('upload').hidden=true;if(!user){status('Modo local');return}localBackup=bridge.get();first=true;status('Conectando…');stop=onSnapshot(collection(db,'studyUsers',uid,'entries'),snap=>{if(snap.metadata.fromCache&&first)return;let next=first?{done:{},notes:{}}:bridge.get();for(const change of (first?snap.docs.map(doc=>({type:'added',doc})):snap.docChanges())){let id=change.doc.id,kind=id.startsWith('done_')?'done':id.startsWith('note_')?'notes':null;if(!kind)continue;let key=id.slice(5);if(change.type==='removed')delete next[kind][key];else next[kind][key]=change.doc.data().value}if(first){first=false;if(snap.empty){next=localBackup;bridge.apply(next);baseline={done:{},notes:{}};ready=true;writeChanges(true);localBackup=null}else{bridge.apply(next);baseline=bridge.get();ready=true;$('upload').hidden=false}}else{bridge.apply(next);baseline=bridge.get()}status(snap.metadata.hasPendingWrites?'Guardando…':snap.metadata.fromCache?'Sin conexión':'Sincronizado')},e=>{status('No se pudo sincronizar: '+e.code)})});
}catch(e){status('Firebase no disponible; modo local');console.error(e)}
}