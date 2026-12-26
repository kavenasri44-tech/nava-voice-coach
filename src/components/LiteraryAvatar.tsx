import React from 'react';
import { getAvatarMeta, getAvatarSpriteStyle } from '../../shared/avatars';

interface LiteraryAvatarProps {
  avatarId?: string | null;
  displayName: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<LiteraryAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[11px] rounded-full',
  sm: 'w-8 h-8 text-xs rounded-full',
  md: 'w-12 h-12 text-base rounded-2xl',
  lg: 'w-14 h-14 text-xl rounded-2xl',
  xl: 'w-16 h-16 text-2xl rounded-2xl',
};

export default function LiteraryAvatar({
  avatarId,
  displayName,
  size = 'lg',
  className = '',
}: LiteraryAvatarProps) {
  const avatar = getAvatarMeta(avatarId);
  const sizeClass = SIZE_CLASSES[size];

  if (avatar) {
    return (
      <div
        role="img"
        aria-label={`آواتار ${avatar.name}`}
        style={getAvatarSpriteStyle(avatar)}
        className={`${sizeClass} shrink-0 bg-[#1D1229] border border-[#F5B544]/35 shadow-inner overflow-hidden ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={`نشان نام ${displayName}`}
      className={`${sizeClass} bg-gradient-to-br from-[#F5B544] to-[#5B1FA8] text-white font-black flex items-center justify-center shrink-0 ${className}`}
    >
      {displayName.trim().slice(0, 1) || 'ن'}
    </div>
  );
}
