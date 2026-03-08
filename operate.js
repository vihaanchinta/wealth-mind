let portfolio=[], currentUser=null, chatHistory=[];
let barChartInstance=null, pieChartInstance=null, gainChartInstance=null;
const GEMINI_KEY='Gemini-API-Key-Here'; // Replace with your Gemini API key
const FINNHUB_KEY=' Finnhub-API-Key-Here'; // Replace with your Finnhub API key
const REPORT_KEY='Report-Card-Key-Here'; // Report Card
const getUsers=()=>JSON.parse(localStorage.getItem('wm_users')||'{}');
const saveUsers=u=>localStorage.setItem('wm_users',JSON.stringify(u));
const pKey=u=>'wm_portfolio_'+u;
const loadUserPortfolio=u=>JSON.parse(localStorage.getItem(pKey(u))||'[]');
const savePortfolio=()=>{ if(currentUser) localStorage.setItem(pKey(currentUser),JSON.stringify(portfolio)); };

function switchTab(tab){
    document.querySelectorAll('.auth-tab').forEach((t,i)=>t.classList.toggle('active',(tab==='login'&&i===0)||(tab==='signup'&&i===1)));
    document.getElementById('form-login').classList.toggle('active',tab==='login');
    document.getElementById('form-signup').classList.toggle('active',tab==='signup');
    ['login-error','signup-error','signup-success'].forEach(id=>document.getElementById(id).style.display='none');
}
function doLogin(){
    const user=document.getElementById('login-user').value.trim();
    const pass=document.getElementById('login-pass').value;
    const err=document.getElementById('login-error');
    if(!user||!pass){err.textContent='Please enter username and password';err.style.display='block';return;}
    const users=getUsers();
    if(!users[user]||users[user]!==pass){err.textContent='Invalid username or password';err.style.display='block';return;}
    loginSuccess(user);
}
function doSignup(){
    const user=document.getElementById('signup-user').value.trim();
    const pass=document.getElementById('signup-pass').value;
    const confirm=document.getElementById('signup-confirm').value;
    const err=document.getElementById('signup-error');
    const suc=document.getElementById('signup-success');
    err.style.display='none'; suc.style.display='none';
    if(!user||!pass){err.textContent='Fill in all fields';err.style.display='block';return;}
    if(user.length<3){err.textContent='Username must be 3+ characters';err.style.display='block';return;}
    if(pass.length<4){err.textContent='Password must be 4+ characters';err.style.display='block';return;}
    if(pass!==confirm){err.textContent='Passwords do not match';err.style.display='block';return;}
    const users=getUsers();
    if(users[user]){err.textContent='Username already taken';err.style.display='block';return;}
    users[user]=pass; saveUsers(users);
    suc.style.display='block';
    setTimeout(()=>loginSuccess(user),1200);
}
function loginSuccess(user){
    currentUser=user; portfolio=loadUserPortfolio(user); chatHistory=[];
    document.getElementById('nav-username').textContent='👤 '+user;
    const s=document.getElementById('auth-screen');
    s.style.transition='opacity .35s'; s.style.opacity='0';
    setTimeout(()=>s.style.display='none',350);
    updateHome();
}
function doLogout(){
    currentUser=null; portfolio=[]; chatHistory=[];
    document.getElementById('login-user').value='';
    document.getElementById('login-pass').value='';
    document.getElementById('login-error').style.display='none';
    const s=document.getElementById('auth-screen');
    s.style.display='flex'; s.style.opacity='1';
    switchTab('login');
}
function showPage(page,el){
    document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(n=>n.classList.remove('active'));
    document.getElementById('page-'+page).classList.add('active');
    if(el) el.classList.add('active');
    if(page==='home') updateHome();
    if(page==='portfolio') updatePortfolioPage();
}
async function fetchLivePrice(ticker){
    try{
        const res=await fetch(`https://finnhub.io/api/v1/quote?symbol=${ticker}&token=${FINNHUB_KEY}`);
        const data=await res.json();
        if(data.c&&data.c>0) return data.c;
        return null;
    }catch(e){return null;}
}
async function autoFetchPrice(){
    const ticker=document.getElementById('ticker').value.trim().toUpperCase();
    if(!ticker){alert('Enter a ticker symbol first!');return;}
    const hint=document.getElementById('fetch-hint');
    hint.style.color='var(--muted)'; hint.textContent='⏳ Fetching live price…';
    const price=await fetchLivePrice(ticker);
    if(price){
        document.getElementById('currentPrice').value=price.toFixed(2);
        hint.style.color='var(--green)'; hint.textContent='✓ Live price: $'+price.toFixed(2);
    }else{
        hint.style.color='var(--red)'; hint.textContent='Could not fetch — enter manually';
    }
}
async function refreshAllPrices(btn){
    if(portfolio.length===0) return;
    const orig=btn.innerHTML; btn.innerHTML='⏳ Refreshing…'; btn.disabled=true;
    for(let s of portfolio){
        const p=await fetchLivePrice(s.ticker);
        if(p) s.currentPrice=parseFloat(p.toFixed(2));
    }
    savePortfolio(); btn.innerHTML=orig; btn.disabled=false;
    updatePortfolioPage(); updateHome();
}
function addStock(){
    const ticker=document.getElementById('ticker').value.toUpperCase().trim();
    const company=document.getElementById('companyName').value.trim();
    const buyPrice=parseFloat(document.getElementById('buyPrice').value);
    const currentPrice=parseFloat(document.getElementById('currentPrice').value);
    const quantity=parseFloat(document.getElementById('quantity').value);
    const sector=document.getElementById('sector').value;
    if(!ticker||!buyPrice||!currentPrice||!quantity){alert('Please fill in all fields!');return;}
    portfolio.push({ticker,company:company||ticker,buyPrice,currentPrice,quantity,sector});
    savePortfolio();
    ['ticker','companyName','buyPrice','currentPrice','quantity'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('fetch-hint').textContent='';
    const s=document.getElementById('add-success');
    s.style.display='block'; setTimeout(()=>s.style.display='none',2500);
    updateHome();
}
function deleteStock(i){
    portfolio.splice(i,1); savePortfolio();
    updatePortfolioPage(); updateHome();
}
function resetPortfolio(){
    if(confirm('Reset your entire portfolio? This cannot be undone.')){
        portfolio=[]; savePortfolio();
        updateHome(); updatePortfolioPage();
    }
}
function calcHealth(){
    if(portfolio.length===0) return{score:0,label:'No Data',grade:'Add stocks to get started'};
    let score=0;
    score+=Math.min(35,new Set(portfolio.map(s=>s.sector)).size*7);
    score+=Math.round((portfolio.filter(s=>s.currentPrice>=s.buyPrice).length/portfolio.length)*35);
    const tv=portfolio.reduce((a,s)=>a+s.currentPrice*s.quantity,0);
    const maxC=tv>0?Math.max(...portfolio.map(s=>(s.currentPrice*s.quantity)/tv)):1;
    score+=maxC<0.5?20:maxC<0.7?10:0;
    score+=Math.min(10,portfolio.length*2);
    score=Math.min(100,score);
    const label=score>=80?'Excellent':score>=60?'Good':score>=40?'Fair':'Needs Work';
    const grade=score>=80?'Well diversified & performing':score>=60?'Solid with room to grow':score>=40?'Consider diversifying more':'High risk — review your holdings';
    return{score,label,grade};
}
function generateAlerts(){
    const alerts=[];
    if(portfolio.length===0) return alerts;
    const tv=portfolio.reduce((a,s)=>a+s.currentPrice*s.quantity,0);
    portfolio.forEach(s=>{
        const val=s.currentPrice*s.quantity;
        const pct=((s.currentPrice-s.buyPrice)/s.buyPrice)*100;
        if(pct<=-10) alerts.push({type:'bad',icon:'📉',text:`${s.ticker} is down ${Math.abs(pct).toFixed(1)}% — consider reviewing this position`});
        if(tv>0&&val/tv>0.5) alerts.push({type:'warn',icon:'⚠️',text:`${s.ticker} makes up ${((val/tv)*100).toFixed(0)}% of your portfolio — heavily concentrated`});
        if(pct>=25) alerts.push({type:'good',icon:'🚀',text:`${s.ticker} is up ${pct.toFixed(1)}% — your strongest performer`});
    });
    if(portfolio.length>=3&&new Set(portfolio.map(s=>s.sector)).size<=1)
        alerts.push({type:'warn',icon:'🌐',text:'All holdings are in one sector — diversification strongly recommended'});
    return alerts.slice(0,4);
}
function updateHome(){
    let tv=0,ti=0;
    portfolio.forEach(s=>{tv+=s.currentPrice*s.quantity; ti+=s.buyPrice*s.quantity;});
    const gain=tv-ti;
    document.getElementById('home-value').textContent='$'+tv.toFixed(2);
    const gainEl=document.getElementById('home-gain');
    gainEl.textContent=(gain>=0?'+$':'-$')+Math.abs(gain).toFixed(2);
    gainEl.className='health-item-val '+(gain>=0?'positive':'negative');
    document.getElementById('home-stocks').textContent=portfolio.length;
    document.getElementById('home-sectors').textContent=new Set(portfolio.map(s=>s.sector)).size;
    const h=calcHealth();
    const circ=document.getElementById('health-circle');
    circ.style.strokeDashoffset=150.8-(150.8*(h.score/100));
    circ.style.stroke=h.score>=70?'var(--green)':h.score>=40?'#f59e0b':'var(--red)';
    document.getElementById('health-num').textContent=h.score||'—';
    document.getElementById('health-label').textContent=h.label;
    document.getElementById('health-grade').textContent=h.grade;
    document.getElementById('alert-list').innerHTML=generateAlerts().map(a=>`<div class="alert-item ${a.type}"><span>${a.icon}</span><span>${a.text}</span></div>`).join('');
    updatePieChart(); updateGainChart();
    const el=document.getElementById('home-holdings');
    if(portfolio.length===0){el.innerHTML='<div class="empty"><div class="empty-icon">📈</div>Add stocks to see your holdings</div>';return;}
    let html='<table><thead><tr><th>Ticker</th><th>Company</th><th>Value</th><th>Gain/Loss</th><th>Return %</th><th>Sector</th></tr></thead><tbody>';
    portfolio.forEach(s=>{
        const v=s.currentPrice*s.quantity,g=v-(s.buyPrice*s.quantity),p=((g/(s.buyPrice*s.quantity))*100).toFixed(2);
        html+=`<tr><td><span class="ticker-tag">${s.ticker}</span></td><td>${s.company}</td><td>$${v.toFixed(2)}</td><td class="${g>=0?'positive':'negative'}">${g>=0?'+':'-'}$${Math.abs(g).toFixed(2)}</td><td class="${g>=0?'positive':'negative'}">${g>=0?'+':''}${p}%</td><td style="color:var(--muted);font-size:12px;">${s.sector}</td></tr>`;
    });
    el.innerHTML=html+'</tbody></table>';
}
function updatePieChart(){
    const ctx=document.getElementById('pieChart').getContext('2d');
    if(pieChartInstance) pieChartInstance.destroy();
    if(portfolio.length===0) return;
    const colors=['#1a7a4a','#34d399','#059669','#6ee7b7','#a7f3d0','#d1fae5','#065f46','#10b981'];
    pieChartInstance=new Chart(ctx,{type:'doughnut',data:{labels:portfolio.map(s=>s.ticker),datasets:[{data:portfolio.map(s=>(s.currentPrice*s.quantity).toFixed(2)),backgroundColor:colors.slice(0,portfolio.length),borderWidth:3,borderColor:'#f7f7f5'}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'right',labels:{color:'#333',font:{size:12,family:'DM Sans'},padding:14}}},cutout:'62%'}});
}
function updateGainChart(){
    const ctx=document.getElementById('gainChart').getContext('2d');
    if(gainChartInstance) gainChartInstance.destroy();
    if(portfolio.length===0) return;
    gainChartInstance=new Chart(ctx,{type:'bar',data:{labels:portfolio.map(s=>s.ticker),datasets:[{label:'Gain/Loss ($)',data:portfolio.map(s=>((s.currentPrice-s.buyPrice)*s.quantity).toFixed(2)),backgroundColor:portfolio.map(s=>s.currentPrice>=s.buyPrice?'#1a7a4a':'#dc2626'),borderRadius:5,borderSkipped:false}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{grid:{color:'#f0f0ec'},ticks:{color:'#999'}},x:{grid:{display:false},ticks:{color:'#333',font:{weight:'600'}}}}}});
}
function updatePortfolioPage(){
    const ctx=document.getElementById('barChart').getContext('2d');
    if(barChartInstance) barChartInstance.destroy();
    if(portfolio.length>0){
        barChartInstance=new Chart(ctx,{type:'bar',data:{labels:portfolio.map(s=>s.ticker),datasets:[{label:'Gain/Loss ($)',data:portfolio.map(s=>((s.currentPrice-s.buyPrice)*s.quantity).toFixed(2)),backgroundColor:portfolio.map(s=>s.currentPrice>=s.buyPrice?'#1a7a4a':'#dc2626'),borderRadius:5,borderSkipped:false}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{grid:{color:'#f0f0ec'},ticks:{color:'#999'}},x:{grid:{display:false},ticks:{color:'#333',font:{weight:'600'}}}}}});
    }
    const el=document.getElementById('portfolio-table');
    if(portfolio.length===0){el.innerHTML='<div class="empty"><div class="empty-icon">📊</div>No stocks yet</div>';return;}
    const tv=portfolio.reduce((a,s)=>a+s.currentPrice*s.quantity,0);
    document.getElementById('portfolio-total').textContent='Total: $'+tv.toFixed(2);
    let html='<table><thead><tr><th>Ticker</th><th>Company</th><th>Qty</th><th>Buy Price</th><th>Current</th><th>Value</th><th>Return</th><th>Sector</th><th></th></tr></thead><tbody>';
    portfolio.forEach((s,i)=>{
        const v=s.currentPrice*s.quantity,g=v-(s.buyPrice*s.quantity),p=((g/(s.buyPrice*s.quantity))*100).toFixed(2);
html+=`<tr><td><span class="ticker-tag" style="cursor:pointer;" onclick="showNews('${s.ticker}')">${s.ticker}</span></td><td>${s.company}</td><td>${s.quantity}</td><td>$${s.buyPrice}</td><td>$${s.currentPrice}</td><td>$${v.toFixed(2)}</td><td class="${g>=0?'positive':'negative'}">${g>=0?'+':''}${p}%</td><td style="color:var(--muted);font-size:11px;">${s.sector}</td><td><button class="delete-btn" onclick="deleteStock(${i})">Remove</button></td></tr>`;    });
    el.innerHTML=html+'</tbody></table>';
}
function compareStocks(){
    const t1=document.getElementById('compare1').value.toUpperCase().trim();
    const t2=document.getElementById('compare2').value.toUpperCase().trim();
    const s1=portfolio.find(s=>s.ticker===t1);
    const s2=portfolio.find(s=>s.ticker===t2);
    if(!s1||!s2){alert('Make sure both tickers are in your portfolio!');return;}
    const calc=s=>{const v=s.currentPrice*s.quantity,i=s.buyPrice*s.quantity,g=v-i;return{v,g,p:((g/i)*100).toFixed(2)};};
    const r1=calc(s1),r2=calc(s2);
    const card=(s,r)=>`<div class="compare-row"><span>Sector</span><span>${s.sector}</span></div><div class="compare-row"><span>Buy Price</span><span>$${s.buyPrice}</span></div><div class="compare-row"><span>Current</span><span>$${s.currentPrice}</span></div><div class="compare-row"><span>Shares</span><span>${s.quantity}</span></div><div class="compare-row"><span>Total Value</span><span>$${r.v.toFixed(2)}</span></div><div class="compare-row"><span>Return</span><span class="${r.g>=0?'positive':'negative'}">${r.g>=0?'+':''}${r.p}%</span></div>`;
    document.getElementById('compare-title-1').textContent=s1.ticker;
    document.getElementById('compare-title-2').textContent=s2.ticker;
    document.getElementById('compare-card-1').innerHTML=card(s1,r1);
    document.getElementById('compare-card-2').innerHTML=card(s2,r2);
    const w=parseFloat(r1.p)>parseFloat(r2.p)?{s:s1,r:r1,o:s2,or:r2}:{s:s2,r:r2,o:s1,or:r1};
    document.getElementById('compare-verdict').innerHTML=`<strong>${w.s.ticker}</strong> is the stronger performer at <strong>${w.r.p}%</strong> return vs ${w.o.ticker} at ${w.or.p}%. Consider your long-term goals before making any changes.`;
    document.getElementById('compare-result').style.display='block';
}
function getPortfolioContext(){
    if(portfolio.length===0) return 'The user has no stocks yet.';
    const tv=portfolio.reduce((a,s)=>a+s.currentPrice*s.quantity,0);
    const ti=portfolio.reduce((a,s)=>a+s.buyPrice*s.quantity,0);
    const tg=tv-ti;
    const h=calcHealth();
    let ctx=`Health Score: ${h.score}/100 (${h.label})\nTotal Value: $${tv.toFixed(2)} | Invested: $${ti.toFixed(2)} | Return: ${tg>=0?'+':''}$${tg.toFixed(2)} (${((tg/ti)*100).toFixed(2)}%)\n\nHoldings:\n`;
    portfolio.forEach(s=>{
        const v=s.currentPrice*s.quantity,g=v-(s.buyPrice*s.quantity),p=((g/(s.buyPrice*s.quantity))*100).toFixed(2);
        ctx+=`- ${s.ticker} (${s.company}): ${s.quantity} shares @ $${s.buyPrice} buy, $${s.currentPrice} now = $${v.toFixed(2)}, ${p}% return, ${s.sector}\n`;
    });
    return ctx;
}
function nowTime(){return new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});}
function appendMsg(role,text){
    const msgs=document.getElementById('ai-messages');
    const typing=document.getElementById('typing-indicator');
    const div=document.createElement('div');
    div.className='msg msg-'+role;
    div.innerHTML=`<div class="msg-bubble">${text.replace(/\n/g,'<br/>')}</div><div class="msg-time">${nowTime()}</div>`;
    msgs.insertBefore(div,typing);
    msgs.scrollTop=msgs.scrollHeight;
}
function setTyping(on){
    document.getElementById('typing-indicator').style.display=on?'flex':'none';
    document.getElementById('ai-send-btn').disabled=on;
    document.getElementById('ai-messages').scrollTop=9999;
}
async function sendMessage(){
    const input=document.getElementById('ai-input');
    const text=input.value.trim();
    if(!text) return;
    input.value='';
    await chat(text);
}
async function sendQuick(text){ await chat(text); }
function csvDragOver(e){e.preventDefault();document.getElementById('csv-drop-zone').classList.add('drag-over');}
function csvDragLeave(e){document.getElementById('csv-drop-zone').classList.remove('drag-over');}
function csvDrop(e){e.preventDefault();csvDragLeave(e);const f=e.dataTransfer.files[0];if(f)parseCSVFile(f);}
function csvFileSelected(e){const f=e.target.files[0];if(f)parseCSVFile(f);e.target.value='';}

async function parseCSVFile(file){
  const result=document.getElementById('csv-result');
  const error=document.getElementById('csv-error');
  result.style.display='none'; error.style.display='none';
  const text=await file.text();
  const lines=text.trim().split('\n').filter(l=>l.trim());
  if(lines.length<2){error.textContent='CSV must have a header row and at least one data row.';error.style.display='block';return;}
  const headers=lines[0].split(',').map(h=>h.trim().toLowerCase().replace(/['"]/g,''));
  const tickerCol=headers.findIndex(h=>['ticker','symbol','stock'].includes(h));
  const qtyCol=headers.findIndex(h=>['qty','quantity','shares','amount'].includes(h));
  const buyCol=headers.findIndex(h=>['buy_price','buyprice','cost','avg_cost','average_cost','cost_basis'].includes(h));
  const nameCol=headers.findIndex(h=>['company','name','description'].includes(h));
  const sectorCol=headers.findIndex(h=>['sector','industry'].includes(h));
  if(tickerCol===-1||qtyCol===-1){error.textContent='Could not find ticker/symbol and qty/shares columns. Check your CSV format.';error.style.display='block';return;}
  const rows=lines.slice(1).map(l=>l.split(',').map(v=>v.trim().replace(/['"]/g,'')));
  let added=0,skipped=0,fetching=[];
  for(const row of rows){
    const ticker=(row[tickerCol]||'').toUpperCase().trim();
    const qty=parseFloat(row[qtyCol]);
    if(!ticker||isNaN(qty)||qty<=0){skipped++;continue;}
    const buyPrice=buyCol>=0?parseFloat(row[buyCol]):NaN;
    const company=nameCol>=0?row[nameCol]:ticker;
    const sector=sectorCol>=0?row[sectorCol]:'Other';
    fetching.push({ticker,qty,buyPrice,company,sector});
  }
  if(fetching.length===0){error.textContent='No valid rows found in CSV.';error.style.display='block';return;}
  result.textContent=`⏳ Importing ${fetching.length} stocks and fetching missing prices…`;
  result.style.display='block';
  let importedCount=0;
  for(const s of fetching){
    let currentPrice=NaN;
    const livePrice=await fetchLivePrice(s.ticker);
    currentPrice=livePrice||NaN;
    if(isNaN(s.buyPrice)) s.buyPrice=currentPrice||0;
    if(isNaN(currentPrice)) currentPrice=s.buyPrice||0;
    if(!currentPrice){skipped++;continue;}
    const existing=portfolio.find(p=>p.ticker===s.ticker);
if(existing){
    const totalQty=existing.quantity+s.qty;
    existing.buyPrice=parseFloat(((existing.buyPrice*existing.quantity)+(s.buyPrice*s.qty))/totalQty).toFixed(2)*1;
    existing.quantity=totalQty;
    existing.currentPrice=parseFloat(currentPrice.toFixed(2));
} else {
    portfolio.push({ticker:s.ticker,company:s.company||s.ticker,buyPrice:parseFloat(s.buyPrice.toFixed(2)),currentPrice:parseFloat(currentPrice.toFixed(2)),quantity:s.qty,sector:s.sector||'Other'});
}
importedCount++;
  }
  savePortfolio(); updateHome();
  result.textContent=`✓ Imported ${importedCount} stocks successfully${skipped>0?' ('+skipped+' rows skipped)':''}.`;
  result.style.display='block';
}

function downloadCSVTemplate(){
  const csv='ticker,qty,buy_price,company,sector\nAAPL,10,150.00,Apple Inc,Technology\nMSFT,5,280.00,Microsoft Corp,Technology\nJPM,8,140.00,JPMorgan Chase,Finance';
  const a=document.createElement('a');
  a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv);
  a.download='wealthmind_template.csv';
  a.click();
}
async function chat(userMsg){
    if(portfolio.length===0){
        appendMsg('user',userMsg);
        appendMsg('ai',"You don't have any stocks yet! Go to <strong>Add Stock</strong> to add your first holding, then I can give you real analysis and advice.");
        return;
    }
    appendMsg('user',userMsg);
    setTyping(true);
    const system=`You are WealthMind AI, a smart and friendly portfolio coach. You have full access to the user's portfolio. Be concise, direct, and reference their actual tickers and numbers. Never give generic advice — make it specific to their holdings. Keep responses under 180 words unless a full analysis is requested.

User's Portfolio Data:
${getPortfolioContext()}`;
    chatHistory.push({role:'user',content:userMsg});
    try{
        const res=await fetch('https://api.groq.com/openai/v1/chat/completions',{
    method:'POST',
    headers:{'Content-Type':'application/json','Authorization':'Bearer '+GEMINI_KEY},
body: JSON.stringify({
  model: 'openai/gpt-oss-120b',
  max_tokens: 1000,
  messages: [
    { role: 'system', content: system },
    { role: 'user', content: userMsg }
  ]
})});
const data=await res.json();
const reply=data.choices[0].message.content;
        chatHistory.push({role:'assistant',content:reply});
        setTyping(false);
        appendMsg('ai',reply);
    }catch(e){
        setTyping(false);
        appendMsg('ai','Something went wrong. Check your API key in the code.');
    }
}
async function showNews(ticker){
    document.getElementById('news-title').textContent=ticker+' · Latest News';
    document.getElementById('news-list').innerHTML='<div class="news-loading">⏳ Loading headlines…</div>';
    document.getElementById('news-modal').classList.add('open');
    const today=new Date().toISOString().split('T')[0];
    const from=new Date(Date.now()-7*86400000).toISOString().split('T')[0];
    try{
        const res=await fetch(`https://finnhub.io/api/v1/company-news?symbol=${ticker}&from=${from}&to=${today}&token=${FINNHUB_KEY}`);
        const items=await res.json();
        if(!items.length){document.getElementById('news-list').innerHTML='<div class="news-loading">No recent news found.</div>';return;}
        document.getElementById('news-list').innerHTML=items.slice(0,6).map(n=>`
            <div class="news-item">
                <a href="${n.url}" target="_blank">${n.headline}</a>
                <div class="news-meta"><span class="news-source">${n.source}</span> · ${new Date(n.datetime*1000).toLocaleDateString()}</div>
            </div>`).join('');
    }catch(e){document.getElementById('news-list').innerHTML='<div class="news-loading">Could not load news.</div>';}
}
function toggleReportCard(){
    const panel=document.getElementById('report-card-panel');
    const btn=document.getElementById('report-toggle-btn');
    const isOpen=panel.style.display!=='none';
    panel.style.display=isOpen?'none':'block';
    btn.textContent=isOpen?'📋 Detailed Report Card ▼':'📋 Detailed Report Card ▲';
}

async function generateReportCard(){
    if(portfolio.length===0){alert('Add some stocks first!');return;}
    const btn=document.getElementById('report-gen-btn');
    const out=document.getElementById('report-output');
    btn.disabled=true; btn.textContent='⏳ Grading your portfolio…';

    const system=`You are a strict but fair portfolio grader. Given a user's portfolio, return ONLY a valid JSON object — no markdown, no explanation, just raw JSON.

Grade each category with a letter grade from this scale ONLY: A+, A, A-, B+, B, B-, C+, C, C-, D+, D, D-, F+, F, F-

Return this exact structure:
{
  "overall": {"grade": "B+", "comment": "2 sentence overall summary"},
  "diversification": {"grade": "A-", "comment": "1-2 sentences specific to their holdings"},
  "performance": {"grade": "B", "comment": "1-2 sentences specific to their returns"},
  "risk": {"grade": "C+", "comment": "1-2 sentences about concentration and risk"},
  "momentum": {"grade": "B-", "comment": "1-2 sentences about recent price trends"}
}

Portfolio data:
${getPortfolioContext()}`;

    try{
        const res=await fetch('https://api.groq.com/openai/v1/chat/completions',{
            method:'POST',
            headers:{'Content-Type':'application/json','Authorization':'Bearer '+REPORT_KEY},
            body:JSON.stringify({model:'openai/gpt-oss-120b',max_tokens:1000,messages:[{role:'user',content:system}]})
        });
        const data=await res.json();
        let raw=data.choices[0].message.content.trim();
        raw=raw.replace(/```json|```/g,'').trim();
        const r=JSON.parse(raw);
        function gradeColor(g){const l=g[0].toUpperCase();return l==='A'?'#1a7a4a':l==='B'?'#34d399':l==='C'?'#f59e0b':l==='D'?'#f97316':'#dc2626';}
        out.innerHTML=`
        <div style="display:flex;align-items:center;gap:20px;background:linear-gradient(135deg,#0f5c35,#1a7a4a);border-radius:12px;padding:20px 24px;margin-bottom:16px;color:white;">
            <div style="font-family:'DM Serif Display',serif;font-size:64px;line-height:1;color:#4ade80;">${r.overall.grade}</div>
            <div><div style="font-family:'DM Serif Display',serif;font-size:18px;margin-bottom:4px;">Overall Grade</div><div style="font-size:13px;color:rgba(255,255,255,0.75);line-height:1.6;">${r.overall.comment}</div></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;">
            ${['diversification','performance','risk','momentum'].map(cat=>`
            <div style="background:#fafaf8;border:1px solid var(--border);border-radius:10px;padding:16px;">
                <div style="font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--muted);margin-bottom:6px;">${cat}</div>
                <div style="font-family:'DM Serif Display',serif;font-size:36px;color:${gradeColor(r[cat].grade)};">${r[cat].grade}</div>
                <div style="font-size:12px;color:#555;margin-top:6px;line-height:1.5;">${r[cat].comment}</div>
            </div>`).join('')}
        </div>`;
    }catch(e){
        out.innerHTML='<div style="color:var(--red);font-size:13px;">Something went wrong. Check your Groq API key.</div>';
    }
    btn.disabled=false; btn.textContent='🔄 Regenerate Report Card';
}
function closeNews(){document.getElementById('news-modal').classList.remove('open');}