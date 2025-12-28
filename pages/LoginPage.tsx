import React, { useState, useEffect, useRef } from 'react';
import { authService } from '../services/authService';

interface LoginPageProps {
  onLoginSuccess: () => void;
}

// Translated Boot Sequence (Initial Load)
const BOOT_SEQUENCE = [
  { text: "正在初始化铭杰金融内核...", delay: 200 },
  { text: "加载 MINGJIE_BLOOMBERG_PROTOCOL v4.2.0...", delay: 400 },
  { text: "验证加密握手信号...", delay: 800 },
  { text: "正在建立主网安全隧道 (TLS 1.3)...", delay: 600 },
  { text: "接入宏观阿尔法策略引擎...", delay: 500 },
  { text: "系统就绪。欢迎进入驾驶舱。", delay: 400 },
];

// Connection Sequence (After Login Click)
const CONNECT_SEQUENCE = [
  { text: "正在验证身份凭证...", delay: 300 },
  { text: ">> 授权通过 (AUTH_OK).", delay: 200 },
  { text: "请求数据流: CME_FEED... [OK]", delay: 400 },
  { text: "请求数据流: BINANCE_L2... [OK]", delay: 400 },
  { text: "请求数据流: ON_CHAIN_METRICS... [OK]", delay: 500 },
  { text: "正在解密用户配置...", delay: 300 },
  { text: "同步服务器时间...", delay: 200 },
  { text: ">> 终端连接成功。准备进入。", delay: 400 },
];

const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  // States
  const [phase, setPhase] = useState<'boot' | 'login' | '2fa' | 'connecting'>('boot');
  const [bootLogs, setBootLogs] = useState<string[]>([]);
  const [connectLogs, setConnectLogs] = useState<string[]>([]);
  
  // Login Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState('');
  
  // Modal State
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  
  // 2FA State
  const [code, setCode] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  // Auto-scroll ref
  const logsEndRef = useRef<HTMLDivElement>(null);

  // --- EFFECTS ---

  // 1. Boot Sequence
  useEffect(() => {
    let mounted = true;
    const runBoot = async () => {
      for (const step of BOOT_SEQUENCE) {
        if (!mounted) break;
        await new Promise(r => setTimeout(r, step.delay));
        setBootLogs(prev => [...prev, step.text]);
      }
      await new Promise(r => setTimeout(r, 800)); // Pause at end
      if (mounted) setPhase('login');
    };
    runBoot();
    return () => { mounted = false; };
  }, []);

  // 2. Pre-fill logic ("Remember Me" functionality)
  useEffect(() => {
      // Even though we force login every time, we can pre-fill the username
      // if the user chose "Remember Me" previously.
      const savedUser = authService.getUser();
      if (savedUser) {
          setUsername(savedUser);
          setRememberMe(true);
      }
  }, []);

  // --- HELPER: START CONNECTION SEQUENCE ---
  const startConnectionSequence = async () => {
      setPhase('connecting');
      // Set session (actual login logic)
      authService.setSession(username, rememberMe);

      for (const step of CONNECT_SEQUENCE) {
          setConnectLogs(prev => [...prev, step.text]);
          // Scroll to bottom
          if (logsEndRef.current) logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
          await new Promise(r => setTimeout(r, step.delay));
      }
      
      // Final pause before redirect
      await new Promise(r => setTimeout(r, 600));
      onLoginSuccess();
  };

  // --- HANDLERS ---

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!acceptedTerms) {
        setError('系统拦截: 必须签署《铭杰工作室条款》才能继续。');
        return;
    }
    
    if (authService.login(username, password)) {
       // CONDITIONAL LOGIC: Only require 2FA on the 1st of the month
       if (authService.shouldRequire2FA()) {
           setPhase('2fa');
       } else {
           // Skip 2FA, start connecting animation
           startConnectionSequence();
       }
    } else {
       setError('访问被拒绝: 账户或密码错误');
    }
  };

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) return;
    
    setIsChecking(true);
    setError('');

    // Simulate network delay for verification
    await new Promise(r => setTimeout(r, 600));

    const isValid = await authService.verify2FA(code);
    
    if (isValid) {
        startConnectionSequence();
    } else {
        setError('安全警告: 验证码无效或已过期');
        setIsChecking(false);
    }
  };

  // --- DISCLAIMER MODAL ---
  const DisclaimerModal = () => (
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-[#0f1218] border border-accent-orange shadow-[0_0_50px_rgba(247,147,26,0.1)] p-6 relative animate-fade-in">
              <div className="absolute top-0 left-0 w-full h-1 bg-accent-orange"></div>
              
              <h3 className="text-accent-orange font-bold text-lg mb-4 tracking-widest uppercase flex items-center gap-2">
                  <span>⚖️</span> 铭杰工作室法律声明
              </h3>
              
              <div className="text-[11px] text-gray-300 font-mono leading-relaxed space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                  <p>
                      <strong>1. 版权所有 (Copyright):</strong><br/>
                      本终端（LOGOS TERMINAL / 铭杰彭博终端）及其所有算法、数据模型、界面设计均归铭杰工作室所有。未经书面授权，严禁复制、逆向工程或分发。
                  </p>
                  <p>
                      <strong>2. 免责条款 (Disclaimer):</strong><br/>
                      本系统提供的数据、图表及分析仅供内部参考和自营交易辅助。不构成任何投资建议。加密货币市场具有极高风险，用户需自行承担所有交易决策产生的盈亏。工作室不对因系统延迟、数据错误导致的损失负责。
                  </p>
                  <p>
                      <strong>3. 数据隐私:</strong><br/>
                      您的操作日志将被记录以用于安全审计。请妥善保管您的 Passkey 和 2FA 令牌。
                  </p>
                  <div className="border-t border-gray-800 pt-4 mt-4">
                      <p className="mb-1 text-gray-400">官方联络 (Contact):</p>
                      <div className="flex flex-col gap-1 text-accent-blue">
                          <span>📧 mingjie.official@gmail.com</span>
                          <span>📞 +1 408 580 6745</span>
                      </div>
                  </div>
              </div>

              <button 
                  onClick={() => setShowDisclaimer(false)}
                  className="w-full mt-6 bg-accent-orange text-black font-bold py-3 text-xs uppercase tracking-widest hover:bg-white transition-colors"
              >
                  我已阅读并理解
              </button>
          </div>
      </div>
  );

  // --- RENDERERS ---

  if (phase === 'boot') {
    return (
      <div className="fixed inset-0 bg-black text-green-500 font-mono p-10 flex flex-col justify-end z-[100]">
        <div className="mb-4">
            <span className="text-xs text-green-800 border border-green-900 px-2 py-1">BIOS_SECURE_BOOT_CN</span>
        </div>
        {bootLogs.map((log, i) => (
          <div key={i} className="text-sm md:text-base opacity-80 mb-1 tracking-wider">
            <span className="text-green-700 mr-2">[{new Date().toLocaleTimeString()}]</span>
            {log}
          </div>
        ))}
        <div className="h-4 w-3 bg-green-500 animate-pulse mt-2"></div>
      </div>
    );
  }

  // PHASE: CONNECTING (Cinematic Loading)
  if (phase === 'connecting') {
      return (
        <div className="fixed inset-0 bg-black z-[150] flex flex-col items-center justify-center font-mono text-accent-blue p-6">
            <div className="w-full max-w-md">
                <div className="border-b border-gray-800 pb-2 mb-4 flex justify-between items-end">
                    <span className="text-[10px] text-gray-500 uppercase tracking-widest">&gt;&gt; ESTABLISHING UPLINK...</span>
                    <span className="text-[10px] text-accent-blue animate-pulse">ENCRYPTED</span>
                </div>
                
                <div className="min-h-[200px] mb-4 space-y-2">
                    {connectLogs.map((log, i) => (
                        <div key={i} className="text-sm font-bold tracking-wide animate-fade-in">
                            <span className="text-gray-600 mr-2 text-[10px]">::</span>
                            <span className={log.includes('>>') ? 'text-white' : 'text-accent-blue'}>{log}</span>
                        </div>
                    ))}
                    <div ref={logsEndRef} />
                </div>

                {/* Progress Bar */}
                <div className="relative w-full h-1 bg-gray-900 rounded overflow-hidden">
                    <div className="absolute top-0 left-0 h-full bg-accent-blue animate-[loading_2s_ease-in-out_infinite]" style={{ width: '30%' }}></div>
                </div>
                <div className="text-center mt-2 text-[9px] text-gray-600">
                    PACKET LOSS: 0.0% | LATENCY: 24ms
                </div>
            </div>
        </div>
      );
  }

  return (
    <div className="fixed inset-0 bg-[#05080a] flex items-center justify-center z-[100] font-mono text-gray-200">
        {showDisclaimer && <DisclaimerModal />}

        {/* Background Effects */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 pointer-events-none"></div>
        <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-0 bg-[length:100%_2px,3px_100%] pointer-events-none opacity-20"></div>

        {/* Login Container */}
        <div className="w-full max-w-md bg-[#0f1218] border border-gray-800 p-8 relative z-10 mx-4 shadow-2xl">
            {/* Corner Accents */}
            <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-accent-blue"></div>
            <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-accent-blue"></div>
            <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-accent-blue"></div>
            <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-accent-blue"></div>

            {/* Header */}
            <div className="text-center mb-8 border-b border-gray-800 pb-6">
                <div className="text-white text-2xl mb-1 tracking-[0.2em] font-black uppercase font-sans">
                    铭杰 <span className="text-accent-blue">·</span> 彭博社
                </div>
                <div className="text-gray-600 text-[9px] tracking-[0.3em] uppercase">
                    Mingjie Bloomberg Terminal
                </div>
            </div>

            {/* ERROR DISPLAY */}
            {error && (
                <div className="mb-6 bg-red-900/10 border-l-2 border-red-500 text-red-500 text-[10px] p-3 tracking-wide animate-pulse">
                    &gt; {error}
                </div>
            )}

            {/* PHASE: LOGIN */}
            {phase === 'login' && (
                <form onSubmit={handleCredentialsSubmit} className="space-y-5">
                    <div className="space-y-1">
                        <label className="text-[9px] text-gray-500 tracking-widest uppercase">Identity</label>
                        <input 
                            type="text" 
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full bg-[#0a0c10] border border-gray-700 p-3 text-sm focus:border-accent-blue focus:outline-none focus:bg-[#13161c] transition-colors text-white tracking-wider placeholder-gray-800 font-mono"
                            placeholder="OPERATOR_ID"
                            autoFocus
                            autoComplete="username"
                        />
                    </div>
                    <div className="space-y-1">
                         <label className="text-[9px] text-gray-500 tracking-widest uppercase">Passkey</label>
                        <input 
                            type="password" 
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-[#0a0c10] border border-gray-700 p-3 text-sm focus:border-accent-blue focus:outline-none focus:bg-[#13161c] transition-colors text-white tracking-wider placeholder-gray-800 font-mono"
                            placeholder="••••••••"
                            autoComplete="current-password"
                        />
                    </div>

                    {/* Options Row */}
                    <div className="flex justify-between items-center py-2">
                        <label className="flex items-center gap-2 cursor-pointer group">
                            <input 
                                type="checkbox" 
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                                className="w-3 h-3 bg-transparent border border-gray-600 rounded-sm checked:bg-accent-blue checked:border-accent-blue focus:ring-0"
                            />
                            <span className="text-[10px] text-gray-500 group-hover:text-gray-300 transition-colors uppercase tracking-tight">记住账号 & 保持会话 (Remember)</span>
                        </label>
                    </div>

                    {/* Disclaimer Checkbox */}
                    <div className="bg-[#161b22] p-3 border border-gray-800 flex items-start gap-2">
                         <input 
                            type="checkbox" 
                            checked={acceptedTerms}
                            onChange={(e) => setAcceptedTerms(e.target.checked)}
                            className="mt-0.5 w-3 h-3 bg-transparent border border-gray-600 rounded-sm checked:bg-accent-orange checked:border-accent-orange"
                         />
                         <div className="text-[10px] text-gray-500 leading-tight">
                            我已阅读并同意 
                            <button 
                                type="button" 
                                onClick={() => setShowDisclaimer(true)}
                                className="text-accent-orange hover:underline ml-1 font-bold"
                            >
                                《铭杰工作室条款》
                            </button>
                            。我了解市场风险并自愿承担后果。
                         </div>
                    </div>

                    <button 
                        type="submit"
                        disabled={!acceptedTerms}
                        className={`w-full py-3 text-[11px] font-bold tracking-[0.2em] uppercase transition-all border ${
                            acceptedTerms 
                            ? 'bg-accent-blue text-black border-accent-blue hover:bg-white hover:border-white cursor-pointer' 
                            : 'bg-gray-800 text-gray-600 border-gray-800 cursor-not-allowed'
                        }`}
                    >
                        系统接入 (Connect)
                    </button>
                </form>
            )}

            {/* PHASE: 2FA */}
            {phase === '2fa' && (
                <form onSubmit={handle2FASubmit} className="space-y-6 animate-fade-in">
                    <div className="text-center mb-6">
                        <div className="text-red-400 font-bold text-xs mb-1 uppercase tracking-widest border border-red-900/50 bg-red-900/10 py-1 inline-block px-3">
                            Security Audit Required
                        </div>
                        <div className="text-[10px] text-gray-500 mt-2">
                            今天是每月1日，需进行强制安全审计。<br/>请输入您的动态口令。
                        </div>
                    </div>

                    <div className="relative">
                        <input 
                            type="text" 
                            value={code}
                            onChange={(e) => {
                                const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 6);
                                setCode(val);
                            }}
                            className="w-full bg-[#0a0c10] border border-accent-blue p-4 text-center text-2xl tracking-[0.5em] focus:outline-none text-white font-bold placeholder-gray-800 font-mono"
                            placeholder="000000"
                            autoFocus
                        />
                    </div>

                    <button 
                        type="submit"
                        disabled={isChecking || code.length !== 6}
                        className={`w-full font-bold py-3 text-[11px] tracking-[0.15em] uppercase transition-all mt-4 border ${
                            isChecking 
                            ? 'bg-gray-800 text-gray-500 border-gray-800 cursor-not-allowed' 
                            : 'bg-accent-blue text-black border-accent-blue hover:bg-white'
                        }`}
                    >
                        {isChecking ? 'Verifying...' : 'Authenticate'}
                    </button>
                    
                    <div className="text-center mt-4">
                        <button 
                           type="button" 
                           onClick={() => { setPhase('login'); setPassword(''); }}
                           className="text-[9px] text-gray-600 hover:text-white underline uppercase"
                        >
                           Abort Sequence
                        </button>
                    </div>
                </form>
            )}

            {/* Footer */}
            <div className="mt-8 pt-4 border-t border-gray-800 text-center text-[8px] text-gray-600 font-mono leading-relaxed">
                <div>SYSTEM_ID: MJ-893-CN-01 | TLS 1.3 ENCRYPTED</div>
                <div>COPYRIGHT © 2024 MINGJIE STUDIO. ALL RIGHTS RESERVED.</div>
            </div>
        </div>
    </div>
  );
};

export default LoginPage;