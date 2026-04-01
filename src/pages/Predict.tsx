import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { detectStress } from "@/lib/stress-logic";
import { Upload, Leaf, Loader2, Thermometer, Droplets, FlaskConical, Sprout } from "lucide-react";

const Predict = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { tr, language } = useLanguage();

  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [temperature, setTemperature] = useState("");
  const [humidity, setHumidity] = useState("");
  const [soilMoisture, setSoilMoisture] = useState("");
  const [phLevel, setPhLevel] = useState("");

  const handleImageChange = useCallback((file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please upload an image file.", variant: "destructive" });
      return;
    }
    setImage(file);
    setPreview(URL.createObjectURL(file));
  }, [toast]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      handleImageChange(e.dataTransfer.files[0] ?? null);
    },
    [handleImageChange]
  );

  const handleSubmit = async () => {
    if (!image) {
      toast({ title: tr.noImage, description: tr.noImageDesc, variant: "destructive" });
      return;
    }

    const temp = parseFloat(temperature);
    const hum = parseFloat(humidity);
    const moist = parseFloat(soilMoisture);
    const ph = parseFloat(phLevel);

    if ([temp, hum, moist, ph].some(isNaN)) {
      toast({ title: tr.missingData, description: tr.missingDataDesc, variant: "destructive" });
      return;
    }

    setLoading(true);

    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve((reader.result as string).split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(image);
      });

      // Identify plant
      const { data, error } = await supabase.functions.invoke("identify-plant", {
        body: { imageBase64: base64, imageName: image.name },
      });
      if (error) throw error;
      if (!data?.plant) throw new Error("No plant identified");

      const envData = { temperature: temp, humidity: hum, soilMoisture: moist, phLevel: ph };
      const stressResult = detectStress(envData);

      // Get AI advice
      const { data: adviceData } = await supabase.functions.invoke("analyze-plant", {
        body: {
          imageBase64: base64,
          plantName: data.plant,
          environmentalData: envData,
          language,
        },
      });

      navigate("/results", {
        state: {
          plant: data.plant,
          confidence: data.confidence,
          stress: stressResult.stress,
          severity: stressResult.severity,
          solution: stressResult.solution,
          environmentalData: envData,
          aiAdvice: adviceData?.advice || null,
        },
      });
    } catch (err: any) {
      console.error("Prediction error:", err);
      toast({
        title: tr.analysisFailed,
        description: err.message || "Could not identify the plant. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-14">
      <div className="mx-auto max-w-lg">
        <button onClick={() => navigate("/")} className="mb-6 flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
          <Leaf className="h-5 w-5 text-primary" />
          <span className="font-semibold text-foreground">{tr.appTitle}</span>
        </button>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" /> {tr.uploadImage}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => document.getElementById("file-input")?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/40 p-8 transition-colors hover:border-primary/50 hover:bg-muted/60"
            >
              {preview ? (
                <img src={preview} alt="Plant preview" className="h-48 w-48 rounded-lg object-cover" />
              ) : (
                <>
                  <Sprout className="mb-3 h-10 w-10 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">{tr.dragDrop}</p>
                </>
              )}
            </div>
            <input
              id="file-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleImageChange(e.target.files?.[0] ?? null)}
            />
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">{tr.envData}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            {[
              { label: tr.tempLabel, icon: Thermometer, value: temperature, set: setTemperature, placeholder: "e.g. 28" },
              { label: tr.humidityLabel, icon: Droplets, value: humidity, set: setHumidity, placeholder: "e.g. 65" },
              { label: tr.soilLabel, icon: Droplets, value: soilMoisture, set: setSoilMoisture, placeholder: "e.g. 40" },
              { label: tr.phLabel, icon: FlaskConical, value: phLevel, set: setPhLevel, placeholder: "e.g. 6.5" },
            ].map(({ label, icon: Icon, value, set, placeholder }) => (
              <div key={label} className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs">
                  <Icon className="h-3.5 w-3.5 text-primary" />
                  {label}
                </Label>
                <Input
                  type="number"
                  step="any"
                  placeholder={placeholder}
                  value={value}
                  onChange={(e) => set(e.target.value)}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Button
          className="w-full py-6 text-base rounded-xl"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              {tr.analyzing}
            </>
          ) : (
            <>
              <Leaf className="mr-2 h-5 w-5" />
              {tr.analyzePlant}
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default Predict;
