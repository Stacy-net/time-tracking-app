import { Avatar, AvatarFallback, AvatarImage } from '@/shared/components/ui/avatar';

interface UserAvatarProps {
  name?: string | null;
  avatarUrl?: string | null;
  size?: number;
  fallbackBg?: string;
  fallbackTextColor?: string;
}

const UserAvatar = ({
  name,
  avatarUrl,
  size = 8,
  fallbackBg = 'bg-gray-100',
  fallbackTextColor = 'text-gray-600',
}: UserAvatarProps) => {
  const initial = name?.[0]?.toUpperCase() ?? '?';
  const sizeClass = `w-${size} h-${size}`;
  return (
    <Avatar className={`${sizeClass}`}>
      <AvatarImage src={avatarUrl ?? undefined} />
      <AvatarFallback className={`text-xs ${fallbackBg} ${fallbackTextColor}`}>
        {initial}
      </AvatarFallback>
    </Avatar>
  );
};

export default UserAvatar;
