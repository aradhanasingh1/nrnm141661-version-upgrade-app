// types/material-ui-fix.d.ts
import "material-ui";

declare module "material-ui" {
  interface TextFieldProps {
    variant?: "standard" | "outlined" | "filled";
    size?: "small" | "medium";
  }
}
