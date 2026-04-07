import { useState, useEffect, useRef, useCallback } from "react";
import miLogo from "@assets/download_1775580254424.jpg";
import cskLogo from "@assets/download_(1)_1775580254423.png";
import lsgLogo from "@assets/download_(2)_1775580254422.jpg";
import rcbLogo from "@assets/download_(1)_1775580254424.jpg";

const TEAM_COLORS: Record<string, { bg: string; border: string; text: string; gradient: string; light: string; accent: string }> = {
  SMB: { bg: "bg-blue-600", border: "border-blue-500", text: "text-blue-400", gradient: "from-blue-900 via-blue-800 to-blue-700", light: "bg-blue-500/15", accent: "#3b82f6" },
  ETS: { bg: "bg-yellow-600", border: "border-yellow-500", text: "text-yellow-400", gradient: "from-yellow-900 via-yellow-800 to-yellow-700", light: "bg-yellow-500/15", accent: "#eab308" },
  PHLY: { bg: "bg-cyan-600", border: "border-cyan-500", text: "text-cyan-300", gradient: "from-cyan-900 via-cyan-800 to-cyan-700", light: "bg-cyan-500/15", accent: "#06b6d4" },
  Training: { bg: "bg-red-600", border: "border-red-500", text: "text-red-400", gradient: "from-red-900 via-red-800 to-red-700", light: "bg-red-500/15", accent: "#ef4444" },
};

const TEAM_NAMES: Record<string, string> = {
  SMB: "Mumbai Indians",
  ETS: "Chennai Super Kings",
  PHLY: "Lucknow Super Giants",
  Training: "Royal Challengers Bengaluru",
};

const TEAM_LOGO_IMGS: Record<string, string> = {
  SMB: miLogo,
  ETS: cskLogo,
  PHLY: lsgLogo,
  Training: rcbLogo,
};

const AVATAR_COLORS = [
  "bg-indigo-500", "bg-emerald-500", "bg-amber-500", "bg-rose-500",
  "bg-cyan-500", "bg-violet-500", "bg-pink-500", "bg-teal-500",
  "bg-orange-500", "bg-blue-500", "bg-lime-600", "bg-fuchsia-500",
];

function getInitials(name: string) {
  return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export interface RecentCsat {
  id: number;
  agentId: number;
  agentName: string;
  agentPhoto: string | null;
  agentTeam: string;
  type: string;
  value: number | null;
  comment: string | null;
  date: string;
}

function CelebrationAvatar({ name, photo, className = "" }: { name: string; photo?: string | null; className?: string }) {
  const [imgError, setImgError] = useState(false);
  const hasValidPhoto = photo && !photo.includes("pravatar.cc") && !imgError;
  if (hasValidPhoto) {
    return <img src={photo} alt={name} className={`w-24 h-24 text-3xl rounded-full object-cover ${className}`} onError={() => setImgError(true)} />;
  }
  return (
    <div className={`w-24 h-24 text-3xl ${getAvatarColor(name)} rounded-full flex items-center justify-center text-white font-bold ${className}`}>
      {getInitials(name)}
    </div>
  );
}

export function FireworksOverlay({ show }: { show: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>();

  useEffect(() => {
    if (!show || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ["#ff0000", "#ff6600", "#ffcc00", "#00ff00", "#00ccff", "#ff00ff", "#ffffff", "#ff3366", "#66ff33", "#3366ff"];
    interface Particle { x: number; y: number; vx: number; vy: number; color: string; alpha: number; size: number; decay: number; gravity: number; }
    let particles: Particle[] = [];
    let startTime = Date.now();
    function createBurst(cx: number, cy: number) {
      const count = 60 + Math.floor(Math.random() * 40);
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
        const speed = 2 + Math.random() * 6;
        particles.push({ x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color: colors[Math.floor(Math.random() * colors.length)], alpha: 1, size: 2 + Math.random() * 3, decay: 0.012 + Math.random() * 0.008, gravity: 0.04 });
      }
    }
    for (let i = 0; i < 8; i++) {
      setTimeout(() => createBurst(100 + Math.random() * (canvas.width - 200), 80 + Math.random() * (canvas.height * 0.5)), i * 300);
    }
    function animate() {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles = particles.filter(p => p.alpha > 0.01);
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy; p.vy += p.gravity; p.vx *= 0.99; p.alpha -= p.decay;
        ctx.globalAlpha = Math.max(0, p.alpha); ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = Math.max(0, p.alpha * 0.3);
        ctx.beginPath(); ctx.arc(p.x - p.vx * 2, p.y - p.vy * 2, p.size * 0.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      if (Date.now() - startTime < 4000 || particles.length > 0) animRef.current = requestAnimationFrame(animate);
    }
    animRef.current = requestAnimationFrame(animate);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [show]);

  if (!show) return null;
  return <canvas ref={canvasRef} className="fixed inset-0 z-50 pointer-events-none" style={{ mixBlendMode: "screen" }} />;
}

const orangeCapStyle = { filter: "sepia(1) saturate(3) hue-rotate(-10deg) brightness(1.1)" };

function OrangeCapCard({ csat }: { csat: RecentCsat }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none" data-testid="celebration-card-orange-cap">
      <div className="bg-black/70 absolute inset-0" />
      <div className="relative z-10 animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-5">
          <div className="text-6xl mb-2 animate-bounce inline-block" style={orangeCapStyle}>🧢</div>
          <div className="text-orange-400 text-2xl font-extrabold tracking-wide uppercase drop-shadow-lg">Orange Cap Holder</div>
          <div className="text-orange-300/60 text-xs font-semibold mt-1 uppercase tracking-widest">Top Run Scorer of the Tournament</div>
        </div>

        <div className="bg-gradient-to-br from-orange-600 via-amber-500 to-yellow-500 rounded-3xl p-1 max-w-md mx-auto shadow-2xl shadow-orange-500/40">
          <div className="bg-gradient-to-br from-orange-950 via-amber-950 to-yellow-950 rounded-[22px] p-8 relative overflow-hidden">
            <div className="absolute -right-6 -top-6 opacity-[0.08] text-[140px]" style={orangeCapStyle}>🧢</div>
            <div className="absolute -left-4 -bottom-6 opacity-[0.06] text-[120px] rotate-12">🏏</div>
            <div className="absolute top-3 right-3 bg-orange-500/30 backdrop-blur-sm rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-orange-200 border border-orange-400/30 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-orange-400 rounded-full animate-pulse" />
              Orange Cap
            </div>

            <div className="relative z-10">
              <div className="flex items-center gap-5 mb-6">
                <div className="relative">
                  <CelebrationAvatar name={csat.agentName} photo={csat.agentPhoto} className="border-4 border-orange-400 shadow-xl shadow-orange-500/30 ring-2 ring-orange-300/20 ring-offset-2 ring-offset-orange-950" />
                  <div className="absolute -top-2 -right-2 text-2xl" style={orangeCapStyle}>🧢</div>
                </div>
                <div>
                  <h2 className="text-white font-extrabold text-2xl leading-tight drop-shadow">{csat.agentName}</h2>
                  <span className="inline-flex items-center text-xs font-bold text-orange-300 bg-orange-500/20 px-3 py-1 rounded-full border border-orange-400/30 mt-1">
                    {TEAM_NAMES[csat.agentTeam] || csat.agentTeam}
                  </span>
                </div>
              </div>

              <div className="bg-orange-500/15 backdrop-blur-sm rounded-2xl p-5 mb-4 border border-orange-400/20">
                <div className="text-center">
                  <p className="text-orange-300/60 text-[10px] font-semibold uppercase tracking-wider mb-2">Total Runs Scored</p>
                  <p className="text-orange-300 font-extrabold text-5xl tracking-tight drop-shadow-lg">{csat.comment?.match(/(\d+)/)?.[1] || "0"}</p>
                  <p className="text-orange-400/50 text-xs mt-1 font-medium">IPL Runs</p>
                </div>
              </div>

              <div className="bg-orange-500/10 backdrop-blur-sm rounded-xl p-4 border border-orange-400/15">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-xl">🏆</span>
                  <p className="text-orange-200/90 text-sm font-semibold">Leading the tournament!</p>
                  <span className="text-xl">🏆</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CelebrationCard({ csat, index, total }: { csat: RecentCsat; index: number; total: number }) {
  if (csat.id === -1) return <OrangeCapCard csat={csat} />;

  const colors = TEAM_COLORS[csat.agentTeam] || TEAM_COLORS.SMB;
  const teamLogoSrc = TEAM_LOGO_IMGS[csat.agentTeam];
  const isDsat = csat.value !== null && csat.value < 7;
  const isCSK = csat.agentTeam === "ETS";
  const runsGained = isDsat ? -(6 * (isCSK ? 2 : 1)) : (6 * (isCSK ? 2 : 1));
  const reward = isDsat ? `${runsGained} Runs` : `+${runsGained} Runs`;
  const rewardColor = isDsat ? "text-red-400" : "text-emerald-400";
  const headerText = isDsat ? "💥 WICKET! DSAT! 💥" : "🏏 BOUNDARY! NEW CSAT! 🏏";

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none" data-testid={`celebration-card-${csat.id}`}>
      <div className="bg-black/60 absolute inset-0" />
      <div className="relative z-10 animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-4">
          <span className={`${isDsat ? "text-red-400" : "text-amber-400"} text-lg font-bold animate-bounce inline-block`}>{headerText}</span>
        </div>
        <div className={`bg-gradient-to-br ${colors.gradient} rounded-3xl p-8 border-2 ${colors.border}/50 shadow-2xl max-w-md mx-auto relative overflow-hidden`}>
          {teamLogoSrc && <img src={teamLogoSrc} alt="" className="absolute -right-2 -top-2 opacity-[0.18] w-40 h-40 object-contain" />}
          <div className="absolute -left-4 -bottom-4 opacity-[0.04] text-[100px] rotate-12">🏆</div>
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-5">
              <div className="relative">
                <CelebrationAvatar name={csat.agentName} photo={csat.agentPhoto} className={`border-4 ${colors.border} shadow-xl`} />
                {teamLogoSrc && (
                  <div className="absolute -bottom-3 -right-3 w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shadow-lg border-2 border-white">
                    <img src={teamLogoSrc} alt="" className="w-7 h-7 object-contain" />
                  </div>
                )}
              </div>
              <div>
                <h2 className="text-white font-extrabold text-2xl leading-tight">{csat.agentName}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`inline-flex items-center text-xs font-bold ${colors.text} ${colors.light} px-3 py-1.5 rounded-full border ${colors.border}/30`}>
                    {teamLogoSrc && <img src={teamLogoSrc} alt="" className="w-6 h-6 object-contain mr-1.5" />}
                    {TEAM_NAMES[csat.agentTeam] || csat.agentTeam}
                  </span>
                </div>
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 mb-4 border border-white/10">
              <div className="flex items-center justify-between">
                <div className="text-center flex-1">
                  <p className="text-white/50 text-[10px] font-semibold uppercase tracking-wider mb-1">Type</p>
                  <p className="text-white font-bold text-sm">{csat.type === "email" ? "📧 Email CSAT" : "📋 Survey CSAT"}</p>
                </div>
                {csat.value !== null && (
                  <div className="text-center flex-1">
                    <p className="text-white/50 text-[10px] font-semibold uppercase tracking-wider mb-1">Score</p>
                    <p className={`font-extrabold text-2xl ${isDsat ? "text-red-400" : "text-emerald-400"}`}>{csat.value}/10</p>
                  </div>
                )}
                <div className="text-center flex-1">
                  <p className="text-white/50 text-[10px] font-semibold uppercase tracking-wider mb-1">Reward</p>
                  <p className={`${rewardColor} font-extrabold text-lg`}>{reward}</p>
                </div>
              </div>
            </div>
            {csat.comment && (
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                <p className="text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-2">💬 Customer Says</p>
                <p className="text-white/90 text-sm italic leading-relaxed">"{csat.comment}"</p>
              </div>
            )}
          </div>
        </div>
        {total > 1 && (
          <div className="text-center mt-4">
            <span className="text-white/60 text-xs font-medium">{index + 1} of {total} new CSATs</span>
            <div className="flex items-center justify-center gap-1.5 mt-2">
              {Array.from({ length: total }).map((_, i) => (
                <div key={i} className={`w-2 h-2 rounded-full transition-all ${i === index ? "bg-amber-400 scale-125" : "bg-white/20"}`} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function CelebrationOverlay({ csats, batchId, onComplete }: { csats: RecentCsat[]; batchId: number; onComplete: () => void }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => { setCurrentIndex(0); }, [batchId]);

  useEffect(() => {
    if (csats.length === 0) { onComplete(); return; }
    if (currentIndex >= csats.length) { onComplete(); return; }
    const timer = setTimeout(() => {
      if (currentIndex < csats.length - 1) setCurrentIndex(prev => prev + 1);
      else onComplete();
    }, 10000);
    return () => clearTimeout(timer);
  }, [currentIndex, csats.length, onComplete, batchId]);

  if (csats.length === 0 || currentIndex >= csats.length) return null;

  return (
    <>
      <FireworksOverlay show={true} key={`fireworks-${batchId}-${currentIndex}`} />
      <CelebrationCard csat={csats[currentIndex]} index={currentIndex} total={csats.length} />
    </>
  );
}

export function useCelebrationTrigger(leaderboard: any[]) {
  const [celebrationCsats, setCelebrationCsats] = useState<RecentCsat[]>([]);
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [celebrationBatchId, setCelebrationBatchId] = useState(0);
  const celebratedIdsRef = useRef<Set<number>>(new Set());
  const lastTriggerTimestampRef = useRef<number>(0);
  const isCelebratingRef = useRef(false);
  const seedReadyRef = useRef(false);
  const triggerPollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { isCelebratingRef.current = isCelebrating; }, [isCelebrating]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/recent-csats?since=86400000").then(r => r.ok ? r.json() : []),
      fetch("/api/celebration-trigger?since=120000").then(r => r.ok ? r.json() : { triggered: false }),
    ])
      .then(([csats, triggerData]: [RecentCsat[], any]) => {
        if (cancelled) return;
        csats.forEach(c => celebratedIdsRef.current.add(c.id));
        if (triggerData.triggered && triggerData.timestamp) {
          lastTriggerTimestampRef.current = triggerData.timestamp;
        }
        seedReadyRef.current = true;
      })
      .catch(() => { seedReadyRef.current = true; });
    return () => { cancelled = true; };
  }, []);

  const buildOrangeCapCsat = useCallback((): RecentCsat | null => {
    if (leaderboard.length === 0) return null;
    const top = leaderboard.reduce((best: any, agent: any) => {
      const agentRuns = agent.iplRuns ?? ((agent.csatSurvey || 0) + (agent.csatEmail || 0));
      const bestRuns = best.iplRuns ?? ((best.csatSurvey || 0) + (best.csatEmail || 0));
      return agentRuns > bestRuns ? agent : best;
    }, leaderboard[0]);
    const totalRuns = top.iplRuns ?? ((top.csatSurvey || 0) + (top.csatEmail || 0));
    if (totalRuns === 0) return null;
    return { id: -1, agentId: top.id, agentName: top.name, agentPhoto: top.photo, agentTeam: top.team, type: "survey", value: 10, comment: `🏆 Orange Cap Holder — ${totalRuns} Runs!`, date: new Date().toISOString() };
  }, [leaderboard]);

  const triggerCelebration = useCallback((newCsats: RecentCsat[]) => {
    if (newCsats.length === 0) return;
    const uncelebrated = newCsats.filter(c => !celebratedIdsRef.current.has(c.id));
    if (uncelebrated.length === 0) return;
    uncelebrated.forEach(c => celebratedIdsRef.current.add(c.id));
    setCelebrationCsats(uncelebrated);
    setCelebrationBatchId(prev => prev + 1);
    setIsCelebrating(true);
  }, []);

  const showOrangeCap = useCallback(() => {
    const orangeCap = buildOrangeCapCsat();
    if (orangeCap) {
      setCelebrationCsats([orangeCap]);
      setCelebrationBatchId(prev => prev + 1);
      setIsCelebrating(true);
    }
  }, [buildOrangeCapCsat]);

  const handleCelebrationComplete = useCallback(() => {
    setIsCelebrating(false);
    setCelebrationCsats([]);
  }, []);

  const handleManualCelebrate = useCallback(async () => {
    await fetch("/api/celebrate", { method: "POST" });
    lastTriggerTimestampRef.current = Date.now();
    const csatRes = await fetch("/api/recent-csats?since=86400000");
    if (!csatRes.ok) return;
    const csats: RecentCsat[] = await csatRes.json();
    const uncelebrated = csats.filter(c => !celebratedIdsRef.current.has(c.id));
    if (uncelebrated.length > 0) {
      triggerCelebration(uncelebrated);
    } else {
      showOrangeCap();
    }
  }, [triggerCelebration, showOrangeCap]);

  const pollForCelebrationTrigger = useCallback(async () => {
    if (!seedReadyRef.current) return;
    try {
      const res = await fetch("/api/celebration-trigger?since=120000");
      if (!res.ok) return;
      const data = await res.json();
      if (data.triggered && data.timestamp > lastTriggerTimestampRef.current) {
        if (isCelebratingRef.current) return;
        lastTriggerTimestampRef.current = data.timestamp;
        const csatRes = await fetch("/api/recent-csats?since=86400000");
        if (!csatRes.ok) return;
        const csats: RecentCsat[] = await csatRes.json();
        if (data.type === "last-score" && csats.length > 0) {
          const last = csats[csats.length - 1];
          setCelebrationCsats([last]);
          setCelebrationBatchId(prev => prev + 1);
          setIsCelebrating(true);
          return;
        }
        const uncelebrated = csats.filter(c => !celebratedIdsRef.current.has(c.id));
        if (uncelebrated.length > 0) {
          triggerCelebration(uncelebrated);
        } else {
          showOrangeCap();
        }
      }
    } catch {}
  }, [triggerCelebration, showOrangeCap]);

  useEffect(() => {
    triggerPollRef.current = setInterval(pollForCelebrationTrigger, 2000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") pollForCelebrationTrigger();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      if (triggerPollRef.current) clearInterval(triggerPollRef.current);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pollForCelebrationTrigger]);

  return { celebrationCsats, isCelebrating, celebrationBatchId, handleCelebrationComplete, handleManualCelebrate, triggerCelebration, celebratedIdsRef };
}
