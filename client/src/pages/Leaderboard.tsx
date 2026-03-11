import { useState } from "react";
import { Award, MessageSquare, Mail, AlertCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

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

export default function Leaderboard() {
  const { data: leaderboard = [], isLoading } = useQuery({
    queryKey: ["/api/leaderboard"],
    queryFn: async () => {
      const res = await fetch("/api/leaderboard");
      if (!res.ok) throw new Error("Failed to fetch leaderboard");
      return res.json();
    },
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
        <div className="text-slate-500 text-lg">Loading leaderboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 pb-10">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 px-4 py-4 shadow-sm">
        <div className="flex items-center justify-center gap-2">
          <Award className="w-6 h-6 text-amber-500" />
          <h1 className="font-bold text-xl text-slate-800">Live Leaderboard</h1>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-3">
        {leaderboard.map((agent: any, index: number) => (
          <div 
            key={agent.id} 
            className={`bg-white rounded-2xl p-4 shadow-sm border
              ${index === 0 ? 'border-amber-200 bg-gradient-to-r from-amber-50/50 to-white' : 
                index === 1 ? 'border-slate-200' : 
                index === 2 ? 'border-orange-200' : 'border-slate-100'}`}
            data-testid={`card-leaderboard-${agent.id}`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-6 flex justify-center font-bold text-lg
                ${index === 0 ? 'text-amber-500' : 
                  index === 1 ? 'text-slate-400' : 
                  index === 2 ? 'text-orange-400' : 'text-slate-300'}`}
              >
                {index + 1}
              </div>

              <div className="relative">
                <AgentAvatar name={agent.name} photo={agent.photo} className={`border-2 ${index === 0 ? 'border-amber-400' : 'border-slate-200'}`} />
                {index === 0 && (
                  <div className="absolute -top-2 -right-2 bg-amber-400 text-white rounded-full p-0.5">
                    <Award className="w-3 h-3" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-sm text-slate-800 truncate" data-testid={`text-name-${agent.id}`}>{agent.name}</h4>
                <p className="text-[10px] text-slate-500 font-medium truncate">{agent.team}</p>
                
                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                  <span className="inline-flex items-center text-[10px] font-medium bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">
                    <MessageSquare className="w-2.5 h-2.5 mr-1" /> {agent.csatSurvey}
                  </span>
                  <span className="inline-flex items-center text-[10px] font-medium bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">
                    <Mail className="w-2.5 h-2.5 mr-1" /> {agent.csatEmail}
                  </span>
                  {agent.dsat > 0 && (
                    <span className="inline-flex items-center text-[10px] font-medium bg-red-50 text-red-700 px-1.5 py-0.5 rounded">
                      <AlertCircle className="w-2.5 h-2.5 mr-1" /> -{agent.dsat}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="font-bold text-emerald-600" data-testid={`text-earnings-${agent.id}`}>
                  ₹{agent.earnings.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400 font-medium">
                  {agent.effectiveCsat} valid CSATs
                </div>
              </div>
            </div>
          </div>
        ))}
        {leaderboard.length === 0 && (
          <div className="text-center py-10 text-slate-500">
            No data available yet.
          </div>
        )}
      </main>
    </div>
  );
}
