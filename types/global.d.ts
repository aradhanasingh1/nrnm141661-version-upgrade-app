// For CSS modules
declare module '*.module.css' {
  const classes: { [key: string]: string }
  export default classes
}

// For images
declare module "*.png" {
  const value: string;
  export default value;
}

// Next.js types
declare module "next/app" {
  import { ComponentType } from "react";

  export interface AppProps {
    Component: ComponentType<any>;
    pageProps: any;
  }

  const App: ComponentType<AppProps>;
  export default App;
}

// Optional: general Next module
declare module "next";
