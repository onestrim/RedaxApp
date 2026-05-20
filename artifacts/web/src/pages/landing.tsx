import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, TrendingUp, FileText, Bell, Wallet, ArrowRight, CheckCircle, Users, Building2, Briefcase } from "lucide-react";

const FEATURES = [
  { icon: Bell, title: "SMS & Email Tracking", desc: "Automatically parse bank alerts, SMS notifications, and emails into categorized transactions." },
  { icon: TrendingUp, title: "Smart Categorization", desc: "AI-powered categorization distinguishes income, expenses, and tax-deductible items automatically." },
  { icon: FileText, title: "Tax Audit Reports", desc: "Generate comprehensive monthly and annual reports aligned with FIRS requirements." },
  { icon: Wallet, title: "Integrated Wallet", desc: "Fund and manage your wallet via Paystack or Flutterwave with zero friction." },
  { icon: Shield, title: "Audit-Ready Always", desc: "Every transaction is timestamped, categorized, and stored securely for any audit." },
  { icon: Users, title: "Multi-Persona Support", desc: "Tailored flows for individuals, freelancers, and business owners." },
];

const USER_TYPES = [
  { icon: Users, label: "Personal", desc: "Track income, deductions, and prepare your annual tax returns with confidence." },
  { icon: Briefcase, label: "Freelancer", desc: "Invoice tracking, project income, and deductible business expenses — all in one place." },
  { icon: Building2, label: "Business", desc: "Full P&L view, staff payroll tracking, and monthly VAT-ready audit reports." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-40">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <span className="text-xl font-bold text-primary tracking-tight">TaxTrackr</span>
          <div className="flex items-center gap-3">
            <Link href="/login"><Button variant="ghost" size="sm">Sign in</Button></Link>
            <Link href="/register"><Button size="sm">Get started</Button></Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 py-24 text-center">
        <Badge className="mb-6" variant="secondary">Built for African businesses</Badge>
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-foreground mb-6 leading-tight">
          Stay audit-ready.<br className="hidden md:block" />
          <span className="text-primary">Without an accountant.</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
          TaxTrackr automatically tracks your transactions from SMS, email, and bank notifications, 
          categorizes them intelligently, and generates monthly tax audit reports — ready for FIRS.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/register"><Button size="lg" className="text-base px-8">Start free <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
          <Link href="/login"><Button size="lg" variant="outline" className="text-base px-8">Sign in</Button></Link>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">No credit card required. Free to start.</p>
      </section>

      {/* Stats */}
      <section className="bg-primary text-primary-foreground py-16">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[["10,000+", "Active users"], ["₦2.3B+", "Tracked monthly"], ["99.9%", "Uptime"], ["FIRS", "Compliant reports"]].map(([val, label]) => (
            <div key={label}>
              <div className="text-4xl font-bold mb-1">{val}</div>
              <div className="text-primary-foreground/70 text-sm">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">Everything you need to stay compliant</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Built for Nigerian financial reality — supports Naira, local banks, and FIRS tax brackets out of the box.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <Card key={title} className="border-border hover:border-primary/30 transition-colors">
              <CardContent className="p-6">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* User types */}
      <section className="bg-muted py-24">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Built for every type of earner</h2>
            <p className="text-muted-foreground">Whether you're a sole proprietor, freelancer, or growing business.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {USER_TYPES.map(({ icon: Icon, label, desc }) => (
              <Card key={label} className="text-center border-border">
                <CardContent className="p-8">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Icon className="h-7 w-7 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{label}</h3>
                  <p className="text-muted-foreground text-sm">{desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 py-24 text-center">
        <h2 className="text-4xl font-bold mb-4">Start tracking today</h2>
        <p className="text-muted-foreground mb-8 max-w-lg mx-auto">Join thousands of Nigerian businesses keeping clean financial records — without the accountant fees.</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-8">
          {["Automatic transaction parsing", "Monthly tax reports", "Paystack & Flutterwave wallet"].map(item => (
            <div key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle className="h-4 w-4 text-accent shrink-0" />
              {item}
            </div>
          ))}
        </div>
        <Link href="/register"><Button size="lg" className="px-10">Create free account <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="max-w-6xl mx-auto px-4 text-center text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">TaxTrackr</span> — Stay audit-ready. &copy; {new Date().getFullYear()}
        </div>
      </footer>
    </div>
  );
}
