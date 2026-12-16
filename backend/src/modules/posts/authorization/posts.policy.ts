export const postsPolicy = {
  'admin/posts': { methods: ['GET', 'PUT', 'POST'], access: 'editor' },
  'api/v1/posts': { methods: ['GET'], access: 'reader' },
} as const;
