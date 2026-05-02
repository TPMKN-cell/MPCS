import { useState, useEffect, useCallback, useMemo } from "react";
import {
  LayoutDashboard, Home, ArrowUpCircle, Wallet, History,
  LogOut, AlertTriangle, CheckCircle, Undo2,
  TrendingUp, TrendingDown, Banknote,
  Settings, Wifi, X, Shield
} from "lucide-react";
import { initializeApp } from "firebase/app";
import {
  getFirestore, collection, doc, onSnapshot,
  addDoc, updateDoc, setDoc, deleteDoc, getDocs, writeBatch
} from "firebase/firestore";

// ─────────────────────────────────────────────
// FIREBASE CONFIG
// ─────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyAg494o6OH7Ql2BAPnwY_JVnXUyj76cFWY",
  authDomain: "starlinkmanager-9a8a6.firebaseapp.com",
  projectId: "starlinkmanager-9a8a6",
  storageBucket: "starlinkmanager-9a8a6.firebasestorage.app",
  messagingSenderId: "1000875983963",
  appId: "1:1000875983963:web:f93e5de460147aea55ab7e"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ─────────────────────────────────────────────
// INITIAL DATA
// ─────────────────────────────────────────────
const INITIAL_HOUSES = [
  { id: "s1h1", name: "ပိုးထည်ဆိုင်", site: 1, amount: 200000, dueDay: 1, collected: false, lastCollected: null, lastTxId: null },
  { id: "s1h2", name: "ATK home", site: 1, amount: 100000, dueDay: 15, collected: false, lastCollected: null, lastTxId: null },
  { id: "s1h3", name: "မာမူတို့ အိမ်", site: 1, amount: 150000, dueDay: 1, collected: false, lastCollected: null, lastTxId: null },
  { id: "s1h4", name: "My အိမ်ရှေ့", site: 1, amount: 80000, dueDay: 1, collected: false, lastCollected: null, lastTxId: null },
  { id: "s1h5", name: "ခေါက်ဆွဲဆိုင်", site: 1, amount: 150000, dueDay: 5, collected: false, lastCollected: null, lastTxId: null },
  { id: "s2h1", name: "Steel ဆိုင်", site: 2, amount: 200000, dueDay: 4, collected: false, lastCollected: null, lastTxId: null },
  { id: "s2h2", name: "နန်းထိုက်အလှပြင်ဆိုင်", site: 2, amount: 250000, dueDay: 4, collected: false, lastCollected: null, lastTxId: null },
  { id: "s2h3", name: "ဓာတ်ဆီအိမ်", site: 2, amount: 150000, dueDay: 6, collected: false, lastCollected: null, lastTxId: null },
  { id: "s2h4", name: "အိမ်အသစ်", site: 2, amount: 150000, dueDay: 19, collected: false, lastCollected: null, lastTxId: null },
  { id: "s2h5", name: "ဆရာဝန်အိမ်", site: 2, amount: 200000, dueDay: 8, collected: false, lastCollected: null, lastTxId: null },
];

const INITIAL_QUEUE = [
  { id: "q1", name: "Shane", originalAmount: 807220, remainingAmount: 807220, order: 1 },
  { id: "q2", name: "Zay", originalAmount: 1500000, remainingAmount: 1500000, order: 2 },
  { id: "q3", name: "Shane", originalAmount: 620000, remainingAmount: 620000, order: 3 },
  { id: "q4", name: "Zay", originalAmount: 500000, remainingAmount: 500000, order: 4 },
  { id: "q5", name: "Yaw", originalAmount: 300000, remainingAmount: 300000, order: 5 },
];

const APP_PASSWORD = "SL2026";

// ─────────────────────────────────────────────
// SEED FIRESTORE if empty
// ─────────────────────────────────────────────
async function seedIfEmpty() {
  try {
    const housesSnap = await getDocs(collection(db, "houses"));
    if (housesSnap.empty) {
      const batch = writeBatch(db);
      INITIAL_HOUSES.forEach(h => batch.set(doc(db, "houses", h.id), h));
      INITIAL_QUEUE.forEach(q => batch.set(doc(db, "withdrawQueue", q.id), q));
      batch.set(doc(db, "settings", "global"), { globalAppName: "Starlink Manager" });
      await batch.commit();
    }
  } catch (e) { console.error("Seed error:", e); }
}

// ─────────────────────────────────────────────
// HOOK: useStarlinkData
// ─────────────────────────────────────────────
function useStarlinkData() {
  const [houses, setHouses] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [withdrawQueue, setWithdrawQueue] = useState([]);
  const [appName, setAppNameState] = useState("Starlink Manager");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    seedIfEmpty();
    const u1 = onSnapshot(collection(db, "houses"), snap => {
      setHouses(snap.docs.map(d => ({ ...d.data(), id: d.id })));
    });
    const u2 = onSnapshot(collection(db, "transactions"), snap => {
      setTransactions(snap.docs.map(d => ({ ...d.data(), id: d.id })));
      setLoading(false);
    });
    const u3 = onSnapshot(collection(db, "withdrawQueue"), snap => {
      setWithdrawQueue(snap.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => a.order - b.order));
    });
    const u4 = onSnapshot(doc(db, "settings", "global"), snap => {
      if (snap.exists()) setAppNameState(snap.data().globalAppName || "Starlink Manager");
    });
    return () => { u1(); u2(); u3(); u4(); };
  }, []);

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const monthlyTransactions = useMemo(() =>
    transactions.filter(t => {
      const d = new Date(t.timestamp);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }), [transactions, currentMonth, currentYear]);

  const totalCollected = useMemo(() =>
    monthlyTransactions.filter(t => t.type === "collection").reduce((s, t) => s + t.amount, 0),
    [monthlyTransactions]);

  const totalTopups = useMemo(() =>
    transactions.filter(t => t.type === "topup").reduce((s, t) => s + t.amount, 0),
    [transactions]);

  const totalWithdrawn = useMemo(() =>
    transactions.filter(t => t.type === "withdraw").reduce((s, t) => s + t.amount, 0),
    [transactions]);

  const availableBalance = totalCollected - totalTopups - totalWithdrawn;

  const firstQueueItem = useMemo(() =>
    withdrawQueue.filter(q => q.remainingAmount > 0)[0] || null,
    [withdrawQueue]);

  // Collect: saves txId back onto the house document so undo always works
  const collectHouse = useCallback(async (houseId) => {
    const house = houses.find(h => h.id === houseId);
    if (!house || house.collected) return null;
    const timestamp = new Date().toISOString();
    const txRef = await addDoc(collection(db, "transactions"), {
      type: "collection", amount: house.amount,
      site: house.site, houseName: house.name, timestamp
    });
    // Store lastTxId on the house so we can always undo later
    await updateDoc(doc(db, "houses", houseId), {
      collected: true,
      lastCollected: timestamp,
      lastTxId: txRef.id
    });
    return { houseId, txId: txRef.id };
  }, [houses]);

  // Undo: deletes the transaction AND resets the house — balance auto-updates
  const revertCollect = useCallback(async (houseId, txId) => {
    const batch = writeBatch(db);
    batch.update(doc(db, "houses", houseId), {
      collected: false,
      lastCollected: null,
      lastTxId: null
    });
    batch.delete(doc(db, "transactions", txId));
    await batch.commit();
  }, []);

  const addTopup = useCallback(async (site, amount) => {
    if (!amount || amount <= 0) return;
    await addDoc(collection(db, "transactions"), {
      type: "topup", amount, site, timestamp: new Date().toISOString()
    });
  }, []);

  const doWithdraw = useCallback(async (amount) => {
    if (!amount || amount <= 0 || amount > availableBalance) return false;
    let remaining = amount;
    const batch = writeBatch(db);
    const txs = [];
    for (const item of withdrawQueue) {
      if (remaining <= 0) break;
      if (item.remainingAmount <= 0) continue;
      const deduct = Math.min(item.remainingAmount, remaining);
      batch.update(doc(db, "withdrawQueue", item.id), { remainingAmount: item.remainingAmount - deduct });
      remaining -= deduct;
      txs.push({ name: item.name, deduct });
    }
    await batch.commit();
    await addDoc(collection(db, "transactions"), {
      type: "withdraw", amount, details: txs, timestamp: new Date().toISOString()
    });
    return true;
  }, [withdrawQueue, availableBalance]);

  const setAppName = useCallback(async (name) => {
    await setDoc(doc(db, "settings", "global"), { globalAppName: name });
  }, []);

  return {
    houses, transactions, withdrawQueue, appName, loading,
    totalCollected, totalTopups, totalWithdrawn, availableBalance,
    firstQueueItem, monthlyTransactions,
    collectHouse, revertCollect, addTopup, doWithdraw, setAppName
  };
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
const fmt = (n) => new Intl.NumberFormat("en-US").format(Math.round(n));
const fmtK = (n) => n >= 1000000 ? `${(n/1000000).toFixed(2)}M` : n >= 1000 ? `${(n/1000).toFixed(0)}K` : String(n);

// ─────────────────────────────────────────────
// LOGIN
// ─────────────────────────────────────────────
function LoginPage({ onLogin }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState(false);
  const [shake, setShake] = useState(false);
  const handle = () => {
    if (pw === APP_PASSWORD) { onLogin(); }
    else { setErr(true); setShake(true); setTimeout(() => setShake(false), 500); }
  };
  return (
    <div style={{ minHeight:"100vh", background:"#020617", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'IBM Plex Mono', monospace" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600&family=Space+Grotesk:wght@400;500;600;700&display=swap');
        @keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
        @keyframes pulse-ring{0%{box-shadow:0 0 0 0 rgba(14,165,233,0.4)}70%{box-shadow:0 0 0 20px rgba(14,165,233,0)}100%{box-shadow:0 0 0 0 rgba(14,165,233,0)}}
        *{box-sizing:border-box;}
      `}</style>
      <div style={{ width:380, padding:48, background:"linear-gradient(135deg,#0f172a,#1e293b)", border:"1px solid #1e3a5f", borderRadius:24, boxShadow:"0 0 80px rgba(14,165,233,0.08)", animation:shake?"shake 0.4s ease":"none" }}>
        <div style={{ textAlign:"center", marginBottom:40 }}>
          <div style={{ width:64, height:64, borderRadius:"50%", background:"linear-gradient(135deg,#0ea5e9,#0284c7)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 20px", animation:"pulse-ring 2s infinite" }}>
            <Wifi size={28} color="white" />
          </div>
          <div style={{ fontSize:22, fontWeight:600, color:"#e2e8f0", fontFamily:"'Space Grotesk',sans-serif" }}>Starlink Manager</div>
          <div style={{ fontSize:12, color:"#475569", marginTop:6, letterSpacing:"0.1em" }}>SECURE ACCESS PORTAL</div>
        </div>
        <div style={{ marginBottom:16 }}>
          <div style={{ fontSize:11, color:"#64748b", marginBottom:8, letterSpacing:"0.08em" }}>PASSWORD</div>
          <div style={{ position:"relative" }}>
            <Shield size={14} style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)", color:"#475569" }} />
            <input type="password" value={pw} onChange={e=>{setPw(e.target.value);setErr(false);}} onKeyDown={e=>e.key==="Enter"&&handle()} placeholder="Enter access code"
              style={{ width:"100%", background:"#0f172a", border:`1px solid ${err?"#ef4444":"#1e3a5f"}`, borderRadius:10, padding:"12px 14px 12px 38px", color:"#e2e8f0", fontSize:14, outline:"none", fontFamily:"'IBM Plex Mono',monospace" }} />
          </div>
          {err && <div style={{ color:"#ef4444", fontSize:12, marginTop:6 }}>Invalid access code</div>}
        </div>
        <button onClick={handle} style={{ width:"100%", background:"#0ea5e9", border:"none", borderRadius:10, padding:"13px", color:"white", fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"'Space Grotesk',sans-serif" }}>
          ACCESS SYSTEM
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color, sub }) {
  return (
    <div style={{ background:"linear-gradient(135deg,#0f172a,#1e293b)", border:"1px solid #1e3a5f", borderRadius:16, padding:"20px 24px", flex:1, minWidth:0 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
        <div>
          <div style={{ fontSize:11, color:"#475569", letterSpacing:"0.1em", marginBottom:8 }}>{label}</div>
          <div style={{ fontSize:26, fontWeight:700, color, fontFamily:"'IBM Plex Mono',monospace" }}>{value}</div>
          {sub && <div style={{ fontSize:11, color:"#64748b", marginTop:4 }}>{sub}</div>}
        </div>
        <div style={{ width:40, height:40, borderRadius:10, background:`${color}18`, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <Icon size={18} color={color} />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────
function DashboardPage({ data }) {
  const { totalCollected, totalTopups, availableBalance, firstQueueItem, houses, transactions } = data;
  const now = new Date();
  const pendingHouses = houses.filter(h => !h.collected && now > new Date(now.getFullYear(), now.getMonth(), h.dueDay));
  const recentTx = [...transactions].sort((a,b)=>new Date(b.timestamp)-new Date(a.timestamp)).slice(0,5);

  return (
    <div>
      <div style={{ marginBottom:28 }}>
        <div style={{ fontSize:22, fontWeight:700, color:"#e2e8f0", fontFamily:"'Space Grotesk',sans-serif" }}>Dashboard</div>
        <div style={{ fontSize:13, color:"#475569", marginTop:4 }}>Cycle from 1 May · {now.toLocaleDateString("en-US",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</div>
      </div>

      <div style={{ display:"flex", gap:16, marginBottom:20, flexWrap:"wrap" }}>
        <StatCard label="TOTAL COLLECTED (MTH)" value={`${fmtK(totalCollected)}K`} icon={TrendingUp} color="#22c55e" sub={`${fmt(totalCollected)} MMK`} />
        <StatCard label="TOTAL TOP-UPS" value={`${fmtK(totalTopups)}K`} icon={ArrowUpCircle} color="#0ea5e9" sub={`${fmt(totalTopups)} MMK`} />
        <StatCard label="AVAILABLE BALANCE" value={`${fmtK(availableBalance)}K`} icon={Banknote} color={availableBalance>=0?"#f59e0b":"#ef4444"} sub={`${fmt(availableBalance)} MMK`} />
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:20 }}>
        <div style={{ background:"linear-gradient(135deg,#0f172a,#1e293b)", border:"1px solid #1e3a5f", borderRadius:16, padding:20 }}>
          <div style={{ fontSize:11, color:"#475569", letterSpacing:"0.1em", marginBottom:16 }}>NEXT WITHDRAWAL QUEUE</div>
          {firstQueueItem ? (
            <div>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
                <div style={{ width:36, height:36, borderRadius:"50%", background:"linear-gradient(135deg,#f59e0b,#d97706)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, fontWeight:700, color:"white" }}>{firstQueueItem.name[0]}</div>
                <div>
                  <div style={{ color:"#e2e8f0", fontWeight:600 }}>{firstQueueItem.name}</div>
                  <div style={{ fontSize:11, color:"#64748b" }}>Priority #1</div>
                </div>
              </div>
              <div style={{ fontSize:24, fontWeight:700, color:"#f59e0b", fontFamily:"'IBM Plex Mono',monospace" }}>{fmt(firstQueueItem.remainingAmount)}</div>
              <div style={{ fontSize:11, color:"#64748b", marginTop:4 }}>MMK remaining</div>
            </div>
          ) : <div style={{ color:"#22c55e", fontSize:14 }}>✓ All queue cleared!</div>}
        </div>

        <div style={{ background:"linear-gradient(135deg,#0f172a,#1e293b)", border:"1px solid #1e3a5f", borderRadius:16, padding:20 }}>
          <div style={{ fontSize:11, color:"#475569", letterSpacing:"0.1em", marginBottom:16 }}>OVERDUE ({pendingHouses.length})</div>
          {pendingHouses.length===0 ? <div style={{ color:"#22c55e", fontSize:14 }}>✓ All collected!</div> : (
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {pendingHouses.slice(0,4).map(h=>(
                <div key={h.id} style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <AlertTriangle size={13} color="#ef4444" />
                  <span style={{ fontSize:13, color:"#fca5a5", flex:1 }}>{h.name}</span>
                  <span style={{ fontSize:11, color:"#64748b" }}>S{h.site}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ background:"linear-gradient(135deg,#0f172a,#1e293b)", border:"1px solid #1e3a5f", borderRadius:16, padding:20 }}>
        <div style={{ fontSize:11, color:"#475569", letterSpacing:"0.1em", marginBottom:16 }}>RECENT ACTIVITY</div>
        {recentTx.length===0 ? <div style={{ color:"#475569", fontSize:13 }}>No transactions yet.</div> : (
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {recentTx.map(tx=>(
              <div key={tx.id} style={{ display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ width:32, height:32, borderRadius:8, background:tx.type==="collection"?"#052e16":tx.type==="topup"?"#0c1a2e":"#2d1b00", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  {tx.type==="collection"&&<TrendingUp size={14} color="#22c55e"/>}
                  {tx.type==="topup"&&<ArrowUpCircle size={14} color="#0ea5e9"/>}
                  {tx.type==="withdraw"&&<TrendingDown size={14} color="#f59e0b"/>}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:13, color:"#cbd5e1" }}>
                    {tx.type==="collection"&&`Collected from ${tx.houseName}`}
                    {tx.type==="topup"&&`Top-up Site ${tx.site}`}
                    {tx.type==="withdraw"&&`Withdrawal`}
                  </div>
                  <div style={{ fontSize:11, color:"#475569" }}>{new Date(tx.timestamp).toLocaleString()}</div>
                </div>
                <div style={{ fontSize:13, fontWeight:600, fontFamily:"'IBM Plex Mono',monospace", color:tx.type==="collection"?"#22c55e":tx.type==="topup"?"#0ea5e9":"#f59e0b" }}>
                  {tx.type==="withdraw"?"-":"+"}{fmt(tx.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// BILLING — Permanent Undo button on each collected house
// ─────────────────────────────────────────────
function BillingPage({ data }) {
  const { houses, collectHouse, revertCollect, appName, setAppName } = data;
  const [appNameInput, setAppNameInput] = useState(appName);
  const [activeSite, setActiveSite] = useState(1);
  const [undoing, setUndoing] = useState(null);
  const now = new Date();

  const isOverdue = (h) => !h.collected && now > new Date(now.getFullYear(), now.getMonth(), h.dueDay);

  const handleCollect = async (houseId) => {
    await collectHouse(houseId);
  };

  // Permanent undo — uses lastTxId stored on the house
  const handleUndo = async (house) => {
    if (!house.lastTxId) return;
    setUndoing(house.id);
    await revertCollect(house.id, house.lastTxId);
    setUndoing(null);
  };

  const siteHouses = houses.filter(h => h.site === activeSite);
  const siteTotal = siteHouses.reduce((s,h)=>s+h.amount,0);
  const collectedTotal = siteHouses.filter(h=>h.collected).reduce((s,h)=>s+h.amount,0);

  return (
    <div>
      <div style={{ marginBottom:28 }}>
        <div style={{ fontSize:22, fontWeight:700, color:"#e2e8f0", fontFamily:"'Space Grotesk',sans-serif" }}>Billing Houses</div>
        <div style={{ fontSize:13, color:"#475569", marginTop:4 }}>Manage collection for each subscriber</div>
      </div>

      <div style={{ display:"flex", gap:8, marginBottom:20 }}>
        {[1,2].map(site=>(
          <button key={site} onClick={()=>setActiveSite(site)} style={{
            padding:"8px 20px", borderRadius:8, border:"none", cursor:"pointer",
            background:activeSite===site?"#0ea5e9":"#1e293b",
            color:activeSite===site?"white":"#64748b",
            fontFamily:"'Space Grotesk',sans-serif", fontWeight:600, fontSize:13, transition:"all 0.2s"
          }}>
            Site {site} · {site===1?"Zay Be":"Yaw Hla"}
          </button>
        ))}
      </div>

      {/* Progress bar */}
      <div style={{ background:"#1e293b", border:"1px solid #1e3a5f", borderRadius:12, padding:"14px 18px", marginBottom:16 }}>
        <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
          <span style={{ fontSize:12, color:"#64748b" }}>Progress · {siteHouses.filter(h=>h.collected).length}/{siteHouses.length}</span>
          <span style={{ fontSize:12, color:"#94a3b8", fontFamily:"'IBM Plex Mono',monospace" }}>{fmt(collectedTotal)} / {fmt(siteTotal)} MMK</span>
        </div>
        <div style={{ height:4, background:"#0f172a", borderRadius:2 }}>
          <div style={{ height:"100%", borderRadius:2, background:"linear-gradient(90deg,#0ea5e9,#22c55e)", width:`${siteTotal>0?(collectedTotal/siteTotal)*100:0}%`, transition:"width 0.4s ease" }} />
        </div>
      </div>

      {/* House list */}
      <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:24 }}>
        {siteHouses.map(house=>{
          const overdue = isOverdue(house);
          return (
            <div key={house.id} style={{
              background: house.collected
                ? "linear-gradient(135deg,#052e16,#0f2d1a)"
                : "linear-gradient(135deg,#0f172a,#1e293b)",
              border:`1px solid ${overdue?"#7f1d1d":house.collected?"#16a34a":"#1e3a5f"}`,
              borderRadius:12, overflow:"hidden", transition:"all 0.3s"
            }}>

              {/* Main row */}
              <div style={{ display:"flex", alignItems:"center", gap:12, padding:"14px 16px" }}>

                {/* Status icon */}
                <div style={{ width:38, height:38, borderRadius:9, flexShrink:0,
                  background: house.collected?"#14532d": overdue?"#450a0a":"#0c1a2e",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  border:`1px solid ${house.collected?"#22c55e":overdue?"#ef4444":"#1e3a5f"}`
                }}>
                  {house.collected
                    ? <CheckCircle size={18} color="#22c55e"/>
                    : overdue
                    ? <AlertTriangle size={18} color="#ef4444"/>
                    : <Home size={18} color="#0ea5e9"/>}
                </div>

                {/* Name + due */}
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ color: house.collected?"#4ade80":"#e2e8f0", fontSize:14, fontWeight:600, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                    {house.name}
                  </div>
                  <div style={{ fontSize:11, color:"#475569", marginTop:2 }}>
                    Due {house.dueDay}{["st","nd","rd"][house.dueDay-1]||"th"} each month
                  </div>
                </div>

                {/* Amount badge */}
                <div style={{
                  background: house.collected?"#14532d":"#0c1a2e",
                  border:`1px solid ${house.collected?"#22c55e":"#1e3a5f"}`,
                  borderRadius:8, padding:"4px 10px", flexShrink:0
                }}>
                  <span style={{ fontSize:13, fontWeight:700, color: house.collected?"#22c55e":"#0ea5e9", fontFamily:"'IBM Plex Mono',monospace" }}>
                    {fmt(house.amount)}
                  </span>
                  <span style={{ fontSize:10, color:"#475569", marginLeft:3 }}>MMK</span>
                </div>

                {/* Action button */}
                {!house.collected ? (
                  <button onClick={()=>handleCollect(house.id)} style={{
                    padding:"8px 16px", borderRadius:8, border:"none",
                    background:"#0ea5e9", color:"white",
                    fontSize:12, fontWeight:700, cursor:"pointer",
                    fontFamily:"'Space Grotesk',sans-serif", flexShrink:0,
                    transition:"all 0.2s", letterSpacing:"0.03em"
                  }}>
                    Collect
                  </button>
                ) : (
                  <button onClick={()=>handleUndo(house)} disabled={undoing===house.id} style={{
                    padding:"8px 14px", borderRadius:8,
                    border:"1px solid #f59e0b",
                    background:"transparent", color:"#f59e0b",
                    fontSize:12, fontWeight:600, cursor:"pointer",
                    fontFamily:"'Space Grotesk',sans-serif", flexShrink:0,
                    display:"flex", alignItems:"center", gap:5,
                    opacity:undoing===house.id?0.4:1, transition:"all 0.2s"
                  }}>
                    <Undo2 size={12}/>{undoing===house.id?"...":"Undo"}
                  </button>
                )}
              </div>

              {/* Collected info bar — only when collected */}
              {house.collected && house.lastCollected && (
                <div style={{
                  background:"#14532d", borderTop:"1px solid #16a34a",
                  padding:"8px 16px",
                  display:"flex", alignItems:"center", justifyContent:"space-between"
                }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <CheckCircle size={12} color="#4ade80"/>
                    <span style={{ fontSize:11, color:"#4ade80", fontWeight:500 }}>
                      ✓ Collected on {new Date(house.lastCollected).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})} at {new Date(house.lastCollected).toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit"})}
                    </span>
                  </div>
                  <span style={{ fontSize:13, fontWeight:700, color:"#4ade80", fontFamily:"'IBM Plex Mono',monospace" }}>
                    +{fmt(house.amount)} MMK
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Settings */}
      <div style={{ background:"#0f172a", border:"1px solid #1e3a5f", borderRadius:12, padding:18 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
          <Settings size={14} color="#475569"/>
          <span style={{ fontSize:11, color:"#475569", letterSpacing:"0.1em" }}>GLOBAL SETTINGS</span>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <input value={appNameInput} onChange={e=>setAppNameInput(e.target.value)} placeholder="App name"
            style={{ flex:1, background:"#1e293b", border:"1px solid #334155", borderRadius:8, padding:"9px 14px", color:"#e2e8f0", fontSize:13, outline:"none", fontFamily:"'IBM Plex Mono',monospace" }}/>
          <button onClick={()=>setAppName(appNameInput)} style={{ background:"#0ea5e9", border:"none", borderRadius:8, padding:"9px 16px", color:"white", fontSize:12, fontWeight:600, cursor:"pointer" }}>Save</button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// TOPUP
// ─────────────────────────────────────────────
function TopupPage({ data }) {
  const { addTopup } = data;
  const [s1, setS1] = useState("");
  const [s2, setS2] = useState("");
  const [toast, setToast] = useState(null);
  const presets = [50000,100000,200000,500000];

  const handle = async (site, val, set) => {
    const n = parseInt(val);
    if (!n||n<=0) return;
    await addTopup(site, n);
    setToast(`Top-up of ${fmt(n)} MMK added for Site ${site}`);
    set("");
    setTimeout(()=>setToast(null), 3000);
  };

  return (
    <div>
      <div style={{ marginBottom:28 }}>
        <div style={{ fontSize:22, fontWeight:700, color:"#e2e8f0", fontFamily:"'Space Grotesk',sans-serif" }}>Top-Up</div>
        <div style={{ fontSize:13, color:"#475569", marginTop:4 }}>Add external funding to either site</div>
      </div>
      {[{site:1,name:"Zay Be",val:s1,set:setS1},{site:2,name:"Yaw Hla",val:s2,set:setS2}].map(({site,name,val,set})=>(
        <div key={site} style={{ background:"linear-gradient(135deg,#0f172a,#1e293b)", border:"1px solid #1e3a5f", borderRadius:16, padding:24, marginBottom:16 }}>
          <div style={{ marginBottom:16 }}>
            <div style={{ fontSize:16, fontWeight:600, color:"#e2e8f0", fontFamily:"'Space Grotesk',sans-serif" }}>Site {site} · {name}</div>
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:14 }}>
            {presets.map(p=>(
              <button key={p} onClick={()=>set(String(p))} style={{ background:val==p?"#0ea5e9":"#1e293b", border:`1px solid ${val==p?"#0ea5e9":"#334155"}`, borderRadius:6, padding:"5px 12px", color:val==p?"white":"#94a3b8", fontSize:12, cursor:"pointer", fontFamily:"'IBM Plex Mono',monospace" }}>{fmtK(p)}</button>
            ))}
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <input type="number" value={val} onChange={e=>set(e.target.value)} placeholder="Custom amount"
              style={{ flex:1, background:"#0f172a", border:"1px solid #334155", borderRadius:10, padding:"11px 14px", color:"#e2e8f0", fontSize:14, outline:"none", fontFamily:"'IBM Plex Mono',monospace" }}/>
            <button onClick={()=>handle(site,val,set)} style={{ background:!val?"#1e293b":"#0ea5e9", border:"none", borderRadius:10, padding:"11px 20px", color:!val?"#334155":"white", fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"'Space Grotesk',sans-serif", whiteSpace:"nowrap" }}>
              Add Top-Up
            </button>
          </div>
        </div>
      ))}
      {toast && (
        <div style={{ position:"fixed", bottom:32, left:"50%", transform:"translateX(-50%)", background:"#1e293b", border:"1px solid #334155", borderRadius:12, padding:"12px 20px", color:"#e2e8f0", fontSize:13, zIndex:9999 }}>
          <CheckCircle size={14} style={{ display:"inline", marginRight:8, verticalAlign:"middle" }} color="#22c55e"/>{toast}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// BALANCE & WITHDRAW
// ─────────────────────────────────────────────
function BalancePage({ data }) {
  const { availableBalance, totalCollected, totalTopups, totalWithdrawn, withdrawQueue, doWithdraw } = data;
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const handle = async () => {
    const val = parseInt(amount);
    if (!val||val<=0) { setError("Enter a valid amount"); return; }
    if (val>availableBalance) { setError("Exceeds available balance"); return; }
    const ok = await doWithdraw(val);
    if (ok) { setToast(`Withdrew ${fmt(val)} MMK`); setAmount(""); setError(""); setTimeout(()=>setToast(null),3000); }
  };

  return (
    <div>
      <div style={{ marginBottom:28 }}>
        <div style={{ fontSize:22, fontWeight:700, color:"#e2e8f0", fontFamily:"'Space Grotesk',sans-serif" }}>Balance & Withdraw</div>
        <div style={{ fontSize:13, color:"#475569", marginTop:4 }}>Sequential queue-based withdrawal</div>
      </div>

      <div style={{ background:"linear-gradient(135deg,#0f172a,#1e293b)", border:"1px solid #1e3a5f", borderRadius:16, padding:24, marginBottom:16 }}>
        <div style={{ fontSize:11, color:"#475569", letterSpacing:"0.1em", marginBottom:16 }}>BALANCE BREAKDOWN</div>
        {[{label:"Total Collected",value:totalCollected,color:"#22c55e",sign:"+"},{label:"Total Top-ups",value:totalTopups,color:"#0ea5e9",sign:"+"},{label:"Total Withdrawn",value:totalWithdrawn,color:"#ef4444",sign:"-"}].map(({label,value,color,sign})=>(
          <div key={label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ fontSize:13, color, width:16, textAlign:"center" }}>{sign}</span>
              <span style={{ fontSize:13, color:"#94a3b8" }}>{label}</span>
            </div>
            <span style={{ fontSize:14, fontWeight:600, color, fontFamily:"'IBM Plex Mono',monospace" }}>{fmt(value)}</span>
          </div>
        ))}
        <div style={{ borderTop:"1px solid #1e3a5f", paddingTop:12, marginTop:4, display:"flex", justifyContent:"space-between" }}>
          <span style={{ fontSize:14, fontWeight:700, color:"#e2e8f0" }}>Available Balance</span>
          <span style={{ fontSize:20, fontWeight:700, color:availableBalance>=0?"#f59e0b":"#ef4444", fontFamily:"'IBM Plex Mono',monospace" }}>{fmt(availableBalance)}</span>
        </div>
      </div>

      <div style={{ background:"linear-gradient(135deg,#0f172a,#1e293b)", border:"1px solid #1e3a5f", borderRadius:16, padding:24, marginBottom:16 }}>
        <div style={{ fontSize:11, color:"#475569", letterSpacing:"0.1em", marginBottom:16 }}>WITHDRAW</div>
        <div style={{ display:"flex", gap:8, marginBottom:8 }}>
          <input type="number" value={amount} onChange={e=>{setAmount(e.target.value);setError("");}} placeholder="Amount in MMK"
            style={{ flex:1, background:"#0f172a", border:`1px solid ${error?"#ef4444":"#334155"}`, borderRadius:10, padding:"11px 14px", color:"#e2e8f0", fontSize:14, outline:"none", fontFamily:"'IBM Plex Mono',monospace" }}/>
          <button onClick={handle} style={{ background:"#f59e0b", border:"none", borderRadius:10, padding:"11px 20px", color:"#000", fontSize:13, fontWeight:700, cursor:"pointer", fontFamily:"'Space Grotesk',sans-serif", whiteSpace:"nowrap" }}>Withdraw</button>
        </div>
        {error && <div style={{ color:"#ef4444", fontSize:12 }}>{error}</div>}
      </div>

      <div style={{ background:"linear-gradient(135deg,#0f172a,#1e293b)", border:"1px solid #1e3a5f", borderRadius:16, padding:24 }}>
        <div style={{ fontSize:11, color:"#475569", letterSpacing:"0.1em", marginBottom:16 }}>WITHDRAWAL QUEUE</div>
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {withdrawQueue.map((item,i)=>{
            const pct = item.originalAmount>0?((item.originalAmount-item.remainingAmount)/item.originalAmount)*100:0;
            const done = item.remainingAmount===0;
            const isNext = !done && withdrawQueue.filter(q=>q.remainingAmount>0)[0]?.id===item.id;
            return (
              <div key={item.id} style={{ background:done?"#052e16":isNext?"#1c1407":"#0f172a", border:`1px solid ${done?"#14532d":isNext?"#713f12":"#1e3a5f"}`, borderRadius:10, padding:"12px 16px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <div style={{ width:24, height:24, borderRadius:"50%", background:done?"#166534":"#1e293b", display:"flex", alignItems:"center", justifyContent:"center", fontSize:10, fontWeight:700, color:done?"#22c55e":"#64748b" }}>{done?"✓":item.order}</div>
                    <span style={{ color:done?"#4ade80":"#e2e8f0", fontWeight:600, fontSize:14 }}>{item.name}</span>
                    {isNext && <span style={{ fontSize:10, background:"#713f12", color:"#fde68a", padding:"2px 8px", borderRadius:4 }}>NEXT</span>}
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <div style={{ fontSize:14, fontWeight:700, color:done?"#22c55e":"#f59e0b", fontFamily:"'IBM Plex Mono',monospace" }}>{done?"PAID":fmt(item.remainingAmount)}</div>
                    {!done && <div style={{ fontSize:10, color:"#475569" }}>of {fmt(item.originalAmount)}</div>}
                  </div>
                </div>
                <div style={{ height:3, background:"#1e293b", borderRadius:2 }}>
                  <div style={{ height:"100%", borderRadius:2, background:done?"#22c55e":"linear-gradient(90deg,#f59e0b,#ef4444)", width:`${pct}%`, transition:"width 0.4s ease" }}/>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {toast && (
        <div style={{ position:"fixed", bottom:32, left:"50%", transform:"translateX(-50%)", background:"#1e293b", border:"1px solid #334155", borderRadius:12, padding:"12px 20px", color:"#e2e8f0", fontSize:13, zIndex:9999 }}>
          <CheckCircle size={14} style={{ display:"inline", marginRight:8, verticalAlign:"middle" }} color="#22c55e"/>{toast}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// HISTORY
// ─────────────────────────────────────────────
function HistoryPage({ data }) {
  const { transactions } = data;
  const grouped = useMemo(()=>{
    const map = {};
    transactions.forEach(tx=>{
      const d = new Date(tx.timestamp);
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
      if (!map[key]) map[key]={ key, label:d.toLocaleDateString("en-US",{month:"long",year:"numeric"}), collected:0, topups:0, withdrawn:0, count:0 };
      map[key].count++;
      if (tx.type==="collection") map[key].collected+=tx.amount;
      if (tx.type==="topup") map[key].topups+=tx.amount;
      if (tx.type==="withdraw") map[key].withdrawn+=tx.amount;
    });
    return Object.values(map).sort((a,b)=>b.key.localeCompare(a.key));
  },[transactions]);

  return (
    <div>
      <div style={{ marginBottom:28 }}>
        <div style={{ fontSize:22, fontWeight:700, color:"#e2e8f0", fontFamily:"'Space Grotesk',sans-serif" }}>History</div>
        <div style={{ fontSize:13, color:"#475569", marginTop:4 }}>Monthly financial summaries</div>
      </div>
      {grouped.length===0 ? (
        <div style={{ background:"#1e293b", border:"1px solid #1e3a5f", borderRadius:16, padding:48, textAlign:"center", color:"#475569" }}>No history yet.</div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          {grouped.map(month=>(
            <div key={month.key} style={{ background:"linear-gradient(135deg,#0f172a,#1e293b)", border:"1px solid #1e3a5f", borderRadius:16, overflow:"hidden" }}>
              <div style={{ padding:"14px 20px", borderBottom:"1px solid #1e3a5f", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div style={{ fontSize:15, fontWeight:600, color:"#e2e8f0", fontFamily:"'Space Grotesk',sans-serif" }}>{month.label}</div>
                <div style={{ fontSize:11, color:"#475569" }}>{month.count} transactions</div>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr" }}>
                {[{label:"Collected",value:month.collected,color:"#22c55e"},{label:"Top-ups",value:month.topups,color:"#0ea5e9"},{label:"Withdrawn",value:month.withdrawn,color:"#f59e0b"}].map(({label,value,color},i)=>(
                  <div key={label} style={{ padding:"16px 20px", borderRight:i<2?"1px solid #1e3a5f":"none" }}>
                    <div style={{ fontSize:10, color:"#475569", marginBottom:6, letterSpacing:"0.08em" }}>{label.toUpperCase()}</div>
                    <div style={{ fontSize:16, fontWeight:700, color, fontFamily:"'IBM Plex Mono',monospace" }}>{fmtK(value)}</div>
                  </div>
                ))}
              </div>
              <div style={{ padding:"10px 20px", borderTop:"1px solid #1e3a5f", display:"flex", justifyContent:"space-between" }}>
                <span style={{ fontSize:12, color:"#475569" }}>Net</span>
                <span style={{ fontSize:13, fontWeight:700, color:(month.collected+month.topups-month.withdrawn)>=0?"#22c55e":"#ef4444", fontFamily:"'IBM Plex Mono',monospace" }}>
                  {fmt(month.collected+month.topups-month.withdrawn)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// NAV
// ─────────────────────────────────────────────
function NavItem({ icon:Icon, label, active, onClick, badge }) {
  return (
    <button onClick={onClick} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4, padding:"8px 0", background:"none", border:"none", cursor:"pointer", flex:1, position:"relative" }}>
      <div style={{ width:36, height:36, borderRadius:10, background:active?"rgba(14,165,233,0.15)":"transparent", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.2s" }}>
        <Icon size={18} color={active?"#0ea5e9":"#475569"}/>
      </div>
      <span style={{ fontSize:10, color:active?"#0ea5e9":"#475569", letterSpacing:"0.04em" }}>{label}</span>
      {badge && <div style={{ position:"absolute", top:4, right:"calc(50% - 22px)", width:16, height:16, borderRadius:"50%", background:"#ef4444", display:"flex", alignItems:"center", justifyContent:"center", fontSize:9, fontWeight:700, color:"white" }}>{badge}</div>}
    </button>
  );
}

// ─────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────
export default function App() {
  const [authed, setAuthed] = useState(()=>sessionStorage.getItem("sl_auth")==="1");
  const [page, setPage] = useState("dashboard");
  const data = useStarlinkData();

  const overdueCount = data.houses.filter(h=>{
    if (h.collected) return false;
    const now = new Date();
    return now > new Date(now.getFullYear(), now.getMonth(), h.dueDay);
  }).length;

  if (!authed) return <LoginPage onLogin={()=>{sessionStorage.setItem("sl_auth","1");setAuthed(true);}}/>;

  const pages = { dashboard:DashboardPage, billing:BillingPage, topup:TopupPage, balance:BalancePage, history:HistoryPage };
  const CurrentPage = pages[page];

  return (
    <div style={{ minHeight:"100vh", background:"#020617", fontFamily:"'IBM Plex Mono',monospace" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600&family=Space+Grotesk:wght@400;500;600;700&display=swap');
        *{box-sizing:border-box;}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#0f172a}::-webkit-scrollbar-thumb{background:#1e3a5f;border-radius:2px}
        input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none}
      `}</style>

      <div style={{ position:"fixed", top:0, left:0, right:0, zIndex:100, background:"rgba(2,6,23,0.95)", backdropFilter:"blur(12px)", borderBottom:"1px solid #0f172a", padding:"14px 20px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:30, height:30, borderRadius:8, background:"linear-gradient(135deg,#0ea5e9,#0284c7)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <Wifi size={15} color="white"/>
          </div>
          <span style={{ fontSize:14, fontWeight:600, color:"#e2e8f0", fontFamily:"'Space Grotesk',sans-serif" }}>{data.appName}</span>
        </div>
        <button onClick={()=>{sessionStorage.removeItem("sl_auth");setAuthed(false);}} style={{ background:"none", border:"1px solid #1e3a5f", borderRadius:8, padding:"5px 12px", color:"#475569", fontSize:11, cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
          <LogOut size={11}/> Exit
        </button>
      </div>

      <div style={{ padding:"80px 20px 100px", maxWidth:640, margin:"0 auto" }}>
        {data.loading ? (
          <div style={{ textAlign:"center", color:"#475569", paddingTop:80 }}>
            <Wifi size={32} color="#0ea5e9" style={{ marginBottom:12 }}/>
            <div>Connecting to Firebase...</div>
          </div>
        ) : <CurrentPage data={data}/>}
      </div>

      <div style={{ position:"fixed", bottom:0, left:0, right:0, background:"rgba(2,6,23,0.97)", backdropFilter:"blur(16px)", borderTop:"1px solid #0f172a", padding:"4px 8px", display:"flex", justifyContent:"space-around", zIndex:100 }}>
        <NavItem icon={LayoutDashboard} label="Dashboard" active={page==="dashboard"} onClick={()=>setPage("dashboard")}/>
        <NavItem icon={Home} label="Billing" active={page==="billing"} onClick={()=>setPage("billing")} badge={overdueCount>0?overdueCount:null}/>
        <NavItem icon={ArrowUpCircle} label="Top-Up" active={page==="topup"} onClick={()=>setPage("topup")}/>
        <NavItem icon={Wallet} label="Balance" active={page==="balance"} onClick={()=>setPage("balance")}/>
        <NavItem icon={History} label="History" active={page==="history"} onClick={()=>setPage("history")}/>
      </div>
    </div>
  );
}
