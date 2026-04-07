import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Award, Play, Square, Maximize, Minimize } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { CelebrationOverlay, FireworksOverlay, useCelebrationTrigger } from "../components/CelebrationComponents";
import miLogo from "@assets/download_1775580254424.jpg";
import cskLogo from "@assets/download_(1)_1775580254423.png";
import lsgLogo from "@assets/download_(2)_1775580254422.jpg";
import rcbLogo from "@assets/download_(1)_1775580254424.jpg";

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
    bg: "bg-yellow-600",
    border: "border-yellow-500",
    text: "text-yellow-400",
    gradient: "from-yellow-900 via-yellow-800 to-yellow-700",
    light: "bg-yellow-500/15",
    accent: "#eab308",
    rowBg: "bg-yellow-700/80",
  },
  PHLY: {
    bg: "bg-cyan-600",
    border: "border-cyan-500",
    text: "text-cyan-300",
    gradient: "from-cyan-900 via-cyan-800 to-cyan-700",
    light: "bg-cyan-500/15",
    accent: "#06b6d4",
    rowBg: "bg-cyan-700/80",
  },
  Training: {
    bg: "bg-red-600",
    border: "border-red-500",
    text: "text-red-400",
    gradient: "from-red-900 via-red-800 to-red-700",
    light: "bg-red-500/15",
    accent: "#ef4444",
    rowBg: "bg-red-700/80",
  },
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
  earnings: number;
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
        <p className="text-slate-400 text-xs">9-10 = 10 Runs, 7-8 = Dot Ball, ≤6 = -10 Runs + Wicket, Email = 10 Runs | CSAT = ₹100, DSAT = -₹100</p>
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
              <img src={TEAM_LOGO_IMGS[team.code]} alt="" className="absolute -right-4 -bottom-4 opacity-[0.10] w-20 h-20 object-contain" />
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center overflow-hidden`}>
                    <img src={TEAM_LOGO_IMGS[team.code]} alt={TEAM_NAMES[team.code]} className="w-full h-full object-contain" />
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
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-white/50 text-xs">RR: {team.runRate}</p>
                    <p className={`text-xs font-bold ${team.earnings >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {team.earnings < 0 ? "-" : ""}₹{Math.abs(team.earnings).toLocaleString()}
                    </p>
                  </div>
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
  const totalRuns = agent.iplRuns || 0;

  return (
    <div className="bg-gradient-to-r from-orange-600/20 via-orange-500/10 to-amber-600/20 border border-orange-500/30 rounded-2xl p-5 mb-8 relative overflow-hidden" data-testid="orange-cap-banner">
      <div className="absolute -right-4 -top-4 opacity-[0.06] text-[120px]" style={{ filter: "sepia(1) saturate(3) hue-rotate(-10deg) brightness(1.1)" }}>🧢</div>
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
            <span className="text-orange-300/60 text-xs flex items-center gap-1">{TEAM_LOGO_IMGS[teamCode] && <img src={TEAM_LOGO_IMGS[teamCode]} alt="" className="w-4 h-4 object-contain inline" />} {TEAM_NAMES[teamCode] || teamCode}</span>
          </div>
          <h3 className="text-white font-bold text-2xl">{agent.name}</h3>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-orange-300 text-sm font-semibold">{totalRuns} Runs</span>
            <span className="text-white/30">|</span>
            <span className="text-red-300 text-sm font-semibold">{agent.iplWickets || 0} Wkts</span>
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
          const iplRuns = agent.iplRuns || 0;
          const iplWickets = agent.iplWickets || 0;
          const totalBalls = iplRuns + iplWickets;
          const strikeRate = totalBalls > 0 ? ((iplRuns / totalBalls) * 100).toFixed(1) : "0.0";
          const netRuns = iplRuns - iplWickets;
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
                    {isOrangeCap && <span className="text-sm" style={{ filter: "sepia(1) saturate(3) hue-rotate(-10deg) brightness(1.1)" }}>🧢</span>}
                  </div>
                  <span className="text-white/40 text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1">
                    {TEAM_LOGO_IMGS[agent.team] && <img src={TEAM_LOGO_IMGS[agent.team]} alt="" className="w-4 h-4 object-contain" />} {TEAM_NAMES[agent.team] || agent.team}
                  </span>
                </div>
              </div>

              <div className="text-center font-extrabold text-2xl text-white">
                {iplRuns}
              </div>

              <div className="text-center font-bold text-xl text-red-300">
                {iplWickets}
              </div>

              <div className="text-center font-bold text-lg text-white/80">
                {strikeRate}
              </div>

              <div className={`text-center font-bold text-lg ${netRuns >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {netRuns}
              </div>

              <div className={`text-right pr-2 font-extrabold text-2xl ${(agent.iplEarnings || 0) < 0 ? "text-red-400" : "text-emerald-400"}`}>
                {(agent.iplEarnings || 0) < 0 ? "-" : ""}₹{Math.abs(agent.iplEarnings || 0).toLocaleString()}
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
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fireworksTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollSpeed = 0.8;

  const { data: leaderboard = [] } = useQuery({
    queryKey: ["/api/ipl-leaderboard"],
    queryFn: async () => {
      const res = await fetch("/api/ipl-leaderboard");
      if (!res.ok) throw new Error("Failed to fetch leaderboard");
      return res.json();
    },
    refetchInterval: 30000,
  });

  const { celebrationCsats, isCelebrating, celebrationBatchId, handleCelebrationComplete, handleManualCelebrate } = useCelebrationTrigger(leaderboard);

  useEffect(() => {
    return () => {
      if (fireworksTimeoutRef.current) clearTimeout(fireworksTimeoutRef.current);
    };
  }, []);

  const teamScores: TeamScore[] = useMemo(() => {
    const teamMap: Record<string, { runs: number; wickets: number; earnings: number; players: any[] }> = {};
    const teamOrder = ["SMB", "ETS", "PHLY", "Training"];
    teamOrder.forEach(t => { teamMap[t] = { runs: 0, wickets: 0, earnings: 0, players: [] }; });

    leaderboard.forEach((agent: any) => {
      const team = agent.team || "Unassigned";
      if (!teamMap[team]) teamMap[team] = { runs: 0, wickets: 0, earnings: 0, players: [] };
      teamMap[team].runs += agent.iplRuns || 0;
      teamMap[team].wickets += agent.iplWickets || 0;
      teamMap[team].earnings += agent.iplEarnings || 0;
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
      earnings: data.earnings,
      players: data.players,
      runRate: dayOfApril > 0 ? (data.runs / dayOfApril).toFixed(2) : "0.00",
    }));
  }, [leaderboard]);

  const orangeCapAgent = useMemo(() => {
    if (leaderboard.length === 0) return null;
    return leaderboard.reduce((top: any, agent: any) => {
      return (agent.iplRuns || 0) > (top.iplRuns || 0) ? agent : top;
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
                onClick={handleManualCelebrate}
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
