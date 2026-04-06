import { useState, useMemo, useEffect, useCallback } from "react";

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
  Share2,
  Tv,
  Trash2,
  PartyPopper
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
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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

export default function Home() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dateFilter, setDateFilter] = useState("all");
  const [dateRange, setDateRange] = useState<any>({ from: undefined, to: undefined });
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [isManualUpdateOpen, setIsManualUpdateOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<any>(null);

  const [formData, setFormData] = useState({
    name: "",
    photo: "",
    team: "PHLY",
  });

  const [manualUpdateData, setManualUpdateData] = useState({
    agentId: "",
    emailCsats: 0,
    dsat: 0,
    date: new Date().toISOString().split('T')[0],
    comment: ""
  });

  const { data: agents = [], isLoading } = useQuery({
    queryKey: ["/api/agents"],
    queryFn: async () => {
      const res = await fetch("/api/agents");
      if (!res.ok) throw new Error("Failed to fetch agents");
      return res.json();
    },
  });

  const createAgentMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create agent");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/agents"] }),
  });

  const updateAgentMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const res = await fetch(`/api/agents/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update agent");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/agents"] }),
  });

  const uploadMutation = useMutation({
    mutationFn: async (rows: any[]) => {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rows),
      });
      if (!res.ok) throw new Error("Failed to upload");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/agents"] }),
  });

  const addScoreMutation = useMutation({
    mutationFn: async (scoreData: any) => {
      const res = await fetch("/api/scores/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scoreData),
      });
      if (!res.ok) throw new Error("Failed to add scores");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/agents"] }),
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
      else if (s.type === 'email' && (s.value === undefined || s.value === null)) {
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

  const handleSaveAgent = async () => {
    if (selectedAgent) {
      await updateAgentMutation.mutateAsync({ id: selectedAgent.id, data: { name: formData.name, photo: formData.photo, team: formData.team } });
      toast({ title: "Agent updated successfully" });
    } else {
      await createAgentMutation.mutateAsync({ name: formData.name, photo: formData.photo || null, team: formData.team });
      toast({ title: "Agent added successfully" });
    }
    setIsAddDialogOpen(false);
    resetForm();
  };

  const handleManualUpdate = async () => {
    if (!manualUpdateData.agentId) {
      toast({ title: "Please select an agent", variant: "destructive" });
      return;
    }

    const agentId = parseInt(manualUpdateData.agentId);
    const scoresToAdd: any[] = [];
    
    if (manualUpdateData.emailCsats > 0) {
      scoresToAdd.push({
        agentId,
        type: 'email',
        value: null,
        count: manualUpdateData.emailCsats,
        date: new Date(manualUpdateData.date).toISOString(),
        comment: manualUpdateData.comment || undefined,
      });
    }
    
    if (manualUpdateData.dsat > 0) {
      scoresToAdd.push({
        agentId,
        type: 'escalation',
        value: null,
        count: manualUpdateData.dsat,
        date: new Date(manualUpdateData.date).toISOString(),
      });
    }

    if (scoresToAdd.length > 0) {
      await addScoreMutation.mutateAsync(scoresToAdd);
    }

    toast({ 
      title: "Scores updated", 
      description: `Added metrics for ${manualUpdateData.date}` 
    });
    
    setIsManualUpdateOpen(false);
    setManualUpdateData({ agentId: "", emailCsats: 0, dsat: 0, date: new Date().toISOString().split('T')[0] });
  };

  const resetForm = () => {
    setFormData({ name: "", photo: "", team: "PHLY" });
    setSelectedAgent(null);
  };

  const openEditDialog = (agent: any) => {
    setSelectedAgent(agent);
    setFormData({ name: agent.name, photo: agent.photo || "", team: agent.team });
    setIsAddDialogOpen(true);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const parseCSVText = (text: string) => {
      Papa.parse(text, {
        header: true,
        skipEmptyLines: 'greedy',
        transformHeader: (h: string) => h.replace(/[\r\n]+/g, '').trim(),
        complete: async (results) => {
          try {
            const rows: any[] = [];

            results.data.forEach((row: any) => {
              const cleanRow: any = {};
              for (const key of Object.keys(row)) {
                cleanRow[key] = typeof row[key] === 'string' ? row[key].replace(/[\r\n]+/g, ' ').trim() : row[key];
              }

              const getField = (keys: string[], fuzzyMatch?: string) => {
                for (const key of Object.keys(cleanRow)) {
                  const k = key.trim().toLowerCase();
                  if (keys.some(target => k === target.toLowerCase())) {
                    const val = typeof cleanRow[key] === 'string' ? cleanRow[key].trim() : cleanRow[key];
                    return val || undefined;
                  }
                }
                if (fuzzyMatch) {
                  for (const key of Object.keys(cleanRow)) {
                    const k = key.trim().toLowerCase();
                    if (k.includes(fuzzyMatch.toLowerCase())) {
                      const val = typeof cleanRow[key] === 'string' ? cleanRow[key].trim() : cleanRow[key];
                      return val || undefined;
                    }
                  }
                }
                return undefined;
              };
            const name = getField(['Agent Name', 'Name', 'Agent', 'Case Owner: Full Name']);
            const scoreStr = getField(['Survey Response', 'Response', 'Score', 'CSAT Score', 'Rating']);
            const score = parseFloat(scoreStr);
            const dateStr = getField(['Date', 'Created Date', 'Timestamp']) || new Date().toISOString();
            const caseNumber = getField(['Case Number', 'CaseNumber', 'Case #', 'Case Id']) || undefined;
            const comment = getField(['Comment', 'Comments', 'Customer Comment', 'Feedback', 'Survey Comment', 'Customer Feedback', 'Agent Feedback', 'Survey Feedback', 'Remark', 'Remarks', 'Note', 'Notes', 'Description'], 'comment') || getField([], 'feedback') || undefined;
            
            const normName = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
            const existingAgent = agents.find((a: any) => normName(a.name) === normName(name));
            const team = existingAgent ? existingAgent.team : (getField(['Team', 'Teams']) || 'Unassigned');
            const scoreType = (getField(['Score Type', 'Source']) || 'Survey').toLowerCase().includes('email') ? 'email' : 'survey';

            if (!name || isNaN(score)) return;

            rows.push({
              name,
              team,
              type: scoreType,
              value: score,
              count: 1,
              date: new Date(dateStr).toISOString(),
              caseNumber: caseNumber || undefined,
              comment: comment || undefined,
            });
          });

          await uploadMutation.mutateAsync(rows);
          setIsUploadDialogOpen(false);
          toast({
            title: "Report Uploaded Successfully",
            description: `Processed ${rows.length} records.`,
          });
          } catch (error) {
            toast({
              title: "Error parsing file",
              description: "Please check if the CSV format matches the template.",
              variant: "destructive"
            });
          }
        },
        error: (error: any) => {
          toast({ title: "Upload Failed", description: error.message, variant: "destructive" });
        }
      });
    };

    const reader = new FileReader();
    reader.onload = (e) => {
      const buffer = e.target?.result as ArrayBuffer;
      if (!buffer) return;
      let text = new TextDecoder('utf-8').decode(buffer);
      if (text.includes('\ufffd')) {
        text = new TextDecoder('iso-8859-1').decode(buffer);
      }
      parseCSVText(text);
    };
    reader.onerror = () => {
      toast({ title: "Upload Failed", description: "Could not read the file.", variant: "destructive" });
    };
    reader.readAsArrayBuffer(file);
  };

  const downloadTemplate = () => {
    const template = "Case Owner: Full Name,Survey Response,Date,Case Number,Comment\nJohn Doe,10,2025-03-10,CS-001,Great support experience!\nJane Smith,9,2025-03-10,CS-002,Very helpful agent\nJohn Doe,5,2025-03-10,CS-003,Could be better";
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

  const sortedAgents = [...agents].sort((a: any, b: any) => {
    return calculateStats(b).earnings - calculateStats(a).earnings;
  });

  const totalPayout = sortedAgents.reduce((sum: number, agent: any) => sum + calculateStats(agent).earnings, 0);
  const totalCsats = sortedAgents.reduce((sum: number, a: any) => sum + calculateStats(a).totalCsat, 0);
  const totalDsats = sortedAgents.reduce((sum: number, a: any) => sum + calculateStats(a).dsat, 0);

  const chartData = useMemo(() => {
    return sortedAgents.slice(0, 5).map((agent: any) => ({
      name: agent.name.split(' ')[0],
      'Valid CSATs': calculateStats(agent).effectiveCsat,
      'DSATs': calculateStats(agent).dsat,
      'Earnings': calculateStats(agent).earnings
    }));
  }, [sortedAgents, dateFilter, dateRange]);

  const downloadReport = () => {
    const headers = ["Rank", "Agent Name", "Team", "Survey CSATs", "Email CSATs", "DSATs", "Valid CSATs", "Earnings (INR)"];
    const rows = sortedAgents.map((agent: any, index: number) => {
      const stats = calculateStats(agent);
      return [index + 1, `"${agent.name}"`, `"${agent.team}"`, stats.csatSurvey, stats.csatEmail, stats.dsat, stats.effectiveCsat, stats.earnings].join(",");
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
    toast({ title: "Link Copied!", description: "Read-only leaderboard link copied to clipboard." });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
        <div className="text-slate-500 text-lg">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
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
                      ) : format(dateRange.from, "LLL dd")
                    ) : "Pick Dates"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar initialFocus mode="range" defaultMonth={dateRange.from} selected={dateRange} onSelect={setDateRange} numberOfMonths={2} />
                </PopoverContent>
              </Popover>
            )}

            <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block"></div>

            <Button variant="outline" className="hidden md:flex gap-2" onClick={shareLeaderboard} data-testid="button-share">
              <Share2 className="w-4 h-4" /> Share View
            </Button>

            <Button variant="outline" className="hidden md:flex gap-2" onClick={() => window.open("/display", "_blank")} data-testid="button-display-tv">
              <Tv className="w-4 h-4" /> Display on TV
            </Button>

            <Button variant="outline" className="hidden md:flex gap-2 border-amber-300 text-amber-600 hover:bg-amber-50" onClick={() => window.open("/ipl", "_blank")} data-testid="button-ipl">
              🏏 IPL Mode
            </Button>

            <Button variant="outline" className="hidden md:flex gap-2 border-purple-300 text-purple-600 hover:bg-purple-50" onClick={async () => { await fetch("/api/celebrate-last", { method: "POST" }); }} data-testid="button-celebrate-last">
              <PartyPopper className="w-4 h-4" /> Last Score
            </Button>

            <Button variant="outline" className="hidden md:flex gap-2" onClick={downloadReport} data-testid="button-download-report">
              <Download className="w-4 h-4" /> Download Report
            </Button>

            <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="hidden md:flex gap-2" data-testid="button-upload">
                  <Upload className="w-4 h-4" /> Upload Report
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Upload Salesforce Report</DialogTitle>
                  <DialogDescription>Upload your CSV feedback survey report to automatically update the leaderboard.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm space-y-2">
                    <p className="font-medium text-slate-800">Expected CSV Columns:</p>
                    <ul className="list-disc pl-5 text-slate-600 space-y-1">
                      <li><strong>Case Owner: Full Name</strong></li>
                      <li><strong>Survey Response</strong> or <strong>Response</strong> (0-10)</li>
                      <li><strong>Date</strong> or <strong>Created Date</strong></li>
                      <li><strong>Case Number</strong> (prevents duplicate entries)</li>
                      <li><strong>Comment</strong> or <strong>Customer Comment</strong> (shown in IPL celebrations)</li>
                    </ul>
                    <Button variant="link" className="h-auto p-0 text-primary mt-2" onClick={downloadTemplate}>
                      <Download className="w-3 h-3 mr-1" /> Download CSV Template
                    </Button>
                  </div>
                  <div className="grid w-full max-w-sm items-center gap-1.5">
                    <Label htmlFor="csv">Report File (CSV)</Label>
                    <Input id="csv" type="file" accept=".csv" onChange={handleFileUpload} data-testid="input-csv" />
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={isManualUpdateOpen} onOpenChange={setIsManualUpdateOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="hidden md:flex gap-2" data-testid="button-quick-add">
                  <Mail className="w-4 h-4" /> Quick Add
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Quick Add Metrics</DialogTitle>
                  <DialogDescription>Manually add Email CSATs or Escalations to an existing agent.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Select Agent</Label>
                    <Select value={manualUpdateData.agentId} onValueChange={(v) => setManualUpdateData({...manualUpdateData, agentId: v})}>
                      <SelectTrigger><SelectValue placeholder="Choose an agent" /></SelectTrigger>
                      <SelectContent className="max-h-60 overflow-y-auto">
                        {[...agents].sort((a: any, b: any) => a.name.localeCompare(b.name)).map((agent: any) => (
                          <SelectItem key={agent.id} value={agent.id.toString()}>{agent.name} ({agent.team})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-1 text-blue-600"><Mail className="w-4 h-4"/> Email CSATs</Label>
                      <Input type="number" min="0" value={manualUpdateData.emailCsats} onChange={(e) => setManualUpdateData({...manualUpdateData, emailCsats: parseInt(e.target.value) || 0})} data-testid="input-email-csats" />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-1 text-red-500"><AlertCircle className="w-4 h-4"/> Escalations</Label>
                      <Input type="number" min="0" value={manualUpdateData.dsat} onChange={(e) => setManualUpdateData({...manualUpdateData, dsat: parseInt(e.target.value) || 0})} data-testid="input-escalations" />
                    </div>
                  </div>
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <Label className="flex items-center gap-1 text-slate-600"><CalendarIcon className="w-4 h-4"/> Date Received</Label>
                    <Input type="date" value={manualUpdateData.date} onChange={(e) => setManualUpdateData({...manualUpdateData, date: e.target.value})} data-testid="input-date" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-600">Customer Comment (optional)</Label>
                    <Input type="text" placeholder="e.g. Great support experience!" value={manualUpdateData.comment} onChange={(e) => setManualUpdateData({...manualUpdateData, comment: e.target.value})} data-testid="input-comment" />
                    <p className="text-xs text-slate-400">Shown during IPL celebration cards</p>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">Note: Escalations are counted as DSATs and will deduct from the valid CSAT pool.</p>
                </div>
                <DialogFooter>
                  <Button onClick={handleManualUpdate} className="w-full bg-primary hover:bg-primary/90" data-testid="button-apply-updates">Apply Updates</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={isAddDialogOpen} onOpenChange={(open) => { setIsAddDialogOpen(open); if (!open) resetForm(); }}>
              <DialogTrigger asChild>
                <Button className="flex gap-2 bg-primary hover:bg-primary/90 text-white shadow-sm" data-testid="button-add-agent">
                  <Plus className="w-4 h-4" /> <span className="hidden md:inline">Add Agent</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px] w-[95vw] rounded-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{selectedAgent ? 'Update Agent' : 'Add New Agent'}</DialogTitle>
                  <DialogDescription>Enter agent details.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Agent Name</Label>
                    <Input id="name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="e.g. John Doe" data-testid="input-agent-name" />
                  </div>
                  <div className="space-y-2">
                    <Label>Photo</Label>
                    <div className="flex items-center gap-3">
                      <AgentAvatar name={formData.name || "?"} photo={formData.photo} size="lg" className="border-2 border-slate-200" />
                      <div className="flex-1 space-y-2">
                        <Label htmlFor="photo-upload" className="cursor-pointer">
                          <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors text-sm font-medium text-slate-700">
                            <Camera className="w-4 h-4" /> Upload Photo
                          </div>
                        </Label>
                        <Input 
                          id="photo-upload" 
                          type="file" 
                          accept="image/*" 
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file || !selectedAgent) return;
                            const fd = new FormData();
                            fd.append("photo", file);
                            try {
                              const res = await fetch(`/api/agents/${selectedAgent.id}/photo`, { method: "POST", body: fd });
                              if (!res.ok) throw new Error("Upload failed");
                              const updated = await res.json();
                              setFormData({...formData, photo: updated.photo});
                              queryClient.invalidateQueries({ queryKey: ["/api/agents"] });
                              toast({ title: "Photo updated!" });
                            } catch {
                              toast({ title: "Failed to upload photo", variant: "destructive" });
                            }
                          }}
                          data-testid="input-photo-upload"
                        />
                        {!selectedAgent && (
                          <p className="text-xs text-slate-400">Save agent first, then upload photo</p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Team</Label>
                    <Select value={formData.team} onValueChange={(v) => setFormData({...formData, team: v})}>
                      <SelectTrigger><SelectValue placeholder="Select team" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PHLY">PHLY</SelectItem>
                        <SelectItem value="SMB">SMB</SelectItem>
                        <SelectItem value="ETS">ETS</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {selectedAgent && selectedAgent.scores && selectedAgent.scores.length > 0 && (
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">Scores ({selectedAgent.scores.length})</Label>
                    <div className="max-h-48 overflow-y-auto space-y-1 border rounded-lg p-2 bg-slate-50">
                      {selectedAgent.scores.map((score: any) => (
                        <div key={score.id} className="flex items-center justify-between px-2 py-1.5 bg-white rounded border text-xs">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <span className={`px-1.5 py-0.5 rounded font-medium ${
                              score.type === 'escalation' ? 'bg-red-100 text-red-700' :
                              score.type === 'email' ? 'bg-blue-100 text-blue-700' :
                              'bg-emerald-100 text-emerald-700'
                            }`}>
                              {score.type === 'escalation' ? 'DSAT' : score.type === 'email' ? 'Email' : 'Survey'}
                            </span>
                            {score.value !== null && score.value !== undefined && (
                              <span className="text-slate-600">Score: {score.value}</span>
                            )}
                            <span className="text-slate-400 truncate">{score.date ? new Date(score.date).toLocaleDateString() : ''}</span>
                          </div>
                          <button
                            type="button"
                            className="p-1 hover:bg-red-50 rounded text-slate-400 hover:text-red-500 transition-colors"
                            data-testid={`button-delete-score-${score.id}`}
                            onClick={async (e) => {
                              e.stopPropagation();
                              if (!confirm("Delete this score entry?")) return;
                              try {
                                await fetch(`/api/scores/${score.id}`, { method: "DELETE" });
                                queryClient.invalidateQueries({ queryKey: ["/api/agents"] });
                                setSelectedAgent({
                                  ...selectedAgent,
                                  scores: selectedAgent.scores.filter((s: any) => s.id !== score.id)
                                });
                                toast({ title: "Score deleted" });
                              } catch {
                                toast({ title: "Failed to delete score", variant: "destructive" });
                              }
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <Button onClick={handleSaveAgent} className="w-full bg-primary hover:bg-primary/90" data-testid="button-save-agent">
                  {selectedAgent ? 'Update Agent' : 'Add Agent'}
                </Button>
              </DialogContent>
            </Dialog>
            
            <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button size="icon" variant="outline" className="md:hidden" data-testid="button-upload-mobile">
                  <Upload className="w-4 h-4" />
                </Button>
              </DialogTrigger>
            </Dialog>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 md:py-8 space-y-6 md:space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          <div className="bg-gradient-to-br from-[#6366f1] via-[#7c3aed] to-[#9333ea] rounded-2xl p-6 text-white shadow-xl shadow-purple-500/25 relative overflow-hidden">
            <div className="absolute -right-6 -top-6 opacity-[0.08]"><Trophy className="w-40 h-40" /></div>
            <div className="absolute -right-3 -bottom-3 opacity-[0.06]"><Trophy className="w-24 h-24 rotate-12" /></div>
            <div className="absolute top-3 right-3 bg-white/15 backdrop-blur-sm rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider">Live</div>
            <p className="text-white/70 text-xs font-semibold uppercase tracking-wider mb-3">Total Payout Pool</p>
            <h2 className="font-extrabold mb-3 tracking-tight drop-shadow-lg" style={{ fontSize: "5rem", lineHeight: 1 }} data-testid="text-total-payout">₹{totalPayout.toLocaleString()}</h2>
            <div className="flex items-center gap-2">
              <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold border border-white/10">
                💰 Reward: ₹100 per valid CSAT
              </span>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center gap-3 mb-2 text-slate-500">
              <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><TrendingUp className="w-5 h-5" /></div>
              <p className="font-medium">Total CSATs</p>
            </div>
            <h2 className="text-3xl font-bold text-slate-800" data-testid="text-total-csats">{totalCsats}</h2>
            <p className="text-sm text-slate-500 mt-2">Combined Survey & Email (Scores 9-10)</p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center gap-3 mb-2 text-slate-500">
              <div className="p-2 bg-red-100 text-red-600 rounded-lg"><AlertCircle className="w-5 h-5" /></div>
              <p className="font-medium">Total DSATs</p>
            </div>
            <h2 className="text-3xl font-bold text-slate-800" data-testid="text-total-dsats">{totalDsats}</h2>
            <p className="text-sm text-slate-500 mt-2 text-red-500 font-medium">-1 CSAT deduction applied per DSAT (Scores 0-6)</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hidden md:block">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-primary" /> Top Performers Overview</h3>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <RechartsTooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                    <Legend />
                    <Bar dataKey="Valid CSATs" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    <Bar dataKey="DSATs" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hidden md:block">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2"><Users className="w-5 h-5 text-primary" /> Team Roster</h3>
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
                    {sortedAgents.map((agent: any) => {
                      const stats = calculateStats(agent);
                      return (
                        <tr key={agent.id} className="hover:bg-slate-50 cursor-pointer transition-colors" onClick={() => openEditDialog(agent)} data-testid={`row-agent-${agent.id}`}>
                          <td className="px-6 py-4 flex items-center gap-3 font-medium text-slate-800">
                            <AgentAvatar name={agent.name} photo={agent.photo} size="sm" />
                            {agent.name}
                          </td>
                          <td className="px-6 py-4 text-slate-600">{agent.team}</td>
                          <td className="px-6 py-4"><span className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded-md font-medium">{stats.csatSurvey}</span></td>
                          <td className="px-6 py-4"><span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-md font-medium">{stats.csatEmail}</span></td>
                          <td className="px-6 py-4">{stats.dsat > 0 ? <span className="bg-red-50 text-red-700 px-2 py-1 rounded-md font-medium">{stats.dsat}</span> : '-'}</td>
                          <td className="px-6 py-4 text-right font-bold text-emerald-600">₹{stats.earnings.toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <h3 className="font-bold text-xl mb-4 flex items-center gap-2 text-slate-800"><Award className="w-6 h-6 text-amber-500" /> Leaderboard</h3>
            <div className="space-y-3">
              {sortedAgents.map((agent: any, index: number) => {
                const stats = calculateStats(agent);
                return (
                  <div key={agent.id} onClick={() => openEditDialog(agent)}
                    className={`bg-white rounded-2xl p-4 shadow-sm border cursor-pointer hover:shadow-md transition-all
                      ${index === 0 ? 'border-amber-200 bg-gradient-to-r from-amber-50/50 to-white' : 
                        index === 1 ? 'border-slate-200' : 
                        index === 2 ? 'border-orange-200' : 'border-slate-100'}`}
                    data-testid={`card-agent-${agent.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-6 flex justify-center font-bold text-lg ${index === 0 ? 'text-amber-500' : index === 1 ? 'text-slate-400' : index === 2 ? 'text-orange-400' : 'text-slate-300'}`}>
                        {index + 1}
                      </div>
                      <div className="relative">
                        <AgentAvatar name={agent.name} photo={agent.photo} className={`border-2 ${index === 0 ? 'border-amber-400' : 'border-slate-200'}`} />
                        {index === 0 && <div className="absolute -top-2 -right-2 bg-amber-400 text-white rounded-full p-0.5"><Award className="w-3 h-3" /></div>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-sm text-slate-800 truncate">{agent.name}</h4>
                        <p className="text-[10px] text-slate-500 font-medium truncate">{agent.team}</p>
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                          <span className="inline-flex items-center text-[10px] font-medium bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded"><MessageSquare className="w-2.5 h-2.5 mr-1" /> {stats.csatSurvey}</span>
                          <span className="inline-flex items-center text-[10px] font-medium bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded"><Mail className="w-2.5 h-2.5 mr-1" /> {stats.csatEmail}</span>
                          {stats.dsat > 0 && <span className="inline-flex items-center text-[10px] font-medium bg-red-50 text-red-700 px-1.5 py-0.5 rounded"><AlertCircle className="w-2.5 h-2.5 mr-1" /> -{stats.dsat}</span>}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-bold text-emerald-600">₹{stats.earnings.toLocaleString()}</div>
                        <div className="text-[10px] text-slate-400 font-medium">{stats.effectiveCsat} valid CSATs</div>
                      </div>
                    </div>
                  </div>
                );
              })}
              {agents.length === 0 && (
                <div className="text-center py-10 bg-white rounded-2xl border border-slate-200 border-dashed">
                  <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3"><Users className="w-5 h-5 text-slate-400" /></div>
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
