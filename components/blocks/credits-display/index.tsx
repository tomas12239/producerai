"use client";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/routing";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAppContext } from "@/contexts/app";

export default function CreditsDisplay() {
  const { user } = useAppContext();
  const t = useTranslations('header');
  const knownCredits = typeof user?.credits?.left_credits === "number" ? user.credits.left_credits : null;
  const [credits, setCredits] = useState<number>(knownCredits ?? 0);
  const [loading, setLoading] = useState(knownCredits === null);

  const fetchCredits = async () => {
    if (!user) return;
    
    try {
      setLoading(knownCredits === null);
      const response = await fetch('/api/get-user-credits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const result = await response.json();
        if (result.code === 0 && result.data) {
          setCredits(result.data.left_credits || 0);
        }
      }
    } catch (error) {
      console.error('Failed to fetch credits:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof user?.credits?.left_credits === "number") {
      setCredits(user.credits.left_credits);
      setLoading(false);
    }
    if (user) {
      // 已登录/游客：获取最新实际积分
      fetchCredits();
    }
  }, [user]);

  // Do not show a fake credit balance pill to logged-out visitors alongside FreeCreditsCta.
  if (!user) {
    return null;
  }

  return (
    <div className="flex items-center gap-1">
      <Button 
        variant="outline" 
        size="sm"
        className="bg-purple-100 border-purple-200 text-purple-800 hover:bg-purple-200 px-3 py-1.5 h-auto"
        asChild
      >
        <Link 
          href={"/pricing" as any} 
          className="flex items-center gap-1"
        >
          <span className="text-sm font-medium">
            {loading ? '...' : t('credits_remaining', { count: credits })}
          </span>
          <Plus className="h-3 w-3" />
        </Link>
      </Button>
    </div>
  );
}
