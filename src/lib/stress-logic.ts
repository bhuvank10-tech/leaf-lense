export interface EnvironmentalData {
  temperature: number;
  humidity: number;
  soilMoisture: number;
  phLevel: number;
}

export interface StressResult {
  stress: string;
  severity: "low" | "medium" | "high";
  solution: string;
}

const stressRules: {
  check: (d: EnvironmentalData) => boolean;
  stress: string;
  severity: "low" | "medium" | "high";
  solution: string;
}[] = [
  {
    check: (d) => d.soilMoisture < 30,
    stress: "Drought Stress",
    severity: "high",
    solution: "Increase watering frequency and monitor soil moisture levels regularly.",
  },
  {
    check: (d) => d.temperature > 35,
    stress: "Heat Stress",
    severity: "high",
    solution: "Provide shade and increase watering during peak hours.",
  },
  {
    check: (d) => d.phLevel < 5.5,
    stress: "Nutrient Deficiency",
    severity: "medium",
    solution: "Apply lime to raise soil pH and add balanced fertilizer.",
  },
  {
    check: (d) => d.humidity > 85,
    stress: "Fungal Risk",
    severity: "medium",
    solution: "Improve air circulation and reduce overhead watering.",
  },
];

export function detectStress(data: EnvironmentalData): StressResult {
  for (const rule of stressRules) {
    if (rule.check(data)) {
      return { stress: rule.stress, severity: rule.severity, solution: rule.solution };
    }
  }
  return {
    stress: "Healthy",
    severity: "low",
    solution: "Your plant appears healthy. Maintain current care routine.",
  };
}
