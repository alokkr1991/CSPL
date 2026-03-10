import { useState, useEffect } from "react";
import { Award, MessageSquare, Mail, AlertCircle } from "lucide-react";

export default function Leaderboard() {
  const [agents, setAgents] = useState<any[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('csat_agents');
    if (saved) {
      try {
        setAgents(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  const calculateStats = (agent: any) => {
    let filteredScores = agent.scores || [];
    let csatSurvey = 0, csatEmail = 0, neutral = 0, dsat = 0;
    
    filteredScores.forEach((s: any) => {
      if (s.type === 'escalation') dsat += s.count || 1;
      else if (s.type === 'email' && s.value === undefined) {
         csatEmail += s.count || 1;
      }
      else {
        if (s.value >= 9) {
          if (s.type === 'email') csatEmail++;
          else csatSurvey++;
        } else if (s.value >= 7) {
          neutral++;
        } else {
          dsat++;
        }
      }
    });

    const totalCsat = csatSurvey + csatEmail;
    const effectiveCsat = Math.max(0, totalCsat - dsat);
    const earnings = effectiveCsat * 100;
    
    return {
      csatSurvey: csatSurvey || 0, 
      csatEmail: csatEmail || 0, 
      neutral: neutral || 0, 
      dsat: dsat || 0,
      totalCsat: totalCsat || 0, 
      effectiveCsat: effectiveCsat || 0, 
      earnings: earnings || 0
    };
  };

  const sortedAgents = [...agents].sort((a, b) => {
    return calculateStats(b).earnings - calculateStats(a).earnings;
  });

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 pb-10">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 px-4 py-4 shadow-sm">
        <div className="flex items-center justify-center gap-2">
          <Award className="w-6 h-6 text-amber-500" />
          <h1 className="font-bold text-xl text-slate-800">Live Leaderboard</h1>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-3">
        {sortedAgents.map((agent, index) => {
          const stats = calculateStats(agent);
          return (
            <div 
              key={agent.id} 
              className={`bg-white rounded-2xl p-4 shadow-sm border
                ${index === 0 ? 'border-amber-200 bg-gradient-to-r from-amber-50/50 to-white' : 
                  index === 1 ? 'border-slate-200' : 
                  index === 2 ? 'border-orange-200' : 'border-slate-100'}`}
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
                  <img 
                    src={agent.photo || `https://i.pravatar.cc/150?u=${agent.id}`} 
                    alt={agent.name}
                    className={`w-12 h-12 rounded-full object-cover border-2 
                      ${index === 0 ? 'border-amber-400' : 'border-slate-200'}`}
                  />
                  {index === 0 && (
                    <div className="absolute -top-2 -right-2 bg-amber-400 text-white rounded-full p-0.5">
                      <Award className="w-3 h-3" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-sm text-slate-800 truncate">{agent.name}</h4>
                  <p className="text-[10px] text-slate-500 font-medium truncate">{agent.team}</p>
                  
                  <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                    <span className="inline-flex items-center text-[10px] font-medium bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">
                      <MessageSquare className="w-2.5 h-2.5 mr-1" /> {stats.csatSurvey}
                    </span>
                    <span className="inline-flex items-center text-[10px] font-medium bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">
                      <Mail className="w-2.5 h-2.5 mr-1" /> {stats.csatEmail}
                    </span>
                    {stats.dsat > 0 && (
                      <span className="inline-flex items-center text-[10px] font-medium bg-red-50 text-red-700 px-1.5 py-0.5 rounded">
                        <AlertCircle className="w-2.5 h-2.5 mr-1" /> -{stats.dsat}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-bold text-emerald-600">
                    ₹{stats.earnings.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">
                    {stats.effectiveCsat} valid CSATs
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {agents.length === 0 && (
          <div className="text-center py-10 text-slate-500">
            No data available yet.
          </div>
        )}
      </main>
    </div>
  );
}
