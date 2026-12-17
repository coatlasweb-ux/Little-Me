import {auth,googleProvider,db,OWNER_EMAIL} from "./firebase-config.js";
import {signInWithPopup,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {collection,addDoc,getDocs,doc,setDoc,deleteDoc,query,where,orderBy,limit,serverTimestamp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const $=s=>document.querySelector(s);
const welcome=$("#welcomeOverlay"), loginModal=$("#loginModal"), entryModal=$("#entryModal");
$("#year").textContent=new Date().getFullYear();
$("#enterDiary").addEventListener("click",()=>{welcome.classList.add("dismissed");sessionStorage.setItem("littleme-welcomed","1")});
if(sessionStorage.getItem("littleme-welcomed")==="1")welcome.classList.add("dismissed");
$("#menuToggle").addEventListener("click",()=>$(".main-nav").classList.toggle("open"));
document.querySelectorAll(".main-nav a").forEach(a=>a.addEventListener("click",()=>$(".main-nav").classList.remove("open")));
function toast(s){const t=$("#toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function openModal(m){m.classList.add("open");m.setAttribute("aria-hidden","false")}
function closeModal(m){m.classList.remove("open");m.setAttribute("aria-hidden","true")}
document.querySelectorAll("[data-close=login]").forEach(x=>x.addEventListener("click",()=>closeModal(loginModal)));
document.querySelectorAll("[data-close=entry]").forEach(x=>x.addEventListener("click",()=>closeModal(entryModal)));
$("#ownerLogin").addEventListener("click",()=>openModal(loginModal));

let allPosts=[],allNotes=[];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateLabel=v=>{const d=v?.toDate?v.toDate():v?new Date(v):new Date();return d.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})};
function showEntry(p){$("#readerMeta").textContent=`${(p.category||"DIARY").toUpperCase()}  ·  ${dateLabel(p.createdAt)}`;$("#readerTitle").textContent=p.title||"A little moment";$("#readerBody").textContent=p.body||"";const img=$("#readerImage");if(p.image){img.src=p.image;img.hidden=false}else img.hidden=true;openModal(entryModal)}
function renderPosts(filter="all"){
 const list=allPosts.filter(p=>filter==="all"||p.category===filter);
 $("#entryGrid").innerHTML=list.length?list.map(p=>`<article class="entry-card" data-id="${esc(p.id)}">${p.image?`<img class="entry-image" src="${p.image}" alt="">`:""}<div class="entry-card-content"><div class="entry-meta"><span>${esc(p.category||"diary")}</span><span>${esc(dateLabel(p.createdAt))}</span></div><h3>${esc(p.title)}</h3><p class="entry-excerpt">${esc((p.body||"").slice(0,125))}${(p.body||"").length>125?"…":""}</p><span class="read-more">READ THE ENTRY ↗</span></div></article>`).join(""):`<div class="empty-state"><span>✳</span><h3>No pages in this section yet.</h3><p>More little moments will appear here.</p></div>`;
 $("#entryGrid").querySelectorAll(".entry-card").forEach(el=>el.addEventListener("click",()=>showEntry(allPosts.find(p=>p.id===el.dataset.id))));
}
function renderNotes(){
 $("#notesGrid").innerHTML=allNotes.length?allNotes.map(n=>`<article class="note-card"><span class="note-date">${esc(dateLabel(n.createdAt))}</span><p>${esc(n.body)}</p></article>`).join(""):`<div class="empty-state"><span>✎</span><h3>Small thoughts, saved.</h3><p>My notes will find a home here.</p></div>`;
}
function renderMemories(){
 const entries=allPosts.filter(p=>p.category==="moments"&&p.image).slice(0,3);
 $("#memoryGrid").innerHTML=entries.length?entries.map(p=>`<article class="memory-tile"><img src="${p.image}" alt=""><div class="memory-caption">${esc(p.title)}</div></article>`).join(""):`<div class="memory-placeholder"><span>✧</span><p>Little memories will live here.</p></div>`;
}
async function loadPublic(){
 try{
  const [p,n]=await Promise.all([getDocs(query(collection(db,"posts"),where("published","==",true))),getDocs(query(collection(db,"notes"),where("published","==",true)))]);
  allPosts=p.docs.map(d=>({id:d.id,...d.data()})).filter(x=>x.published===true).sort((a,b)=>toMillis(b.createdAt)-toMillis(a.createdAt));
  allNotes=n.docs.map(d=>({id:d.id,...d.data()})).filter(x=>x.published===true).sort((a,b)=>toMillis(b.createdAt)-toMillis(a.createdAt));
  renderPosts();renderNotes();renderMemories();
 }catch(e){console.error(e);toast("Diary entries could not load. Check Firebase setup and rules.");}
}
function toMillis(t){return t?.toMillis?t.toMillis():new Date(t||0).getTime()}
document.querySelectorAll(".filter-chip").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".filter-chip").forEach(x=>x.classList.remove("active"));b.classList.add("active");renderPosts(b.dataset.filter)}));

async function recordVisit(){
 const key="littleme-last-visit";const last=Number(localStorage.getItem(key)||0);
 if(Date.now()-last<24*60*60*1000)return;
 try{
  await addDoc(collection(db,"visits"),{createdAt:serverTimestamp(),path:location.pathname+location.hash,source:document.referrer?new URL(document.referrer).hostname:"direct",screen:innerWidth<600?"mobile":innerWidth<1000?"tablet":"desktop"});
  localStorage.setItem(key,String(Date.now()));
 }catch(e){console.info("Visitor count unavailable until Firestore rules are installed.",e.message)}
}
$("#googleLogin").addEventListener("click",async()=>{
 const status=$("#loginStatus");status.textContent="Opening Google sign-in…";
 try{const result=await signInWithPopup(auth,googleProvider);if(result.user.email?.toLowerCase()!==OWNER_EMAIL.toLowerCase()){await signOut(auth);status.textContent="Access denied. This Google account is not the diary owner.";return;}status.textContent="Owner verified. Opening your dashboard…";location.href="admin.html";}
 catch(e){console.error(e);status.textContent=e.code==="auth/unauthorized-domain"?"This website domain is not authorized in Firebase Authentication.":e.message||"Sign-in could not be completed.";}
});
onAuthStateChanged(auth,user=>{if(user&&user.email?.toLowerCase()===OWNER_EMAIL.toLowerCase()&&location.pathname.endsWith("admin.html"))return;});
loadPublic();recordVisit();
