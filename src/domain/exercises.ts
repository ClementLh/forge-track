export type ExerciseTemplate = {
  id: string;
  name: string;
  targetSets: number;
  repRange: string;
  restSeconds: number;
};

// Keep public defaults neutral. Personal exercise selections are stored locally
// in the editable programme and are transferred only through a user-managed backup.
export const exerciseTemplates: Record<string, ExerciseTemplate[]> = {};
