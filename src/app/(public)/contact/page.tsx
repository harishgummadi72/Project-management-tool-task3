"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassCard } from "@/components/glass/GlassCard";
import { GlassInput, GlassTextarea } from "@/components/glass/GlassInput";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to send message");
        return;
      }
      setSubmitted(true);
      toast.success("Message received! We will respond shortly.");
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch {
      toast.error("Network error while sending message");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div className="text-center space-y-3">
        <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 dark:text-white">
          Contact ProjectFlow
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Questions about enterprise deployments, security, or custom workflows? Reach out below.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard className="space-y-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 flex items-center justify-center text-indigo-500">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white text-sm">
              General & Support
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              support@projectflow.dev
            </p>
          </div>
          <div className="pt-2 border-t border-slate-900/8 dark:border-white/10">
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 flex items-center justify-center text-violet-500 mb-3">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h2 className="font-semibold text-slate-900 dark:text-white text-sm">
              Response SLA
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Submissions are stored securely in PostgreSQL and reviewed daily.
            </p>
          </div>
        </GlassCard>

        <GlassCard className="md:col-span-2">
          {submitted ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                Thanks for reaching out!
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Your inquiry has been saved. We&apos;ll get back to you soon.
              </p>
              <GlassButton variant="secondary" onClick={() => setSubmitted(false)}>
                Send another message
              </GlassButton>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <GlassInput
                  label="Your Name"
                  placeholder="Alex Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <GlassInput
                  label="Email Address"
                  type="email"
                  placeholder="alex@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <GlassInput
                label="Subject"
                placeholder="Enterprise deployment inquiry"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
              <GlassTextarea
                label="Message"
                placeholder="Tell us about your team and goals..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
              <GlassButton
                type="submit"
                loading={loading}
                icon={<Send className="w-4 h-4" />}
              >
                Send Message
              </GlassButton>
            </form>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
