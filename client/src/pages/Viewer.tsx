import { useState, useMemo } from "react";
import { Award, MessageSquare, Mail, AlertCircle, Trophy, TrendingUp, BarChart3, Lock, LogOut, Tv } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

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

function AgentAvatar({ name, photo, size = "md", className = "" }: { name: string; photo?: string | null; size?: "sm" | "md" | "lg"; className?: string }) {
  const [imgError, setImgError] = useState(false);
  const sizeClasses = size === "sm" ? "w-8 h-8 text-xs" : size === "md" ? "w-12 h-12 text-sm" : "w-16 h-16 text-lg";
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

function LoginScreen({ onLogin }: { onLogin: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.message || "Invalid credentials");
        return;
      }

      const data = await res.json();
      localStorage.setItem("viewer_auth", JSON.stringify(data));
      onLogin(data.email);
    } catch {
      setError("Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="bg-gradient-to-br from-[#6366f1] to-[#9333ea] w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">CSAT Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Sign in to view the dashboard</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your.email@company.com"
              required
              data-testid="input-viewer-email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              data-testid="input-viewer-password"
            />
          </div>
          {error && (
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg border border-red-200">
              {error}
            </div>
          )}
          <Button type="submit" className="w-full" disabled={loading} data-testid="button-viewer-login">
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>
      </div>
    </div>
  );
}

function ViewerDashboard({ email, onLogout }: { email: string; onLogout: () => void }) {
  const { data: agents = [] } = useQuery({
    queryKey: ["/api/agents"],
    queryFn: async () => {
      const res = await fetch("/api/agents");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    refetchInterval: 30000,
  });

  const calculateStats = (agent: any) => {
    let csatSurvey = 0, csatEmail = 0, dsat = 0;
    (agent.scores || []).forEach((s: any) => {
      if (s.type === 'escalation') dsat += s.count || 1;
      else if (s.value === null || s.value === undefined) {
        csatEmail += s.count || 1;
      } else if (s.value >= 9) {
        if (s.type === 'email') csatEmail++;
        else csatSurvey++;
      } else if (s.value <= 6) {
        dsat++;
      }
    });
    const totalCsat = csatSurvey + csatEmail;
    const effectiveCsat = Math.max(0, totalCsat - dsat);
    const earnings = effectiveCsat * 100;
    return { csatSurvey, csatEmail, dsat, totalCsat, effectiveCsat, earnings };
  };

  const sortedAgents = useMemo(() => {
    return [...agents].sort((a: any, b: any) => calculateStats(b).earnings - calculateStats(a).earnings);
  }, [agents]);

  const totals = useMemo(() => {
    let totalCsats = 0, totalDsats = 0, totalPayout = 0;
    agents.forEach((a: any) => {
      const s = calculateStats(a);
      totalCsats += s.totalCsat;
      totalDsats += s.dsat;
      totalPayout += s.earnings;
    });
    return { totalCsats, totalDsats, totalPayout };
  }, [agents]);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 px-4 py-3 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-500" />
            <h1 className="font-bold text-xl text-slate-800">CSAT Dashboard</h1>
            <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">View Only</span>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => window.open("/display", "_blank")} data-testid="button-viewer-tv">
              <Tv className="w-4 h-4 mr-1" /> Display on TV
            </Button>
            <span className="text-sm text-slate-500 hidden sm:block">{email}</span>
            <Button variant="outline" size="sm" onClick={onLogout} data-testid="button-viewer-logout">
              <LogOut className="w-4 h-4 mr-1" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-[#6366f1] via-[#7c3aed] to-[#9333ea] rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
            <div className="absolute -right-6 -top-6 opacity-[0.08]"><Trophy className="w-40 h-40" /></div>
            <p className="text-white/70 text-xs font-semibold uppercase tracking-wider mb-3">Total Payout Pool</p>
            <h2 className="font-extrabold mb-3 tracking-tight drop-shadow-lg" style={{ fontSize: "3.5rem", lineHeight: 1 }}>₹{totals.totalPayout.toLocaleString()}</h2>
            <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold border border-white/10">
              💰 Reward: ₹100 per valid CSAT
            </span>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center gap-3 mb-2 text-slate-500">
              <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><TrendingUp className="w-5 h-5" /></div>
              <p className="font-medium">Total CSATs</p>
            </div>
            <h2 className="text-3xl font-bold text-slate-800">{totals.totalCsats}</h2>
            <p className="text-sm text-slate-500 mt-2">Combined Survey & Email (Scores 9-10)</p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center gap-3 mb-2 text-slate-500">
              <div className="p-2 bg-red-100 text-red-600 rounded-lg"><AlertCircle className="w-5 h-5" /></div>
              <p className="font-medium">Total DSATs</p>
            </div>
            <h2 className="text-3xl font-bold text-slate-800">{totals.totalDsats}</h2>
            <p className="text-sm text-slate-500 mt-2">-1 CSAT deduction per DSAT (Scores 0-6)</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" /> Team Roster
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {sortedAgents.map((agent: any, index: number) => {
              const stats = calculateStats(agent);
              return (
                <div key={agent.id} className="px-6 py-4 flex items-center gap-4" data-testid={`row-viewer-agent-${agent.id}`}>
                  <div className={`w-8 text-center font-bold text-lg ${
                    index === 0 ? "text-amber-500" : index === 1 ? "text-slate-400" : index === 2 ? "text-orange-400" : "text-slate-300"
                  }`}>
                    {index + 1}
                  </div>
                  <AgentAvatar name={agent.name} photo={agent.photo} className={`border-2 ${index === 0 ? "border-amber-400" : "border-slate-200"}`} />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm text-slate-800 truncate">{agent.name}</h4>
                    <p className="text-xs text-slate-500">{agent.team}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center text-xs font-medium bg-emerald-50 text-emerald-700 px-2 py-1 rounded">
                      <MessageSquare className="w-3 h-3 mr-1" /> {stats.csatSurvey}
                    </span>
                    <span className="inline-flex items-center text-xs font-medium bg-blue-50 text-blue-700 px-2 py-1 rounded">
                      <Mail className="w-3 h-3 mr-1" /> {stats.csatEmail}
                    </span>
                    {stats.dsat > 0 && (
                      <span className="inline-flex items-center text-xs font-medium bg-red-50 text-red-700 px-2 py-1 rounded">
                        <AlertCircle className="w-3 h-3 mr-1" /> -{stats.dsat}
                      </span>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-emerald-600">₹{stats.earnings.toLocaleString()}</div>
                    <div className="text-[10px] text-slate-400">{stats.effectiveCsat} valid CSATs</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function Viewer() {
  const [auth, setAuth] = useState<{ email: string; role: string } | null>(() => {
    try {
      const stored = localStorage.getItem("viewer_auth");
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  });

  const handleLogin = (email: string) => {
    setAuth({ email, role: "viewer" });
  };

  const handleLogout = () => {
    localStorage.removeItem("viewer_auth");
    setAuth(null);
  };

  if (!auth) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return <ViewerDashboard email={auth.email} onLogout={handleLogout} />;
}
