import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Leaf, Droplets, Thermometer, FlaskConical } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          {Array.from({ length: 6 }).map((_, i) => (
            <Leaf
              key={i}
              className="absolute text-primary animate-pulse"
              style={{
                top: `${15 + i * 15}%`,
                left: `${10 + i * 14}%`,
                width: `${30 + i * 8}px`,
                height: `${30 + i * 8}px`,
                transform: `rotate(${i * 45}deg)`,
                animationDelay: `${i * 0.3}s`,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 text-center">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10 ring-2 ring-primary/20">
            <Leaf className="h-10 w-10 text-primary" />
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight mb-4">
            Plant Stress
            <span className="block text-primary">Prediction System</span>
          </h1>

          <p className="max-w-lg text-muted-foreground text-lg mb-8 leading-relaxed">
            Upload a plant image and provide environmental data. Our AI identifies the plant species and detects stress conditions — drought, heat, nutrient deficiency, and more.
          </p>

          <div className="grid grid-cols-3 gap-4 mb-10 max-w-sm w-full">
            {[
              { icon: Droplets, label: "Moisture" },
              { icon: Thermometer, label: "Temperature" },
              { icon: FlaskConical, label: "pH Level" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-2 rounded-xl bg-card p-4 shadow-sm border border-border">
                <Icon className="h-6 w-6 text-primary" />
                <span className="text-xs text-muted-foreground font-medium">{label}</span>
              </div>
            ))}
          </div>

          <Button
            size="lg"
            className="text-base px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all"
            onClick={() => navigate("/predict")}
          >
            <Leaf className="mr-2 h-5 w-5" />
            Start Prediction
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Index;
