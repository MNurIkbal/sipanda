declare module "qrcode" {
  export interface QRCodeToDataURLOptions {
    type?: "image/png" | "image/jpeg" | "image/webp";
    quality?: number;
    margin?: number;
    scale?: number;
    width?: number;
    errorCorrectionLevel?: "low" | "medium" | "quartile" | "high" | "L" | "M" | "Q" | "H";
    color?: {
      dark?: string;
      light?: string;
    };
  }

  export function toDataURL(
    text: string | Buffer,
    options?: QRCodeToDataURLOptions
  ): Promise<string>;

  export function toDataURL(
    text: string | Buffer,
    callback: (error: Error | null, url: string) => void
  ): void;

  export function toDataURL(
    text: string | Buffer,
    options: QRCodeToDataURLOptions,
    callback: (error: Error | null, url: string) => void
  ): void;
}
