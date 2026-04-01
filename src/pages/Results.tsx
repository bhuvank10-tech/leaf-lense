import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { Leaf, AlertTriangle, CheckCircle, ArrowLeft, Thermometer, Droplets, FlaskConical, Sparkles, Loader2 } from "lucide-react";

const severityColors: Record<string, string> = {
  low: "bg-primary/15 text-primary border-primary/20",
  medium: "bg-yellow-500/15 text-yellow-700 border-yellow-500/20",
  high: "bg-destructive/15 text-destructive border-destructive/20",
};

const Results = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { tr, language } = useLanguage();

  const result = location.state as {
    plant: string;
    confidence: number;
    stress: string;
    severity: string;
    solution: string;
    environmentalData: { temperature: number; humidity: number; soilMoisture: number; phLevel: number };
    aiAdvice?: string | null;
    fromScanner?: boolean;
  } | null;

  const [aiAdvice, setAiAdvice] = useState<string | null>(result?.aiAdvice || null);
  const [loadingAdvice, setLoadingAdvice] = useState(false);

  if (!result) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 pt-12">
        <Card className="max-w-sm w-full text-center p-8">
          <p className="text-muted-foreground mb-4">{tr.noData}</p>
          <Button onClick={() => navigate("/predict")}>{tr.goToPredict}</Button>
        </Card>
      </div>
    );
  }

  const isHealthy = result.stress === "Healthy";
  const confidencePercent = Math.round(result.confidence * 100);

  const fetchAdvice = async () => {
    setLoadingAdvice(true);
    try {
      const { data } = await supabase.functions.invoke("analyze-plant", {
        body: {
          plantName: result.plant,
          environmentalData: result.environmentalData,
          language,
        },
      });
      setAiAdvice(data?.advice || "No advice available.");
    } catch {
      setAiAdvice("Could not fetch advice. Please try again.");
    } finally {
      setLoadingAdvice(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-14">
      <div className="mx-auto max-w-lg">
        <button onClick={() => navigate("/predict")} className="mb-6 flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" />
          {tr.backToPredict}
        </button>

        <h1 className="text-2xl font-bold text-foreground mb-6">{tr.results}</h1>

        {/* Plant Identity */}
        <Card className="mb-4 overflow-hidden">
          <div className="bg-primary/5 p-4 flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10">
              <Leaf className="h-7 w-7 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">{tr.identifiedPlant}</p>
              <p className="text-xl font-bold text-foreground">{result.plant}</p>
            </div>
          </div>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{tr.confidence}</span>
              <span className="text-sm font-semibold text-foreground">{confidencePercent}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-700"
                style={{ width: `${confidencePercent}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Stress Status */}
        <Card className="mb-4">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${isHealthy ? "bg-primary/10" : "bg-destructive/10"}`}>
                {isHealthy ? <CheckCircle className="h-6 w-6 text-primary" /> : <AlertTriangle className="h-6 w-6 text-destructive" />}
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold text-foreground">{result.stress}</p>
                  <Badge variant="outline" className={severityColors[result.severity]}>{result.severity}</Badge>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{result.solution}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI Advice */}
        <Card className="mb-4">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-5 w-5 text-primary" />
              <p className="text-sm font-semibold text-foreground">{tr.aiAdvice}</p>
            </div>
            {aiAdvice ? (
              <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap bg-muted/30 rounded-lg p-4">
                {aiAdvice}
              </div>
            ) : loadingAdvice ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                {tr.loadingAdvice}
              </div>
            ) : (
              <Button variant="outline" size="sm" onClick={fetchAdvice}>
                <Sparkles className="mr-2 h-4 w-4" />
                {tr.getAdvice}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Environmental Summary */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <p className="text-sm font-semibold text-foreground mb-3">{tr.envReadings}</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Thermometer, label: tr.temperature, value: `${result.environmentalData.temperature}°C` },
                { icon: Droplets, label: tr.humidity, value: `${result.environmentalData.humidity}%` },
                { icon: Droplets, label: tr.soilMoisture, value: `${result.environmentalData.soilMoisture}%` },
                { icon: FlaskConical, label: tr.phLevel, value: `${result.environmentalData.phLevel}` },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-2 rounded-lg bg-muted/50 p-3">
                  <Icon className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-sm font-semibold text-foreground">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Button className="w-full py-6 text-base rounded-xl" onClick={() => navigate("/predict")}>
          <Leaf className="mr-2 h-5 w-5" />
          {tr.newPrediction}
        </Button>
      </div>
    </div>
  );
};

export default Results;
