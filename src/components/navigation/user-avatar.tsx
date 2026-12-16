'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { StyleId } from 'inkfolk';
import { Avatar } from 'inkfolk/react';
import { isAllowedAvatarUrl } from '@/config/auth.config';
import {
  buildInkfolkTraits,
  resolveUserAvatarSeed,
  type AvatarGenderPreference,
} from '@/features/profile/lib/avatar';

interface UserAvatarProps {
  avatarUrl: string | null | undefined;
  seed: string;
  alt: string;
  size: number;
  avatarStyle: StyleId;
  avatarGender?: AvatarGenderPreference;
  motion?: boolean;
  className?: string;
}

export function UserAvatar({
  avatarUrl,
  seed,
  alt,
  size,
  avatarStyle,
  avatarGender = 'auto',
  motion = false,
  className = 'h-full w-full object-cover',
}: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const trimmedUrl = typeof avatarUrl === 'string' ? avatarUrl.trim() : null;
  const hasExternalAvatar =
    Boolean(trimmedUrl) && isAllowedAvatarUrl(trimmedUrl) && failedUrl !== trimmedUrl;

  if (hasExternalAvatar && trimmedUrl) {
    return (
      <Image
        src={trimmedUrl}
        alt={alt}
        width={size}
        height={size}
        unoptimized
        onError={() => setFailedUrl(trimmedUrl)}
        className={className}
      />
    );
  }

  return (
    <Avatar
      variant={avatarStyle}
      seed={resolveUserAvatarSeed(seed, alt)}
      size={size}
      shape="square"
      alt={alt}
      motion={motion}
      traits={buildInkfolkTraits(avatarGender)}
      className={className}
    />
  );
}
