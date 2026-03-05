import React, { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { fetchEmissionFactors, createCompany, updateCompany, fetchCompanies, deleteCompany, addEmissions, fetchEmissions, deleteEmission, generateReport, fetchReports, fetchReportDetails, deleteReport } from '../api';
import { Trash2, Loader2, ArrowRight, CheckCircle2, AlertCircle, ChevronLeft, ChevronRight, Trash, ExternalLink, Download, X, BarChart3, Shield, Compass, Activity } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList, Cell } from 'recharts';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Dashboard() {
  const [activeStep, setActiveStep] = useState(1);
  const [currentCompany, setCurrentCompany] = useState<any>(null);
  
  const [companies, setCompanies] = useState<any[]>([]);
  const [emissions, setEmissions] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [sourceTypes, setSourceTypes] = useState<any>({});
  
  // Loading states
  const [isLoadingCompanies, setIsLoadingCompanies] = useState(true);
  const [isSavingCompany, setIsSavingCompany] = useState(false);
  const [isAddingEmission, setIsAddingEmission] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [viewingReport, setViewingReport] = useState<any>(null);
  const [activeReportTab, setActiveReportTab] = useState('gov');

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    try {
      const [factorsData, companiesData] = await Promise.all([
        fetchEmissionFactors(),
        fetchCompanies()
      ]);
      setSourceTypes(factorsData.sourceTypes);
      setCompanies(companiesData.companies || []);
    } catch (error) {
      toast.error("Failed to load data");
    } finally {
      setIsLoadingCompanies(false);
    }
  }

  useEffect(() => {
    if (currentCompany) {
      loadEmissions(currentCompany.id);
      loadReports(currentCompany.id);
    }
  }, [currentCompany]);

  useEffect(() => {
    // Polling for generating reports
    const hasGenerating = reports.some(r => r.status === 'generating');
    if (!hasGenerating || !currentCompany) return;

    const interval = setInterval(() => {
      loadReports(currentCompany.id);
    }, 3000);

    return () => clearInterval(interval);
  }, [reports, currentCompany]);

  async function loadEmissions(companyId: string) {
    try {
      const data = await fetchEmissions(companyId);
      setEmissions(data.emissions || []);
    } catch (e) {
      toast.error("Failed to load emissions");
    }
  }

  async function loadReports(companyId: string) {
    try {
      const data = await fetchReports(companyId);
      setReports(data.reports || []);
    } catch (e) {
      toast.error("Failed to load reports");
    }
  }

  // --- STEP 1: COMPANY PROFILE ---
  const handleCompanySubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSavingCompany(true);
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());
    
    try {
      const payload = {
        ...data,
        employee_count: data.employee_count ? parseInt(data.employee_count as string) : undefined
      };
      
      let res;
      if (currentCompany?.id) {
        res = await updateCompany(currentCompany.id, payload);
        toast.success("Company profile updated");
      } else {
        res = await createCompany(payload);
        toast.success("Company profile saved");
      }
      
      setCurrentCompany(res.company);
      setTimeout(() => setActiveStep(2), 500);
      loadInitialData(); // Refresh companies list
    } catch (err: any) {
      toast.error(err.message || "Failed to save company");
    } finally {
      setIsSavingCompany(false);
    }
  };

  const handleDeleteSavedCompany = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this company?")) return;
    
    try {
      await deleteCompany(id);
      toast.success("Company deleted");
      if (currentCompany?.id === id) {
        setCurrentCompany(null);
        setEmissions([]);
        setReports([]);
      }
      loadInitialData();
    } catch (err: any) {
      toast.error("Failed to delete company");
    }
  };

  // --- STEP 2: EMISSIONS ---
  const [selectedScope, setSelectedScope] = useState('scope1');
  const [selectedSource, setSelectedSource] = useState('');
  
  useEffect(() => {
    if (sourceTypes[selectedScope] && sourceTypes[selectedScope].length > 0) {
      setSelectedSource(sourceTypes[selectedScope][0].key);
    } else {
      setSelectedSource('');
    }
  }, [selectedScope, sourceTypes]);

  const currentSourceDetails = sourceTypes[selectedScope]?.find((s: any) => s.key === selectedSource);

  const handleAddEmission = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentCompany) return;
    setIsAddingEmission(true);
    
    const form = e.currentTarget;
    const formData = new FormData(form);
    const payload = {
      category: selectedScope,
      source_type: selectedSource,
      quantity: formData.get('quantity'),
      unit: currentSourceDetails?.unit || '',
      description: formData.get('description'),
      period_start: formData.get('period_start') || undefined,
      period_end: formData.get('period_end') || undefined,
    };

    try {
      await addEmissions(currentCompany.id, payload);
      toast.success("Emission added");
      form.reset();
      await loadEmissions(currentCompany.id);
    } catch (err: any) {
      toast.error(err.message || "Failed to add emission");
    } finally {
      setIsAddingEmission(false);
    }
  };

  const handleDeleteEmission = async (id: string) => {
    try {
      await deleteEmission(id);
      toast.success("Emission deleted");
      if (currentCompany) loadEmissions(currentCompany.id);
    } catch (err) {
      toast.error("Failed to delete emission");
    }
  };

  // Calculate totals
  const totals = emissions.reduce((acc, e) => {
    const val = parseFloat(e.co2e_tonnes) || 0;
    if (e.category === 'scope1') acc.scope1 += val;
    else if (e.category === 'scope2') acc.scope2 += val;
    else if (e.category === 'scope3') acc.scope3 += val;
    acc.total += val;
    return acc;
  }, { scope1: 0, scope2: 0, scope3: 0, total: 0 });

  // --- STEP 3: REPORTS ---
  const handleGenerateReport = async () => {
    if (!currentCompany) return;
    setIsGeneratingReport(true);
    
    try {
      await generateReport(currentCompany.id);
      toast.success("Your AASB S2 report is ready!");
      await loadReports(currentCompany.id);
    } catch (err: any) {
      toast.error(err.message || "Generation failed. Try again.");
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm("Are you sure you want to delete this report?")) return;
    try {
      await deleteReport(reportId);
      toast.success("Report deleted");
      if (currentCompany) {
        await loadReports(currentCompany.id);
      }
    } catch (err: any) {
      toast.error("Failed to delete report");
    }
  };

  const handleViewReport = async (reportId: string) => {
    try {
      const data = await fetchReportDetails(reportId);
      if (data.report && data.report.status === 'completed') {
        setViewingReport(data.report);
      } else {
        toast.error("Report is not ready yet.");
      }
    } catch (err) {
      toast.error("Failed to load report securely");
    }
  };

  const handleDownloadPDF = () => {
    if (!viewingReport || !viewingReport.report_html) return;
    
    const newWindow = window.open('about:blank', '_blank');
    if (!newWindow) {
      toast.error("Please allow popups to download the report.");
      return;
    }
    
    let cleanHtml = viewingReport.report_html.replace(/```html\s*\n?/ig, "").replace(/```\s*\n?/ig, "");
    cleanHtml = cleanHtml.replace(
      /Generated (?:by|using)\s*(?:<[^>]+>)?GreenLedger(?:<\/[^>]+>)?/ig,
      'Generated using <a href="https://GreenLedger.knowwhatson.com" target="_blank" rel="noopener noreferrer" style="color: #22c55e; font-weight: bold; text-decoration: underline;">GreenLedger</a>'
    );
    
    // Wrap in proper HTML document and add script to wait for images
    const printDocument = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${viewingReport.title || 'AASB S2 Report'}</title>
          <meta charset="utf-8">
        </head>
        <body>
          ${cleanHtml}
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 500);
            };
          </script>
        </body>
      </html>
    `;
    
    newWindow.document.write(printDocument);
    newWindow.document.close();
  };

  return (
    <div className="min-h-screen bg-bg-deep text-text-primary pb-48">
      {/* Fixed Top Nav */}
      <nav className="fixed top-0 w-full z-50 bg-bg-deep/95 border-b border-border-green px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-heading text-xl font-bold" onClick={() => setViewingReport(null)}>
          Green<span className="text-green-primary">Ledger</span>
        </Link>
        <div className="flex items-center gap-4">
          {viewingReport && (
            <button 
              onClick={() => setViewingReport(null)}
              className="text-sm font-bold text-text-primary hover:text-danger flex items-center gap-1 transition-colors bg-bg-subtle px-3 py-1.5 rounded-lg border border-border-green"
            >
              <X size={16} /> Close Report
            </button>
          )}
          <Link to="/" className="text-sm font-medium text-text-secondary hover:text-green-primary transition-colors">
            Home
          </Link>
        </div>
      </nav>

      {/* Report Viewer Overlay */}
      {viewingReport && (
        <div className="fixed inset-0 top-[60px] z-40 bg-bg-deep overflow-y-auto">
          <div className="max-w-[1200px] mx-auto p-4 sm:p-8 pb-32">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
              <div>
                <h1 className="text-3xl font-heading font-bold mb-2">{viewingReport.title}</h1>
                <div className="flex items-center gap-3 text-text-secondary text-sm font-medium">
                  <span className="bg-bg-subtle border border-border-green px-2.5 py-1 rounded-md">FY {viewingReport.financial_year}</span>
                  <span>{new Date(viewingReport.created_at).toLocaleDateString()}</span>
                  <span className="text-green-primary font-bold">{parseFloat(viewingReport.total_emissions).toFixed(1)} tCO2e</span>
                </div>
              </div>
              <button 
                onClick={handleDownloadPDF}
                className="w-full md:w-auto bg-green-primary hover:bg-green-600 text-bg-deep font-bold px-5 py-3 md:py-2.5 rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <Download size={18} /> Download PDF
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              <div className="lg:col-span-1 space-y-2">
                {[
                  { id: 'gov', label: 'Governance', icon: Shield },
                  { id: 'strat', label: 'Strategy', icon: Compass },
                  { id: 'risk', label: 'Risk Management', icon: Activity },
                  { id: 'metrics', label: 'Metrics & Targets', icon: BarChart3 },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveReportTab(tab.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-colors font-bold",
                      activeReportTab === tab.id 
                        ? "bg-green-glow border-green-primary text-green-primary" 
                        : "bg-bg-card border-border-green text-text-secondary hover:border-text-muted hover:text-text-primary"
                    )}
                  >
                    <tab.icon size={18} className={activeReportTab === tab.id ? "text-green-primary" : "text-text-muted"} />
                    {tab.label}
                  </button>
                ))}
              </div>
              
              <div className="lg:col-span-3">
                <div className="bg-bg-card border border-border-green rounded-2xl p-6 sm:p-10 min-h-[500px]">
                  
                  {/* Interactive Chart for Metrics Tab */}
                  {activeReportTab === 'metrics' && viewingReport.chart_data && (() => {
                    const chartScopes = viewingReport.chart_data.scopes.map((s: any) => ({
                      ...s,
                      company: Number(s.company) || 0,
                      industry: Number(s.industry) || 0
                    }));
                    
                    const maxVal = Math.max(
                      ...chartScopes.map((s: any) => Math.max(s.company, s.industry))
                    );
                    
                    const formatVal = (v: number) => {
                      if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
                      if (v >= 100) return Math.round(v).toString();
                      if (v >= 1) return v.toFixed(1);
                      return v.toFixed(2);
                    };

                    return (
                    <div className="mb-10 p-6 bg-bg-deep border border-border-green rounded-xl">
                      <h3 className="text-xl font-heading font-bold mb-2 flex items-center gap-2">
                        <BarChart3 className="text-green-primary" size={24} />
                        Industry vs Company Comparison
                      </h3>
                      <p className="text-text-muted text-sm mb-6">
                        Your emissions compared to the estimated {viewingReport.chart_data.industry} industry average (tCO2e)
                      </p>
                      
                      {/* Per-scope horizontal bars — each scope scaled to its own max so both bars are always visible side-by-side */}
                      <div className="space-y-6">
                        {chartScopes.map((scope: any) => {
                          const pairMax = Math.max(scope.company, scope.industry, 0.001);
                          const companyPct = Math.max((scope.company / pairMax) * 100, 2);
                          const industryPct = Math.max((scope.industry / pairMax) * 100, 2);
                          return (
                            <div key={scope.name}>
                              <div className="text-sm font-heading font-bold text-text-secondary mb-3">{scope.name}</div>
                              <div className="space-y-2">
                                {/* Company bar */}
                                <div className="flex items-center gap-3">
                                  <div className="w-[72px] sm:w-[100px] text-xs text-text-muted truncate text-right shrink-0">{viewingReport.chart_data.company_name}</div>
                                  <div className="flex-1 h-8 bg-bg-card rounded-md overflow-hidden border border-border-green/30">
                                    <div
                                      className="h-full rounded-md bg-[#22c55e]"
                                      style={{ width: `${companyPct}%` }}
                                    />
                                  </div>
                                  <div className="w-[70px] text-right text-sm font-bold text-green-primary shrink-0">{formatVal(scope.company)}</div>
                                </div>
                                {/* Industry bar */}
                                <div className="flex items-center gap-3">
                                  <div className="w-[72px] sm:w-[100px] text-xs text-text-muted truncate text-right shrink-0">{viewingReport.chart_data.industry} Avg</div>
                                  <div className="flex-1 h-8 bg-bg-card rounded-md overflow-hidden border border-border-green/30">
                                    <div
                                      className="h-full rounded-md bg-[#64748b]"
                                      style={{ width: `${industryPct}%` }}
                                    />
                                  </div>
                                  <div className="w-[70px] text-right text-sm font-medium text-text-secondary shrink-0">{formatVal(scope.industry)}</div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        {/* Legend */}
                        <div className="flex items-center justify-center gap-6 pt-2 text-xs text-text-muted">
                          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-[#22c55e]" />{viewingReport.chart_data.company_name}</div>
                          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-[#64748b]" />{viewingReport.chart_data.industry} Avg</div>
                        </div>
                      </div>

                      {/* Percentage comparison cards */}
                      <div className="grid grid-cols-3 gap-3 mt-6">
                        {chartScopes.map((scope: any) => {
                          const pct = scope.industry > 0 ? Math.round((scope.company / scope.industry) * 100) : 0;
                          const isBelow = pct <= 100;
                          return (
                            <div key={scope.name} className="bg-bg-card border border-border-green rounded-lg p-3 text-center">
                              <div className="text-xs text-text-muted mb-1 font-medium">{scope.name}</div>
                              <div className={`text-lg font-heading font-bold ${isBelow ? 'text-green-primary' : 'text-amber-400'}`}>
                                {pct}%
                              </div>
                              <div className="text-[10px] text-text-muted">of industry avg</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    );
                  })()}
                  
                  <div 
                    className="max-w-none 
                      [&>.static-report-chart]:hidden
                      [&>h3]:font-heading [&>h3]:text-green-primary [&>h3]:text-2xl [&>h3]:mb-4 [&>h3]:mt-0 [&>h3]:pb-2 [&>h3]:border-b [&>h3]:border-border-green
                      [&>h4]:font-heading [&>h4]:text-text-primary [&>h4]:text-xl [&>h4]:mt-6 [&>h4]:mb-3 
                      [&>p]:text-text-secondary [&>p]:leading-relaxed [&>p]:mb-4
                      [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:text-text-secondary [&>ul]:mb-6 [&>ul>li]:mb-2 [&>ul>li]:pl-1
                      [&>table]:w-full [&>table]:border-collapse [&>table]:my-6 [&>table]:text-sm
                      [&>table>thead>tr>th]:bg-bg-subtle [&>table>thead>tr>th]:p-3 [&>table>thead>tr>th]:text-left [&>table>thead>tr>th]:border [&>table>thead>tr>th]:border-border-green [&>table>thead>tr>th]:text-green-primary [&>table>thead>tr>th]:font-bold
                      [&>table>tbody>tr>td]:p-3 [&>table>tbody>tr>td]:border [&>table>tbody>tr>td]:border-border-green [&>table>tbody>tr>td]:text-text-secondary"
                    dangerouslySetInnerHTML={{ 
                      __html: 
                        activeReportTab === 'gov' ? viewingReport.governance_section :
                        activeReportTab === 'strat' ? viewingReport.strategy_section :
                        activeReportTab === 'risk' ? viewingReport.risk_management_section :
                        viewingReport.metrics_targets_section
                    }} 
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* App Container */}
      <div className={cn("pt-24 pb-28 sm:pb-12 px-4 sm:px-6 max-w-[1100px] mx-auto", viewingReport && "hidden")}>
        
        {/* Mobile Steps Header */}
        <div className="flex sm:hidden items-center justify-between bg-bg-card border border-border-green rounded-xl p-2 mb-8">
          <button 
            onClick={() => setActiveStep(Math.max(1, activeStep - 1))}
            disabled={activeStep === 1}
            className="p-2 text-text-muted hover:text-text-primary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          
          <div className="flex items-center gap-2 font-heading font-medium text-green-primary whitespace-nowrap">
            <div className="w-6 h-6 rounded-full bg-green-primary text-bg-deep flex items-center justify-center text-xs font-bold">
              {activeStep}
            </div>
            {activeStep === 1 && "Company Profile"}
            {activeStep === 2 && "Emissions Data"}
            {activeStep === 3 && "Generate Report"}
          </div>

          <button 
            onClick={() => setActiveStep(Math.min(3, activeStep + 1))}
            disabled={activeStep === 3 || (!currentCompany && activeStep === 1)}
            className="p-2 text-text-muted hover:text-text-primary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Desktop Steps Header */}
        <div className="hidden sm:flex gap-4 overflow-x-auto pb-4 mb-8 snap-x">
          {[
            { num: 1, label: "Company Profile" },
            { num: 2, label: "Emissions Data" },
            { num: 3, label: "Generate Report" }
          ].map((step) => (
            <button
              key={step.num}
              onClick={() => setActiveStep(step.num)}
              className={cn(
                "flex items-center gap-3 px-4 sm:px-6 py-3 rounded-xl border whitespace-nowrap transition-all flex-shrink-0 snap-start",
                activeStep === step.num
                  ? "bg-bg-subtle border-green-primary text-green-primary"
                  : currentCompany && step.num < activeStep
                  ? "bg-bg-subtle border-border-green text-text-primary"
                  : "bg-transparent border-transparent text-text-muted hover:text-text-secondary"
              )}
            >
              <div className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold",
                activeStep === step.num
                  ? "bg-green-primary text-bg-deep"
                  : currentCompany && step.num < activeStep
                  ? "bg-green-dim text-white"
                  : "bg-bg-card border border-border-green"
              )}>
                {currentCompany && step.num < activeStep ? <CheckCircle2 size={16} /> : step.num}
              </div>
              <span className="font-heading font-medium">{step.label}</span>
            </button>
          ))}
        </div>

        {/* STEP 1 */}
        {activeStep === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 order-2 lg:order-1">
              <div className="bg-bg-card border border-border-green rounded-2xl p-6 sm:p-8">
                <h2 className="text-2xl font-heading mb-2">Company Profile</h2>
                <p className="text-text-muted mb-8">Enter your company details. This information will appear in your AASB S2 disclosure report.</p>
                
                <form key={currentCompany?.id || 'new'} onSubmit={handleCompanySubmit} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">Company Name *</label>
                      <input name="name" required defaultValue={currentCompany?.name} className="w-full bg-input border border-border-green rounded-lg px-4 py-3 focus:outline-none focus:border-green-primary transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">ABN</label>
                      <input name="abn" maxLength={20} defaultValue={currentCompany?.abn} className="w-full bg-input border border-border-green rounded-lg px-4 py-3 focus:outline-none focus:border-green-primary transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">Financial Year *</label>
                      <select name="financial_year" required defaultValue={currentCompany?.financial_year || "2024-2025"} className="w-full bg-input border border-border-green rounded-lg px-4 py-3 focus:outline-none focus:border-green-primary transition-colors appearance-none">
                        <option value="2025-2026">FY 2025-2026</option>
                        <option value="2024-2025">FY 2024-2025</option>
                        <option value="2023-2024">FY 2023-2024</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">Industry</label>
                      <select name="industry" defaultValue={currentCompany?.industry} className="w-full bg-input border border-border-green rounded-lg px-4 py-3 focus:outline-none focus:border-green-primary transition-colors appearance-none">
                        <option value="">Select industry...</option>
                        {["Manufacturing", "Mining", "Construction", "Transport & Logistics", "Agriculture", "Retail", "Financial Services", "Technology", "Healthcare", "Education", "Government", "Professional Services", "Energy & Utilities", "Property & Real Estate", "Hospitality", "Other"].map(ind => (
                          <option key={ind} value={ind}>{ind}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">Number of Employees</label>
                      <input name="employee_count" type="number" defaultValue={currentCompany?.employee_count} className="w-full bg-input border border-border-green rounded-lg px-4 py-3 focus:outline-none focus:border-green-primary transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">Contact Email</label>
                      <input name="contact_email" type="email" defaultValue={currentCompany?.contact_email} className="w-full bg-input border border-border-green rounded-lg px-4 py-3 focus:outline-none focus:border-green-primary transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">Contact Name</label>
                      <input name="contact_name" defaultValue={currentCompany?.contact_name} className="w-full bg-input border border-border-green rounded-lg px-4 py-3 focus:outline-none focus:border-green-primary transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">Address</label>
                      <input name="address" defaultValue={currentCompany?.address} className="w-full bg-input border border-border-green rounded-lg px-4 py-3 focus:outline-none focus:border-green-primary transition-colors" />
                    </div>
                  </div>
                  
                  <div className="pt-6 mt-4 sm:flex sm:items-center sm:justify-end border-t border-border-green gap-4 hidden">
                    {isSavingCompany && (
                      <div className="flex items-center text-text-muted gap-2">
                        <Loader2 className="animate-spin" size={20} />
                        Saving...
                      </div>
                    )}
                    <button type="submit" disabled={isSavingCompany} className="bg-green-primary hover:bg-green-600 text-bg-deep font-bold px-8 py-3.5 rounded-xl transition-all flex items-center justify-center gap-2">
                      Save & Continue <ArrowRight size={20} />
                    </button>
                  </div>
                  
                  {/* Mobile Fixed Footer */}
                  <div className="fixed bottom-0 left-0 right-0 p-4 pb-[calc(1rem+40px+env(safe-area-inset-bottom))] bg-bg-deep/95 backdrop-blur-md border-t border-border-green z-40 sm:hidden flex flex-col items-center justify-center gap-3">
                    {isSavingCompany && (
                      <div className="flex items-center text-text-muted gap-2 text-sm">
                        <Loader2 className="animate-spin" size={16} />
                        Saving...
                      </div>
                    )}
                    <button type="submit" disabled={isSavingCompany} className="w-full max-w-sm bg-green-primary hover:bg-green-600 text-bg-deep font-bold px-8 py-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-green-primary/20">
                      Save & Continue <ArrowRight size={20} />
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Sidebar: Existing Companies */}
            <div className="lg:col-span-1 order-1 lg:order-2">
              {!isLoadingCompanies && companies.length > 0 && (
                <div className="bg-bg-card border border-border-green rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4 border-b border-border-green pb-4">
                    <h3 className="text-lg font-heading">Your Companies</h3>
                    <button onClick={() => setCurrentCompany(null)} className="text-xs text-green-primary hover:text-green-400 font-bold px-2 py-1 rounded hover:bg-green-primary/10 transition-colors">
                      + New
                    </button>
                  </div>
                  <div className="space-y-3">
                    {companies.map(c => (
                      <div key={c.id} className={cn(
                        "p-4 rounded-xl border cursor-pointer transition-colors relative group",
                        currentCompany?.id === c.id ? "bg-bg-subtle border-green-primary" : "bg-bg-deep border-border-green hover:border-text-muted"
                      )} onClick={() => { setCurrentCompany(c); }}>
                        <div className="font-bold mb-1 pr-8">{c.name}</div>
                        <div className="text-xs text-text-muted">FY {c.financial_year}</div>
                        <button 
                          onClick={(e) => handleDeleteSavedCompany(e, c.id)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-danger p-2 transition-colors rounded-lg hover:bg-danger/10 opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                          title="Delete company"
                        >
                          <Trash size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {activeStep === 2 && (
          <div>
            {!currentCompany ? (
              <div className="bg-bg-card border border-border-green rounded-2xl p-12 text-center">
                <AlertCircle className="mx-auto text-text-muted mb-4" size={48} />
                <h2 className="text-2xl font-heading mb-2">Create a company first</h2>
                <p className="text-text-muted mb-6">You need to set up a company profile before adding emissions data.</p>
                <button onClick={() => setActiveStep(1)} className="bg-green-primary text-bg-deep font-bold px-6 py-3 rounded-lg">Go to Step 1</button>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                  {[
                    { label: "Scope 1 (tCO2e)", value: totals.scope1 },
                    { label: "Scope 2 (tCO2e)", value: totals.scope2 },
                    { label: "Scope 3 (tCO2e)", value: totals.scope3 },
                    { label: "Total Emissions", value: totals.total },
                  ].map((m, i) => (
                    <div key={i} className="bg-bg-card border border-border-green p-6 rounded-2xl text-center flex flex-col items-center justify-center min-h-[120px]">
                      <div className="text-3xl font-heading font-bold text-green-primary mb-2">{m.value.toFixed(1)}</div>
                      <div className="text-xs text-text-secondary uppercase tracking-widest font-bold">{m.label}</div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Add Emission Form */}
                  <div className="lg:col-span-1">
                    <div className="bg-bg-card border border-border-green rounded-2xl p-6 sticky top-28">
                      <h3 className="text-lg font-heading mb-2">Add Emission Source</h3>
                      <p className="text-text-muted text-sm mb-6 pb-6 border-b border-border-green">Select category and source. Quantities auto-convert to tCO2e using NGA factors.</p>
                      
                      <form onSubmit={handleAddEmission} className="space-y-5">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">Scope *</label>
                          <select value={selectedScope} onChange={(e) => setSelectedScope(e.target.value)} className="w-full bg-input border border-border-green rounded-lg px-4 py-3 focus:outline-none focus:border-green-primary appearance-none">
                            <option value="scope1">Scope 1 — Direct Emissions</option>
                            <option value="scope2">Scope 2 — Purchased Electricity</option>
                            <option value="scope3">Scope 3 — Value Chain</option>
                          </select>
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">Source Type *</label>
                          <select value={selectedSource} onChange={(e) => setSelectedSource(e.target.value)} required className="w-full bg-input border border-border-green rounded-lg px-4 py-3 focus:outline-none focus:border-green-primary appearance-none">
                            {(sourceTypes[selectedScope] || []).map((s: any) => (
                              <option key={s.key} value={s.key}>{s.description} ({s.unit})</option>
                            ))}
                          </select>
                        </div>

                        <div className="flex gap-4">
                          <div className="space-y-2 flex-1">
                            <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">Quantity *</label>
                            <input name="quantity" type="number" step="any" min="0" required className="w-full bg-input border border-border-green rounded-lg px-4 py-3 focus:outline-none focus:border-green-primary" />
                          </div>
                          <div className="space-y-2 w-24">
                            <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">Unit</label>
                            <input value={currentSourceDetails?.unit || ''} readOnly className="w-full bg-bg-deep border border-border-green rounded-lg px-4 py-3 text-text-muted" />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-bold text-text-secondary uppercase tracking-wider">Description (Optional)</label>
                          <input name="description" placeholder="e.g. Office electricity - Sydney HQ" className="w-full bg-input border border-border-green rounded-lg px-4 py-3 focus:outline-none focus:border-green-primary" />
                        </div>

                        <div>
                          <button type="submit" disabled={isAddingEmission} className="w-full bg-bg-subtle hover:bg-green-primary text-text-primary hover:text-bg-deep border border-border-green hover:border-green-primary font-bold px-6 py-3 rounded-lg transition-all flex items-center justify-center gap-2 mt-4">
                            {isAddingEmission ? <Loader2 className="animate-spin" size={20} /> : "Add Emission"}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>

                  {/* Emissions Table */}
                  <div className="lg:col-span-2">
                    <div className="bg-bg-card border border-border-green rounded-2xl overflow-hidden flex flex-col h-full">
                      <div className="p-6 border-b border-border-green flex items-center justify-between">
                        <h3 className="text-lg font-heading">Emissions Data</h3>
                      </div>
                      
                      {emissions.length === 0 ? (
                        <div className="p-12 text-center flex-1 flex flex-col justify-center items-center">
                          <div className="text-text-muted mb-2">No emissions yet.</div>
                          <div className="text-sm text-text-muted">Add your first emission source to see it here.</div>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-bg-subtle text-xs uppercase tracking-wider text-text-secondary border-b border-border-green">
                                <th className="px-6 py-4 font-bold">Scope</th>
                                <th className="px-6 py-4 font-bold">Source</th>
                                <th className="px-6 py-4 font-bold">Quantity</th>
                                <th className="px-6 py-4 font-bold">tCO2e</th>
                                <th className="px-6 py-4 font-bold w-10"></th>
                              </tr>
                            </thead>
                            <tbody>
                              {emissions.map((e, i) => (
                                <tr key={e.id} className="border-b border-border-green/50 hover:bg-bg-subtle/50 transition-colors">
                                  <td className="px-6 py-4">
                                    <span className={cn(
                                      "px-2 py-1 rounded text-[10px] font-bold uppercase",
                                      e.category === 'scope1' ? "bg-red-500/10 text-red-400" :
                                      e.category === 'scope2' ? "bg-blue-500/10 text-blue-400" :
                                      "bg-amber-500/10 text-amber-400"
                                    )}>
                                      {e.category === 'scope1' ? 'S1' : e.category === 'scope2' ? 'S2' : 'S3'}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="font-medium">{e.source_type.replace(/_/g, ' ')}</div>
                                    {e.description && <div className="text-xs text-text-muted mt-1">{e.description}</div>}
                                  </td>
                                  <td className="px-6 py-4 text-sm">{e.quantity} {e.unit}</td>
                                  <td className="px-6 py-4 font-medium text-green-400">{parseFloat(e.co2e_tonnes).toFixed(4)}</td>
                                  <td className="px-6 py-4">
                                    <button onClick={() => handleDeleteEmission(e.id)} className="text-text-muted hover:text-danger p-2 transition-colors rounded-lg hover:bg-danger/10">
                                      <Trash2 size={16} />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="hidden sm:flex flex-col sm:flex-row items-center justify-center sm:justify-end border-t border-border-green pt-8 mt-4 gap-4">
                  <button onClick={() => setActiveStep(3)} className="bg-green-primary hover:bg-green-600 text-bg-deep font-bold px-8 py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 max-w-full">
                    Continue to Report <ArrowRight size={20} />
                  </button>
                </div>
                
                {/* Mobile Fixed Footer */}
                <div className="fixed bottom-0 left-0 right-0 p-4 pb-[calc(1rem+40px+env(safe-area-inset-bottom))] bg-bg-deep/95 backdrop-blur-md border-t border-border-green z-40 sm:hidden flex flex-col items-center justify-center gap-3">
                  <button onClick={() => setActiveStep(3)} className="w-full max-w-sm bg-green-primary hover:bg-green-600 text-bg-deep font-bold px-8 py-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-green-primary/20">
                    Continue to Report <ArrowRight size={20} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 3 */}
        {activeStep === 3 && (
          <div>
            {!currentCompany ? (
              <div className="bg-bg-card border border-border-green rounded-2xl p-12 text-center">
                <AlertCircle className="mx-auto text-text-muted mb-4" size={48} />
                <h2 className="text-2xl font-heading mb-2">Create a company first</h2>
                <button onClick={() => setActiveStep(1)} className="bg-green-primary text-bg-deep font-bold px-6 py-3 rounded-lg mt-6">Go to Step 1</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-bg-card border border-border-green rounded-2xl p-8">
                  <h2 className="text-2xl font-heading mb-4">Generate AASB S2 Report</h2>
                  <p className="text-text-muted mb-8 leading-relaxed">
                    AI will generate all four report sections (Governance, Strategy, Risk Management, Metrics & Targets) based on your company profile and emissions data. Takes 30-60 seconds.
                  </p>
                  
                  <div className="flex justify-center sm:justify-start">
                    <button 
                      onClick={handleGenerateReport} 
                      disabled={isGeneratingReport || emissions.length === 0}
                      className={cn(
                        "w-full sm:w-auto py-4 px-8 rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all max-w-full",
                        isGeneratingReport || emissions.length === 0
                          ? "bg-bg-subtle text-text-muted cursor-not-allowed border border-border-green"
                          : "bg-green-primary hover:bg-green-600 text-bg-deep hover:-translate-y-0.5"
                      )}
                    >
                      {isGeneratingReport ? (
                        <>
                          <Loader2 className="animate-spin" size={24} /> Generating report (30-60s)...
                        </>
                      ) : (
                        "Generate AASB S2 Report"
                      )}
                    </button>
                  </div>
                  
                  {emissions.length === 0 && (
                    <p className="text-amber-500 text-sm mt-4 text-center">
                      Please add emissions data before generating a report.
                    </p>
                  )}
                </div>

                <div className="bg-bg-card border border-border-green rounded-2xl p-8">
                  <h3 className="text-xl font-heading mb-6 border-b border-border-green pb-4">Your Reports</h3>
                  {reports.length === 0 ? (
                    <div className="text-text-muted text-center py-8">No reports generated yet.</div>
                  ) : (
                    <div className="space-y-4">
                      {reports.map((r) => (
                        <div key={r.id} className="p-5 border border-border-green rounded-xl bg-bg-deep flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
                          <div>
                            <div className="font-bold mb-1 line-clamp-1">{r.title}</div>
                            <div className="text-xs text-text-muted mb-3">
                              FY {r.financial_year} • {parseFloat(r.total_emissions).toFixed(1)} tCO2e • {new Date(r.created_at).toLocaleDateString()}
                            </div>
                            <span className={cn(
                              "text-xs px-2.5 py-1 rounded-full uppercase tracking-wider font-bold",
                              r.status === 'completed' ? "bg-green-glow text-green-primary" :
                              r.status === 'failed' ? "bg-danger/15 text-danger" :
                              "bg-warning/15 text-warning flex items-center gap-1.5 inline-flex"
                            )}>
                              {r.status === 'generating' && <Loader2 size={12} className="animate-spin" />}
                              {r.status}
                            </span>
                          </div>
                          {r.status === 'completed' && (
                            <div className="flex gap-2">
                              <button 
                                onClick={() => handleViewReport(r.id)}
                                className="bg-bg-subtle hover:bg-bg-card border border-border-green px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-colors text-center flex items-center justify-center gap-2"
                              >
                                View Report <ExternalLink size={14} />
                              </button>
                              <button
                                onClick={() => handleDeleteReport(r.id)}
                                className="bg-bg-subtle hover:bg-danger/20 border border-danger/30 text-danger px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-center"
                                aria-label="Delete Report"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}