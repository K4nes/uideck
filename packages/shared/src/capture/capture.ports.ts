import type { UserId } from "../identity";
import type { LibraryId } from "../library";
import type {
  ExtensionTokenId,
  ExtensionTokenRecord,
  ExtensionTokenSummary,
  TokenScope,
} from "./capture.schema";

export interface CreateExtensionTokenParams {
  userId: UserId;
  tokenHash: string;
  label: string;
  scopes: TokenScope[];
}

export interface ExtensionTokenRepository {
  findActiveByHash(tokenHash: string): Promise<ExtensionTokenRecord | null>;
  listByUserId(userId: UserId): Promise<ExtensionTokenSummary[]>;
  create(params: CreateExtensionTokenParams): Promise<ExtensionTokenRecord>;
  touchLastUsed(id: ExtensionTokenId, usedAt?: string): Promise<void>;
  revoke(id: ExtensionTokenId, userId: UserId, revokedAt?: string): Promise<void>;
}

export type ScreenshotContentType = "image/png" | "image/jpeg" | "image/webp";

export interface CapturedScreenshot {
  bytes: Uint8Array;
  contentType: ScreenshotContentType;
}

export interface ScreenshotCaptureOptions {
  viewport?: {
    width: number;
    height: number;
  };
  fullPage?: boolean;
  timeoutMs?: number;
}

export interface ScreenshotCapturePort {
  captureUrl(
    url: string,
    options?: ScreenshotCaptureOptions,
  ): Promise<CapturedScreenshot>;
}

export interface UploadScreenshotParams {
  userId: UserId;
  libraryId: LibraryId;
  bytes: Uint8Array;
  contentType: ScreenshotContentType;
}

export interface ScreenshotStoragePort {
  upload(params: UploadScreenshotParams): Promise<string>;
  remove(pathOrUrl: string): Promise<void>;
}
