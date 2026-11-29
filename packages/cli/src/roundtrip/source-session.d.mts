import type { AuthoredPreview } from '../../../../playground/src/pages/component-review-input.js';
type Target = {fileKey: string; nodeId: string; type: 'COMPONENT_SET'; contractSha256: string; nativeSha256: string};
export function readSourceImportTarget(dir: string, includePreview: true): Target & {
  preview: Pick<AuthoredPreview, 'html' | 'sha256' | 'profileSha256' | 'variants'>;
};
export function readSourceImportTarget(dir: string, includePreview?: false): Target;
