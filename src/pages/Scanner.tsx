import { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { detectStress } from "@/lib/stress-logic";
import { Camera, Leaf, Loader2, StopCircle, ScanLine } from "lucide-react";

const Scanner = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { tr, language } = useLanguage();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [captured, setCaptured] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
      setCaptured(null);
    } catch {
      toast({ title: tr.cameraError, description: tr.cameraErrorDesc, variant: "destructive" });
    }
  }, [toast, tr]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  const captureAndAnalyze = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    setCaptured(dataUrl);
    stopCamera();

    toast({ title: tr.captured, description: tr.capturedDesc });

    setLoading(true);
    try {
      const base64 = dataUrl.split(",")[1];

      // Identify plant
      const { data: idData, error: idError } = await supabase.functions.invoke("identify-plant", {
        body: { imageBase64: base64, imageName: "scan.jpg" },
      });
      if (idError) throw idError;

      const plantName = idData?.plant || "Unknown Plant";
      const confidence = idData?.confidence || 0;

      // Use default environmental values for scanner mode
      const envData = { temperature: 28, humidity: 60, soilMoisture: 45, phLevel: 6.5 };
      const stressResult = detectStress(envData);

      // Get AI advice
      const { data: adviceData } = await supabase.functions.invoke("analyze-plant", {
        body: {
          imageBase64: base64,
          plantName,
          environmentalData: envData,
          language,
        },
      });

      navigate("/results", {
        state: {
          plant: plantName,
          confidence,
          stress: stressResult.stress,
          severity: stressResult.severity,
          solution: stressResult.solution,
          environmentalData: envData,
          aiAdvice: adviceData?.advice || null,
          fromScanner: true,
        },
      });
    } catch (err: any) {
      console.error("Scanner error:", err);
      toast({
        title: tr.analysisFailed,
        description: err.message || "Could not analyze the plant.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [stopCamera, toast, tr, language, navigate]);

  return (
    <div className="min-h-screen bg-background px-4 py-14">
      <div className="mx-auto max-w-lg">
        <button
          onClick={() => navigate("/")}
          className="mb-6 flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <Leaf className="h-5 w-5 text-primary" />
          <span className="font-semibold text-foreground">{tr.appTitle}</span>
        </button>

        <h1 className="text-2xl font-bold text-foreground mb-2">{tr.scannerTitle}</h1>
        <p className="text-muted-foreground mb-6">{tr.scannerDesc}</p>

        <Card className="mb-6 overflow-hidden">
          <CardContent className="p-0 relative">
            {cameraActive ? (
              <div className="relative">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full aspect-[4/3] object-cover bg-black"
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <ScanLine className="h-32 w-32 text-primary/40 animate-pulse" />
                </div>
              </div>
            ) : captured ? (
              <img src={captured} alt="Captured" className="w-full aspect-[4/3] object-cover" />
            ) : (
              <div className="flex flex-col items-center justify-center aspect-[4/3] bg-muted/40">
                <Camera className="h-16 w-16 text-muted-foreground/40 mb-3" />
                <p className="text-sm text-muted-foreground">{tr.scannerDesc}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <canvas ref={canvasRef} className="hidden" />

        <div className="flex gap-3">
          {!cameraActive ? (
            <Button
              className="flex-1 py-6 text-base rounded-xl"
              onClick={startCamera}
              disabled={loading}
            >
              <Camera className="mr-2 h-5 w-5" />
              {tr.startCamera}
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                className="flex-1 py-6 text-base rounded-xl"
                onClick={stopCamera}
              >
                <StopCircle className="mr-2 h-5 w-5" />
                {tr.stopCamera}
              </Button>
              <Button
                className="flex-1 py-6 text-base rounded-xl"
                onClick={captureAndAnalyze}
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  <ScanLine className="mr-2 h-5 w-5" />
                )}
                {loading ? tr.analyzing : tr.captureAnalyze}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Scanner;
