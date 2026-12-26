import { sealCapability } from './secure-capability.ts';
export async function learningMediaLink(baseUrl: string, secret: string, userId: string, kind: 'word' | 'recap', id: string) {
  const token = await sealCapability({ uid: userId, kind, id }, secret, 'learning-media-v1');
  return `${baseUrl}/functions/v1/learning-media?token=${encodeURIComponent(token)}`;
}
