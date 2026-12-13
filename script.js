/* FoodShare Karnataka frontend: all shared records are stored by the Express API/PostgreSQL. */
const API = '/api';
const token = () => localStorage.getItem('foodshare_token') || '';
async function api(path, options={}) {
  const headers = {'Content-Type':'application/json', ...(options.headers||{})};
  if (token()) headers.Authorization = `Bearer ${token()}`;
  const response = await fetch(API + path, {...options, headers});
  const data = await response.json().catch(()=>({error:'Unexpected server response.'}));
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
function notify(message, type='success') {
  let toast=document.querySelector('.toast-notification'); if(toast)toast.remove();
  toast=document.createElement('div'); toast.className=`toast-notification ${type}`;
  const icon=type==='error'?'❌':type==='warning'?'⚠️':'✅';
  const strong=document.createElement('strong');strong.textContent=icon+' '+(type==='success'?'Success':type==='error'?'Please check':'Notice');
  const p=document.createElement('p');p.textContent=message;toast.append(strong,p);document.body.append(toast);
  setTimeout(()=>{toast.classList.add('hide');setTimeout(()=>toast.remove(),350)},4000);
}
const value=id=>document.getElementById(id)?.value?.trim()||'';

// Food donation submission
const donationForm=document.getElementById('donationForm');
if(donationForm) donationForm.addEventListener('submit',async e=>{
 e.preventDefault(); const prepared=value('prepared'),deadline=value('deadline');
 const payload={donor:value('donor'),providerType:value('providerType'),food:value('food'),foodCategory:value('foodCategory'),quantity:Number(value('quantity')),quantityUnit:value('quantityUnit'),contact:value('contact'),prepared,deadline,district:value('district'),address:value('address'),details:value('details'),safetyConfirmed:!!document.getElementById('foodSafety')?.checked};
 const button=donationForm.querySelector('[type=submit]'); if(button)button.disabled=true;
 try{await api('/donations',{method:'POST',body:JSON.stringify(payload)});notify('Your surplus food donation is now visible to visitors.');donationForm.reset();setTimeout(()=>location.href='available.html',900)}catch(err){notify(err.message,'error')}finally{if(button)button.disabled=false}
});

// Available food listing
const foodList=document.getElementById('foodList');
if(foodList){(async()=>{foodList.textContent='Loading available donations…';try{const {donations}=await api('/donations');foodList.innerHTML='';const count=document.getElementById('donationCount');if(count)count.textContent=`${donations.length} available donations`;if(!donations.length){foodList.textContent='No available food donations right now.';return;}for(const item of donations){const card=document.createElement('article');card.className='food-card';const h=document.createElement('h3');h.textContent='🍲 '+item.food;card.append(h);const rows=[['Provider',item.donor],['Provider type',item.provider_type],['Category',item.food_category],['Quantity',`${item.quantity} ${item.quantity_unit||''}`],['District',item.district],['Pickup address',item.address],['Contact',item.contact],['Prepared',new Date(item.prepared_at).toLocaleString()],['Collection deadline',new Date(item.deadline).toLocaleString()],['Details',item.details],['Status',item.status]];for(const [label,val] of rows){if(!val)continue;const p=document.createElement('p');p.textContent=`${label}: ${val}`;card.append(p)}foodList.append(card)}}catch(err){foodList.textContent=err.message+' Make sure the backend server is running.'}})()}

// NGO registration
const registerForm=document.getElementById('ngoRegisterForm');
if(registerForm)registerForm.addEventListener('submit',async e=>{e.preventDefault();const payload={name:value('ngoName'),registrationNumber:value('registrationNumber'),contactPerson:value('contactPerson'),email:value('ngoEmail'),password:value('ngoPassword'),phone:value('ngoPhone'),district:value('ngoDistrict'),address:value('ngoAddress'),serviceType:value('serviceType')};const btn=registerForm.querySelector('[type=submit]');if(btn)btn.disabled=true;try{const result=await api('/ngos/register',{method:'POST',body:JSON.stringify(payload)});notify(result.message);registerForm.reset();setTimeout(()=>location.href='ngo-login.html',1300)}catch(err){notify(err.message,'error')}finally{if(btn)btn.disabled=false}});

// NGO login: password is never saved in browser storage
const loginForm=document.getElementById('ngoLoginForm');
if(loginForm)loginForm.addEventListener('submit',async e=>{e.preventDefault();const btn=loginForm.querySelector('[type=submit]');if(btn)btn.disabled=true;try{const result=await api('/ngos/login',{method:'POST',body:JSON.stringify({email:value('loginEmail'),password:document.getElementById('loginPassword').value})});localStorage.setItem('foodshare_token',result.token);localStorage.setItem('foodshare_ngo',JSON.stringify(result.ngo));notify(`Welcome, ${result.ngo.name}`);setTimeout(()=>location.href='ngo-dashboard.html',800)}catch(err){notify(err.message,'error')}finally{if(btn)btn.disabled=false}});

// Public registered NGO profiles (verified organisations only)
const ngoList=document.getElementById('registeredNGOList');
if(ngoList)(async()=>{ngoList.textContent='Loading verified NGO profiles…';try{const {ngos}=await api('/ngos/public');ngoList.innerHTML='';if(!ngos.length){ngoList.textContent='No verified NGO profiles are published yet.';return;}ngos.forEach(ngo=>{const card=document.createElement('article');card.className='registered-ngo-card';const h=document.createElement('h3');h.textContent='🏢 '+ngo.name;const p=document.createElement('p');p.textContent=`📍 ${ngo.district} · 🤝 ${ngo.service_type}`;const status=document.createElement('p');status.textContent='✅ Verified organisation';card.append(h,p,status);ngoList.append(card)})}catch(err){ngoList.textContent=err.message}})();

// NGO dashboard details
const welcome=document.getElementById('ngoWelcome');
if(welcome)(async()=>{try{const {ngo}=await api('/ngos/me');welcome.textContent=`Welcome, ${ngo.name} · ${ngo.status}`;const detail=document.getElementById('ngoProfileDetails');if(detail){detail.innerHTML='';[['Organisation',ngo.name],['Registration number',ngo.registrationNumber],['Contact person',ngo.contactPerson],['Email',ngo.email],['Phone',ngo.phone],['District',ngo.district],['Address',ngo.address],['Service type',ngo.serviceType],['Verification status',ngo.status]].forEach(([k,v])=>{const p=document.createElement('p');p.textContent=`${k}: ${v}`;detail.append(p)})}}catch(err){localStorage.removeItem('foodshare_token');location.href='ngo-login.html?message='+encodeURIComponent(err.message)}})();
document.getElementById('logoutButton')?.addEventListener('click',()=>{localStorage.removeItem('foodshare_token');localStorage.removeItem('foodshare_ngo');location.href='ngo-login.html'});

// Contact form
const contactForm=document.getElementById('contactForm');
if(contactForm)contactForm.addEventListener('submit',async e=>{e.preventDefault();const inputs=contactForm.querySelectorAll('input,textarea');try{const result=await api('/contact',{method:'POST',body:JSON.stringify({name:inputs[0]?.value.trim(),email:inputs[1]?.value.trim(),message:inputs[2]?.value.trim()})});notify(result.message);contactForm.reset()}catch(err){notify(err.message,'error')}});
