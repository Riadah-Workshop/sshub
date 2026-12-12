// Lets TypeScript understand image imports and Expo globals without running `expo start` first.
/// <reference types="expo/types" />

declare module "*.png" {
  import type { ImageSourcePropType } from "react-native";
  const source: ImageSourcePropType & number;
  export default source;
}
