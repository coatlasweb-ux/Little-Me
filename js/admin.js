import {auth,googleProvider,db,OWNER_EMAIL} from "./firebase-config.js";
import {onAuthStateChanged,signInWithPopup,signOut} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {collection,addDoc,getDocs,doc,setDoc,deleteDoc,serverTimestamp,updateDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const $=s=>document.querySelector(s);let user=null,entries=[],notes=[],imageData="";
function toast(s){const t=$("#toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateLabel=v=>{const d=v?.toDate?v.toDate():v?new Date(v):new Date();return d.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})};
const millis=v=>v?.toMillis?v.toMillis():new Date(v||0).getTime();
onAuthStateChanged(auth,async u=>{
 user=u;
 if(!u){$("#ownerIdentity").textContent="Owner sign-in required.";$("#accessError").hidden=false;$("#accessError").textContent="You are not signed in. Return to the public diary and use Owner login.";return;}
 if(u.email?.toLowerCase()!==OWNER_EMAIL.toLowerCase()){await signOut(auth);$("#accessError").hidden=false;$("#accessError").textContent="Access denied. This Google account is not authorized to manage LittleMe.";return;}
 $("#ownerIdentity").textContent=`Signed in as ${u.email}`;$("#accessError").hidden=true;$("#studio").hidden=false;await refresh();
});
$("#signOut").addEventListener("click",async()=>{await signOut(auth);location.href="index.html"});
async function refresh(){
 try{
  const [p,n,v]=await Promise.all([getDocs(collection(db,"posts")),getDocs(collection(db,"notes")),getDocs(collection(db,"visits"))]);
  entries=p.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>millis(b.createdAt)-millis(a.createdAt));
  notes=n.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>millis(b.createdAt)-millis(a.createdAt));
  const visits=v.docs.map(d=>d.data());const now=new Date();const today=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate());
  $("#allVisits").textContent=visits.length.toLocaleString();$("#todayVisits").textContent=visits.filter(x=>millis(x.createdAt)>=today).length.toLocaleString();
  $("#publishedCount").textContent=entries.filter(x=>x.published).length;$("#notesCount").textContent=notes.filter(x=>x.published).length;
  renderEntries();renderNotes();
 }catch(e){console.error(e);toast("Could not load dashboard data. Check Firestore rules.");}
}
function renderEntries(){
 $("#ownerEntries").innerHTML=entries.length?entries.map(p=>`<article class="owner-entry">${p.image?`<img src="${p.image}" alt="">`:""}<div class="owner-entry-main"><strong>${esc(p.title)}</strong><small>${esc(p.category||"diary")} · ${dateLabel(p.createdAt)} · ${p.published?"Published":"Draft"}</small></div><div class="owner-entry-actions"><button class="small-action" data-edit="${p.id}">Edit</button><button class="small-action danger" data-delete="${p.id}">Delete</button></div></article>`).join(""):`<div class="empty-owner">Your first page is waiting to be written.</div>`;
 $("#ownerEntries").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editEntry(entries.find(p=>p.id===b.dataset.edit)));
 $("#ownerEntries").querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>removeEntry(b.dataset.delete));
}
function renderNotes(){$("#ownerNotes").innerHTML=notes.slice(0,5).map(n=>`<div class="owner-note">${esc(n.body)} <small>· ${n.published?"Live":"Draft"}</small></div>`).join("")}
function editEntry(p){$("#editId").value=p.id;$("#entryTitle").value=p.title||"";$("#entryCategory").value=p.category||"diary";$("#entryBody").value=p.body||"";$("#publishEntry").checked=!!p.published;imageData=p.image||"";$("#imagePreview").hidden=!imageData;$("#imagePreview").innerHTML=imageData?`<img src="${imageData}" alt="Current cover photo">`:"";$("#formHeading").innerHTML="Edit a <em>page.</em>";$("#saveEntry").innerHTML="Update entry ↗";window.scrollTo({top:0,behavior:"smooth"})}
async function removeEntry(id){if(!confirm("Delete this diary entry permanently?"))return;try{await deleteDoc(doc(db,"posts",id));toast("Entry deleted.");await refresh()}catch(e){toast("Could not delete entry.")}}
$("#resetEntry").onclick=()=>{ $("#entryForm").reset();$("#editId").value="";imageData="";$("#imagePreview").hidden=true;$("#formHeading").innerHTML="A new <em>page.</em>";$("#saveEntry").innerHTML="Save entry ↗";$("#entryStatus").textContent=""};
$("#entryImage").addEventListener("change",async e=>{
 const file=e.target.files?.[0];if(!file)return;if(file.size>12*1024*1024){toast("Choose an image under 12 MB.");e.target.value="";return}
 try{imageData=await compressImage(file);$("#imagePreview").hidden=false;$("#imagePreview").innerHTML=`<img src="${imageData}" alt="Image preview">`}catch(err){toast("That image could not be processed.");}
});
function compressImage(file){return new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const scale=Math.min(1,1400/Math.max(img.width,img.height));const c=document.createElement("canvas");c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);let q=.78;let data=c.toDataURL("image/jpeg",q);while(data.length>650000&&q>.4){q-=.08;data=c.toDataURL("image/jpeg",q)}if(data.length>850000){reject(Error("Image too large"));return}resolve(data)};img.onerror=reject;img.src=url})}
$("#entryForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!user)return;const id=$("#editId").value;const payload={title:$("#entryTitle").value.trim(),category:$("#entryCategory").value,body:$("#entryBody").value.trim(),image:imageData,published:$("#publishEntry").checked,updatedAt:serverTimestamp()};
 if(!payload.title||!payload.body)return;$("#entryStatus").textContent="Saving…";
 try{if(id)await updateDoc(doc(db,"posts",id),payload);else await addDoc(collection(db,"posts"),{...payload,createdAt:serverTimestamp()});$("#entryStatus").textContent="Saved.";$("#resetEntry").click();await refresh();toast("Your page has been saved.")}catch(err){console.error(err);$("#entryStatus").textContent="Could not save. Check Firestore rules and document size."}
});
$("#noteForm").addEventListener("submit",async e=>{e.preventDefault();const body=$("#noteBody").value.trim();if(!body||!user)return;$("#noteStatus").textContent="Saving…";try{await addDoc(collection(db,"notes"),{body,published:$("#publishNote").checked,createdAt:serverTimestamp()});$("#noteForm").reset();$("#noteStatus").textContent="Saved.";await refresh();toast("Note saved.")}catch(err){console.error(err);$("#noteStatus").textContent="Could not save. Check Firestore rules."}});
