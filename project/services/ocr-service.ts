export interface ScanResult {
    rawText: string[];
    structured: Record<string, string | number>;
    confidence: number;
}

/**
 * Simulates sending an image to a self-hosted PaddleOCR server.
 * In production, replace `MOCK_DELAY` with a real fetch call.
 */
export async function scanDocumentWithPaddle(imageUri: string): Promise<ScanResult> {
    console.log(`[PaddleOCR] Scanning image: ${imageUri}`);

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 2500));

    // Mock response simulating a Diabetic Comprehensive Lab Report
    return {
        rawText: [
            "DIABETIC CARE CENTER - LAB REPORT",
            "Patient: Ahmed Khalil",
            "Date: 25/01/2026",
            "-------------------------------",
            "HbA1c: 8.4 % (High)",
            "Fasting Glucose: 165 mg/dL",
            "Systolic BP: 145 mmHg",
            "Diastolic BP: 92 mmHg",
            "Weight: 88 kg",
            "Height: 172 cm",
            "BMI: 29.7 (Overweight)",
            "Diabetes Duration: 5 Years"
        ],
        structured: {
            "Type": "Diabetic Profile",
            "Patient": "Ahmed Khalil",
            "HbA1c": 8.4,
            "FastingGlucose": 165,
            "SystolicBP": 145,
            "DiastolicBP": 92,
            "BMI": 29.7,
            "DurationYears": 5,
            "Status": "High Risk"
        },
        confidence: 0.99
    };
}
