import { useState } from "react";
import { 
  Trophy, 
  Plus, 
  TrendingUp, 
  AlertCircle, 
  Mail, 
  MessageSquare,
  Award,
  Users,
  Camera
} from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogDescription
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Initial mock data
const INITIAL_AGENTS = [
  {
    id: "1",
    name: "Alex Sharma",
    photo: "https://i.pravatar.cc/150?u=alex",
    team: "Customer Support",
    csatSurvey: 12,
    csatEmail: 5,
    neutral: 2,
    dsat: 1
  },
  {
    id: "2",
    name: "Priya Patel",
    photo: "https://i.pravatar.cc/150?u=priya",
    team: "Training",
    csatSurvey: 8,
    csatEmail: 3,
    neutral: 5,
    dsat: 0
  },
  {
    id: "3",
    name: "Rahul Kumar",
    photo: "https://i.pravatar.cc/150?u=rahul",
    team: "Customer Support",
    csatSurvey: 15,
    csatEmail: 8,
    neutral: 1,
    dsat: 3
  }
];

export default function Home() {
  const [agents, setAgents] = useState(INITIAL_AGENTS);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<any>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    photo: "",
    team: "Customer Support",
    csatSurvey: 0,
    csatEmail: 0,
    neutral: 0,
    dsat: 0
  });

  const calculateStats = (agent: any) => {
    const totalCsat = agent.csatSurvey + agent.csatEmail;
    // For every DSAT, 1 CSAT is deducted
    const effectiveCsat = Math.max(0, totalCsat - agent.dsat);
    const earnings = effectiveCsat * 100;
    
    return {
      totalCsat,
      effectiveCsat,
      earnings
    };
  };

  const handleSaveAgent = () => {
    if (selectedAgent) {
      setAgents(agents.map(a => a.id === selectedAgent.id ? { ...formData, id: a.id } : a));
    } else {
      setAgents([...agents, { ...formData, id: Math.random().toString() }]);
    }
    setIsAddDialogOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      name: "",
      photo: "",
      team: "Customer Support",
      csatSurvey: 0,
      csatEmail: 0,
      neutral: 0,
      dsat: 0
    });
    setSelectedAgent(null);
  };

  const openEditDialog = (agent: any) => {
    setSelectedAgent(agent);
    setFormData({ ...agent });
    setIsAddDialogOpen(true);
  };

  // Sort agents by earnings
  const sortedAgents = [...agents].sort((a, b) => {
    return calculateStats(b).earnings - calculateStats(a).earnings;
  });

  const totalPayout = sortedAgents.reduce((sum, agent) => sum + calculateStats(agent).earnings, 0);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">CSAT Leaderboard</h1>
              <p className="text-xs text-slate-500">Support & Training</p>
            </div>
          </div>
          
          <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
            setIsAddDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button size="icon" className="rounded-full w-10 h-10 shadow-sm bg-primary hover:bg-primary/90 text-white">
                <Plus className="w-5 h-5" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] w-[95vw] rounded-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{selectedAgent ? 'Update Agent Stats' : 'Add New Agent'}</DialogTitle>
                <DialogDescription>
                  Enter agent details and current CSAT metrics.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Agent Name</Label>
                  <Input 
                    id="name" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="e.g. John Doe" 
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="photo">Photo URL</Label>
                  <div className="flex gap-2">
                    <Input 
                      id="photo" 
                      value={formData.photo}
                      onChange={(e) => setFormData({...formData, photo: e.target.value})}
                      placeholder="https://..." 
                    />
                    <Button variant="outline" size="icon" type="button" onClick={() => setFormData({...formData, photo: `https://i.pravatar.cc/150?u=${Math.random()}`})}>
                      <Camera className="w-4 h-4" />
                    </Button>
                  </div>
                  <p className="text-[10px] text-muted-foreground">Click camera icon for a random avatar</p>
                </div>

                <div className="space-y-2">
                  <Label>Team</Label>
                  <Select value={formData.team} onValueChange={(v) => setFormData({...formData, team: v})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select team" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Customer Support">Customer Support</SelectItem>
                      <SelectItem value="Training">Training</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1 text-emerald-600"><MessageSquare className="w-3 h-3"/> Survey CSAT</Label>
                    <Input 
                      type="number" 
                      min="0"
                      value={formData.csatSurvey}
                      onChange={(e) => setFormData({...formData, csatSurvey: parseInt(e.target.value) || 0})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1 text-emerald-600"><Mail className="w-3 h-3"/> Email CSAT</Label>
                    <Input 
                      type="number" 
                      min="0"
                      value={formData.csatEmail}
                      onChange={(e) => setFormData({...formData, csatEmail: parseInt(e.target.value) || 0})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1 text-slate-500">Neutral (7-8)</Label>
                    <Input 
                      type="number" 
                      min="0"
                      value={formData.neutral}
                      onChange={(e) => setFormData({...formData, neutral: parseInt(e.target.value) || 0})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1 text-red-500"><AlertCircle className="w-3 h-3"/> DSAT (0-6)</Label>
                    <Input 
                      type="number" 
                      min="0"
                      value={formData.dsat}
                      onChange={(e) => setFormData({...formData, dsat: parseInt(e.target.value) || 0})}
                    />
                  </div>
                </div>
              </div>
              <Button onClick={handleSaveAgent} className="w-full bg-primary hover:bg-primary/90">
                {selectedAgent ? 'Update Stats' : 'Add Agent'}
              </Button>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-6">
        {/* Summary Card */}
        <div className="bg-gradient-to-br from-primary to-[#8b5cf6] rounded-2xl p-5 text-white shadow-lg shadow-primary/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Trophy className="w-24 h-24" />
          </div>
          <p className="text-primary-foreground/80 text-sm font-medium mb-1">Total Payout Pool</p>
          <h2 className="text-3xl font-bold mb-4">₹{totalPayout.toLocaleString()}</h2>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm">
              <div className="flex items-center gap-1 text-white/80 text-xs mb-1">
                <Users className="w-3 h-3" /> Total Agents
              </div>
              <p className="font-semibold text-lg">{agents.length}</p>
            </div>
            <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm">
              <div className="flex items-center gap-1 text-white/80 text-xs mb-1">
                <TrendingUp className="w-3 h-3" /> Total CSATs
              </div>
              <p className="font-semibold text-lg">
                {agents.reduce((sum, a) => sum + a.csatSurvey + a.csatEmail, 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Rules Banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex gap-3 text-amber-800 text-xs shadow-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold mb-0.5">Reward Rules</p>
            <p>Earn ₹100 for every CSAT (9-10). Every DSAT (0-6) deducts 1 CSAT from the total bucket.</p>
          </div>
        </div>

        {/* Leaderboard */}
        <div>
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-slate-800">
            Top Performers
          </h3>
          
          <div className="space-y-3">
            {sortedAgents.map((agent, index) => {
              const stats = calculateStats(agent);
              const isTop3 = index < 3;
              
              return (
                <div 
                  key={agent.id} 
                  onClick={() => openEditDialog(agent)}
                  className={`bg-white rounded-2xl p-4 shadow-sm border cursor-pointer hover:shadow-md transition-all
                    ${index === 0 ? 'border-amber-200 bg-gradient-to-r from-amber-50/50 to-white' : 
                      index === 1 ? 'border-slate-200' : 
                      index === 2 ? 'border-orange-200' : 'border-slate-100'}`}
                >
                  <div className="flex items-center gap-3">
                    {/* Rank */}
                    <div className={`w-6 flex justify-center font-bold text-lg
                      ${index === 0 ? 'text-amber-500' : 
                        index === 1 ? 'text-slate-400' : 
                        index === 2 ? 'text-orange-400' : 'text-slate-300'}`}
                    >
                      {index + 1}
                    </div>

                    {/* Photo */}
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

                    {/* Details */}
                    <div className="flex-1">
                      <h4 className="font-bold text-sm text-slate-800">{agent.name}</h4>
                      <p className="text-[10px] text-slate-500 font-medium">{agent.team}</p>
                      
                      <div className="flex items-center gap-2 mt-1.5">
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

                    {/* Earnings */}
                    <div className="text-right">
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
              <div className="text-center py-10 bg-white rounded-2xl border border-slate-200 border-dashed">
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Users className="w-5 h-5 text-slate-400" />
                </div>
                <h3 className="text-sm font-medium text-slate-900 mb-1">No agents added yet</h3>
                <p className="text-xs text-slate-500">Click the + button to add team members</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
