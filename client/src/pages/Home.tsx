import { useState, useMemo, useEffect } from "react";
import { 
  Trophy, 
  Plus, 
  TrendingUp, 
  AlertCircle, 
  Mail, 
  MessageSquare,
  Award,
  Users,
  Camera,
  Upload,
  BarChart3,
  Calendar as CalendarIcon,
  Download,
  Share2
} from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import Papa from "papaparse";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts';
import { 
  format, 
  isToday, 
  isThisWeek, 
  isThisMonth, 
  isThisQuarter, 
  subWeeks, 
  subMonths, 
  isSameWeek, 
  isSameMonth,
  isWithinInterval 
} from "date-fns";

// Initial mock data based on provided CSV
const INITIAL_AGENTS = [
  { id: "1", name: "Abraham Mendez", photo: "https://i.pravatar.cc/150?u=abraham", team: "PHLY", scores: [{ type: 'survey', value: 10, date: new Date().toISOString() }, { type: 'survey', value: 9, date: new Date().toISOString() }] },
  { id: "2", name: "Sherlyn Barros", photo: "https://i.pravatar.cc/150?u=sherlyn", team: "PHLY", scores: [{ type: 'survey', value: 9, date: new Date().toISOString() }] },
  { id: "3", name: "Skylar Sanchez", photo: "https://i.pravatar.cc/150?u=skylar", team: "PHLY", scores: [{ type: 'survey', value: 10, date: new Date().toISOString() }] },
  { id: "4", name: "Santiago Urbizu", photo: "https://i.pravatar.cc/150?u=santiago", team: "SMB", scores: [{ type: 'survey', value: 10, date: new Date().toISOString() }] },
  { id: "5", name: "Alan Lopez", photo: "https://i.pravatar.cc/150?u=alan", team: "SMB", scores: [{ type: 'survey', value: 10, date: new Date().toISOString() }] },
];

export default function Home() {
  const [agents, setAgents] = useState<any[]>(() => {
    const saved = localStorage.getItem('csat_agents');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch(e) {}
    }
    return INITIAL_AGENTS;
  });

  useEffect(() => {
    localStorage.setItem('csat_agents', JSON.stringify(agents));
  }, [agents]);

  const [dateFilter, setDateFilter] = useState("all");
  const [dateRange, setDateRange] = useState<any>({ from: undefined, to: undefined });
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [isManualUpdateOpen, setIsManualUpdateOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<any>(null);
  const { toast } = useToast();

  // Form states for full agent creation
  const [formData, setFormData] = useState({
    name: "",
    photo: "",
    team: "Customer Support",
  });

  // Form states specifically for manual score updates
  const [manualUpdateData, setManualUpdateData] = useState({
    agentId: "",
    emailCsats: 0,
    dsat: 0, // Escalations count as DSATs
    date: new Date().toISOString().split('T')[0]
  });

  const calculateStats = (agent: any) => {
    let filteredScores = agent.scores || [];
    
    if (dateFilter !== 'all') {
      const now = new Date();
      filteredScores = filteredScores.filter((score: any) => {
        const d = new Date(score.date);
        switch(dateFilter) {
          case 'today': return isToday(d);
          case 'thisWeek': return isThisWeek(d);
          case 'lastWeek': return isSameWeek(d, subWeeks(now, 1));
          case 'thisMonth': return isThisMonth(d);
          case 'lastMonth': return isSameMonth(d, subMonths(now, 1));
          case 'thisQuarter': return isThisQuarter(d);
          case 'custom':
            if (dateRange?.from && dateRange?.to) {
              return isWithinInterval(d, { start: dateRange.from, end: dateRange.to });
            }
            return true;
          default: return true;
        }
      });
    }

    let csatSurvey = 0, csatEmail = 0, neutral = 0, dsat = 0;
    
    filteredScores.forEach((s: any) => {
      if (s.type === 'escalation') dsat += s.count || 1;
      else if (s.type === 'email' && s.value === undefined) {
         // Direct manual email CSAT add without score value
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
    // For every DSAT, 1 CSAT is deducted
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

  const handleSaveAgent = () => {
    if (selectedAgent) {
      setAgents(agents.map(a => a.id === selectedAgent.id ? { ...a, ...formData } : a));
      toast({ title: "Agent updated successfully" });
    } else {
      setAgents([...agents, { ...formData, id: Math.random().toString(), scores: [] }]);
      toast({ title: "Agent added successfully" });
    }
    setIsAddDialogOpen(false);
    resetForm();
  };

  const handleManualUpdate = () => {
    if (!manualUpdateData.agentId) {
      toast({ title: "Please select an agent", variant: "destructive" });
      return;
    }

    setAgents(agents.map(a => {
      if (a.id === manualUpdateData.agentId) {
        const newScores = [...(a.scores || [])];
        
        if (manualUpdateData.emailCsats > 0) {
          newScores.push({
            type: 'email',
            count: manualUpdateData.emailCsats,
            date: new Date(manualUpdateData.date).toISOString()
          });
        }
        
        if (manualUpdateData.dsat > 0) {
          newScores.push({
            type: 'escalation',
            count: manualUpdateData.dsat,
            date: new Date(manualUpdateData.date).toISOString()
          });
        }

        return { ...a, scores: newScores };
      }
      return a;
    }));

    toast({ 
      title: "Scores updated", 
      description: `Added metrics for ${manualUpdateData.date}` 
    });
    
    setIsManualUpdateOpen(false);
    setManualUpdateData({ agentId: "", emailCsats: 0, dsat: 0, date: new Date().toISOString().split('T')[0] });
  };

  const resetForm = () => {
    setFormData({
      name: "",
      photo: "",
      team: "Customer Support"
    });
    setSelectedAgent(null);
  };

  const openEditDialog = (agent: any) => {
    setSelectedAgent(agent);
    setFormData({ 
      name: agent.name, 
      photo: agent.photo, 
      team: agent.team 
    });
    setIsAddDialogOpen(true);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const newAgentsMap = new Map();
          
          agents.forEach(a => newAgentsMap.set(a.name, {...a}));

          results.data.forEach((row: any) => {
            const name = row['Agent Name'] || row['Name'] || row['Agent'] || row['Case Owner: Full Name'];
            const existingAgent = newAgentsMap.get(name);
            const team = existingAgent ? existingAgent.team : (row['Team'] || row['Teams'] || 'Unassigned');
            const scoreType = (row['Score Type'] || row['Source'] || 'Survey').toLowerCase().includes('email') ? 'email' : 'survey';
            const score = parseInt(row['Score'] || row['Rating'] || row['Survey Response']);
            
            // Try to parse date, default to today if not found
            let dateStr = new Date().toISOString();
            const rawDate = row['Date'] || row['Created Date'];
            if (rawDate) {
              const parsed = new Date(rawDate);
              if (!isNaN(parsed.getTime())) dateStr = parsed.toISOString();
            }

            if (!name || isNaN(score)) return;

            if (!newAgentsMap.has(name)) {
              newAgentsMap.set(name, {
                id: Math.random().toString(),
                name,
                team,
                photo: `https://i.pravatar.cc/150?u=${name}`,
                scores: []
              });
            }

            const agent = newAgentsMap.get(name);
            agent.scores.push({
              type: scoreType,
              value: score,
              date: dateStr
            });
          });

          setAgents(Array.from(newAgentsMap.values()));
          setIsUploadDialogOpen(false);
          toast({
            title: "Report Uploaded Successfully",
            description: `Processed ${results.data.length} records.`,
          });
        } catch (error) {
          toast({
            title: "Error parsing file",
            description: "Please check if the CSV format matches the template.",
            variant: "destructive"
          });
        }
      },
      error: (error) => {
        toast({
          title: "Upload Failed",
          description: error.message,
          variant: "destructive"
        });
      }
    });
  };

  const downloadTemplate = () => {
    const template = "Agent Name,Team,Score Type,Score\nJohn Doe,Customer Support,Survey,10\nJane Smith,Training,Email,9\nJohn Doe,Customer Support,Survey,5";
    const blob = new Blob([template], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', 'salesforce_template.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const downloadReport = () => {
    const headers = ["Rank", "Agent Name", "Team", "Survey CSATs", "Email CSATs", "DSATs", "Valid CSATs", "Earnings (INR)"];
    
    const rows = sortedAgents.map((agent, index) => {
      const stats = calculateStats(agent);
      return [
        index + 1,
        `"${agent.name}"`,
        `"${agent.team}"`,
        stats.csatSurvey,
        stats.csatEmail,
        stats.dsat,
        stats.effectiveCsat,
        stats.earnings
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', `csat_leaderboard_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const shareLeaderboard = () => {
    const url = `${window.location.origin}/leaderboard`;
    navigator.clipboard.writeText(url);
    toast({
      title: "Link Copied!",
      description: "Read-only leaderboard link copied to clipboard.",
    });
  };

  // Sort agents by earnings
  const sortedAgents = [...agents].sort((a, b) => {
    return calculateStats(b).earnings - calculateStats(a).earnings;
  });

  const totalPayout = sortedAgents.reduce((sum, agent) => sum + calculateStats(agent).earnings, 0);
  const totalCsats = sortedAgents.reduce((sum, a) => sum + calculateStats(a).totalCsat, 0);
  const totalDsats = sortedAgents.reduce((sum, a) => sum + calculateStats(a).dsat, 0);

  // Chart data
  const chartData = useMemo(() => {
    return sortedAgents.slice(0, 5).map(agent => ({
      name: agent.name.split(' ')[0], // First name only for chart
      'Valid CSATs': calculateStats(agent).effectiveCsat,
      'DSATs': calculateStats(agent).dsat,
      'Earnings': calculateStats(agent).earnings
    }));
  }, [sortedAgents, dateFilter, dateRange]);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 px-4">
        <div className="max-w-7xl mx-auto py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-bold text-lg md:text-xl leading-tight">CSAT Management</h1>
                <p className="text-xs md:text-sm text-slate-500">Support & Training Dashboard</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {/* Date Filter */}
            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger className="w-[140px] md:w-[160px] h-9 text-xs md:text-sm bg-slate-50 border-slate-200">
                <CalendarIcon className="w-3.5 h-3.5 mr-2 text-slate-500" />
                <SelectValue placeholder="Filter by Date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="thisWeek">This Week</SelectItem>
                <SelectItem value="lastWeek">Last Week</SelectItem>
                <SelectItem value="thisMonth">This Month</SelectItem>
                <SelectItem value="lastMonth">Last Month</SelectItem>
                <SelectItem value="thisQuarter">This Quarter</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>

            {dateFilter === 'custom' && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="h-9 px-2 text-xs font-normal border-slate-200 bg-slate-50">
                    {dateRange.from ? (
                      dateRange.to ? (
                        <>{format(dateRange.from, "LLL dd")} - {format(dateRange.to, "LLL dd")}</>
                      ) : (
                        format(dateRange.from, "LLL dd")
                      )
                    ) : (
                      "Pick Dates"
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={dateRange.from}
                    selected={dateRange}
                    onSelect={setDateRange}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>
            )}

            <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block"></div>

            <Button variant="outline" className="hidden md:flex gap-2" onClick={shareLeaderboard}>
              <Share2 className="w-4 h-4" /> Share View
            </Button>

            <Button variant="outline" className="hidden md:flex gap-2" onClick={downloadReport}>
              <Download className="w-4 h-4" /> Download Report
            </Button>

            <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="hidden md:flex gap-2">
                  <Upload className="w-4 h-4" /> Upload Report
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Upload Salesforce Report</DialogTitle>
                  <DialogDescription>
                    Upload your CSV feedback survey report here to automatically update the leaderboard.
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm space-y-2">
                    <p className="font-medium text-slate-800">Expected CSV Columns:</p>
                    <ul className="list-disc pl-5 text-slate-600 space-y-1">
                      <li><strong>Agent Name</strong> (e.g., John Doe)</li>
                      <li><strong>Team</strong> (Customer Support or Training)</li>
                      <li><strong>Score Type</strong> (Survey or Email)</li>
                      <li><strong>Score</strong> (0-10)</li>
                    </ul>
                    <Button variant="link" className="h-auto p-0 text-primary mt-2" onClick={downloadTemplate}>
                      <Download className="w-3 h-3 mr-1" /> Download CSV Template
                    </Button>
                  </div>

                  <div className="grid w-full max-w-sm items-center gap-1.5">
                    <Label htmlFor="csv">Report File (CSV)</Label>
                    <Input id="csv" type="file" accept=".csv" onChange={handleFileUpload} />
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={isManualUpdateOpen} onOpenChange={setIsManualUpdateOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="hidden md:flex gap-2">
                  <Mail className="w-4 h-4" /> Quick Add
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Quick Add Metrics</DialogTitle>
                  <DialogDescription>
                    Manually add Email CSATs or Escalations to an existing agent.
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Select Agent</Label>
                    <Select value={manualUpdateData.agentId} onValueChange={(v) => setManualUpdateData({...manualUpdateData, agentId: v})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose an agent" />
                      </SelectTrigger>
                      <SelectContent>
                        {agents.map(agent => (
                          <SelectItem key={agent.id} value={agent.id}>{agent.name} ({agent.team})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-1 text-blue-600"><Mail className="w-4 h-4"/> Email CSATs</Label>
                      <Input 
                        type="number" 
                        min="0"
                        value={manualUpdateData.emailCsats}
                        onChange={(e) => setManualUpdateData({...manualUpdateData, emailCsats: parseInt(e.target.value) || 0})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-1 text-red-500"><AlertCircle className="w-4 h-4"/> Escalations</Label>
                      <Input 
                        type="number" 
                        min="0"
                        value={manualUpdateData.dsat}
                        onChange={(e) => setManualUpdateData({...manualUpdateData, dsat: parseInt(e.target.value) || 0})}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <Label className="flex items-center gap-1 text-slate-600"><CalendarIcon className="w-4 h-4"/> Date Received</Label>
                    <Input 
                      type="date" 
                      value={manualUpdateData.date}
                      onChange={(e) => setManualUpdateData({...manualUpdateData, date: e.target.value})}
                    />
                  </div>
                  
                  <p className="text-xs text-slate-500 mt-2">
                    Note: Escalations are counted as DSATs and will deduct from the valid CSAT pool.
                  </p>
                </div>
                <DialogFooter>
                  <Button onClick={handleManualUpdate} className="w-full bg-primary hover:bg-primary/90">
                    Apply Updates
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
              setIsAddDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button className="flex gap-2 bg-primary hover:bg-primary/90 text-white shadow-sm">
                  <Plus className="w-4 h-4" /> <span className="hidden md:inline">Add Agent</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px] w-[95vw] rounded-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{selectedAgent ? 'Update Agent Stats' : 'Add New Agent'}</DialogTitle>
                  <DialogDescription>
                    Enter agent details and current CSAT metrics manually.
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
            
            {/* Mobile upload trigger */}
            <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button size="icon" variant="outline" className="md:hidden">
                  <Upload className="w-4 h-4" />
                </Button>
              </DialogTrigger>
            </Dialog>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 md:py-8 space-y-6 md:space-y-8">
        
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          <div className="bg-gradient-to-br from-primary to-[#8b5cf6] rounded-2xl p-6 text-white shadow-lg shadow-primary/20 relative overflow-hidden">
            <div className="absolute -right-4 -top-4 p-4 opacity-10">
              <Trophy className="w-32 h-32" />
            </div>
            <p className="text-primary-foreground/80 text-sm font-medium mb-1">Total Payout Pool</p>
            <h2 className="text-4xl font-bold mb-2">₹{totalPayout.toLocaleString()}</h2>
            <div className="flex items-center gap-2 text-sm text-white/90">
              <span className="bg-white/20 px-2 py-0.5 rounded-full backdrop-blur-sm">Reward: ₹100 per valid CSAT</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center gap-3 mb-2 text-slate-500">
              <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                <TrendingUp className="w-5 h-5" />
              </div>
              <p className="font-medium">Total CSATs</p>
            </div>
            <h2 className="text-3xl font-bold text-slate-800">{totalCsats}</h2>
            <p className="text-sm text-slate-500 mt-2">Combined Survey & Email (Scores 9-10)</p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center gap-3 mb-2 text-slate-500">
              <div className="p-2 bg-red-100 text-red-600 rounded-lg">
                <AlertCircle className="w-5 h-5" />
              </div>
              <p className="font-medium">Total DSATs</p>
            </div>
            <h2 className="text-3xl font-bold text-slate-800">{totalDsats}</h2>
            <p className="text-sm text-slate-500 mt-2 text-red-500 font-medium">-1 CSAT deduction applied per DSAT (Scores 0-6)</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          
          {/* Main Content Area - Desktop Dashboard */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Desktop Chart View */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hidden md:block">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary" /> Top Performers Overview
                </h3>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <RechartsTooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Legend />
                    <Bar dataKey="Valid CSATs" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    <Bar dataKey="DSATs" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Desktop Table View */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hidden md:block">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" /> Team Roster
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 font-medium">
                    <tr>
                      <th className="px-6 py-4">Agent</th>
                      <th className="px-6 py-4">Team</th>
                      <th className="px-6 py-4">Survey CSAT</th>
                      <th className="px-6 py-4">Email CSAT</th>
                      <th className="px-6 py-4">DSAT</th>
                      <th className="px-6 py-4 text-right">Valid Earnings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedAgents.map(agent => {
                      const stats = calculateStats(agent);
                      return (
                        <tr key={agent.id} className="hover:bg-slate-50 cursor-pointer transition-colors" onClick={() => openEditDialog(agent)}>
                          <td className="px-6 py-4 flex items-center gap-3 font-medium text-slate-800">
                            <img src={agent.photo || `https://i.pravatar.cc/150?u=${agent.id}`} alt="" className="w-8 h-8 rounded-full" />
                            {agent.name}
                          </td>
                          <td className="px-6 py-4 text-slate-600">{agent.team}</td>
                          <td className="px-6 py-4">
                            <span className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded-md font-medium">{stats.csatSurvey}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-md font-medium">{stats.csatEmail}</span>
                          </td>
                          <td className="px-6 py-4">
                            {stats.dsat > 0 ? (
                              <span className="bg-red-50 text-red-700 px-2 py-1 rounded-md font-medium">{stats.dsat}</span>
                            ) : '-'}
                          </td>
                          <td className="px-6 py-4 text-right font-bold text-emerald-600">
                            ₹{stats.earnings.toLocaleString()}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* Sidebar Area - Mobile Leaderboard Layout */}
          <div className="lg:col-span-1">
            <h3 className="font-bold text-xl mb-4 flex items-center gap-2 text-slate-800">
              <Award className="w-6 h-6 text-amber-500" /> Leaderboard
            </h3>
            
            <div className="space-y-3">
              {sortedAgents.map((agent, index) => {
                const stats = calculateStats(agent);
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
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-sm text-slate-800 truncate">{agent.name}</h4>
                        <p className="text-[10px] text-slate-500 font-medium truncate">{agent.team}</p>
                        
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                          <span className="inline-flex items-center text-[10px] font-medium bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded" title="Survey CSAT">
                            <MessageSquare className="w-2.5 h-2.5 mr-1" /> {stats.csatSurvey}
                          </span>
                          <span className="inline-flex items-center text-[10px] font-medium bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded" title="Email CSAT">
                            <Mail className="w-2.5 h-2.5 mr-1" /> {stats.csatEmail}
                          </span>
                          {stats.dsat > 0 && (
                            <span className="inline-flex items-center text-[10px] font-medium bg-red-50 text-red-700 px-1.5 py-0.5 rounded" title="DSAT">
                              <AlertCircle className="w-2.5 h-2.5 mr-1" /> -{stats.dsat}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Earnings */}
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
                <div className="text-center py-10 bg-white rounded-2xl border border-slate-200 border-dashed">
                  <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Users className="w-5 h-5 text-slate-400" />
                  </div>
                  <h3 className="text-sm font-medium text-slate-900 mb-1">No agents added yet</h3>
                  <p className="text-xs text-slate-500">Upload a report or add manually</p>
                </div>
              )}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
