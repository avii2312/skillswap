// Community Role Hierarchy & Permissions

export type GroupRole = 'owner' | 'admin' | 'moderator' | 'member';

export const ROLE_WEIGHT: Record<GroupRole, number> = {
  owner: 4,
  admin: 3,
  moderator: 2,
  member: 1,
};

// Can actor manage target (change role, kick, etc.)
export function canManageUser(actorRole: GroupRole, targetRole: GroupRole): boolean {
  return ROLE_WEIGHT[actorRole] > ROLE_WEIGHT[targetRole];
}

// Which roles can a given role assign to others
export function getAssignableRoles(actorRole: GroupRole): GroupRole[] {
  if (actorRole === 'owner') return ['admin', 'moderator', 'member'];
  if (actorRole === 'admin') return ['moderator', 'member'];
  return [];
}

export type CommunityAction =
  | 'delete_group'
  | 'edit_group'
  | 'manage_events'
  | 'create_event'
  | 'pin_post'
  | 'delete_post'
  | 'delete_comment'
  | 'kick_member'
  | 'mute_member'
  | 'approve_join'
  | 'set_role'
  | 'set_custom_title'
  | 'post'
  | 'comment'
  | 'like';

const PERMISSIONS: Record<CommunityAction, GroupRole[]> = {
  delete_group:    ['owner'],
  edit_group:      ['owner', 'admin'],
  manage_events:   ['owner', 'admin'],
  create_event:    ['owner', 'admin', 'moderator'],
  pin_post:        ['owner', 'admin', 'moderator'],
  delete_post:     ['owner', 'admin', 'moderator'],
  delete_comment:  ['owner', 'admin', 'moderator'],
  kick_member:     ['owner', 'admin', 'moderator'],
  mute_member:     ['owner', 'admin', 'moderator'],
  approve_join:    ['owner', 'admin', 'moderator'],
  set_role:        ['owner', 'admin'],
  set_custom_title: ['owner', 'admin'],
  post:            ['owner', 'admin', 'moderator', 'member'],
  comment:         ['owner', 'admin', 'moderator', 'member'],
  like:            ['owner', 'admin', 'moderator', 'member'],
};

export function hasPermission(role: GroupRole, action: CommunityAction): boolean {
  return PERMISSIONS[action]?.includes(role) ?? false;
}

// Generate a URL-safe slug from group name
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100)
    + '-' + Date.now().toString(36);
}

// Group categories
export const GROUP_CATEGORIES = [
  'coding',
  'design',
  'music',
  'languages',
  'photography',
  'fitness',
  'cooking',
  'art',
  'business',
  'science',
  'gaming',
  'general',
] as const;

export type GroupCategory = typeof GROUP_CATEGORIES[number];
