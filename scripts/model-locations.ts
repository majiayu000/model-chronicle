import { posix, win32 } from "node:path";
import type { ValidationResult } from "../src/lib/validate";

// Use each validated model's source file directly; rejected rows have their own errors.
export function modelLocationErrors(models: ValidationResult["models"]): string[] {
  const errors: string[] = [];
  for (const { file, model } of models) {
    const path = file.includes("/") ? posix : win32;
    if (path.basename(file, ".yaml") !== model.id) errors.push(`${file}: 文件名与 id "${model.id}" 不一致`);
    if (path.basename(path.dirname(file)) !== model.vendor) errors.push(`${file}: 目录与 vendor "${model.vendor}" 不一致`);
  }
  return errors;
}
