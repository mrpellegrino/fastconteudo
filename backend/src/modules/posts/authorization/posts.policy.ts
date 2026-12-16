export const postsPolicy = {
  'admin/posts': {
    methods: ['GET', 'PUT', 'POST'],
    access: 'editor',
    readOnlyPosts: [':site/:slug/validate', ':site/:slug/preview'],
  },
  'api/v1/posts': { methods: ['GET'], access: 'reader' },
} as const;
