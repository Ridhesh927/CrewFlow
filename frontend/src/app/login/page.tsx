"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuthStore } from "@/store/useAuthStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, ArrowRight, Eye, EyeOff, Shield, Users, UserCheck, User } from "lucide-react";
import { GoogleLogin } from '@react-oauth/google';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const googleLogin = useAuthStore((state) => state.googleLogin);
  const demoLogin = useAuthStore((state) => state.demoLogin);
  const authError = useAuthStore((state) => state.error);
  const [isLoading, setIsLoading] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);

  const handleStandardLogin = async (e: any) => {
    e.preventDefault();
    if (identifier.trim().toLowerCase() === "demo@crewflow.com" && password === "password123") {
      setShowDemoModal(true);
      return;
    }
    setIsLoading(true);
    try {
      const success = await login(identifier, password);
      if (success) {
        router.push("/dashboard");
      }
    } catch (error) {
      console.error("Login failed", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoRoleSelect = async (role: string) => {
    setIsLoading(true);
    try {
      const success = await demoLogin(role);
      if (success) {
        setShowDemoModal(false);
        router.push("/dashboard");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (credentialResponse.credential) {
      setIsLoading(true);
      try {
        const success = await googleLogin(credentialResponse.credential);
        if (success) {
          router.push("/dashboard");
        }
      } catch (error) {
        console.error("Google Login failed", error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/20 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-secondary/30 blur-[100px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full relative z-10 mx-auto"
        style={{ maxWidth: '448px' }}
      >
        <div className="flex flex-col items-center mb-8">
          <Image src="/favicon.png" alt="CrewFlow Logo" width={80} height={80} priority className="h-20 w-20 mb-4 object-contain drop-shadow-md" />
          <h1 className="text-2xl font-bold tracking-tight">Intern Management System</h1>
        </div>

        <Card className="border-border/50 shadow-xl shadow-black/5 backdrop-blur-sm bg-card/90">
          <CardHeader>
            <CardTitle>Sign In</CardTitle>
            <CardDescription>Enter your email or ID below to login to your account</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStandardLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="identifier">Email or ID</Label>
                <Input id="identifier" type="text" autoComplete="username" placeholder="m@example.com or ID" required value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Input 
                    id="password" 
                    type={showPassword ? "text" : "password"} 
                    autoComplete="current-password"
                    required 
                    value={password} 
                    onChange={(e) => setPassword(e.target.value)} 
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors focus:outline-none"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign In"}
              </Button>
              {authError && (
                <p className="text-sm text-destructive text-center mt-2">
                  {authError === "Network Error"
                    ? "Server is waking up (Render free tier takes 40–60s). Please wait a moment and try again."
                    : authError}
                </p>
              )}
            </form>
          </CardContent>
        </Card>

        <div className="mt-4 rounded-xl border border-amber-500/20 bg-card/70 p-4 text-center shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-400 mb-3">
            Demo Testing Credentials
          </p>
          <button
            type="button"
            onClick={() => {
              setIdentifier("demo@crewflow.com");
              setPassword("password123");
              setShowDemoModal(true);
            }}
            className="w-full rounded-lg border border-border/60 bg-muted/40 px-3 py-2.5 hover:bg-muted/70 transition-colors cursor-pointer"
          >
            <div className="text-xs text-muted-foreground mb-1">All Roles (Admin, Senior TL, TL, Captain, Intern)</div>
            <div className="font-mono text-sm text-foreground">demo@crewflow.com</div>
            <div className="font-mono text-xs text-amber-400/90 mt-0.5">password123</div>
          </button>
          <p className="text-[11px] text-muted-foreground mt-2.5">
            Note: Backend is on Render free tier — first request may take 40–60s to wake up.
          </p>
        </div>
      </motion.div>

      <Dialog open={showDemoModal} onOpenChange={setShowDemoModal}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Choose Demo Role</DialogTitle>
            <DialogDescription>
              Select a role to explore CrewFlow with isolated demo data.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2.5 pt-2">
            {[
              { role: "ADMIN", label: "Admin", desc: "Full workspace, users, audit logs & analytics", icon: Shield },
              { role: "SENIOR_TL", label: "Senior TL", desc: "Department-wide management & approvals", icon: Users },
              { role: "TL", label: "Team Leader (TL)", desc: "Team oversight, attendance & proofs", icon: Users },
              { role: "CAPTAIN", label: "Captain", desc: "Intern mentoring & daily attendance", icon: UserCheck },
              { role: "INTERN", label: "Intern", desc: "Tasks, proof submission, leave & ratings", icon: User },
            ].map(({ role, label, desc, icon: Icon }) => (
              <Button
                key={role}
                type="button"
                variant="outline"
                disabled={isLoading}
                onClick={() => handleDemoRoleSelect(role)}
                className="h-auto justify-start gap-3 px-4 py-3 text-left"
              >
                <Icon className="h-4 w-4 text-primary shrink-0" />
                <div>
                  <div className="font-medium text-sm">{label}</div>
                  <div className="text-xs text-muted-foreground">{desc}</div>
                </div>
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
