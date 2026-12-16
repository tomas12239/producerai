"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useCookieConsent } from "@/hooks/useCookieConsent";
import { Shield, BarChart3, Target } from "lucide-react";
import { useTranslations } from "next-intl";

export default function CookieSettingsPage() {
  const t = useTranslations('cookie');
  const necessaryPurposes = t.raw('settings.necessary.purposes') as string[];
  const analyticsServices = t.raw('settings.analytics.services') as string[];
  const marketingPurposes = t.raw('settings.marketing.purposes') as string[];
  const infoPoints = t.raw('settings.info.points') as string[];
  const { preferences, updatePreferences, resetConsent } = useCookieConsent();
  const [localPreferences, setLocalPreferences] = useState(preferences);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    setLocalPreferences(preferences);
  }, [preferences]);

  const handleSave = () => {
    updatePreferences(localPreferences);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleReset = () => {
    resetConsent();
    setLocalPreferences({
      necessary: true,
      analytics: false,
      marketing: false,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-white py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{t('settings.title')}</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            {t('settings.description')}
          </p>
        </div>

        <div className="space-y-6">
          {/* Necessary Cookies */}
          <Card className="border-2">
            <CardHeader>
              <div className="flex items-center gap-3">
                <Shield className="h-6 w-6 text-green-600" />
                <div>
                  <CardTitle className="text-xl">{t('settings.necessary.title')}</CardTitle>
                  <CardDescription>
                    {t('settings.necessary.description')}
                  </CardDescription>
                </div>
                <div className="ml-auto">
                  <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                    {t('settings.necessary.always_enabled')}
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="text-sm text-gray-600">
                  <ul className="list-disc list-inside space-y-1 text-gray-600">
                    {necessaryPurposes.map((purpose) => <li key={purpose}>{purpose}</li>)}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Analytics Cookies */}
          <Card className="border-2">
            <CardHeader>
              <div className="flex items-center gap-3">
                <BarChart3 className="h-6 w-6 text-blue-600" />
                <div className="flex-1">
                  <CardTitle className="text-xl">{t('settings.analytics.title')}</CardTitle>
                  <CardDescription>
                    {t('settings.analytics.description')}
                  </CardDescription>
                </div>
                <Switch
                  checked={localPreferences.analytics}
                  onCheckedChange={(checked) =>
                    setLocalPreferences({ ...localPreferences, analytics: checked })
                  }
                />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="text-sm text-gray-600">
                  <ul className="list-disc list-inside space-y-1 text-gray-600">
                    {analyticsServices.map((service) => <li key={service}>{service}</li>)}
                  </ul>
                  <p className="mt-3 text-gray-600">
                    {t('settings.analytics.data_collected')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Marketing Cookies */}
          <Card className="border-2">
            <CardHeader>
              <div className="flex items-center gap-3">
                <Target className="h-6 w-6 text-purple-600" />
                <div className="flex-1">
                  <CardTitle className="text-xl">{t('settings.marketing.title')}</CardTitle>
                  <CardDescription>
                    {t('settings.marketing.description')}
                  </CardDescription>
                </div>
                <Switch
                  checked={localPreferences.marketing}
                  onCheckedChange={(checked) =>
                    setLocalPreferences({ ...localPreferences, marketing: checked })
                  }
                />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="text-sm text-gray-600">
                  <ul className="list-disc list-inside space-y-1 text-gray-600">
                    {marketingPurposes.map((purpose) => <li key={purpose}>{purpose}</li>)}
                  </ul>
                  <p className="mt-3 text-gray-600">
                    {t('settings.marketing.retention')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mt-8">
          <Button 
            onClick={handleSave}
            className="flex-1 bg-green-600 hover:bg-green-700"
            size="lg"
          >
            <span>{isSaved ? `✓ ${t('banner.saved')}` : t('settings.save_settings')}</span>
          </Button>
          <Button 
            variant="outline" 
            onClick={handleReset}
            className="flex-1"
            size="lg"
          >
            <span>{t('settings.reset_all')}</span>
          </Button>
        </div>

        {/* Additional Info */}
        <div className="mt-12 p-6 bg-blue-50 rounded-lg">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">{t('settings.info.title')}</h3>
          <div className="space-y-2 text-sm text-blue-800">
            {infoPoints.slice(0, 3).map((point) => <p key={point}>• {point}</p>)}
            <p>• {infoPoints[3]?.replace('{privacyLink}', t('banner.privacy_link'))}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
