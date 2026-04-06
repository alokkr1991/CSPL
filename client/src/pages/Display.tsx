import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Award, MessageSquare, Mail, AlertCircle, Trophy, Play, Square, Maximize, Minimize, TrendingUp, IndianRupee, BarChart3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { CelebrationOverlay, useCelebrationTrigger } from "../components/CelebrationComponents";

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

function SummaryCards({ leaderboard }: { leaderboard: any[] }) {
  const totals = useMemo(() => {
    let totalCsat = 0, totalDsat = 0, totalEarnings = 0;
    leaderboard.forEach((a: any) => {
      totalCsat += (a.csatSurvey || 0) + (a.csatEmail || 0);
      totalDsat += a.dsat || 0;
      totalEarnings += a.earnings || 0;
    });
    return { totalCsat, totalDsat, totalEarnings };
  }, [leaderboard]);

  return (
    <div className="grid grid-cols-3 gap-6 mb-10">
      <div className="bg-gradient-to-br from-[#6366f1] via-[#7c3aed] to-[#9333ea] rounded-2xl p-8 shadow-2xl shadow-purple-500/30 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 opacity-[0.08]"><Trophy className="w-48 h-48" /></div>
        <div className="absolute -right-4 -bottom-4 opacity-[0.05]"><Trophy className="w-28 h-28 rotate-12" /></div>
        <div className="absolute top-4 right-4 bg-white/15 backdrop-blur-sm rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white/90 border border-white/10 flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" /> Live
        </div>
        <div className="flex items-center gap-2 mb-3">
          <IndianRupee className="w-5 h-5 text-white/50" />
          <span className="text-white/60 font-semibold text-xs uppercase tracking-wider">Total Payout Pool</span>
        </div>
        <div className="text-7xl md:text-8xl font-extrabold text-white tracking-tight drop-shadow-lg mb-3">₹{totals.totalEarnings.toLocaleString()}</div>
        <div className="inline-flex items-center bg-white/15 backdrop-blur-sm text-white/90 text-xs font-semibold px-4 py-1.5 rounded-full border border-white/10">
          💰 Reward: ₹100 per valid CSAT
        </div>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          <span className="text-slate-400 font-semibold text-sm">Total CSATs</span>
        </div>
        <div className="text-4xl font-bold text-white">{totals.totalCsat}</div>
        <div className="text-xs text-slate-500 mt-2">Combined Survey & Email (Scores 9-10)</div>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur">
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="w-5 h-5 text-red-400" />
          <span className="text-slate-400 font-semibold text-sm">Total DSATs</span>
        </div>
        <div className="text-4xl font-bold text-white">{totals.totalDsat}</div>
        <div className="text-xs text-slate-500 mt-2">-1 CSAT deduction applied per DSAT (Scores 0-6)</div>
      </div>
    </div>
  );
}

function TopPerformersChart({ leaderboard }: { leaderboard: any[] }) {
  const top5 = useMemo(() => leaderboard.slice(0, 5), [leaderboard]);
  const maxVal = useMemo(() => {
    let m = 0;
    top5.forEach(a => { m = Math.max(m, (a.csatSurvey || 0) + (a.csatEmail || 0), a.dsat || 0); });
    return Math.max(m, 1);
  }, [top5]);

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-10 backdrop-blur">
      <div className="flex items-center gap-2 mb-6">
        <BarChart3 className="w-5 h-5 text-slate-400" />
        <h3 className="font-bold text-lg text-white">Top Performers Overview</h3>
      </div>

      <div className="flex items-end justify-around gap-4" style={{ height: "200px" }}>
        {top5.map((agent: any) => {
          const csats = (agent.csatSurvey || 0) + (agent.csatEmail || 0);
          const dsats = agent.dsat || 0;
          const csatHeight = maxVal > 0 ? (csats / maxVal) * 160 : 0;
          const dsatHeight = maxVal > 0 ? (dsats / maxVal) * 160 : 0;

          return (
            <div key={agent.id} className="flex flex-col items-center flex-1">
              <div className="flex items-end gap-1.5" style={{ height: "170px" }}>
                <div className="flex flex-col items-center justify-end">
                  {csats > 0 && <span className="text-xs text-emerald-400 font-bold mb-1">{csats}</span>}
                  <div
                    className="w-10 bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-lg transition-all duration-700"
                    style={{ height: `${Math.max(csatHeight, 4)}px` }}
                  />
                </div>
                <div className="flex flex-col items-center justify-end">
                  {dsats > 0 && <span className="text-xs text-red-400 font-bold mb-1">{dsats}</span>}
                  <div
                    className="w-10 bg-gradient-to-t from-red-600 to-red-400 rounded-t-lg transition-all duration-700"
                    style={{ height: `${Math.max(dsats > 0 ? dsatHeight : 0, dsats > 0 ? 4 : 0)}px` }}
                  />
                </div>
              </div>
              <div className="mt-3 text-center">
                <p className="text-xs text-slate-300 font-medium truncate max-w-[80px]">
                  {agent.name.split(" ")[0]}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-6 mt-6">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-emerald-500 rounded-sm" />
          <span className="text-xs text-slate-400 font-medium">Valid CSATs</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-red-500 rounded-sm" />
          <span className="text-xs text-slate-400 font-medium">DSATs</span>
        </div>
      </div>
    </div>
  );
}

export default function Display() {
  const [isScrolling, setIsScrolling] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>();
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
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

  const { celebrationCsats, isCelebrating, celebrationBatchId, handleCelebrationComplete } = useCelebrationTrigger(leaderboard);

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
      <SummaryCards leaderboard={leaderboard} />
      <TopPerformersChart leaderboard={leaderboard} />

      <div className="mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-lg text-white">Team Roster Rankings</h3>
        </div>
      </div>

      {leaderboard.map((agent: any, index: number) => {
        const rank = index + 1;
        const isTop3 = rank <= 3;
        return (
          <div
            key={`${keyPrefix}-${agent.id}`}
            className={`mb-4 rounded-2xl p-5 flex items-center gap-5 transition-all ${
              rank === 1
                ? "bg-gradient-to-r from-amber-500/15 to-amber-400/5 border border-amber-500/30 shadow-lg shadow-amber-500/10"
                : rank === 2
                ? "bg-gradient-to-r from-slate-400/10 to-slate-300/5 border border-slate-400/20"
                : rank === 3
                ? "bg-gradient-to-r from-orange-500/10 to-orange-400/5 border border-orange-500/20"
                : "bg-white/5 border border-white/10"
            }`}
          >
            <div className={`w-12 text-center font-bold text-2xl ${
              rank === 1 ? "text-amber-400" : rank === 2 ? "text-slate-300" : rank === 3 ? "text-orange-400" : "text-slate-500"
            }`}>
              {rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`}
            </div>

            <div className="relative">
              <AgentAvatar
                name={agent.name}
                photo={agent.photo}
                size={isTop3 ? "lg" : "md"}
                className={`border-3 ${rank === 1 ? "border-amber-400 shadow-lg shadow-amber-400/30" : rank === 2 ? "border-slate-300" : rank === 3 ? "border-orange-400" : "border-white/20"}`}
              />
              {rank === 1 && (
                <div className="absolute -top-2 -right-2 bg-amber-400 text-slate-900 rounded-full p-1 shadow-lg">
                  <Award className="w-4 h-4" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h3 className={`font-bold truncate ${isTop3 ? "text-xl" : "text-lg"} ${rank === 1 ? "text-amber-200" : "text-white"}`}>
                {agent.name}
              </h3>
              <p className="text-sm text-slate-400 font-medium">{agent.team}</p>

              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <span className="inline-flex items-center text-xs font-semibold bg-emerald-500/15 text-emerald-400 px-3 py-1 rounded-lg border border-emerald-500/20">
                  <MessageSquare className="w-3.5 h-3.5 mr-1.5" /> {agent.csatSurvey} Survey
                </span>
                <span className="inline-flex items-center text-xs font-semibold bg-blue-500/15 text-blue-400 px-3 py-1 rounded-lg border border-blue-500/20">
                  <Mail className="w-3.5 h-3.5 mr-1.5" /> {agent.csatEmail} Email
                </span>
                {agent.dsat > 0 && (
                  <span className="inline-flex items-center text-xs font-semibold bg-red-500/15 text-red-400 px-3 py-1 rounded-lg border border-red-500/20">
                    <AlertCircle className="w-3.5 h-3.5 mr-1.5" /> -{agent.dsat} DSAT
                  </span>
                )}
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className={`font-bold ${isTop3 ? "text-3xl" : "text-2xl"} ${rank === 1 ? "text-amber-400" : "text-emerald-400"}`}>
                ₹{agent.earnings.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 font-medium mt-1">
                {agent.effectiveCsat} valid CSATs
              </div>
            </div>
          </div>
        );
      })}

      <div className="h-16" />
    </>
  );

  return (
    <div
      className="h-screen w-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white overflow-hidden relative"
      onMouseMove={handleMouseMove}
      onClick={handleMouseMove}
      style={{ cursor: showControls ? "default" : "none" }}
    >
      {isCelebrating && celebrationCsats.length > 0 && (
        <CelebrationOverlay csats={celebrationCsats} batchId={celebrationBatchId} onComplete={handleCelebrationComplete} />
      )}
      <div className={`absolute top-0 left-0 right-0 z-20 transition-all duration-500 ${showControls ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-full"}`}>
        <div className="bg-gradient-to-b from-slate-900/95 to-transparent pb-8 pt-4 px-6">
          <div className="flex items-center justify-between max-w-6xl mx-auto">
            <div className="flex items-center gap-3">
              <div className="bg-amber-500/20 p-2 rounded-xl">
                <Trophy className="w-8 h-8 text-amber-400" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">CSAT Leaderboard</h1>
                <p className="text-sm text-slate-400">Live Performance Dashboard</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsScrolling(!isScrolling)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                  isScrolling
                    ? "bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30"
                    : "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30"
                }`}
                data-testid="button-toggle-scroll"
              >
                {isScrolling ? <><Square className="w-4 h-4" /> Stop</> : <><Play className="w-4 h-4" /> Play</>}
              </button>
              <button
                onClick={toggleFullscreen}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm bg-white/10 text-white hover:bg-white/20 border border-white/10 transition-all"
                data-testid="button-fullscreen"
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
        <div className="bg-gradient-to-t from-slate-900/95 to-transparent pt-8 pb-4 px-6">
          <div className="flex items-center justify-center gap-6 text-xs text-slate-500">
            <span>Auto-refreshes every 30s</span>
            <span>•</span>
            <span>{leaderboard.length} agents</span>
            <span>•</span>
            <span>{isScrolling ? "Scrolling" : "Paused"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
