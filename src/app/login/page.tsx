"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_NAME } from "@/config/branding";
import { PrimaryButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [designation, setDesignation] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await login({
      name: name || "HR Partner",
      email,
    });
    router.push("/jobs");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-white to-[#F8FAFC] px-4">
      <Card className="w-full max-w-lg space-y-4 p-6 shadow-lg">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-semibold text-gray-900">Sign in to {APP_NAME}</h1>
          <p className="text-sm text-gray-500">We'll remember you on this device. No password needed for now – this is a private Startup environment.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-sm font-semibold text-gray-700">Name</label>
            <input
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 shadow-inner focus:border-blue-400 focus:outline-none"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-semibold text-gray-700">Email</label>
            <input
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 shadow-inner focus:border-blue-400 focus:outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-semibold text-gray-700">Designation</label>
            <input
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 shadow-inner focus:border-blue-400 focus:outline-none"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="e.g. HR Manager"
            />
          </div>
          <PrimaryButton type="submit" className="w-full justify-center">
            Sign in as HR
          </PrimaryButton>
        </form>
      </Card>
    </div>
  );
}
