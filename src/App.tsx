import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  Play, 
  Square, 
  Settings, 
  BarChart3, 
  Terminal, 
  Wallet, 
  TrendingUp, 
  Brain,
  Bell,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

const HARDCODED_TOKEN = "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJpc3MiOiJwYXJhZGljZS5pbiIsImF1ZCI6InBhcmFkaWNlLmluIiwiaWF0IjoxNzcwODA1NjgyLCJuYmYiOjE3NzA4MDU2ODIsImRhdGEiOnsiaWQiOiIyODI5MyIsImxvZ2luIjoiZGFvcmN6Iiwia2V5IjoiUGhhbkFUYTZDRW9MaFNoRFVtZ0ZoUzNiYnhiYk43ZWsifX0.Dj20XVI1ILfEhVsoVCuT1YOWrU9GKX0NFpnb4a5dhNIZlKmQNsBZASyqXRMGNNEqoBQxfraBEdA6ejqHXID7fbHhKcopn8arD4R3RppISp-7xq5L_MhmPs9Z1NHqR-7byV4ejQge1VfcDL4GnSW0sGMdSJYs3Tv_RkfsR3xAe4gfar0ExfMT9vGdPypVlQUIbjK0BRFAiJtM-tBN5pd8HMQ383qH7gWhYDj_Fhtz6H6GoyQhgiCWXE-xw6Yw--mw0qQWxJeAFC1uVgSozNiWA5HRXdN3lpmBcWjJDjNA63H33FSESSVEVuAGBv1ycFxczFvB5glihnw9TvYcj7tfdg";

interface LogEntry {
  msg: string;
  color: string;
  time: string;
}

interface BotStatus {
  running: boolean;
  balance: number;
  profit: number;
  activeStrat: string;
  historyCount: number;
  chartData: { time: string; profit: number; sma?: number }[];
  stats?: {
    winRate: string;
    currentStreak: number;
    maxStreak: number;
    maxDrawdown: string;
    totalBets: number;
  };
}

export default function App() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [showSMA, setShowSMA] = useState(true);
  const [status, setStatus] = useState<BotStatus>({
    running: false,
    balance: 0,
    profit: 0,
    activeStrat: '---',
    historyCount: 0,
    chartData: [{ time: '', profit: 0 }]
  });

  const [config, setConfig] = useState({
    token: HARDCODED_TOKEN,
    currency: 'USDT_BEP',
    tgToken: '',
    tgChat: '',
    playA: true,
    playB: false,
    playC: true,
    playD: false,
    playE: false,
    playF: false,
    playG: true,
    betA: '0.00000001',
    betB: '0.00000001',
    betC: '0.00000001',
    betD: '0.00000001',
    betE: '0.00000001',
    betF: '0.00000001',
    betG: '0.00000001',
    rescueLimit: '25',
    stopLoss: '10.0',
    takeProfit: '0.0',
    seedInterval: 1
  });

  const logEndRef = useRef<HTMLDivElement>(null);
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const newSocket = io();
    setSocket(newSocket);

    newSocket.on('bot:status', (data) => setRunning(data.running));
    newSocket.on('bot:log', (log) => setLogs(prev => [...prev.slice(-499), log]));
    newSocket.on('bot:update', (data) => setStatus(prev => ({ ...prev, ...data })));

    return () => {
      newSocket.close();
    };
  }, []);

  useEffect(() => {
    const container = logContainerRef.current;
    if (container) {
      // If user is within 100px of bottom, auto-scroll
      const isAtBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 100;
      if (isAtBottom) {
        logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [logs]);

  const handleStart = async () => {
    const activeStrats = [];
    if (config.playA) activeStrats.push('A');
    if (config.playB) activeStrats.push('B');
    if (config.playC) activeStrats.push('C');
    if (config.playD) activeStrats.push('D');
    if (config.playE) activeStrats.push('E');
    if (config.playF) activeStrats.push('F');
    if (config.playG) activeStrats.push('G');

    const payload = {
      ...config,
      activeStrats,
      rescueLimit: parseInt(config.rescueLimit) || 0,
      stopLoss: parseFloat(config.stopLoss) || 0,
      takeProfit: parseFloat(config.takeProfit) || 0,
      bets: {
        A: parseFloat(config.betA) || 0,
        B: parseFloat(config.betB) || 0,
        C: parseFloat(config.betC) || 0,
        D: parseFloat(config.betD) || 0,
        E: parseFloat(config.betE) || 0,
        F: parseFloat(config.betF) || 0,
        G: parseFloat(config.betG) || 0
      }
    };

    try {
      const res = await fetch('/api/bot/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setRunning(true);
        setLogs([]);
      } else {
        const err = await res.json();
        alert(`Error: ${err.error || 'Failed to start bot'}`);
      }
    } catch (e: any) {
      console.error(e);
      alert(`Network Error: ${e.message}`);
    }
  };

  const handleStop = async () => {
    try {
      await fetch('/api/bot/stop', { method: 'POST' });
      setRunning(false);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 font-sans selection:bg-indigo-500/30">
      <div className="max-w-[1600px] mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Sidebar - Configuration */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-[#1e293b] rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 bg-slate-800/50 flex items-center gap-2">
              <Settings className="w-5 h-5 text-indigo-400" />
              <h2 className="font-semibold text-sm uppercase tracking-wider">Configuration</h2>
            </div>
            
            <div className="p-4 space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto custom-scrollbar">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-400 uppercase">Casino Token</label>
                <input 
                  type="password" 
                  value={config.token}
                  onChange={(e) => setConfig({...config, token: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-400 uppercase">Currency</label>
                <select 
                  value={config.currency}
                  onChange={(e) => setConfig({...config, currency: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                >
                  {["USDT_BEP", "BNB", "DOGE", "LTC", "TRX", "PRDC"].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="pt-2">
                <div className="flex items-center gap-2 mb-3">
                  <Bell className="w-4 h-4 text-sky-400" />
                  <span className="text-xs font-bold text-sky-400 uppercase tracking-widest">Telegram Notifications</span>
                </div>
                <div className="space-y-3">
                  <input 
                    placeholder="Bot Token"
                    type="password"
                    value={config.tgToken}
                    onChange={(e) => setConfig({...config, tgToken: e.target.value})}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm outline-none"
                  />
                  <input 
                    placeholder="Chat ID"
                    value={config.tgChat}
                    onChange={(e) => setConfig({...config, tgChat: e.target.value})}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm outline-none"
                  />
                </div>
              </div>

              <div className="pt-2">
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Active Rotation</span>
                </div>
                <div className="space-y-2">
                  {[
                    { id: 'playA', label: 'A: Tucty / Řady (Smart AI)' },
                    { id: 'playB', label: 'B: Loterie 8 čísel (x2 Loss)' },
                    { id: 'playC', label: 'C: Barvy/Ostatní (Smart AI)' },
                    { id: 'playD', label: 'D: 3x Šestice (Smart AI)' },
                    { id: 'playE', label: 'E: 8x Dvojice (Smart AI)', color: 'text-amber-400' },
                    { id: 'playF', label: 'F: 4x Čtveřice (Smart AI)', color: 'text-amber-400' },
                    { id: 'playG', label: 'G: AI Loterie (6+0)', color: 'text-emerald-400' },
                  ].map(strat => (
                    <label key={strat.id} className="flex items-center gap-3 cursor-pointer group">
                      <input 
                        type="checkbox" 
                        checked={(config as any)[strat.id]}
                        onChange={(e) => setConfig({...config, [strat.id]: e.target.checked})}
                        className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className={`text-sm ${strat.color || 'text-slate-300'} group-hover:text-white transition-colors`}>{strat.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                {['A', 'B', 'C', 'D', 'E', 'F', 'G'].map(s => (
                  <div key={s} className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Bet {s}</label>
                    <input 
                      type="text" 
                      value={(config as any)[`bet${s}`]}
                      onChange={(e) => setConfig({...config, [`bet${s}`]: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs outline-none font-mono"
                    />
                  </div>
                ))}
              </div>

              <div className="pt-2 space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">Risk & Rescue</span>
                </div>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Base Limit (Units)</label>
                    <input 
                      type="text" 
                      value={config.rescueLimit}
                      onChange={(e) => setConfig({...config, rescueLimit: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Stop Loss</label>
                    <input 
                      type="text" 
                      value={config.stopLoss}
                      onChange={(e) => setConfig({...config, stopLoss: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Take Profit</label>
                    <input 
                      type="text" 
                      value={config.takeProfit}
                      onChange={(e) => setConfig({...config, takeProfit: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-900/50 border-t border-slate-800 space-y-2">
              <button 
                onClick={handleStart}
                disabled={running}
                className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                  running 
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/20 active:scale-[0.98]'
                }`}
              >
                <Play className="w-4 h-4 fill-current" />
                START BOT
              </button>
              <button 
                onClick={handleStop}
                disabled={!running}
                className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                  !running 
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                    : 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-900/20 active:scale-[0.98]'
                }`}
              >
                <Square className="w-4 h-4 fill-current" />
                STOP BOT
              </button>
            </div>
          </div>
        </div>

        {/* Main Content - Stats & Logs */}
        <div className="lg:col-span-9 space-y-6">
          
          {/* Top Stats Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-[#1e293b] p-5 rounded-2xl border border-slate-800 shadow-lg flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                <Wallet className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Balance</p>
                <p className="text-xl font-mono font-bold text-white">{status.balance.toFixed(8)} <span className="text-xs text-slate-400">{config.currency}</span></p>
              </div>
            </div>
            
            <div className={`bg-[#1e293b] p-5 rounded-2xl border border-slate-800 shadow-lg flex items-center gap-4 transition-colors ${status.profit >= 0 ? 'border-emerald-500/20' : 'border-rose-500/20'}`}>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${status.profit >= 0 ? 'bg-emerald-500/10' : 'bg-rose-500/10'}`}>
                <TrendingUp className={`w-6 h-6 ${status.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Session Profit</p>
                <p className={`text-xl font-mono font-bold ${status.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {status.profit >= 0 ? '+' : ''}{status.profit.toFixed(8)}
                </p>
              </div>
            </div>

            <div className="bg-[#1e293b] p-5 rounded-2xl border border-slate-800 shadow-lg flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <Brain className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">AI Strategy</p>
                <div className="flex items-center gap-2">
                  <p className="text-xl font-bold text-white">{status.activeStrat}</p>
                  <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400 font-mono">MEM: {status.historyCount}/500</span>
                </div>
              </div>
            </div>

            <div className="bg-[#1e293b] p-5 rounded-2xl border border-slate-800 shadow-lg flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-sky-400" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Win Rate</p>
                <p className="text-xl font-bold text-white">{status.stats?.winRate || '0.00'}%</p>
              </div>
            </div>
          </div>

          {/* Technical Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Bets', value: status.stats?.totalBets || 0, icon: ChevronRight, color: 'text-slate-400' },
              { label: 'Current Streak', value: status.stats?.currentStreak || 0, icon: TrendingUp, color: (status.stats?.currentStreak || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400' },
              { label: 'Max Streak', value: status.stats?.maxStreak || 0, icon: Play, color: 'text-amber-400' },
              { label: 'Max Drawdown', value: status.stats?.maxDrawdown || '0.00000000', icon: ShieldAlert, color: 'text-rose-400' },
            ].map((stat, i) => (
              <div key={i} className="bg-[#1e293b]/50 p-4 rounded-xl border border-slate-800 flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <stat.icon className={`w-3 h-3 ${stat.color}`} />
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{stat.label}</span>
                </div>
                <span className={`text-sm font-mono font-bold ${stat.color}`}>{stat.value}</span>
              </div>
            ))}
          </div>

          {/* Chart Section */}
          <div className="bg-[#1e293b] rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 bg-slate-800/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-indigo-400" />
                <h2 className="font-semibold text-sm uppercase tracking-wider italic font-serif">Profit Performance</h2>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={showSMA}
                    onChange={(e) => setShowSMA(e.target.checked)}
                    className="w-3 h-3 rounded border-slate-700 bg-slate-900 text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Show SMA (10)</span>
                </label>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${running ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'}`}></div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{running ? 'Live' : 'Offline'}</span>
                </div>
              </div>
            </div>
            <div className="p-6 h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={status.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis 
                    dataKey="time" 
                    stroke="#64748b" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    minTickGap={30}
                  />
                  <YAxis 
                    stroke="#64748b" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(val) => val.toFixed(4)}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                    itemStyle={{ color: '#818cf8', fontWeight: 'bold' }}
                    labelStyle={{ color: '#94a3b8', fontSize: '10px' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="profit" 
                    stroke="#6366f1" 
                    strokeWidth={3} 
                    dot={false}
                    animationDuration={300}
                  />
                  {showSMA && (
                    <Line 
                      type="monotone" 
                      dataKey="sma" 
                      stroke="#f59e0b" 
                      strokeWidth={2} 
                      strokeDasharray="5 5"
                      dot={false}
                      animationDuration={300}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Logs Section */}
          <div className="bg-[#1e293b] rounded-2xl border border-slate-800 shadow-xl overflow-hidden flex flex-col h-[400px]">
            <div className="p-4 border-b border-slate-800 bg-slate-800/50 flex items-center gap-2">
              <Terminal className="w-5 h-5 text-indigo-400" />
              <h2 className="font-semibold text-sm uppercase tracking-wider">Live Console</h2>
            </div>
            <div ref={logContainerRef} className="flex-1 p-4 font-mono text-xs overflow-y-auto custom-scrollbar bg-slate-950/50">
              {logs.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-slate-600 gap-2">
                  <Terminal className="w-8 h-8 opacity-20" />
                  <p className="uppercase tracking-widest text-[10px] font-bold">Waiting for bot activity...</p>
                </div>
              )}
              {logs.map((log, i) => (
                <div key={i} className="flex gap-3 py-0.5 group">
                  <span className="text-slate-600 shrink-0">[{log.time}]</span>
                  <span style={{ color: log.color }} className="break-all">{log.msg}</span>
                </div>
              ))}
              <div ref={logEndRef} />
            </div>
          </div>

        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #334155;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #475569;
        }
      `}} />
    </div>
  );
}
