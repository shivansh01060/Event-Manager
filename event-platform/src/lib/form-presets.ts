import type { FieldType, FieldValidation } from "@/lib/validations/form";

// One-click fields from the brief. Full name, email and phone are created by default.
export type FieldPreset = {
  label: string;
  type: FieldType;
  options?: string[];
  validation?: FieldValidation;
};

export const FIELD_PRESETS: FieldPreset[] = [
  { label: "College / University", type: "text" },
  { label: "Course / Branch", type: "text" },
  {
    label: "Year of study",
    type: "select",
    options: ["1st year", "2nd year", "3rd year", "4th year", "Postgraduate", "Other"],
  },
  { label: "Company", type: "text" },
  { label: "Designation", type: "text" },
  { label: "Age", type: "number", validation: { min: 1, max: 120 } },
  { label: "Gender", type: "radio", options: ["Male", "Female", "Other", "Prefer not to say"] },
  { label: "Address", type: "textarea" },
  { label: "Date of birth", type: "date" },
];
