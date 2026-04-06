import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Award, Play, Square, Maximize, Minimize } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

const TEAM_COLORS: Record<string, { bg: string; border: string; text: string; gradient: string; light: string; accent: string; rowBg: string }> = {
  SMB: {
    bg: "bg-blue-600",
    border: "border-blue-500",
    text: "text-blue-400",
    gradient: "from-blue-900 via-blue-800 to-blue-700",
    light: "bg-blue-500/15",
    accent: "#3b82f6",
    rowBg: "bg-blue-700/80",
  },
  ETS: {
    bg: "bg-red-600",
    border: "border-red-500",
    text: "text-red-400",
    gradient: "from-red-900 via-red-800 to-red-700",
    light: "bg-red-500/15",
    accent: "#ef4444",
    rowBg: "bg-red-700/80",
  },
  PHLY: {
    bg: "bg-purple-700",
    border: "border-purple-500",
    text: "text-purple-300",
    gradient: "from-purple-900 via-purple-800 to-purple-700",
    light: "bg-purple-500/15",
    accent: "#a855f7",
    rowBg: "bg-purple-700/80",
  },
  Training: {
    bg: "bg-emerald-600",
    border: "border-emerald-500",
    text: "text-emerald-400",
    gradient: "from-emerald-900 via-emerald-800 to-emerald-700",
    light: "bg-emerald-500/15",
    accent: "#10b981",
    rowBg: "bg-emerald-700/80",
  },
};

const TEAM_NAMES: Record<string, string> = {
  SMB: "SMB Super Kings",
  ETS: "ETS Royal Challengers",
  PHLY: "PHLY Knight Riders",
  Training: "Training Titans",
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

function AgentAvatar({ name, photo, size = "md", className = "" }: { name: string; photo?: string | null; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const [imgError, setImgError] = useState(false);
  const sizeClasses = size === "sm" ? "w-10 h-10 text-sm" : size === "md" ? "w-14 h-14 text-lg" : size === "lg" ? "w-20 h-20 text-2xl" : "w-24 h-24 text-3xl";
  const hasValidPhoto = photo && !photo.includes("pravatar.cc") && !imgError;

  if (hasValidPhoto) {
    return <img src={photo} alt={name} className={`${sizeClasses} rounded-full object-cover ${className}`} onError={() => setImgError(true)} />;
  }

  return (
    <div className={`${sizeClasses} ${getAvatarColor(name)} rounded-full flex items-center justify-center text-white font-bold ${className}`}>
      {getInitials(name)}
    </div>
  );
}

interface RecentCsat {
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

function FireworksOverlay({ show }: { show: boolean }) {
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

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      color: string;
      alpha: number;
      size: number;
      decay: number;
      gravity: number;
    }

    let particles: Particle[] = [];
    let startTime = Date.now();

    function createBurst(cx: number, cy: number) {
      const count = 60 + Math.floor(Math.random() * 40);
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
        const speed = 2 + Math.random() * 6;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          size: 2 + Math.random() * 3,
          decay: 0.012 + Math.random() * 0.008,
          gravity: 0.04,
        });
      }
    }

    const burstCount = 8;
    for (let i = 0; i < burstCount; i++) {
      setTimeout(() => {
        createBurst(
          100 + Math.random() * (canvas.width - 200),
          80 + Math.random() * (canvas.height * 0.5)
        );
      }, i * 300);
    }

    function animate() {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles = particles.filter(p => p.alpha > 0.01);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.99;
        p.alpha -= p.decay;

        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = Math.max(0, p.alpha * 0.3);
        ctx.beginPath();
        ctx.arc(p.x - p.vx * 2, p.y - p.vy * 2, p.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      if (Date.now() - startTime < 4000 || particles.length > 0) {
        animRef.current = requestAnimationFrame(animate);
      }
    }

    animRef.current = requestAnimationFrame(animate);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [show]);

  if (!show) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-50 pointer-events-none"
      style={{ mixBlendMode: "screen" }}
    />
  );
}

function CelebrationCard({ csat, index, total }: { csat: RecentCsat; index: number; total: number }) {
  const colors = TEAM_COLORS[csat.agentTeam] || TEAM_COLORS.SMB;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none" data-testid={`celebration-card-${csat.id}`}>
      <div className="bg-black/60 absolute inset-0" />
      <div className="relative z-10 animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-4">
          <span className="text-amber-400 text-lg font-bold animate-bounce inline-block">🏏 BOUNDARY! NEW CSAT! 🏏</span>
        </div>

        <div className={`bg-gradient-to-br ${colors.gradient} rounded-3xl p-8 border-2 ${colors.border}/50 shadow-2xl max-w-md mx-auto relative overflow-hidden`}>
          <div className="absolute -right-8 -top-8 opacity-[0.06] text-[150px]">🏏</div>
          <div className="absolute -left-4 -bottom-4 opacity-[0.04] text-[100px] rotate-12">🏆</div>

          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-5">
              <AgentAvatar
                name={csat.agentName}
                photo={csat.agentPhoto}
                size="xl"
                className={`border-4 ${colors.border} shadow-xl`}
              />
              <div>
                <h2 className="text-white font-extrabold text-2xl leading-tight">{csat.agentName}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`inline-flex items-center text-xs font-bold ${colors.text} ${colors.light} px-3 py-1 rounded-full border ${colors.border}/30`}>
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
                    <p className="text-emerald-400 font-extrabold text-2xl">{csat.value}/10</p>
                  </div>
                )}
                <div className="text-center flex-1">
                  <p className="text-white/50 text-[10px] font-semibold uppercase tracking-wider mb-1">Reward</p>
                  <p className="text-amber-400 font-extrabold text-lg">+₹100</p>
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

function CelebrationOverlay({ csats, batchId, onComplete }: { csats: RecentCsat[]; batchId: number; onComplete: () => void }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setCurrentIndex(0);
  }, [batchId]);

  useEffect(() => {
    if (csats.length === 0) {
      onComplete();
      return;
    }

    if (currentIndex >= csats.length) {
      onComplete();
      return;
    }

    const duration = 4000;
    const timer = setTimeout(() => {
      if (currentIndex < csats.length - 1) {
        setCurrentIndex(prev => prev + 1);
      } else {
        onComplete();
      }
    }, duration);

    return () => clearTimeout(timer);
  }, [currentIndex, csats.length, onComplete, batchId]);

  if (csats.length === 0 || currentIndex >= csats.length) return null;

  const current = csats[currentIndex];

  return (
    <>
      <FireworksOverlay show={true} key={`fireworks-${batchId}-${currentIndex}`} />
      <CelebrationCard
        csat={current}
        index={currentIndex}
        total={csats.length}
        key={`card-${current.id}`}
      />
    </>
  );
}

function MatchProgress() {
  const now = new Date();
  const year = now.getFullYear();
  const aprilStart = new Date(year, 3, 1);
  const totalDays = 30;
  const totalOvers = 20;

  const dayOfApril = Math.max(1, Math.min(30, Math.floor((now.getTime() - aprilStart.getTime()) / (1000 * 60 * 60 * 24)) + 1));
  const isApril = now.getMonth() === 3;
  const progress = isApril ? Math.min(dayOfApril / totalDays, 1) : (now < aprilStart ? 0 : 1);
  const currentOver = Math.floor(progress * totalOvers * 10) / 10;

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur" data-testid="match-progress">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-white/60 text-xs font-semibold uppercase tracking-wider">Match Progress — April {year}</span>
          {isApril ? (
            <span className="bg-green-500/20 text-green-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-green-500/30 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" /> LIVE
            </span>
          ) : now < aprilStart ? (
            <span className="bg-yellow-500/20 text-yellow-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-yellow-500/30">UPCOMING</span>
          ) : (
            <span className="bg-slate-500/20 text-slate-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-slate-500/30">COMPLETED</span>
          )}
        </div>
        <span className="text-white font-bold text-lg">{currentOver} / {totalOvers} Overs</span>
      </div>
      <div className="relative h-4 bg-white/10 rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-green-500 via-emerald-400 to-green-300 rounded-full transition-all duration-1000"
          style={{ width: `${progress * 100}%` }}
        >
          <div className="absolute inset-0 bg-[length:20px_20px] opacity-30" style={{
            backgroundImage: "repeating-linear-gradient(90deg, transparent, transparent 8px, rgba(255,255,255,0.3) 8px, rgba(255,255,255,0.3) 10px)"
          }} />
        </div>
        {Array.from({ length: totalOvers - 1 }).map((_, i) => (
          <div
            key={i}
            className="absolute top-0 bottom-0 w-px bg-white/10"
            style={{ left: `${((i + 1) / totalOvers) * 100}%` }}
          />
        ))}
      </div>
      <div className="flex justify-between mt-2 text-[10px] text-slate-500">
        <span>Apr 1</span>
        <span>{isApril ? `Day ${dayOfApril}` : now < aprilStart ? "Not started" : "Match over"} of {totalDays}</span>
        <span>Apr 30</span>
      </div>
    </div>
  );
}

interface TeamScore {
  name: string;
  code: string;
  runs: number;
  wickets: number;
  players: any[];
  runRate: string;
}

function CricketScoreboard({ teams }: { teams: TeamScore[] }) {
  const sorted = [...teams].sort((a, b) => b.runs - a.runs);

  return (
    <div className="mb-8" data-testid="cricket-scoreboard">
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-2 bg-amber-500/20 border border-amber-500/30 rounded-full px-5 py-2 mb-3">
          <span className="text-amber-400 text-sm font-bold uppercase tracking-wider">IPL CSAT Premier League {new Date().getFullYear()}</span>
        </div>
        <p className="text-slate-400 text-xs">The entire month is one match — CSATs are Runs, DSATs are Wickets</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {sorted.map((team, idx) => {
          const colors = TEAM_COLORS[team.code] || TEAM_COLORS.SMB;
          return (
            <div
              key={team.code}
              className={`relative bg-gradient-to-br ${colors.gradient} rounded-2xl p-5 border ${colors.border}/30 overflow-hidden transition-all hover:scale-[1.02]`}
              data-testid={`team-score-${team.code}`}
            >
              {idx === 0 && (
                <div className="absolute top-2 right-2 bg-amber-400 text-slate-900 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider flex items-center gap-1">
                  <span>1st</span>
                </div>
              )}
              <div className="absolute -right-6 -bottom-6 opacity-[0.06] text-8xl">🏏</div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-8 h-8 ${colors.bg} rounded-lg flex items-center justify-center text-white font-bold text-xs`}>
                    {team.code.slice(0, 2)}
                  </div>
                  <div>
                    <p className="text-white font-bold text-sm leading-tight">{TEAM_NAMES[team.code] || team.code}</p>
                    <p className="text-white/40 text-[10px]">{team.players.length} players</p>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-white font-extrabold text-4xl tracking-tight">
                    {team.runs}<span className="text-white/40 text-2xl">/{team.wickets}</span>
                  </div>
                  <p className="text-white/50 text-xs mt-1">RR: {team.runRate}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrangeCapBanner({ agent, teamCode }: { agent: any; teamCode: string }) {
  if (!agent) return null;
  const totalCsats = (agent.csatSurvey || 0) + (agent.csatEmail || 0);

  return (
    <div className="bg-gradient-to-r from-orange-600/20 via-orange-500/10 to-amber-600/20 border border-orange-500/30 rounded-2xl p-5 mb-8 relative overflow-hidden" data-testid="orange-cap-banner">
      <div className="absolute -right-4 -top-4 opacity-[0.06] text-[120px]">🧢</div>
      <div className="flex items-center gap-4 relative z-10">
        <div className="relative">
          <AgentAvatar name={agent.name} photo={agent.photo} size="lg" className="border-3 border-orange-400 shadow-lg shadow-orange-400/30" />
          <div className="absolute -top-2 -right-2 bg-orange-500 text-white rounded-full p-1.5 shadow-lg">
            <Award className="w-4 h-4" />
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-orange-500 text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">Orange Cap</span>
            <span className="text-orange-300/60 text-xs">{TEAM_NAMES[teamCode] || teamCode}</span>
          </div>
          <h3 className="text-white font-bold text-2xl">{agent.name}</h3>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-orange-300 text-sm font-semibold">{totalCsats} Runs (CSATs)</span>
            <span className="text-white/30">|</span>
            <span className="text-emerald-400 text-sm font-semibold">₹{agent.earnings?.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function BroadcastTable({ agents, orangeCapAgent }: { agents: any[]; orangeCapAgent: any }) {
  return (
    <div className="mb-8" data-testid="broadcast-table">
      <div className="bg-gradient-to-r from-[#1a1a3e] via-[#1e2250] to-[#1a1a3e] rounded-t-xl overflow-hidden border border-white/10">
        <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 py-3 px-6 flex items-center justify-center gap-3">
          <span className="text-3xl">🏏</span>
          <h2 className="text-slate-900 font-black text-2xl tracking-wide uppercase">Batting Leaderboard</h2>
          <span className="text-slate-900/60 font-bold text-lg">IPL CSAT {new Date().getFullYear()}</span>
        </div>

        <div className="grid grid-cols-[3rem_1fr_5rem_5rem_5rem_5rem_7rem] gap-0 px-4 py-2.5 bg-slate-800/80 border-b border-white/10">
          <div className="text-slate-400 font-bold text-xs uppercase tracking-wider text-center">#</div>
          <div className="text-slate-400 font-bold text-xs uppercase tracking-wider pl-2">Player</div>
          <div className="text-slate-400 font-bold text-xs uppercase tracking-wider text-center">Runs</div>
          <div className="text-slate-400 font-bold text-xs uppercase tracking-wider text-center">Wkts</div>
          <div className="text-slate-400 font-bold text-xs uppercase tracking-wider text-center">SR</div>
          <div className="text-slate-400 font-bold text-xs uppercase tracking-wider text-center">Net</div>
          <div className="text-slate-400 font-bold text-xs uppercase tracking-wider text-right pr-2">Earned</div>
        </div>

        {agents.map((agent: any, index: number) => {
          const rank = index + 1;
          const totalCsats = (agent.csatSurvey || 0) + (agent.csatEmail || 0);
          const totalBalls = totalCsats + (agent.dsat || 0);
          const strikeRate = totalBalls > 0 ? ((totalCsats / totalBalls) * 100).toFixed(1) : "0.0";
          const colors = TEAM_COLORS[agent.team] || TEAM_COLORS.SMB;
          const isOrangeCap = orangeCapAgent?.id === agent.id;

          return (
            <div
              key={agent.id}
              className={`grid grid-cols-[3rem_1fr_5rem_5rem_5rem_5rem_7rem] gap-0 items-center px-4 border-b border-white/5 transition-all ${colors.rowBg} ${
                rank === 1 ? "ring-1 ring-amber-400/40" : ""
              }`}
              style={{ minHeight: "3.5rem" }}
              data-testid={`player-card-${agent.id}`}
            >
              <div className={`text-center font-extrabold text-xl ${
                rank === 1 ? "text-amber-400" : rank === 2 ? "text-slate-300" : rank === 3 ? "text-orange-400" : "text-white/70"
              }`}>
                {rank}
              </div>

              <div className="flex items-center gap-3 py-2 pl-2 min-w-0">
                <div className="relative shrink-0">
                  <AgentAvatar
                    name={agent.name}
                    photo={agent.photo}
                    size="sm"
                    className={`border-2 ${colors.border}`}
                  />
                  {isOrangeCap && (
                    <div className="absolute -top-1 -right-1 bg-orange-500 text-white rounded-full p-0.5">
                      <Award className="w-2.5 h-2.5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`font-bold text-base truncate ${rank === 1 ? "text-amber-200" : "text-white"} uppercase tracking-wide`}>
                      {agent.name}
                    </span>
                    {isOrangeCap && <span className="text-orange-400 text-sm">🧢</span>}
                  </div>
                  <span className="text-white/40 text-[10px] font-semibold uppercase tracking-wider">
                    {TEAM_NAMES[agent.team] || agent.team}
                  </span>
                </div>
              </div>

              <div className="text-center font-extrabold text-2xl text-white">
                {totalCsats}
              </div>

              <div className="text-center font-bold text-xl text-red-300">
                {agent.dsat || 0}
              </div>

              <div className="text-center font-bold text-lg text-white/80">
                {strikeRate}
              </div>

              <div className={`text-center font-bold text-lg ${agent.effectiveCsat >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {agent.effectiveCsat}
              </div>

              <div className={`text-right pr-2 font-extrabold text-2xl ${rank === 1 ? "text-amber-400" : "text-emerald-400"}`}>
                ₹{agent.earnings?.toLocaleString()}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function IPL() {
  const [isScrolling, setIsScrolling] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showFireworks, setShowFireworks] = useState(false);
  const [celebrationCsats, setCelebrationCsats] = useState<RecentCsat[]>([]);
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [celebrationBatchId, setCelebrationBatchId] = useState(0);
  const prevTotalRef = useRef<number | null>(null);
  const seenScoreIdsRef = useRef<Set<number>>(new Set());
  const initializedRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fireworksTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollSpeed = 0.8;

  const { data: leaderboard = [] } = useQuery({
    queryKey: ["/api/leaderboard"],
    queryFn: async () => {
      const res = await fetch("/api/leaderboard");
      if (!res.ok) throw new Error("Failed to fetch leaderboard");
      return res.json();
    },
    refetchInterval: 30000,
  });

  const currentTotal = useMemo(() => {
    return leaderboard.reduce((sum: number, a: any) => sum + (a.csatSurvey || 0) + (a.csatEmail || 0), 0);
  }, [leaderboard]);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      fetch("/api/recent-csats?since=120000")
        .then(res => res.json())
        .then((csats: RecentCsat[]) => {
          csats.forEach((c: RecentCsat) => seenScoreIdsRef.current.add(c.id));
        })
        .catch(() => {});
      prevTotalRef.current = currentTotal;
      return;
    }

    if (prevTotalRef.current !== null && currentTotal > prevTotalRef.current) {
      fetch("/api/recent-csats?since=90000")
        .then(res => res.json())
        .then((csats: RecentCsat[]) => {
          const newCsats = csats.filter(c => !seenScoreIdsRef.current.has(c.id));
          if (newCsats.length > 0) {
            newCsats.forEach(c => seenScoreIdsRef.current.add(c.id));
            if (isCelebrating) {
              setCelebrationCsats(prev => [...prev, ...newCsats]);
            } else {
              setCelebrationCsats(newCsats);
              setCelebrationBatchId(prev => prev + 1);
              setIsCelebrating(true);
            }
          } else {
            setShowFireworks(true);
            if (fireworksTimeoutRef.current) clearTimeout(fireworksTimeoutRef.current);
            fireworksTimeoutRef.current = setTimeout(() => setShowFireworks(false), 5000);
          }
        })
        .catch(() => {
          setShowFireworks(true);
          if (fireworksTimeoutRef.current) clearTimeout(fireworksTimeoutRef.current);
          fireworksTimeoutRef.current = setTimeout(() => setShowFireworks(false), 5000);
        });
    }
    prevTotalRef.current = currentTotal;
  }, [currentTotal]);

  const handleCelebrationComplete = useCallback(() => {
    setIsCelebrating(false);
    setCelebrationCsats([]);
  }, []);

  useEffect(() => {
    return () => {
      if (fireworksTimeoutRef.current) clearTimeout(fireworksTimeoutRef.current);
    };
  }, []);

  const teamScores: TeamScore[] = useMemo(() => {
    const teamMap: Record<string, { runs: number; wickets: number; players: any[] }> = {};
    const teamOrder = ["SMB", "ETS", "PHLY", "Training"];
    teamOrder.forEach(t => { teamMap[t] = { runs: 0, wickets: 0, players: [] }; });

    leaderboard.forEach((agent: any) => {
      const team = agent.team || "Unassigned";
      if (!teamMap[team]) teamMap[team] = { runs: 0, wickets: 0, players: [] };
      const csats = (agent.csatSurvey || 0) + (agent.csatEmail || 0);
      teamMap[team].runs += csats;
      teamMap[team].wickets += agent.dsat || 0;
      teamMap[team].players.push(agent);
    });

    const now = new Date();
    const year = now.getFullYear();
    const aprilStart = new Date(year, 3, 1);
    const isApril = now.getMonth() === 3;
    const dayOfApril = isApril ? Math.max(1, Math.min(30, Math.floor((now.getTime() - aprilStart.getTime()) / (1000 * 60 * 60 * 24)) + 1)) : (now < aprilStart ? 1 : 30);

    return Object.entries(teamMap).map(([code, data]) => ({
      name: TEAM_NAMES[code] || code,
      code,
      runs: data.runs,
      wickets: data.wickets,
      players: data.players,
      runRate: dayOfApril > 0 ? (data.runs / dayOfApril).toFixed(2) : "0.00",
    }));
  }, [leaderboard]);

  const orangeCapAgent = useMemo(() => {
    if (leaderboard.length === 0) return null;
    return leaderboard.reduce((top: any, agent: any) => {
      const agentCsats = (agent.csatSurvey || 0) + (agent.csatEmail || 0);
      const topCsats = (top.csatSurvey || 0) + (top.csatEmail || 0);
      return agentCsats > topCsats ? agent : top;
    }, leaderboard[0]);
  }, [leaderboard]);

  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isScrolling) setShowControls(false);
    }, 3000);
  }, [isScrolling]);

  useEffect(() => {
    if (!isScrolling || !scrollRef.current) {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      return;
    }

    const el = scrollRef.current;
    const totalHeight = el.scrollHeight / 2;

    const scroll = () => {
      el.scrollTop += scrollSpeed;
      if (el.scrollTop >= totalHeight) {
        el.scrollTop = 0;
      }
      animationRef.current = requestAnimationFrame(scroll);
    };

    animationRef.current = requestAnimationFrame(scroll);

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isScrolling, leaderboard]);

  useEffect(() => {
    if (isScrolling) {
      controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 3000);
    } else {
      setShowControls(true);
    }
    return () => { if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current); };
  }, [isScrolling]);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  const contentBlock = (keyPrefix: string) => (
    <>
      <CricketScoreboard teams={teamScores} />
      <OrangeCapBanner agent={orangeCapAgent} teamCode={orangeCapAgent?.team || "SMB"} />

      <div className="mb-6">
        <MatchProgress />
      </div>

      <BroadcastTable agents={leaderboard} orangeCapAgent={orangeCapAgent} />

      <div className="h-16" />
    </>
  );

  return (
    <div
      className="h-screen w-screen bg-gradient-to-br from-[#0a1628] via-[#0f1d35] to-[#0a1628] text-white overflow-hidden relative"
      onMouseMove={handleMouseMove}
      onClick={handleMouseMove}
      style={{ cursor: showControls ? "default" : "none" }}
    >
      <FireworksOverlay show={showFireworks} />
      {isCelebrating && celebrationCsats.length > 0 && (
        <CelebrationOverlay csats={celebrationCsats} batchId={celebrationBatchId} onComplete={handleCelebrationComplete} />
      )}

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border border-white/[0.02]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full border border-white/[0.03]" />
      </div>

      <div className={`absolute top-0 left-0 right-0 z-20 transition-all duration-500 ${showControls ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-full"}`}>
        <div className="bg-gradient-to-b from-[#0a1628]/95 to-transparent pb-8 pt-4 px-6">
          <div className="flex items-center justify-between max-w-6xl mx-auto">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-amber-500 to-orange-600 p-2.5 rounded-xl shadow-lg shadow-orange-500/30">
                <span className="text-2xl">🏏</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">IPL CSAT Premier League</h1>
                <p className="text-sm text-slate-400">Live Cricket Scoreboard — April {new Date().getFullYear()}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  fetch("/api/recent-csats?since=86400000")
                    .then(res => res.json())
                    .then((csats: RecentCsat[]) => {
                      if (csats.length > 0) {
                        setCelebrationCsats(csats);
                        setCelebrationBatchId(prev => prev + 1);
                        setIsCelebrating(true);
                      } else {
                        setShowFireworks(true);
                        if (fireworksTimeoutRef.current) clearTimeout(fireworksTimeoutRef.current);
                        fireworksTimeoutRef.current = setTimeout(() => setShowFireworks(false), 5000);
                      }
                    })
                    .catch(() => {
                      setShowFireworks(true);
                      if (fireworksTimeoutRef.current) clearTimeout(fireworksTimeoutRef.current);
                      fireworksTimeoutRef.current = setTimeout(() => setShowFireworks(false), 5000);
                    });
                }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30 transition-all"
                data-testid="button-fireworks"
              >
                🎆 Celebrate
              </button>
              <button
                onClick={() => setIsScrolling(!isScrolling)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                  isScrolling
                    ? "bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30"
                    : "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30"
                }`}
                data-testid="button-toggle-scroll-ipl"
              >
                {isScrolling ? <><Square className="w-4 h-4" /> Stop</> : <><Play className="w-4 h-4" /> Play</>}
              </button>
              <button
                onClick={toggleFullscreen}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm bg-white/10 text-white hover:bg-white/20 border border-white/10 transition-all"
                data-testid="button-fullscreen-ipl"
              >
                {isFullscreen ? <><Minimize className="w-4 h-4" /> Exit</> : <><Maximize className="w-4 h-4" /> Fullscreen</>}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="h-full overflow-hidden px-6 pt-4"
        style={{ scrollBehavior: "auto" }}
      >
        <div className="max-w-5xl mx-auto py-20">
          {contentBlock("a")}
          {contentBlock("b")}
        </div>
      </div>

      <div className={`absolute bottom-0 left-0 right-0 z-20 transition-all duration-500 ${showControls ? "opacity-100 translate-y-0" : "opacity-0 translate-y-full"}`}>
        <div className="bg-gradient-to-t from-[#0a1628]/95 to-transparent pt-8 pb-4 px-6">
          <div className="flex items-center justify-center gap-6 text-xs text-slate-500">
            <span>🏏 IPL Mode</span>
            <span>•</span>
            <span>Auto-refreshes every 30s</span>
            <span>•</span>
            <span>{leaderboard.length} players</span>
            <span>•</span>
            <span>{isScrolling ? "Scrolling" : "Paused"}</span>
            <span>•</span>
            <span>🎆 Fireworks on new CSAT</span>
          </div>
        </div>
      </div>
    </div>
  );
}
