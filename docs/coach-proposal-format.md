# ChatGPT programme proposal format

ForgeTrack exports a report with the current programme and recent training data. After reviewing that report, ChatGPT can return a separate JSON file for review and import.

## Required JSON structure

```json
{
  "format": "forgetrack-program-proposal",
  "schemaVersion": 1,
  "rationale": "Why these changes are proposed, with reference to the training report.",
  "program": [
    {
      "id": "monday-push",
      "weekday": "LUN",
      "title": "Push",
      "category": "strength",
      "focus": "Pectoraux · épaules · triceps",
      "exercises": [],
      "mode": "strength",
      "templates": [
        {
          "id": "bench-press",
          "name": "Développé couché",
          "targetSets": 4,
          "repRange": "3–5",
          "restSeconds": 210
        }
      ]
    }
  ]
}
```

The example shows one day only. The actual `program` array must contain all seven existing days in their current order, preserving each day's `id` and `weekday`. Do not omit unchanged days. A strength day may include a `templates` array; CrossFit and rest days should have no exercise templates. Keep each exercise ID stable when retaining the same movement.

## Import safeguards

- ForgeTrack validates the JSON shape, day identities, order, categories, and exercise-template ranges before showing a preview.
- The preview compares each changed day with the current programme.
- Every changed day is selected by default, but the user can deselect individual days.
- Only selected days are saved. Unselected days remain unchanged.
- Programme changes never rewrite completed workout history or an active workout draft.
- Proposals cannot silently reschedule weekdays; use the Programme editor to change the weekly order.

## Suggested ChatGPT instruction

After attaching the exported report, ask ChatGPT to analyse progression, training volume, WOD fatigue, recovery and the current programme. Request a conservative, evidence-based proposal and ask it to return only a valid JSON object using the structure above. It should not invent performance data or change exercises, volume, or training modes without explaining why.
