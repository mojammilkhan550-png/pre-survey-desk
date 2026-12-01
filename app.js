const $=id=>document.getElementById(id);
let rows=[], idx=0, reviewed=new Set();
const aliases={name:['full name','participant name','name'],email:['email address','email id','e-mail','email','gmail'],phone:['phone number','mobile number','phone','mobile'],college:['college name','college'],city:['city'],state:['state'],gid:['gid','ambassador id']};
function norm(v){return String(v??'').trim().toLowerCase().replace(/\s+/g,' ')}
function mapRows(raw){
 if(!raw.length) return [];
 const headers=raw[0].map(norm);
 const hasHeader=headers.some(h=>Object.values(aliases).flat().some(a=>h===a||h.includes(a)));
 const data=hasHeader?raw.slice(1):raw;
 const cols={};
 if(hasHeader) for(const [key,terms] of Object.entries(aliases)){cols[key]=headers.findIndex(h=>terms.some(t=>h===t||h.includes(t)))}
 return data.map((r,i)=>{const o={};for(const key of Object.keys(aliases)){const c=hasHeader?cols[key]:({name:0,email:1,phone:2}[key]??-1);o[key]=c>=0?String(r[c]??'').trim():''}o.sourceRow=i+1;return o}).filter(r=>Object.values(r).some(Boolean));
}
$('fileInput').addEventListener('change',e=>{
 const f=e.target.files[0];if(!f)return;
 const reader=new FileReader();
 reader.onload=ev=>{try{let raw;if(f.name.toLowerCase().endsWith('.csv'))raw=parseCSV(new TextDecoder().decode(ev.target.result));else{const wb=XLSX.read(new Uint8Array(ev.target.result),{type:'array'});const sheet=wb.Sheets[wb.SheetNames.find(n=>!n.toLowerCase().includes('read me'))||wb.SheetNames[0]];raw=XLSX.utils.sheet_to_json(sheet,{header:1,defval:''})}rows=mapRows(raw);idx=0;reviewed.clear();$('importStatus').textContent=`Loaded ${rows.length} record(s) from ${f.name}. Review records individually.`;render()}catch(err){$('importStatus').textContent='Could not read this file. Try saving it as .xlsx or .csv.';console.error(err)}};
 reader.readAsArrayBuffer(f);
});
function parseCSV(s){const out=[];let row=[],cell='',q=false;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'&&q&&s[i+1]==='"'){cell+='"';i++}else if(c==='"')q=!q;else if(c===','&&!q){row.push(cell);cell=''}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&s[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))out.push(row);row=[];cell=''}else cell+=c}row.push(cell);if(row.some(x=>x.trim()))out.push(row);return out}
function render(){const total=rows.length;$('total').textContent=total;$('reviewed').textContent=reviewed.size;$('remaining').textContent=total-reviewed.size;$('position').textContent=total?`${idx+1} / ${total}`:'0 / 0';$('prevBtn').disabled=!total||idx===0;$('nextBtn').disabled=!total||idx>=total-1;$('markBtn').disabled=!total;$('copyBtn').disabled=!total;$('exportBtn').disabled=!total;
 const box=$('record');if(!total){box.className='record empty';box.textContent='Import a file to view participant records.';return}
 const r=rows[idx];box.className='record';box.innerHTML='';const fields=[['Full name',r.name],['Email',r.email],['Phone',r.phone],['College',r.college],['City',r.city],['State',r.state],['GID',r.gid]];
 fields.filter(x=>x[1]).forEach(([label,value])=>{const d=document.createElement('div');d.className='field';const l=document.createElement('label');l.textContent=label;const v=document.createElement('strong');v.textContent=value;d.append(l,v);box.append(d)});
 if(!fields.some(x=>x[1]))box.textContent='No recognized columns found. Check your file headers.';
 $('markBtn').textContent=reviewed.has(idx)?'Reviewed ✓':'Mark reviewed';
}
$('prevBtn').onclick=()=>{idx=Math.max(0,idx-1);render()};$('nextBtn').onclick=()=>{idx=Math.min(rows.length-1,idx+1);render()};
$('markBtn').onclick=()=>{if(reviewed.has(idx))reviewed.delete(idx);else reviewed.add(idx);render()};
$('copyBtn').onclick=async()=>{const r=rows[idx];const text=[['Name',r.name],['Email',r.email],['Phone',r.phone],['College',r.college],['City',r.city],['State',r.state],['GID',r.gid]].filter(x=>x[1]).map(x=>x.join(': ')).join('\n');try{await navigator.clipboard.writeText(text);$('importStatus').textContent='Current record copied. Verify it before using.'}catch{$('importStatus').textContent='Clipboard permission unavailable in this browser.'}};
$('exportBtn').onclick=()=>{const data=[['Record','Name','Email','Phone','College','City','State','GID','Reviewed'],...rows.map((r,i)=>[i+1,r.name,r.email,r.phone,r.college,r.city,r.state,r.gid,reviewed.has(i)?'Yes':'No'])];const csv=data.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='pre-survey-review-status.csv';a.click();URL.revokeObjectURL(a.href)};
$('clearBtn').onclick=()=>{if(confirm('Clear imported records and review status from this device?')){rows=[];idx=0;reviewed.clear();$('fileInput').value='';$('importStatus').textContent='Device data cleared.';render()}};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
render();