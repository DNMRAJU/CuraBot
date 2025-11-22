import { ScrapedResult } from './types';

// Mock scraped results for testing without backend
export const mockScrapedResults: ScrapedResult[] = [
  // PRESCRIPTION
  {
    source: 'PubMed',
    title: 'ACE Inhibitor Therapy for Hypertension with Type 2 Diabetes',
    url: 'https://pubmed.ncbi.nlm.nih.gov/12345678',
    snippet: `PRESCRIPTION RECOMMENDATION:

Medication:
- Lisinopril 10mg once daily, taken in the morning with or without food
- If BP not controlled after 2-4 weeks, increase to 20mg daily
- Maximum dose: 40mg daily

Monitoring:
- Check blood pressure weekly for first month
- Target BP: <130/80 mmHg
- Check kidney function (creatinine, potassium) in 2 weeks
- Monitor for side effects: dry cough, dizziness, elevated potassium

Duration: Long-term therapy
Refills: 3 months supply with 2 refills
Follow-up: 4 weeks to assess response and adjust dosage if needed.`,
    relevance: 0.95,
    timestamp: new Date().toISOString(),
    type: 'prescription',
  },
  
  // ARTICLE
  {
    source: 'Mayo Clinic',
    title: 'Understanding Hypertension in Diabetic Patients: Latest Research',
    url: 'https://mayoclinic.org/diseases-conditions/high-blood-pressure',
    snippet: `RESEARCH ARTICLE:

Recent studies show that patients with both hypertension and diabetes have a 2-4 times higher risk of cardiovascular events compared to those with either condition alone.

Key Findings:
- Tight blood pressure control (<130/80 mmHg) reduces cardiovascular risk by 35%
- ACE inhibitors provide additional kidney protection beyond BP lowering
- Combination therapy often needed: 65% of patients require 2+ medications
- Lifestyle modifications can reduce medication needs by up to 40%

Study Population: 15,000 patients over 10 years
Published: Journal of American Medical Association, 2024
Evidence Level: Grade A (Strong recommendation)`,
    relevance: 0.92,
    timestamp: new Date().toISOString(),
    type: 'article',
  },
  
  // CLINICAL TRIAL
  {
    source: 'ClinicalTrials.gov',
    title: 'Novel Combination Therapy for Resistant Hypertension in Diabetics',
    url: 'https://clinicaltrials.gov/study/NCT12345678',
    snippet: `CLINICAL TRIAL OPPORTUNITY:

Trial Name: CONTROL-BP Study
Status: Currently Recruiting
Phase: Phase III

Eligibility Criteria:
- Age 40-75 years
- Type 2 diabetes with HbA1c 7-10%
- Uncontrolled hypertension (BP >140/90) on current therapy
- eGFR >45 mL/min/1.73m²

Intervention:
- Novel triple combination pill (ACE inhibitor + calcium channel blocker + thiazide)
- Compared to standard dual therapy
- 12-month treatment period

Benefits for Participants:
- Free medication and monitoring
- Monthly BP and diabetes checks
- Comprehensive cardiovascular assessment
- Potential access to cutting-edge treatment

Location: Multiple sites nationwide
Contact: trials@controlbp.org | 1-800-TRIAL-BP`,
    relevance: 0.88,
    timestamp: new Date().toISOString(),
    type: 'clinical_trial',
  },
  
  // DIETARY PLAN
  {
    source: 'American Diabetes Association',
    title: 'DASH Diet Plan for Diabetic Hypertension Management',
    url: 'https://diabetes.org/healthy-living/recipes-nutrition/dash-diet',
    snippet: `DIETARY PLAN - DASH Diet Modified for Diabetes:

Daily Nutritional Goals:
- Sodium: <1,500mg per day
- Carbohydrates: 45-60g per meal (consistent timing)
- Fiber: 25-35g per day
- Potassium: 4,700mg per day

Meal Structure:
BREAKFAST (7-8 AM):
- 1 cup oatmeal with berries
- 1 boiled egg
- 1 cup low-fat milk
- Carbs: 45g | Sodium: 200mg

LUNCH (12-1 PM):
- Grilled chicken breast (4oz)
- Large mixed green salad with olive oil
- 1/2 cup brown rice
- Carbs: 50g | Sodium: 300mg

DINNER (6-7 PM):
- Baked salmon (5oz)
- Steamed broccoli and carrots
- 1 small sweet potato
- Carbs: 45g | Sodium: 250mg

SNACKS (2 per day):
- Unsalted almonds (1/4 cup)
- Apple with peanut butter
- Greek yogurt with berries

Foods to Emphasize:
- Leafy greens, berries, whole grains
- Lean proteins, fish (omega-3)
- Low-fat dairy, nuts, seeds

Foods to Avoid:
- Processed meats, canned soups
- Fast food, frozen dinners
- Sugary drinks, excessive salt

Expected Results:
- BP reduction: 8-14 mmHg systolic
- Weight loss: 1-2 lbs per week
- Improved blood sugar control`,
    relevance: 0.90,
    timestamp: new Date().toISOString(),
    type: 'dietary_plan',
  },
  {
    source: 'Custom Treatment Plan',
    title: 'Personalized Integrative Approach for Patient',
    url: '',
    snippet: `CUSTOM COMPREHENSIVE TREATMENT PLAN:

Based on patient's specific profile, lab results, and preferences:

Phase 1 (Weeks 1-4): Foundation
- Start Lisinopril 10mg daily
- Begin DASH diet with meal planning support
- Daily BP monitoring (morning and evening)
- Walking 20 minutes after dinner
- Stress reduction: 10 min meditation daily

Phase 2 (Weeks 5-8): Optimization
- Assess medication response, adjust if needed
- Increase exercise to 30 min, 5 days/week
- Add strength training 2x/week
- Continue dietary modifications
- Consider yoga or tai chi for stress management

Phase 3 (Months 3-6): Maintenance
- Stable medication regimen
- Sustainable lifestyle habits
- Monthly BP checks
- Quarterly HbA1c monitoring
- Support group participation (optional)

Additional Recommendations:
- Sleep hygiene: 7-8 hours nightly
- Limit caffeine after 2 PM
- Stay hydrated: 8 glasses water daily
- Keep food and BP diary
- Family involvement in meal planning

Monitoring Schedule:
- Week 2: Lab work (kidney function, potassium)
- Week 4: Office visit - assess response
- Week 8: Medication adjustment if needed
- Month 3: Comprehensive review
- Month 6: Long-term plan evaluation

Success Metrics:
- BP <130/80 mmHg consistently
- HbA1c <7.0%
- Weight loss 5-10% if overweight
- Improved quality of life scores
- Reduced medication needs (goal)`,
    relevance: 0.93,
    timestamp: new Date().toISOString(),
    type: 'custom',
  },
];

// Mock function to simulate API delay
export const getMockResults = (): Promise<ScrapedResult[]> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(mockScrapedResults);
    }, 2000); // Simulate 2 second delay
  });
};
