import React from 'react';
import { Link } from 'react-router';
import { Zap, Target, TrendingUp, FileText, Lock, Globe } from 'lucide-react';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-bg-deep text-text-primary">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 backdrop-blur-xl bg-bg-deep/85 border-b border-border-green px-6 py-4 md:px-8 md:py-5 flex items-center justify-between">
        <div className="font-heading text-xl font-bold">
          Green<span className="text-green-primary">Ledger</span>
        </div>
        <div className="flex items-center gap-6">
          <a href="#features" className="hidden md:block text-text-secondary hover:text-green-primary transition-colors text-sm font-medium">Features</a>
          <a href="#standard" className="hidden md:block text-text-secondary hover:text-green-primary transition-colors text-sm font-medium">AASB S2</a>
          <Link to="/app" className="bg-green-primary hover:bg-green-600 text-bg-deep font-bold px-4 py-2 rounded-lg text-sm transition-all hover:-translate-y-0.5">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-16 md:pt-40 md:pb-24 px-6 max-w-5xl mx-auto text-center flex flex-col items-center">
        <div className="inline-flex items-center gap-2 bg-green-glow text-green-primary px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-8 border border-green-primary/20">
          <span className="w-2 h-2 rounded-full bg-green-primary animate-pulse"></span>
          AASB S2 Compliant
        </div>
        <h1 className="text-4xl md:text-6xl font-heading font-bold mb-6 leading-tight">
          Climate disclosure reports in <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-primary to-green-400">minutes, not months</span>
        </h1>
        <p className="text-text-secondary text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
          Enter your emissions data. GreenLedger's AI generates a full AASB S2-compliant sustainability report — governance, strategy, risk management, metrics — ready for your board.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <Link to="/app" className="bg-green-primary hover:bg-green-600 text-bg-deep font-bold px-8 py-4 rounded-xl text-lg transition-all hover:-translate-y-0.5 flex items-center justify-center gap-2">
            Generate Your Report <span className="text-xl">→</span>
          </Link>
          <a href="#standard" className="bg-bg-subtle hover:bg-bg-card border border-border-green text-text-primary font-bold px-8 py-4 rounded-xl text-lg transition-all hover:-translate-y-0.5 flex items-center justify-center">
            How It Works
          </a>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 md:py-24 px-6 bg-bg-card/50 border-t border-border-green">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-heading font-bold mb-4">Built for Australian businesses</h2>
            <p className="text-text-secondary text-lg">From regional manufacturers to ASX-listed firms...</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Zap, title: "AI-Powered Generation", desc: "Feed in energy bills, fuel receipts, and fleet data. AI handles the complex narrative generation." },
              { icon: Target, title: "NGA Emission Factors", desc: "Built-in Australian National Greenhouse Accounts factors ensure accurate CO2e conversion." },
              { icon: TrendingUp, title: "Instant Metrics", desc: "See your total emissions breakdown by scope instantly as you input data." },
              { icon: FileText, title: "Board-Ready Reports", desc: "Professional HTML reports you can easily print or save as PDF for stakeholders." },
              { icon: Lock, title: "Compliance Mapped", desc: "Every report section maps directly to AASB S2 / IFRS S2 mandatory requirements." },
              { icon: Globe, title: "All Scopes Covered", desc: "Covers Scope 1 (direct), Scope 2 (electricity), and Scope 3 (value chain) emissions." },
            ].map((feature, i) => (
              <div key={i} className="bg-bg-card border border-border-green p-8 rounded-2xl hover:-translate-y-1 transition-all hover:border-green-dim">
                <div className="w-12 h-12 bg-green-glow rounded-xl flex items-center justify-center text-green-primary mb-6">
                  <feature.icon size={24} />
                </div>
                <h3 className="text-xl font-heading font-bold mb-3">{feature.title}</h3>
                <p className="text-text-muted leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Framework Section */}
      <section id="standard" className="py-16 md:py-24 px-6 max-w-5xl mx-auto">
        <div className="mb-12">
          <div className="text-green-primary text-sm font-bold tracking-widest uppercase mb-3">AASB S2 Framework</div>
          <h2 className="text-3xl md:text-4xl font-heading font-bold mb-6">Four pillars. One report. Zero guesswork.</h2>
          <p className="text-text-secondary text-lg max-w-2xl">
            Our AI generates disclosures explicitly structured around the four core pillars required by the standard.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { num: "01", title: "Governance", desc: "Board oversight and management's role in assessing climate risks." },
            { num: "02", title: "Strategy", desc: "Climate risks identified over short, medium and long term impacting the business." },
            { num: "03", title: "Risk Management", desc: "Processes for identifying, assessing, and managing climate-related risks." },
            { num: "04", title: "Metrics & Targets", desc: "GHG emissions by scope, climate metrics, and transition targets." },
          ].map((pillar, i) => (
            <div key={i} className="flex gap-6 items-start bg-bg-subtle p-8 rounded-2xl border border-border-green">
              <div className="text-4xl font-heading font-bold text-green-dim">{pillar.num}</div>
              <div>
                <h3 className="text-xl font-heading font-bold mb-2">{pillar.title}</h3>
                <p className="text-text-muted">{pillar.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 text-center border-t border-border-green bg-gradient-to-b from-bg-deep to-bg-card">
        <h2 className="text-3xl md:text-4xl font-heading font-bold mb-6">Ready to simplify your climate reporting?</h2>
        <p className="text-text-secondary text-lg mb-10 max-w-xl mx-auto">
          Enter your emissions data and get a complete AASB S2 report in minutes.
        </p>
        <Link to="/app" className="inline-flex bg-green-primary hover:bg-green-600 text-bg-deep font-bold px-8 py-4 rounded-xl text-lg transition-all hover:-translate-y-0.5 items-center justify-center gap-2">
          Start Now — It's Free <span className="text-xl">→</span>
        </Link>
      </section>

      {/* Footer */}
      <footer className="py-8 pb-32 text-center border-t border-border-green text-text-muted text-sm">
        GreenLedger © {new Date().getFullYear()}. Built for Australian climate disclosure compliance.
      </footer>
    </div>
  );
}
